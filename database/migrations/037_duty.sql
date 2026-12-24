ALTER TABLE citizen_status_reports ALTER COLUMN incident_id DROP NOT NULL,
 ADD COLUMN transferred_at timestamptz;
CREATE INDEX pending_duty ON citizen_status_reports(urgent DESC,created_at) WHERE incident_id IS NULL;
