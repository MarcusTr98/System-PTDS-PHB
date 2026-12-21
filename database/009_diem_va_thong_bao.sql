BEGIN;
CREATE INDEX IF NOT EXISTS idx_visits_incident_site ON shelter_visits(incident_id, site_id);
CREATE INDEX IF NOT EXISTS idx_notifications_incident_created ON notifications(incident_id, created_at);
COMMIT;
