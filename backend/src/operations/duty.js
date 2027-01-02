import { contest } from '../config/env.js';
import { z } from 'zod';
import { pool } from '../db/database.js';
import { withIncidentTransaction, withTransaction } from '../db/incident-transaction.js';
import { HttpError, readJson } from '../shared/http-errors.js';
import { wakeHelp } from '../realtime/notifications.js';

const action = z.union([
  z.strictObject({ id: z.uuid() }),
  z.strictObject({ id: z.uuid(), incidentId: z.uuid() }),
  z.strictObject({ id: z.uuid(), result: z.string().trim().min(1).max(500) }),
]);
const unconfirmed =
  "(j.push_failed OR (j.confirmed_at IS NULL AND j.sent_at < now()-interval '30 seconds'))";
const filters = {
  active: 'r.incident_id IS NULL AND r.completed_at IS NULL',
  waiting: 'r.incident_id IS NULL AND r.completed_at IS NULL AND r.accepted_at IS NULL',
  accepted: 'r.incident_id IS NULL AND r.completed_at IS NULL AND r.accepted_at IS NOT NULL',
  history: 'r.transferred_at IS NOT NULL OR (r.incident_id IS NULL AND r.completed_at IS NOT NULL)',
};
async function list(req) {
  const query = new URL(req.url, 'http://localhost').searchParams;
  const filter = query.get('filter') || 'active';
  const page = Number(query.get('page') || 1);
  if (!Object.hasOwn(filters, filter) || !Number.isInteger(page) || page < 1 || page > 1000000)
    throw new HttpError(400, 'Bộ lọc hoặc trang không hợp lệ.');
  const size = 20;
  const order =
    filter === 'history'
      ? 'coalesce(r.transferred_at,r.completed_at) DESC'
      : 'r.urgent DESC,r.created_at';
  const {
    rows: [counts],
  } = await pool.query(
    `SELECT count(*)::int AS total,(SELECT count(*)::int FROM citizen_status_reports r JOIN help_jobs j ON j.report_id=r.id WHERE r.incident_id IS NULL AND ${unconfirmed}) AS failed FROM citizen_status_reports r WHERE ${filters[filter]}`
  );
  const { rows } = await pool.query(
    `SELECT CASE WHEN r.completed_at IS NULL AND r.incident_id IS NULL AND r.status='can_ho_tro' THEN r.callback_phone END AS callback_phone,r.id,r.scene_photo IS NOT NULL AS has_photo,r.area_id,r.case_kind,r.point_role,r.status,r.created_at,r.urgent,r.people_count,r.landmark,r.details,r.latitude,r.longitude,r.accepted_at,a.name AS area,coalesce(r.duty_accepted_by,u.username) AS operator,r.transferred_at,r.duty_accepted_by,r.duty_transferred_by,i.name AS incident,r.completed_at,r.duty_result,r.duty_completed_by,(r.incident_id IS NULL AND ${unconfirmed}) AS push_failed
 FROM citizen_status_reports r LEFT JOIN areas a ON a.id=r.area_id LEFT JOIN users u ON u.id=r.accepted_by
 LEFT JOIN incidents i ON i.id=r.incident_id LEFT JOIN help_jobs j ON j.report_id=r.id
 WHERE ${filters[filter]} ORDER BY ${order},r.id LIMIT $1 OFFSET $2`,
    [size, (page - 1) * size]
  );
  return { rows, ...counts, size };
}
export async function dutyQueue(req, res, json) {
  if (req.user?.access_group !== 'command') throw new HttpError(403, 'Chỉ dành cho chỉ huy.');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return json(res, 200, await list(req));
  if (req.method !== 'POST') throw new HttpError(405, 'Sai phương thức.');
  const input = action.safeParse(await readJson(req, 4096));
  if (!input.success) throw new HttpError(400, 'Kiểm tra mã tin, sự kiện hoặc kết quả xử lý.');
  const { id, incidentId, result } = input.data;
  const actor = req.user.username;
  if (incidentId) {
    await withIncidentTransaction(pool, incidentId, async (c) => {
      const {
        rows: [row],
      } = await c.query(
        `UPDATE citizen_status_reports SET incident_id=$2,transferred_at=now(),duty_transferred_by=$3
 WHERE id=$1 AND incident_id IS NULL AND completed_at IS NULL RETURNING status,accepted_at`,
        [id, incidentId, actor]
      );
      if (!row) throw new HttpError(409, 'Tin đã chuyển, đã hoàn thành hoặc không tồn tại.');
      if (!contest && row.status === 'can_ho_tro' && !row.accepted_at)
        await c.query(
          'INSERT INTO help_jobs(report_id) VALUES($1) ON CONFLICT(report_id) DO UPDATE SET due=now()',
          [id]
        );
    });
    wakeHelp();
  } else {
    await withTransaction(pool, async (c) => {
      const changed = result
        ? await c.query(
            `UPDATE citizen_status_reports SET completed_at=now(),duty_result=$2,duty_completed_by=$3
 WHERE id=$1 AND incident_id IS NULL AND accepted_at IS NOT NULL AND completed_at IS NULL`,
            [id, result, actor]
          )
        : await c.query(
            `UPDATE citizen_status_reports SET accepted_at=now(),accepted_by=$2,duty_accepted_by=$3 WHERE id=$1 AND incident_id IS NULL AND accepted_at IS NULL AND completed_at IS NULL`,
            [id, req.user.id, actor]
          );
      if (!changed.rowCount)
        throw new HttpError(409, 'Trạng thái tin đã thay đổi. Vui lòng kiểm tra lại.');
      await c.query('DELETE FROM help_jobs WHERE report_id=$1', [id]);
    });
  }
  req.auditTarget = incidentId
    ? 'Chuyển ' + id + ' vào ' + incidentId
    : (result ? 'Trực ban hoàn thành ' : 'Trực ban nhận ') + id;
  return json(res, 200, { data: true });
}
