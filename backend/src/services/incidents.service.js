const { NotFoundError } = require('../errors/AppError');
const { assertValidTransition } = require('../domain/statusStateMachine');

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;

function createIncidentsService(db) {
  function getIncidentById(id) {
    return db.prepare(`
      SELECT i.*, cu.name AS created_by_name, uu.name AS updated_by_name
      FROM incidents i
      LEFT JOIN users cu ON cu.id = i.created_by
      LEFT JOIN users uu ON uu.id = i.updated_by
      WHERE i.id = ?
    `).get(id);
  }

  function recordStatusHistory(incidentId, fromStatus, toStatus, changedAt, changedBy) {
    db.prepare(`
      INSERT INTO incident_status_history (incident_id, from_status, to_status, changed_at, changed_by)
      VALUES (?, ?, ?, ?, ?)
    `).run(incidentId, fromStatus, toStatus, changedAt, changedBy ?? null);
  }

  function createIncident({ title, description, severity }, idempotencyKey, userId) {
    return db.transaction(() => {
      if (idempotencyKey) {
        const existing = db.prepare('SELECT incident_id FROM idempotency_keys WHERE key = ?').get(idempotencyKey);
        if (existing) {
          return { incident: getIncidentById(existing.incident_id), replayed: true };
        }
      }

      const now = new Date().toISOString();
      const result = db.prepare(`
        INSERT INTO incidents (title, description, severity, status, created_at, updated_at, created_by, updated_by)
        VALUES (?, ?, ?, 'open', ?, ?, ?, ?)
      `).run(title, description, severity, now, now, userId ?? null, userId ?? null);

      recordStatusHistory(result.lastInsertRowid, null, 'open', now, userId);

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
    if (severity) { filters.push('i.severity = ?'); params.push(severity); }
    if (status) { filters.push('i.status = ?'); params.push(status); }
    const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

    const rows = db.prepare(`
      SELECT i.*, cu.name AS created_by_name
      FROM incidents i
      LEFT JOIN users cu ON cu.id = i.created_by
      ${whereClause}
      ORDER BY i.created_at DESC, i.id DESC
      LIMIT ? OFFSET ?
    `).all(...params, safePageSize, offset);

    const { total } = db.prepare(`SELECT COUNT(*) as total FROM incidents i ${whereClause}`).get(...params);

    return { data: rows, page: safePage, pageSize: safePageSize, total };
  }

  function getIncidentOrThrow(id) {
    const incident = getIncidentById(id);
    if (!incident) {
      throw new NotFoundError(`Incident ${id} not found`);
    }
    return incident;
  }

  function updateStatus(id, nextStatus, userId) {
    return db.transaction(() => {
      const incident = getIncidentOrThrow(id);
      assertValidTransition(incident.status, nextStatus);

      if (incident.status === nextStatus) {
        return incident;
      }

      const now = new Date().toISOString();
      db.prepare('UPDATE incidents SET status = ?, updated_at = ?, updated_by = ? WHERE id = ?')
        .run(nextStatus, now, userId ?? null, id);
      recordStatusHistory(id, incident.status, nextStatus, now, userId);
      return getIncidentById(id);
    })();
  }

  function getStatusHistory(id) {
    getIncidentOrThrow(id);
    return db.prepare(`
      SELECT h.*, u.name AS changed_by_name
      FROM incident_status_history h
      LEFT JOIN users u ON u.id = h.changed_by
      WHERE h.incident_id = ?
      ORDER BY h.changed_at ASC, h.id ASC
    `).all(id);
  }

  function updateSeverity(id, severity, userId) {
    return db.transaction(() => {
      const incident = getIncidentOrThrow(id);
      if (incident.severity === severity) {
        return incident;
      }
      const now = new Date().toISOString();
      db.prepare('UPDATE incidents SET severity = ?, updated_at = ?, updated_by = ? WHERE id = ?')
        .run(severity, now, userId ?? null, id);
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
