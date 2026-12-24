import { z } from 'zod';
import { pool } from '../db/database.js';
import { withIncidentTransaction } from '../db/incident-transaction.js';
import { HttpError, readJson } from '../shared/http-errors.js';
import { wakeHelp } from '../realtime/priority.js';
const action = z.object({ id: z.uuid(), incidentId: z.uuid().optional() });
export async function dutyQueue(req, res, json) {
  if (req.user?.access_group !== 'command') throw new HttpError(403, 'Chỉ dành cho chỉ huy.');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    const { rows } =
      await pool.query(`SELECT r.id,r.status,r.created_at,r.urgent,r.people_count,r.landmark,r.details,r.latitude,r.longitude,r.accepted_at,a.name AS area,u.username AS operator
 FROM citizen_status_reports r LEFT JOIN areas a ON a.id=r.area_id LEFT JOIN users u ON u.id=r.accepted_by
 WHERE r.incident_id IS NULL ORDER BY r.urgent DESC,r.created_at`);
    return json(res, 200, { rows });
  }
  if (req.method !== 'POST') throw new HttpError(405, 'Sai phương thức.');
  const input = action.safeParse(await readJson(req, 512));
  if (!input.success) throw new HttpError(400, 'Kiểm tra mã tin và sự kiện.');
  const { id, incidentId } = input.data;
  if (incidentId) {
    await withIncidentTransaction(pool, incidentId, async (client) => {
      const {
        rows: [row],
      } = await client.query(
        `UPDATE citizen_status_reports SET incident_id=$2,transferred_at=now()
 WHERE id=$1 AND incident_id IS NULL RETURNING status,accepted_at`,
        [id, incidentId]
      );
      if (!row) throw new HttpError(409, 'Tin đã chuyển hoặc không tồn tại.');
      if (row.status === 'can_ho_tro' && !row.accepted_at)
        await client.query('INSERT INTO help_jobs(report_id) VALUES($1)', [id]);
    });
    wakeHelp();
  } else {
    const result = await pool.query(
      'UPDATE citizen_status_reports SET accepted_at=now(),accepted_by=$2 WHERE id=$1 AND incident_id IS NULL AND accepted_at IS NULL',
      [id, req.user.id]
    );
    if (!result.rowCount) throw new HttpError(409, 'Tin đã có người nhận hoặc đã chuyển.');
  }
  req.auditTarget = incidentId ? 'Chuyển ' + id + ' vào ' + incidentId : 'Trực ban nhận ' + id;
  return json(res, 200, { data: true });
}
