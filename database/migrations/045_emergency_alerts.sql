CREATE TABLE emergency_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic text NOT NULL,
  title text NOT NULL,
  scope text NOT NULL,
  body text NOT NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL CHECK (expires_at > published_at),
  withdrawn_at timestamptz
);
CREATE INDEX active_alert_expiry ON emergency_alerts(expires_at) WHERE withdrawn_at IS NULL;
