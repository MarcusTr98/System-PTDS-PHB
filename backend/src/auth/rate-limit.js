import { createHash } from 'node:crypto';
import { pool } from '../db/database.js';
import { HttpError } from '../shared/http-errors.js';
import { source } from './source.js';

export async function networkLimit(req, kind, max) {
  const key = createHash('sha256')
    .update(JSON.stringify([kind, source(req)]))
    .digest();
  const {
    rows: [row],
  } = await pool.query(
    `INSERT INTO login_limits VALUES($1,1,now()+interval '1 minute')
 ON CONFLICT(bucket) DO UPDATE SET
 attempts=CASE WHEN login_limits.until_at<=now() THEN 1 ELSE least(login_limits.attempts+1,$2+1) END,
 until_at=CASE WHEN login_limits.until_at<=now() THEN now()+interval '1 minute' ELSE login_limits.until_at END
 RETURNING attempts,ceil(extract(epoch FROM until_at-now())) AS seconds`,
    [key, max]
  );
  if (row.attempts > max) {
    const error = new HttpError(429, 'Mạng đang gửi quá nhiều yêu cầu. Vui lòng thử lại sau.');
    error.retryAfter = Number(row.seconds);
    throw error;
  }
}
