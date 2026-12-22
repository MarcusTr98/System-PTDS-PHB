-- Aggregate only, no names, phone numbers, positions or credentials.
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SELECT count(*) migrations FROM schema_migrations;
SELECT count(*) areas, count(boundary) boundaries, count(verified_at) confirmed FROM areas;
SELECT count(DISTINCT area_id) mapped_areas FROM site_areas;
SELECT count(*) sites, count(capacity) capacities, count(surveyed_at) surveyed,
 count(latitude+longitude) geo_pairs FROM sites WHERE NOT is_example;
SELECT count(*) cabinets, count(inspected_at) inspected FROM cabinets;
SELECT active,is_example,count(*) FROM staff GROUP BY 1,2;
SELECT access_group,count(*) accounts,count(totp_secret) mfa_enabled,count(*) FILTER (WHERE enabled AND password_hash IS NULL) initial_enabled FROM users GROUP BY 1;
SELECT mode,status,count(*) FROM incidents GROUP BY 1,2;
SELECT count(*) invalid_totals FROM (
 SELECT v.incident_id,v.site_id FROM shelter_visits v JOIN sites s ON s.id=v.site_id
 GROUP BY v.incident_id,v.site_id,s.capacity
 HAVING sum(CASE WHEN direction='den' THEN count ELSE -count END)<0
 OR sum(CASE WHEN direction='den' THEN count ELSE -count END)>s.capacity
) q;
COMMIT;
