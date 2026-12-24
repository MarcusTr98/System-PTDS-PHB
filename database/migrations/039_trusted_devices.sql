CREATE TABLE trusted_devices (
 token_hash bytea PRIMARY KEY,
 account_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at timestamptz NOT NULL
);
CREATE INDEX trusted_expiry ON trusted_devices(expires_at);
