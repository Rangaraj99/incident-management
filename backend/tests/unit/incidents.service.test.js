const { createTestDb } = require('../helpers/testDb');
const { createIncidentsService } = require('../../src/services/incidents.service');
const { NotFoundError, ConflictError } = require('../../src/errors/AppError');

function makeService() {
  const db = createTestDb();
  return { db, service: createIncidentsService(db) };
}

function makeUser(db) {
  const result = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, created_at)
    VALUES ('Test User', 'test-' || abs(random()) || '@example.com', 'hash', 'member', datetime('now'))
  `).run();
  return result.lastInsertRowid;
}

const validPayload = { title: 'Server down', description: 'Prod server returning 500s', severity: 'high' };

describe('incidents.service', () => {
  describe('createIncident', () => {
    test('creates an incident with status=open and timestamps', () => {
      const { service } = makeService();
      const { incident, replayed } = service.createIncident(validPayload);

      expect(incident.id).toBeGreaterThan(0);
      expect(incident.status).toBe('open');
      expect(incident.title).toBe(validPayload.title);
      expect(incident.created_at).toBe(incident.updated_at);
      expect(replayed).toBe(false);
    });

    test('stamps created_by/updated_by and the initial status history entry with the acting user', () => {
      const { service, db } = makeService();
      const userId = makeUser(db);
      const { incident } = service.createIncident(validPayload, undefined, userId);

      expect(incident.created_by).toBe(userId);
      expect(incident.updated_by).toBe(userId);
      expect(service.getStatusHistory(incident.id)[0].changed_by).toBe(userId);
    });

    test('replays the original incident when the same idempotency key is reused', () => {
      const { service } = makeService();
      const first = service.createIncident(validPayload, 'key-1');
      const second = service.createIncident({ ...validPayload, title: 'Different title' }, 'key-1');

      expect(second.replayed).toBe(true);
      expect(second.incident.id).toBe(first.incident.id);
      expect(second.incident.title).toBe(validPayload.title);
    });

    test('different idempotency keys create distinct incidents', () => {
      const { service } = makeService();
      const first = service.createIncident(validPayload, 'key-a');
      const second = service.createIncident(validPayload, 'key-b');

      expect(first.incident.id).not.toBe(second.incident.id);
    });
  });

  describe('listIncidents', () => {
    test('filters by severity and status independently and combined', () => {
      const { service } = makeService();
      const a = service.createIncident({ ...validPayload, severity: 'high' }).incident;
      service.createIncident({ ...validPayload, severity: 'low' });
      service.updateStatus(a.id, 'in_progress');

      expect(service.listIncidents({ severity: 'high' }).data).toHaveLength(1);
      expect(service.listIncidents({ status: 'open' }).data).toHaveLength(1);
      expect(service.listIncidents({ severity: 'high', status: 'in_progress' }).data).toHaveLength(1);
      expect(service.listIncidents({ severity: 'low', status: 'in_progress' }).data).toHaveLength(0);
    });

    test('paginates results and reports total independent of page size', () => {
      const { service } = makeService();
      for (let i = 0; i < 25; i += 1) {
        service.createIncident(validPayload);
      }

      const page1 = service.listIncidents({ page: 1, pageSize: 10 });
      const page3 = service.listIncidents({ page: 3, pageSize: 10 });

      expect(page1.data).toHaveLength(10);
      expect(page1.total).toBe(25);
      expect(page3.data).toHaveLength(5);
    });

    test('a page beyond available data returns an empty array, not an error', () => {
      const { service } = makeService();
      service.createIncident(validPayload);

      const result = service.listIncidents({ page: 99, pageSize: 10 });
      expect(result.data).toEqual([]);
      expect(result.total).toBe(1);
    });

    test('caps page size at MAX_PAGE_SIZE', () => {
      const { service } = makeService();
      const result = service.listIncidents({ page: 1, pageSize: 9999 });
      expect(result.pageSize).toBe(100);
    });
  });

  describe('getIncidentOrThrow', () => {
    test('throws NotFoundError for a nonexistent id', () => {
      const { service } = makeService();
      expect(() => service.getIncidentOrThrow(99999)).toThrow(NotFoundError);
    });

    test('returns the incident when it exists', () => {
      const { service } = makeService();
      const created = service.createIncident(validPayload).incident;
      expect(service.getIncidentOrThrow(created.id).id).toBe(created.id);
    });
  });

  describe('updateSeverity', () => {
    test('updates severity and bumps updated_at', async () => {
      const { service } = makeService();
      const incident = service.createIncident(validPayload).incident;
      await new Promise((r) => setTimeout(r, 5));

      const updated = service.updateSeverity(incident.id, 'critical');
      expect(updated.severity).toBe('critical');
      expect(updated.updated_at).not.toBe(incident.updated_at);
    });

    test('setting severity to its current value is a no-op', () => {
      const { service } = makeService();
      const incident = service.createIncident(validPayload).incident;
      const result = service.updateSeverity(incident.id, incident.severity);
      expect(result.updated_at).toBe(incident.updated_at);
    });

    test('throws NotFoundError for a nonexistent incident', () => {
      const { service } = makeService();
      expect(() => service.updateSeverity(99999, 'low')).toThrow(NotFoundError);
    });

    test('stamps updated_by with the acting user', () => {
      const { service, db } = makeService();
      const userId = makeUser(db);
      const incident = service.createIncident(validPayload).incident;
      const updated = service.updateSeverity(incident.id, 'critical', userId);
      expect(updated.updated_by).toBe(userId);
    });
  });

  describe('updateStatus - state machine coverage', () => {
    const transitions = {
      open: { allowed: ['in_progress', 'closed'], disallowed: ['resolved'] },
      in_progress: { allowed: ['resolved', 'open'], disallowed: ['closed'] },
      resolved: { allowed: ['closed', 'in_progress'], disallowed: ['open'] },
      closed: { allowed: [], disallowed: ['open', 'in_progress', 'resolved'] },
    };

    function createAtStatus(service, status) {
      const incident = service.createIncident(validPayload).incident;
      if (status === 'open') return incident;
      const path = { in_progress: ['in_progress'], resolved: ['in_progress', 'resolved'], closed: ['in_progress', 'resolved', 'closed'] }[status];
      let current = incident;
      for (const step of path) {
        current = service.updateStatus(current.id, step);
      }
      return current;
    }

    for (const [from, { allowed, disallowed }] of Object.entries(transitions)) {
      for (const to of allowed) {
        test(`allows transition ${from} -> ${to}`, () => {
          const { service } = makeService();
          const incident = createAtStatus(service, from);
          const updated = service.updateStatus(incident.id, to);
          expect(updated.status).toBe(to);
        });
      }

      for (const to of disallowed) {
        test(`rejects transition ${from} -> ${to} with ConflictError`, () => {
          const { service } = makeService();
          const incident = createAtStatus(service, from);
          expect(() => service.updateStatus(incident.id, to)).toThrow(ConflictError);
        });
      }
    }

    test('updating status of a nonexistent incident throws NotFoundError', () => {
      const { service } = makeService();
      expect(() => service.updateStatus(99999, 'open')).toThrow(NotFoundError);
    });

    test('setting status to its current value is a no-op that succeeds', () => {
      const { service } = makeService();
      const incident = service.createIncident(validPayload).incident;
      const result = service.updateStatus(incident.id, 'open');
      expect(result.status).toBe('open');
    });

    test('stamps updated_by and the status history entry with the acting user', () => {
      const { service, db } = makeService();
      const userId = makeUser(db);
      const incident = service.createIncident(validPayload).incident;
      const updated = service.updateStatus(incident.id, 'in_progress', userId);

      expect(updated.updated_by).toBe(userId);
      const history = service.getStatusHistory(incident.id);
      expect(history[history.length - 1].changed_by).toBe(userId);
    });

    test('updated_at changes after a real transition but not on a no-op', async () => {
      const { service } = makeService();
      const incident = service.createIncident(validPayload).incident;
      await new Promise((r) => setTimeout(r, 5));
      const noop = service.updateStatus(incident.id, 'open');
      expect(noop.updated_at).toBe(incident.updated_at);

      await new Promise((r) => setTimeout(r, 5));
      const moved = service.updateStatus(incident.id, 'in_progress');
      expect(moved.updated_at).not.toBe(incident.updated_at);
    });
  });

  describe('getStatusHistory', () => {
    test('records the initial status on creation', () => {
      const { service } = makeService();
      const incident = service.createIncident(validPayload).incident;

      const history = service.getStatusHistory(incident.id);
      expect(history).toHaveLength(1);
      expect(history[0]).toMatchObject({ from_status: null, to_status: 'open' });
    });

    test('appends an entry for each real transition, in order', () => {
      const { service } = makeService();
      const incident = service.createIncident(validPayload).incident;
      service.updateStatus(incident.id, 'in_progress');
      service.updateStatus(incident.id, 'resolved');

      const history = service.getStatusHistory(incident.id);
      expect(history.map((h) => [h.from_status, h.to_status])).toEqual([
        [null, 'open'],
        ['open', 'in_progress'],
        ['in_progress', 'resolved'],
      ]);
    });

    test('does not add an entry when a status update is a no-op', () => {
      const { service } = makeService();
      const incident = service.createIncident(validPayload).incident;
      service.updateStatus(incident.id, 'open');

      expect(service.getStatusHistory(incident.id)).toHaveLength(1);
    });

    test('throws NotFoundError for a nonexistent incident', () => {
      const { service } = makeService();
      expect(() => service.getStatusHistory(99999)).toThrow(NotFoundError);
    });
  });
});
