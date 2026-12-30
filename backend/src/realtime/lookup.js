import { validate } from '../shared/schemas.js';
import { pool } from '../db/database.js';
import { HttpError } from '../shared/http-errors.js';
import { z } from 'zod';
import { limit, hashCode } from './request.js';
import { withTransaction, withIncidentTransaction } from '../db/incident-transaction.js';
import { wakeHelp } from './notifications.js';
const receipt = z.object({ code: z.guid() });
const change = receipt.extend({
  status: z.enum(['an_toan', 'can_ho_tro']),
  unknownLocation: z.boolean().optional(),
  count: z.number().int().min(1).max(1000),
});
export async function lookup(req, b, send) {
  limit(req, 'lookup', 30);
  validate(receipt, b, 'Kiểm tra mã tra cứu.');
  const row = (
    await pool.query(
      `SELECT (r.latitude IS NULL AND nullif(trim(r.landmark),'') IS NULL AND r.callback_phone IS NULL) AS needs_location,r.id,r.incident_id,r.status,r.people_count,r.created_at,r.updated_at,r.accepted_at,r.completed_at,
    coalesce(i.name,'Hàng chờ trực ban') AS name,(i.status='dang_dien_ra' OR r.incident_id IS NULL) AS active FROM citizen_status_reports r LEFT JOIN incidents i ON i.id=r.incident_id
    WHERE receipt_hash=$1`,
      [hashCode(b.code)]
    )
  ).rows[0];
  if (!row) throw new HttpError(404, 'Không tìm thấy mã tra cứu.');
  req.auditTarget = row.id;
  if ('status' in b) {
    validate(change, b, 'Kiểm tra số người và tình trạng.');
    if (b.status === 'can_ho_tro' && row.needs_location && !b.unknownLocation)
      throw new HttpError(
        400,
        'Tin thiếu vị trí và số gọi lại. Xác nhận báo nguy khi chưa xác định được vị trí.'
      );
    const update = async (c) => {
      const result = await c.query(
        `UPDATE citizen_status_reports
      SET status=$2,urgent=urgent AND $2='can_ho_tro',people_count=$3,updated_at=now() WHERE id=$1 AND incident_id IS NOT DISTINCT FROM $4 AND completed_at IS NULL AND accepted_at IS NULL
      AND (status<>$2 OR people_count<>$3) RETURNING status,people_count,updated_at`,
        [row.id, b.status, b.count, row.incident_id]
      );
      if (result.rowCount) {
        await c.query('DELETE FROM help_jobs WHERE report_id=$1', [row.id]);
        if (b.status === 'can_ho_tro') {
          await c.query('DELETE FROM report_reads WHERE report_id=$1', [row.id]);
          await c.query('INSERT INTO help_jobs(report_id) VALUES($1)', [row.id]);
        }
      }
      return result;
    };
    const changed = row.incident_id
      ? await withIncidentTransaction(pool, row.incident_id, update)
      : await withTransaction(pool, update);
    if (!changed.rowCount)
      throw new HttpError(409, 'Tin đã tiếp nhận hoặc nội dung không đổi. Tra cứu lại.');
    Object.assign(row, changed.rows[0]);
    if (row.status === 'can_ho_tro') wakeHelp();
  }
  const { id, incident_id, ...result } = row;
  return send(result);
}
