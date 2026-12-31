import { pool } from '../db/database.js';
export function situation(incident, user) {
  return pool.query(
    `SELECT CASE WHEN r.completed_at IS NULL AND r.status='can_ho_tro' AND $2::boolean THEN r.callback_phone END AS callback_phone,r.id,($2 AND r.scene_photo IS NOT NULL) AS has_photo,r.incident_id,r.area_id,r.case_kind,r.point_role,
        CASE WHEN $2 THEN r.verification END AS verification,
        CASE WHEN $2 THEN r.briefing END AS briefing,
        CASE WHEN $2 THEN r.directive END AS directive,
        CASE WHEN $2 THEN r.briefing->>'actor'=$4::uuid::text END AS own_briefing,
        CASE WHEN $2 THEN (SELECT json_agg(json_build_object('id',o.id,'title',o.title,'status',o.status) ORDER BY o.created_at) FROM orders o WHERE o.source_report_id=r.id AND o.incident_id=r.incident_id) END AS linked_orders,
        r.urgent,r.status,r.people_count,
        (r.status='can_ho_tro' AND r.accepted_at IS NULL AND r.completed_at IS NULL AND
         now()>=coalesce(r.updated_at,r.created_at)+CASE WHEN r.urgent THEN interval '1 minute' ELSE interval '3 minutes' END) AS overdue,r.completed_at, (SELECT id FROM sos_reports WHERE citizen_report_id=r.id) AS ticket_id,r.latitude,r.longitude,
        EXISTS(SELECT FROM report_reads WHERE report_id=r.id AND user_id=$4) AS seen,r.updated_at,r.landmark,r.details,r.accepted_at,r.created_at,a.name AS area FROM citizen_status_reports r
        LEFT JOIN areas a ON a.id=r.area_id WHERE r.incident_id=$1 AND ($2::boolean OR r.area_id=$3)
        ORDER BY r.urgent DESC,r.created_at DESC`,
    [incident.id, user.access_group === 'command', user.area_id, user.id]
  );
}
export function incidents() {
  return pool.query(
    "SELECT id,name,status,starts_at,mode FROM incidents WHERE mode='thuc' OR (mode='dien_tap' AND status='da_ket_thuc') ORDER BY (status='dang_dien_ra') DESC,starts_at DESC LIMIT 100"
  );
}
export function metrics(incidentId) {
  return pool.query(
    `SELECT
        (SELECT round(avg(extract(epoch FROM accepted_at-created_at)))::int FROM citizen_status_reports WHERE incident_id=$1 AND status='can_ho_tro') AS response_seconds,
        (SELECT round(avg(extract(epoch FROM completed_at-accepted_at)))::int FROM citizen_status_reports WHERE incident_id=$1 AND status='can_ho_tro') AS handling_seconds,
        (SELECT count(*)::int FROM sos_reports WHERE incident_id=$1 AND status <> 'da_ket_thuc') AS sos,
        (SELECT count(*)::int FROM orders WHERE incident_id=$1 AND status='da_phat') AS orders,
        (SELECT COALESCE(sum(CASE WHEN direction='den' THEN count ELSE -count END),0)::int FROM shelter_visits WHERE qr_hash IS NULL AND incident_id=$1) AS people,
        (SELECT count(*)::int FROM notifications WHERE incident_id=$1 AND status='moi') AS notifications`,
    [incidentId]
  );
}
