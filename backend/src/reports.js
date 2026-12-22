import { pool } from './database.js';
export async function preliminaryReport(incident, json, res) {
  if (!incident) return json(res, 409, { message: 'Chưa mở sự kiện điều hành.' });
  const [event, sites, reports] = await Promise.all([
    pool.query('SELECT name,starts_at FROM incidents WHERE id=$1', [incident]),
    pool.query(`SELECT s.code,s.name,s.capacity,
      COALESCE(sum(v.count) FILTER (WHERE v.direction='den'),0)::int AS arrivals,
      COALESCE(sum(v.count) FILTER (WHERE v.direction='di'),0)::int AS departures
      FROM sites s LEFT JOIN shelter_visits v ON v.site_id=s.id AND v.incident_id=$1
      WHERE s.is_example=false GROUP BY s.id ORDER BY s.code`, [incident]),
    pool.query('SELECT status,count(*)::int AS count FROM sos_reports WHERE incident_id=$1 GROUP BY status', [incident])
  ]);
  if (!event.rowCount) return json(res, 404, { message:'Không tìm thấy sự kiện.' });
  return json(res, 200, { data: { incident:event.rows[0], sites:sites.rows, reports:reports.rows,
    updatedAt:new Date().toISOString() } });
}
