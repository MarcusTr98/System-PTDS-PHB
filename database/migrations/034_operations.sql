ALTER TABLE login_sessions ADD CONSTRAINT session_window CHECK (expires<=deadline AND failures>=0);
ALTER TABLE login_limits ADD CONSTRAINT login_attempts CHECK (attempts>=0);
ALTER TABLE help_jobs ADD CONSTRAINT help_attempts CHECK (attempts>=0);
ALTER TABLE activity_log ADD CONSTRAINT http_status CHECK (status BETWEEN 100 AND 599);
ALTER TABLE staff_assignments ADD CONSTRAINT assignment_window CHECK (ends_at IS NULL OR ends_at>=starts_at);
CREATE UNIQUE INDEX one_current_area ON staff_assignments(staff_id) WHERE ends_at IS NULL;
CREATE INDEX log_retention ON activity_log(at);
CREATE INDEX sessions_by_account ON login_sessions(account_id);
