ALTER TABLE citizen_status_reports ADD accepted_at timestamptz, ADD accepted_by uuid REFERENCES users ON DELETE SET NULL;
ALTER TABLE sites ADD manager text, ADD approach text, ADD photo text;
CREATE TABLE field_hazards(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), incident_id uuid NOT NULL REFERENCES incidents ON DELETE CASCADE,
 kind text NOT NULL, note text NOT NULL, lat double precision NOT NULL, lng double precision NOT NULL,
 created_at timestamptz DEFAULT now(), approved boolean, reviewer text, reviewed_at timestamptz);
CREATE TABLE report_versions(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), incident_id uuid NOT NULL REFERENCES incidents,
 author text NOT NULL, content text NOT NULL, snapshot jsonb NOT NULL, created_at timestamptz DEFAULT now());
