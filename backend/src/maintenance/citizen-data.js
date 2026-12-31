import { pool } from '../db/database.js';

const days = Number(process.env.RETENTION_DAYS || 90);

if (!Number.isInteger(days) || days < 1 || days > 3650) throw Error('RETENTION_DAYS không hợp lệ.');
const rules = [
  [
    'citizen_status_reports',
    'latitude=NULL,longitude=NULL,scene_photo=NULL,point_role=NULL,verification=NULL,briefing=NULL,directive=NULL,landmark=NULL,details=NULL,callback_phone=NULL,duty_result=NULL,receipt_hash=NULL,submission_hash=NULL',
    'coalesce(latitude::text,landmark,details,callback_phone,duty_result,receipt_hash,submission_hash) IS NOT NULL',
  ],
  ['report_versions', "snapshot=snapshot-'citizens'", "snapshot ? 'citizens'"],
  [
    'sos_reports',
    "latitude=NULL,longitude=NULL,landmark=NULL,notes='Đã ẩn thông tin liên hệ'",
    "citizen_report_id IS NOT NULL AND (latitude IS NOT NULL OR landmark IS NOT NULL OR notes IS DISTINCT FROM 'Đã ẩn thông tin liên hệ')",
  ],
];
export async function retainCitizenData(apply = false) {
  const client = await pool.connect();
  try {
    await client.query(apply ? 'BEGIN' : 'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const { rows } = await client.query(
      `SELECT id FROM incidents WHERE status='da_ket_thuc'
    AND ends_at<now()-make_interval(days=>$1) ${apply ? 'FOR UPDATE' : ''}`,
      [days]
    );
    const ids = rows.map((r) => r.id);
    console.log(apply ? 'Xử lý' : 'Xem trước', rows.length, 'sự kiện đã đóng quá', days, 'ngày');
    for (const [table, set, condition] of rules) {
      const operation = apply ? `UPDATE ${table} SET ${set}` : `SELECT count(*) FROM ${table}`;
      const outside = table === 'citizen_status_reports';
      const scope = outside
        ? '(incident_id=ANY($1) OR (incident_id IS NULL AND completed_at<now()-make_interval(days=>$2)))'
        : 'incident_id=ANY($1)';
      const result = await client.query(
        `${operation} WHERE ${scope} AND (${condition})`,
        outside ? [ids, days] : [ids]
      );
      console.log(apply ? result.rowCount : result.rows[0].count, 'dòng', table);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
