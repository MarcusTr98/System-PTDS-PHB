ALTER TABLE citizen_status_reports ADD receipt_hash text UNIQUE, ADD updated_at timestamptz;
CREATE TABLE activity_log(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 at timestamptz NOT NULL DEFAULT now(), actor text NOT NULL, method text NOT NULL,
 route text NOT NULL, status int NOT NULL, target text);
CREATE TABLE push_keys(singleton boolean PRIMARY KEY CHECK(singleton), public_key text NOT NULL,private_key text NOT NULL);
CREATE TABLE push_devices(endpoint text PRIMARY KEY,user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
 subscription jsonb NOT NULL, registered_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE report_reads(user_id uuid REFERENCES users ON DELETE CASCADE,report_id uuid REFERENCES citizen_status_reports ON DELETE CASCADE,
 read_at timestamptz DEFAULT now(),PRIMARY KEY(user_id,report_id));
