import { pool } from '../db/database.js';

const days = Number(process.env.LOG_RETENTION_DAYS || 180);
if (!Number.isInteger(days) || days < 1 || days > 3650)
  throw Error('LOG_RETENTION_DAYS cần từ 1 đến 3650 ngày.');
const apply = process.argv[2] === '--apply';
try {
  const cutoff = new Date(Date.now() - days * 86400000);
  const result = await pool.query(
    apply ? 'DELETE FROM activity_log WHERE at<$1' : 'SELECT count(*) FROM activity_log WHERE at<$1',
    [cutoff]
  );
  console.log(
    apply ? 'Đã xóa' : 'Xem trước',
    apply ? result.rowCount : result.rows[0].count,
    'dòng trước',
    cutoff.toISOString()
  );
} finally {
  await pool.end();
}
