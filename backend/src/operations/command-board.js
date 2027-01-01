import { pool } from '../db/database.js';
import { HttpError } from '../shared/http-errors.js';
import { currentIncident } from './su-kien.js';
import { z } from 'zod';

export async function commandBoard(req, res, json) {
  if (req.user?.access_group !== 'command') throw new HttpError(403, 'Chỉ dành cho BCH.');
  if (req.method !== 'GET') throw new HttpError(405, 'Chỉ hỗ trợ đọc.');
  const params = new URL(req.url, 'http://localhost').searchParams;
  const id = params.get('id');
  if (id !== null) {
    if (!z.uuid().safeParse(id).success) throw new HttpError(400, 'Sai mã tin.');
    const {
      rows: [ticket],
    } = await pool.query(
      `SELECT id,created_at,accepted_at,completed_at,verification,briefing,directive,landmark,details,scene_photo,case_kind,people_count FROM citizen_status_reports WHERE id=$1`,
      [id]
    );
    if (!ticket) throw new HttpError(404, 'Tin không còn tồn tại.');
    const { rows: tasks } = await pool.query(
      `SELECT o.title,o.created_at,o.published_at,a.name,x.acknowledged_at,x.progress,x.reported_at,x.report FROM orders o JOIN order_recipients x ON o.id=x.order_id JOIN areas a ON a.id=x.area_id WHERE o.source_report_id=$1 ORDER BY o.created_at,a.name`,
      [id]
    );
    const { rows: coordination } = await pool.query(
      'SELECT unit_name,request,result,created_at,finished_at FROM partner_requests WHERE ticket_id=$1 ORDER BY created_at,id',
      [id]
    );
    return json(res, 200, { ticket, tasks, coordination });
  }
  const incident = await currentIncident();
  if (!incident || incident.id !== params.get('incident'))
    throw new HttpError(409, 'Sự kiện đã thay đổi.');
  // Only fixed labels, counts and approximate locations are projected.
  const { rows } = await pool.query(
    `SELECT coalesce(verification->>'kind',case_kind,'Khác') AS kind,created_at,accepted_at,completed_at,urgent,status,
 round(latitude::numeric,2)::float AS lat,round(longitude::numeric,2)::float AS lng,
 verification->>'at' AS verified,briefing->>'at' AS briefed,directive->>'at' AS directed
 FROM citizen_status_reports WHERE incident_id=$1`,
    [incident.id]
  );
  const { rows: tasks } = await pool.query(
    `SELECT round(s.latitude::numeric,2)::float lat,round(s.longitude::numeric,2)::float lng,o.id,o.published_at,r.acknowledged_at,r.reported_at,r.result_data->>'evacuated' AS evacuated,
 r.progress->-1->>'at' AS updated,r.progress->-1->>'personnel' AS personnel,r.progress->-1->>'vehicles' AS vehicles FROM orders o JOIN order_recipients r ON r.order_id=o.id LEFT JOIN citizen_status_reports s ON s.id=o.source_report_id WHERE o.incident_id=$1 AND o.published_at IS NOT NULL`,
    [incident.id]
  );
  const { rows: hazards } = await pool.query(
    `SELECT CASE WHEN kind IN ('Cháy nổ','Ngập lụt','Sạt lở','Cây đổ','Cần di dời') THEN kind ELSE 'Nguy cơ khác' END AS kind,created_at,round(lat::numeric,2)::float lat,round(lng::numeric,2)::float lng FROM field_hazards WHERE incident_id=$1 AND approved`,
    [incident.id]
  );
  const {
    rows: [coordination],
  } = await pool.query(
    `SELECT count(distinct partner_id)::int AS units, count(*)::int AS total,
     (count(*) FILTER (WHERE finished_at IS NULL))::int AS pending
     FROM partner_requests WHERE incident_id=$1`,
    [incident.id]
  );
  return json(res, 200, { rows, tasks, hazards, coordination });
}
