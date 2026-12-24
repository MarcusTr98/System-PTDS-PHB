import { randomBytes } from 'node:crypto';
import { pool, preview } from '../db/database.js';
import { digest, environment } from './identity.js';

// Bind proof to current credentials and environment. It grants only a separate retry budget.
function proof(user, token) {
  return digest(
    JSON.stringify([
      token,
      environment,
      user.id,
      user.auth_version,
      user.password_hash,
      user.totp_secret,
    ])
  );
}
export async function trustedDevice(req, user) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)hb_device=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!token || !user) return false;
  const result = await pool.query(
    'SELECT 1 FROM trusted_devices WHERE token_hash=$1 AND account_id=$2 AND expires_at>now()',
    [proof(user, token), user.id]
  );
  return !!result.rowCount;
}
export async function rememberDevice(req, res, user) {
  const token = randomBytes(32).toString('hex');
  await pool.query('DELETE FROM trusted_devices WHERE expires_at<=now()');
  await pool.query("INSERT INTO trusted_devices VALUES($1,$2,now()+interval '30 days')", [
    proof(user, token),
    user.id,
  ]);
  const secure = preview || req.socket.encrypted || process.env.APP_PUBLIC_URL?.startsWith('https://');
  res.appendHeader(
    'Set-Cookie',
    'hb_device=' +
      token +
      '; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000' +
      (secure ? '; Secure' : '')
  );
}
