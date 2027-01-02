import { pool } from '../db/database.js';
export async function readSnapshot(incident, database = pool) {
  const db = await database.connect();
  try {
    await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const snapshot = await readSnapshotRows(incident, db);
    await db.query('COMMIT');
    return snapshot;
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  } finally {
    db.release();
  }
}

export async function readSnapshotRows(incident, db) {
  const event = await db.query(
    "SELECT id,name,status,starts_at,ends_at,mode,now() AS as_of FROM incidents WHERE id=$1 AND (mode='thuc' OR (mode='dien_tap' AND status='da_ket_thuc'))",
    [incident]
  );
  const sites = await db.query(
    `SELECT s.id,s.code,s.name,s.latitude,s.longitude,s.capacity,count(v.id)::int AS visit_events,
      COALESCE(sum(CASE WHEN v.direction='den' THEN v.count ELSE -v.count END) FILTER (WHERE v.qr_hash IS NOT NULL),0)::int AS qr,
      COALESCE(sum(CASE WHEN v.direction='den' THEN v.count ELSE -v.count END) FILTER (WHERE v.qr_hash IS NULL),0)::int AS manual,
      COALESCE(sum(v.count) FILTER (WHERE v.qr_hash IS NULL AND v.direction='den'),0)::int AS arrivals,
      COALESCE(sum(v.count) FILTER (WHERE v.qr_hash IS NULL AND v.direction='di'),0)::int AS departures
      FROM sites s LEFT JOIN shelter_visits v ON v.site_id=s.id AND v.incident_id=$1
      WHERE s.is_example=false GROUP BY s.id ORDER BY s.code`,
    [incident]
  );
  const reports = await db.query(
    `SELECT status,count(*)::int AS count,sum(people_count)::int AS people,
      count(*) FILTER(WHERE people_count IS NULL)::int AS missing
      FROM sos_reports WHERE incident_id=$1 GROUP BY status ORDER BY status`,
    [incident]
  );
  const citizens = await db.query(
    `SELECT r.id,r.status,r.people_count,r.urgent,r.created_at,r.accepted_at,r.completed_at,r.landmark,r.details,
      r.latitude,r.longitude,r.area_id,a.name AS area FROM citizen_status_reports r
      LEFT JOIN areas a ON a.id=r.area_id WHERE r.incident_id=$1 ORDER BY r.created_at DESC,r.id`,
    [incident]
  );
  const hazards = await db.query(
    'SELECT kind,count(*)::int AS count FROM field_hazards WHERE incident_id=$1 AND approved GROUP BY kind ORDER BY kind',
    [incident]
  );
  const needs = await db.query(
    'SELECT category,unit,sum(quantity)::bigint AS quantity FROM site_needs WHERE incident_id=$1 GROUP BY category,unit ORDER BY category,unit',
    [incident]
  );
  const tasks = await db.query(
    `SELECT r.id,o.id AS order_id,o.source_report_id,a.id AS area_id,a.name AS area,o.title,o.created_at,o.published_at,r.progress,r.acknowledged_at,r.reported_at,r.report,r.result_data-'photo' AS result
 FROM order_recipients r JOIN orders o ON o.id=r.order_id JOIN areas a ON a.id=r.area_id
 WHERE o.incident_id=$1 AND o.status IN ('da_phat','da_dong') ORDER BY a.code,o.created_at,r.id`,
    [incident]
  );
  const coordination = await db.query(
    `SELECT r.id,r.partner_id,r.ticket_id,r.unit_name,r.request,r.result,r.created_at,r.finished_at,t.area_id
 FROM partner_requests r LEFT JOIN citizen_status_reports t ON t.id=r.ticket_id
 WHERE r.incident_id=$1 ORDER BY r.created_at,r.id`,
    [incident]
  );
  const districts = await db.query('SELECT id,name FROM areas WHERE NOT is_example ORDER BY code,id');
  return { coordination, hazards, needs, tasks, districts, event, sites, reports, citizens };
}
