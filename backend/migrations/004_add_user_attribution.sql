-- Attributes incidents and status transitions to the user who made them.
-- Nullable: rows created before this migration have no known actor.
ALTER TABLE incidents ADD COLUMN created_by INTEGER REFERENCES users(id);
ALTER TABLE incidents ADD COLUMN updated_by INTEGER REFERENCES users(id);
ALTER TABLE incident_status_history ADD COLUMN changed_by INTEGER REFERENCES users(id);
