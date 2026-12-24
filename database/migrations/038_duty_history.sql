ALTER TABLE citizen_status_reports
 ADD COLUMN duty_result text,
 ADD COLUMN duty_completed_by text,
 ADD COLUMN duty_transferred_by text,
 ADD COLUMN duty_accepted_by text,
 ADD COLUMN submission_hash text;
CREATE INDEX duty_history ON citizen_status_reports ((coalesce(transferred_at,completed_at)) DESC)
 WHERE transferred_at IS NOT NULL OR (incident_id IS NULL AND completed_at IS NOT NULL);
ALTER TABLE help_jobs ADD COLUMN push_failed boolean NOT NULL DEFAULT false,
 ADD COLUMN ack_token uuid NOT NULL DEFAULT gen_random_uuid(),
 ADD COLUMN confirmed_at timestamptz,
 ADD COLUMN sent_at timestamptz;
INSERT INTO help_jobs(report_id)
 SELECT id FROM citizen_status_reports WHERE incident_id IS NULL AND accepted_at IS NULL
 AND completed_at IS NULL AND status='can_ho_tro' ON CONFLICT DO NOTHING;
