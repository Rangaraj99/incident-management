-- Tracks every status transition for an incident so the UI can render a
-- full "Open -> In Progress -> Resolved" timeline with when each move happened.
CREATE TABLE IF NOT EXISTS incident_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  incident_id INTEGER NOT NULL REFERENCES incidents(id),
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_incident_status_history_incident_id ON incident_status_history(incident_id);
