import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import { TOTP, Secret } from 'otpauth';
import QRCode from 'qrcode';
import { HttpError } from '../shared/http-errors.js';
import { pool } from '../db/database.js';

function key() {
  if (!/^[a-f0-9]{64}$/i.test(process.env.MFA_KEY || ''))
    throw new HttpError(503, 'Cần cấu hình khóa xác thực hai bước.');
  return Buffer.from(process.env.MFA_KEY, 'hex');
}
function encrypt(id, secret) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  cipher.setAAD(Buffer.from(id));
  return Buffer.concat([iv, cipher.update(secret), cipher.final(), cipher.getAuthTag()]).toString(
    'base64'
  );
}
function decrypt(id, encoded) {
  const bytes = Buffer.from(encoded, 'base64');
  const cipher = createDecipheriv('aes-256-gcm', key(), bytes.subarray(0, 12));
  cipher.setAAD(Buffer.from(id));
  cipher.setAuthTag(bytes.subarray(-16));
  return Buffer.concat([cipher.update(bytes.subarray(12, -16)), cipher.final()]).toString();
}
function authenticator(user, secret) {
  return new TOTP({
    issuer: 'PTDS Hong Bang',
    label: user.login_phone || user.username,
    secret,
    period: 30,
    digits: 6,
  });
}
function step(user, secret, token) {
  const timestamp = Date.now();
  const delta =
    typeof token === 'string' && /^\d{6}$/.test(token)
      ? authenticator(user, secret).validate({ token, window: 1, timestamp })
      : null;
  if (delta === null) throw new HttpError(401, 'Mã xác thực không đúng hoặc đã hết hạn.');
  return Math.floor(timestamp / 30000) + delta;
}
export async function verifyOtp(user, token) {
  const counter = step(user, decrypt(user.id, user.totp_secret), token);
  const result = await pool.query(
    `UPDATE users SET totp_step=$2 WHERE id=$1 AND totp_secret=$3
    AND (totp_step IS NULL OR totp_step<$2)`,
    [user.id, counter, user.totp_secret]
  );
  if (!result.rowCount) throw new HttpError(401, 'Hãy chờ mã xác thực tiếp theo.');
}
export async function manageOtp(user, session, body) {
  if (body.action === 'start' && !user.totp_secret) {
    key();
    const secret = new Secret({ size: 20 }).base32;
    session.setup = { secret: encrypt(user.id, secret), expires: Date.now() + 300000 };
    return {
      secret,
      qr: await QRCode.toDataURL(authenticator(user, secret).toString(), { margin: 2, width: 240 }),
    };
  }
  if (body.action === 'confirm' && !user.totp_secret && session.setup?.expires > Date.now()) {
    const secret = decrypt(user.id, session.setup.secret);
    const counter = step(user, secret, body.code);
    const saved = await pool.query(
      'UPDATE users SET totp_secret=$2,totp_step=$3 WHERE id=$1 AND totp_secret IS NULL AND password_hash IS NOT DISTINCT FROM $4',
      [user.id, encrypt(user.id, secret), counter, user.password_hash]
    );
    if (saved.rowCount) return { enabled: true };
  }
  if (body.action === 'disable' && user.totp_secret) {
    await verifyOtp(user, body.code);
    const saved = await pool.query(
      'UPDATE users SET totp_secret=NULL,totp_step=NULL WHERE id=$1 AND totp_secret=$2 AND password_hash IS NOT DISTINCT FROM $3',
      [user.id, user.totp_secret, user.password_hash]
    );
    if (saved.rowCount) return { enabled: false };
  }
  throw new HttpError(409, 'Cấu hình đã thay đổi hoặc hết hạn. Vui lòng bắt đầu lại.');
}
