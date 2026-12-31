import { pool } from '../db/database.js';
export function listOrders(incident, staff, command, area) {
  return pool.query(
    `SELECT o.id,CASE WHEN $3 THEN o.source_report_id END AS source_report_id,o.incident_id AS "incidentId", EXISTS(SELECT FROM audit_events e WHERE e.entity_type='orders' AND e.entity_id=o.id AND e.action='tao_nhap' AND e.actor_id<>$2) AS independent, o.title, o.summary, o.status, o.published_at, o.created_at,
      COALESCE(json_agg(json_build_object('areaId', a.id, 'areaName', a.name,
      'progress',x.progress,'acknowledgedAt', x.acknowledged_at, 'reportedAt', x.reported_at, 'report', x.report,'result', x.result_data,
      'ackBy',COALESCE(ack.name,au.username),'reportBy',COALESCE(reporter.name,ru.username),'proxyAck',au.access_group='command','proxyReport',ru.access_group='command') ORDER BY a.code)
      FILTER (WHERE a.id IS NOT NULL), '[]') AS recipients
      FROM orders o LEFT JOIN order_recipients x ON x.order_id=o.id
      LEFT JOIN staff ack ON ack.id=x.ack_staff LEFT JOIN staff reporter ON reporter.id=x.report_staff
      LEFT JOIN users au ON au.id=x.acknowledged_by LEFT JOIN users ru ON ru.id=x.reported_by
      LEFT JOIN areas a ON a.id=x.area_id WHERE o.incident_id=$1
      AND ($3::boolean OR (x.area_id=$4 AND o.status IN ('da_phat','da_dong')))
      GROUP BY o.id ORDER BY o.created_at DESC`,
    [incident, staff, command, area]
  );
}
export function availableTeams() {
  return pool.query(
    "SELECT id, name FROM teams WHERE is_example=false AND availability='san_sang' ORDER BY name",
    []
  );
}
export function rescueTickets(incident) {
  return pool.query(
    `SELECT s.id,s.citizen_report_id,s.outcome, s.area_id, s.latitude, s.longitude, s.landmark, s.priority, s.status, s.notes, s.people_count, s.received_at,
      a.name AS area_name, t.name AS team_name FROM sos_reports s
      LEFT JOIN areas a ON a.id=s.area_id
      LEFT JOIN LATERAL (SELECT team_id FROM assignments WHERE sos_id=s.id ORDER BY assigned_at DESC LIMIT 1) x ON true
      LEFT JOIN teams t ON t.id=x.team_id WHERE s.incident_id=$1 ORDER BY
        (s.status='da_ket_thuc'),CASE s.priority WHEN 'khan_cap' THEN 0 WHEN 'cao' THEN 1 WHEN 'thuong' THEN 2 ELSE 3 END,
        s.received_at DESC,s.id`,
    [incident]
  );
}
export function shelterOverview(incident, command) {
  return pool.query(
    `SELECT s.qr_enabled,CASE WHEN $2::boolean THEN md5(s.qr_key::text) END AS qr_revision,s.code, s.name, s.capacity,s.address,s.latitude,s.longitude,coalesce((SELECT name FROM staff WHERE id=s.manager_id),s.manager) AS manager,s.approach,s.assumptions,s.photo,
      COALESCE(sum(CASE WHEN v.direction='den' THEN v.count ELSE -v.count END) FILTER(WHERE v.qr_hash IS NOT NULL),0)::int AS qr_count,
      (SELECT json_agg(json_build_object('category',category,'quantity',quantity,'unit',unit)) FROM site_needs WHERE site_id=s.id AND incident_id=$1) AS needs,
      COALESCE(sum(CASE WHEN v.direction='den' THEN v.count WHEN v.direction='di' THEN -v.count ELSE 0 END) FILTER(WHERE v.qr_hash IS NULL),0)::int AS occupied
      FROM sites s LEFT JOIN shelter_visits v ON v.site_id=s.id AND v.incident_id=$1
      WHERE s.is_example=false GROUP BY s.id ORDER BY s.code`,
    [incident, command]
  );
}
export function fieldHazards(incident) {
  return pool.query(
    'SELECT * FROM field_hazards WHERE incident_id=$1 AND approved IS NOT FALSE ORDER BY created_at DESC',
    [incident]
  );
}
export function reportHistory(incident) {
  return pool.query('SELECT * FROM report_versions WHERE incident_id=$1 ORDER BY created_at DESC', [
    incident,
  ]);
}
export function cabinetHistory(id, before) {
  return pool.query(
    `SELECT id,item,before_count,after_count,actor,action,note,recorded_at FROM cabinet_log
      WHERE cabinet_id=$1 AND ($2::bigint IS NULL OR id<$2) ORDER BY id DESC LIMIT 50`,
    [id, before]
  );
}
