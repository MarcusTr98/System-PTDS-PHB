-- NULL means a personal PIN (or an unprovisioned account if hash is NULL).
-- A spent activation stays expired until the restricted session sets a personal PIN.
ALTER TABLE users ADD COLUMN activation_until timestamptz,
  ADD COLUMN auth_version bigint NOT NULL DEFAULT 0;

ALTER TABLE sos_reports ADD COLUMN citizen_report_id uuid UNIQUE REFERENCES citizen_status_reports(id),
  ADD COLUMN outcome text CHECK (length(outcome) BETWEEN 1 AND 500);
ALTER TABLE order_recipients ADD COLUMN acknowledged_by uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN reported_by uuid REFERENCES users(id) ON DELETE SET NULL;

-- Retain pseudonymous attribution after a staff account is removed.
ALTER TABLE audit_events ADD COLUMN former_actor_id uuid;
ALTER TABLE order_recipients ADD COLUMN ack_staff uuid, ADD COLUMN report_staff uuid;
