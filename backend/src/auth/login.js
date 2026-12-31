import { trustedDevice, rememberDevice } from './trusted.js';
import { validate } from '../shared/schemas.js';
import { loginInput } from './schemas.js';
import { pool } from '../db/database.js';
import { readJson, HttpError } from '../shared/http-errors.js';
import { demoPin } from '../db/database.js';
import { verifyOtp } from './mfa.js';
import { networkLimit } from './rate-limit.js';
import { normalizePhone } from '../directory/catalog-validation.js';
import { randomBytes } from 'node:crypto';
import {
  matches,
  production,
  live,
  environment,
  digest,
  fingerprint,
  accountSql,
  profile,
} from './identity.js';
async function reserve(bucket) {
  const result = await pool.query(
    `INSERT INTO login_limits VALUES($1,1,now()+interval '1 minute')
    ON CONFLICT(bucket) DO UPDATE SET
    attempts=CASE WHEN login_limits.until_at<now()-interval '30 minutes' THEN 1 ELSE login_limits.attempts+1 END,
    until_at=CASE WHEN login_limits.until_at<now()-interval '30 minutes' THEN now()+interval '1 minute'
      WHEN login_limits.attempts>=5 THEN now()+make_interval(secs=>60*(1<<least(4,login_limits.attempts-5)))
      ELSE login_limits.until_at END
    WHERE login_limits.attempts<6 OR login_limits.until_at<=now()
    RETURNING attempts`,
    [bucket]
  );
  if (!result.rowCount) {
    const { rows } = await pool.query(
      'SELECT ceil(extract(epoch FROM until_at-now())) AS seconds FROM login_limits WHERE bucket=$1',
      [bucket]
    );
    const error = new HttpError(429, 'Quá nhiều lần thử cho tài khoản này. Vui lòng chờ rồi thử lại.');
    error.retryAfter = Number(rows[0]?.seconds || 60);
    throw error;
  }
}
export async function login({ req, path, res, json, now, cookie, forget }) {
  const b = validate(loginInput, await readJson(req, 1024), 'Thông tin đăng nhập không hợp lệ.', 401);
  const admin = path === '/api/admin/login';
  const phone = normalizePhone(b.phone);
  const account = admin ? 'command:' + b.username : 'staff:' + phone;

  const valid = admin ? typeof b.username === 'string' : phone;
  const user =
    valid &&
    (
      await pool.query(
        accountSql +
          (admin
            ? " AND u.access_group='command' AND u.username=$1"
            : " AND u.access_group='staff' AND s.login_phone=$1"),
        [admin ? b.username : phone]
      )
    ).rows[0];
  const trusted = await trustedDevice(req, user);
  await networkLimit(req, trusted ? 'trusted-login' : 'login', 120);
  const bucket = digest(trusted ? 'trusted:' + account : account);
  await reserve(bucket);
  // Render contest accounts can reuse their existing PIN, never local auto-activation.
  const contestPin =
    environment === 'preview' &&
    /^0000000[12](0[1-9]|[12]\d|3[0-8])$/.test(phone) &&
    user?.activation_until == null;
  const firstDemo =
    user &&
    !admin &&
    demoPin &&
    !user.password_hash &&
    !user.last_login_at &&
    user.activation_until == null &&
    b.pin === '000000';
  const initialPin = !!(firstDemo || (user && !admin && user.activation_until != null));
  if (
    !firstDemo &&
    (!user ||
      (!admin &&
        (!user.password_hash ||
          typeof b.pin !== 'string' ||
          b.pin === '000000' ||
          !(demoPin || contestPin ? /^\d{5,6}$/ : /^\d{6}$/).test(b.pin))) ||
      (initialPin && !(user.activation_until > now)) ||
      !(await matches(user, admin ? b.password : b.pin)))
  ) {
    throw new HttpError(401, 'Thông tin đăng nhập không hợp lệ.');
  }
  if (user.totp_secret) {
    if (!b.otp) {
      // A correct first factor is a challenge, not a failed OTP attempt.
      await pool.query('UPDATE login_limits SET attempts=greatest(0,attempts-1) WHERE bucket=$1', [
        bucket,
      ]);
      req.auditSaved = true;
      return json(res, 200, { requireOtp: true });
    }
    await verifyOtp(user, b.otp);
  }
  if (initialPin) {
    // Only one concurrent login can claim this activation code.
    const used = firstDemo
      ? await pool.query(
          `UPDATE users SET activation_until='-infinity'
        WHERE id=$1 AND enabled AND password_hash IS NULL AND auth_version=$2 AND activation_until IS NULL AND last_login_at IS NULL`,
          [user.id, user.auth_version]
        )
      : await pool.query(
          `UPDATE users SET activation_until='-infinity'
        WHERE id=$1 AND enabled AND password_hash=$2 AND auth_version=$3 AND activation_until>clock_timestamp()`,
          [user.id, user.password_hash, user.auth_version]
        );
    if (!used.rowCount) throw new HttpError(401, 'Mã đã dùng hoặc hết hạn.');
  }
  await pool.query('DELETE FROM login_limits WHERE bucket=$1', [bucket]);
  req.user = user;
  req.auditTarget = initialPin ? 'Đổi PIN lần đầu' : user.name || user.username;
  await pool.query('DELETE FROM login_sessions WHERE expires<=$1', [now]);
  await pool.query("DELETE FROM login_limits WHERE until_at<now()-interval '30 minutes'");
  await forget();
  const key = randomBytes(32).toString('hex');
  await pool.query('UPDATE users SET last_login_at=now() WHERE id=$1', [user.id]);
  const restricted = production && admin && (!user.password_hash || (live && !user.totp_secret));
  const age = initialPin || restricted ? 300 : 3600;
  const state = {
    device: randomBytes(16).toString('hex'),
    agent: req.headers['user-agent']?.slice(0, 180),
    started: now,
    firstDemo: !!firstDemo,
    environment,
    group: user.access_group,
    initialPin,
    version: user.auth_version,
    area: user.area_id,
    role: user.role,
    username: user.username,
    credential: fingerprint(user.password_hash),
    factor: fingerprint(user.totp_secret),
    id: user.id,
    phone: user.login_phone,
  };
  await pool.query(
    'INSERT INTO login_sessions(token_hash,account_id,state,expires,deadline) VALUES($1,$2,$3,$4,$5)',
    [digest(key), user.id, state, now + age * 1000, now + (age === 300 ? 300000 : 28800000)]
  );
  cookie(key, age);
  if (restricted) return json(res, 200, { setup: user.password_hash ? 'mfa' : 'password' });
  if (initialPin) return json(res, 200, { mustChange: true });
  if (!trusted) await rememberDevice(req, res, user);
  return json(res, 200, profile(user));
}
