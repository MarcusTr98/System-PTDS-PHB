CREATE TABLE login_sessions (
 token_hash bytea PRIMARY KEY, account_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 state jsonb NOT NULL, expires bigint NOT NULL, deadline bigint NOT NULL,
 failures int NOT NULL DEFAULT 0
);
CREATE INDEX login_expiry ON login_sessions(expires);
CREATE TABLE login_limits (
 bucket bytea PRIMARY KEY, attempts int NOT NULL, until_at timestamptz NOT NULL
);
ALTER TABLE sites ADD COLUMN qr_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE citizen_status_reports ADD COLUMN urgent boolean NOT NULL DEFAULT false;
CREATE TABLE help_jobs (
 report_id uuid PRIMARY KEY REFERENCES citizen_status_reports(id) ON DELETE CASCADE,
 due timestamptz NOT NULL DEFAULT now(), attempts int NOT NULL DEFAULT 0,
 delivered text[] NOT NULL DEFAULT '{}'
);
CREATE INDEX help_due ON help_jobs(due);
