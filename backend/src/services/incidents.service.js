const { NotFoundError } = require('../errors/AppError');
const { assertValidTransition } = require('../domain/statusStateMachine');

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;

function createIncidentsService(db) {
  function getIncidentById(id) {
    return db.prepare('SELECT * FROM incidents WHERE id = ?').get(id);
  }

  function recordStatusHistory(incidentId, fromStatus, toStatus, changedAt) {
    db.prepare(`
      INSERT INTO incident_status_history (incident_id, from_status, to_status, changed_at)
      VALUES (?, ?, ?, ?)
    `).run(incidentId, fromStatus, toStatus, changedAt);
  }

  function createIncident({ title, description, severity }, idempotencyKey) {
    return db.transaction(() => {
      if (idempotencyKey) {
        const existing = db.prepare('SELECT incident_id FROM idempotency_keys WHERE key = ?').get(idempotencyKey);
        if (existing) {
          return { incident: getIncidentById(existing.incident_id), replayed: true };
        }
      }

      const now = new Date().toISOString();
      const result = db.prepare(`
        INSERT INTO incidents (title, description, severity, status, created_at, updated_at)
        VALUES (?, ?, ?, 'open', ?, ?)
      `).run(title, description, severity, now, now);

      recordStatusHistory(result.lastInsertRowid, null, 'open', now);

      if (idempotencyKey) {
        db.prepare('INSERT INTO idempotency_keys (key, incident_id, created_at) VALUES (?, ?, ?)')
          .run(idempotencyKey, result.lastInsertRowid, now);
      }

      return { incident: getIncidentById(result.lastInsertRowid), replayed: false };
    })();
  }

  function listIncidents({ severity, status, page = 1, pageSize = DEFAULT_PAGE_SIZE }) {
    const safePageSize = Math.min(pageSize, MAX_PAGE_SIZE);
    const safePage = Math.max(page, 1);
    const offset = (safePage - 1) * safePageSize;

    const filters = [];
    const params = [];
    if (severity) { filters.push('severity = ?'); params.push(severity); }
    if (status) { filters.push('status = ?'); params.push(status); }
    const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

    const rows = db.prepare(`
      SELECT * FROM incidents ${whereClause}
      ORDER BY created_at DESC, id DESC
      LIMIT ? OFFSET ?
    `).all(...params, safePageSize, offset);

    const { total } = db.prepare(`SELECT COUNT(*) as total FROM incidents ${whereClause}`).get(...params);

    return { data: rows, page: safePage, pageSize: safePageSize, total };
  }

  function getIncidentOrThrow(id) {
    const incident = getIncidentById(id);
    if (!incident) {
      throw new NotFoundError(`Incident ${id} not found`);
    }
    return incident;
  }

  function updateStatus(id, nextStatus) {
    return db.transaction(() => {
      const incident = getIncidentOrThrow(id);
      assertValidTransition(incident.status, nextStatus);

      if (incident.status === nextStatus) {
        return incident;
      }

      const now = new Date().toISOString();
      db.prepare('UPDATE incidents SET status = ?, updated_at = ? WHERE id = ?')
        .run(nextStatus, now, id);
      recordStatusHistory(id, incident.status, nextStatus, now);
      return getIncidentById(id);
    })();
  }

  function getStatusHistory(id) {
    getIncidentOrThrow(id);
    return db.prepare(`
      SELECT * FROM incident_status_history
      WHERE incident_id = ?
      ORDER BY changed_at ASC, id ASC
    `).all(id);
  }

  function updateSeverity(id, severity) {
    return db.transaction(() => {
      const incident = getIncidentOrThrow(id);
      if (incident.severity === severity) {
        return incident;
      }
      const now = new Date().toISOString();
      db.prepare('UPDATE incidents SET severity = ?, updated_at = ? WHERE id = ?')
        .run(severity, now, id);
      return getIncidentById(id);
    })();
  }

  return {
    createIncident,
    listIncidents,
    getIncidentOrThrow,
    updateStatus,
    getStatusHistory,
    updateSeverity,
  };
}

module.exports = { createIncidentsService, MAX_PAGE_SIZE, DEFAULT_PAGE_SIZE };
