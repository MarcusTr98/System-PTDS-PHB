BEGIN;
CREATE TABLE IF NOT EXISTS citizen_status_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id uuid NOT NULL REFERENCES incidents(id),
  request_id text NOT NULL UNIQUE,
  status text NOT NULL CHECK (status IN ('an_toan','can_ho_tro')),
  people_count integer NOT NULL CHECK (people_count BETWEEN 1 AND 1000),
  area_id uuid REFERENCES areas(id),
  latitude double precision,
  longitude double precision,
  landmark text,
  details text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((latitude IS NULL) = (longitude IS NULL)),
  CHECK (latitude IS NULL OR abs(latitude) <= 90),
  CHECK (longitude IS NULL OR abs(longitude) <= 180)
);
CREATE INDEX IF NOT EXISTS idx_citizen_status_incident_created
  ON citizen_status_reports(incident_id, created_at DESC);
COMMIT;
