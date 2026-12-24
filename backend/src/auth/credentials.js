import { validate } from '../shared/schemas.js';
import { passwordChange, newPin } from './schemas.js';
import { pool } from '../db/database.js';
import { readJson, HttpError } from '../shared/http-errors.js';
import { randomInt, randomBytes } from 'node:crypto';
import { live, matches, derive, revoke, fingerprint } from './identity.js';
import { manageOtp } from './mfa.js';
export async function credentials({
  req,
  path,
  json,
  res,
  user,
  session,
  countFailure,
  cookie,
  save,
  sid,
}) {
  if (path === '/api/admin/mfa' && req.method === 'POST') {
    const body = await readJson(req, 1024);
    if (live && user.access_group === 'command' && body.action === 'disable')
      throw new HttpError(403, 'Chỉ huy phải bật MFA.');
    await countFailure(7);
    if (!(await matches(user, body.current))) throw new HttpError(401, 'Mật khẩu hoặc PIN chưa đúng.');
    const result = await manageOtp(user, session, body);
    if (result.secret) await save();
    if ('enabled' in result) {
      await revoke(user.id);
      cookie('', 0);
    }
    return json(res, 200, result);
  }
  if (['/api/admin/pin', '/api/admin/my-pin'].includes(path) && req.method === 'POST') {
    const self = path.endsWith('my-pin');
    const { id, current, pin: requested } = await readJson(req, 1024);
    if (!self && requested !== undefined)
      throw new HttpError(400, 'Hệ thống tự tạo mã kích hoạt riêng.');
    const pin = self ? requested : String(randomInt(100000, 1000000));
    if (
      self &&
      (user.access_group !== 'staff' ||
        (!(session.initialPin && session.firstDemo && current === '000000') &&
          !(await matches(user, current))))
    ) {
      await countFailure(5);
      throw new HttpError(400, 'PIN hiện tại chưa đúng.');
    }
    if (!newPin.safeParse(pin).success || pin === current)
      throw new HttpError(400, 'Nhập PIN mới gồm 6 chữ số.');
    const target = self ? user.id : id;
    const prior = self
      ? user
      : (
          await pool.query(
            `SELECT u.password_hash,u.auth_version FROM users u JOIN staff s ON s.id=u.staff_id
      WHERE u.id::text=$1 AND u.access_group='staff' AND u.enabled AND s.active AND s.login_phone IS NOT NULL`,
            [target]
          )
        ).rows[0];
    if (!prior)
      throw new HttpError(400, 'Chọn cán bộ đang công tác có số điện thoại và tài khoản đang mở.');
    if (pin === '000000' || (prior.password_hash && (await matches(prior, pin))))
      throw new HttpError(400, 'PIN mới không được là 000000 hoặc trùng PIN cũ.');
    const salt = randomBytes(16).toString('hex');
    const hash = salt + ':' + (await derive(pin, salt, 64)).toString('hex');
    const updated = await pool.query(
      `WITH changed AS (
      UPDATE users SET password_hash=$2,auth_version=auth_version+1,
        activation_until=CASE WHEN $4::boolean THEN NULL ELSE now()+interval '15 minutes' END
      WHERE id::text=$1 AND enabled AND access_group='staff' AND auth_version=$3 RETURNING id,activation_until
    ), removed AS (DELETE FROM push_devices WHERE user_id IN (SELECT id FROM changed))
    SELECT * FROM changed`,
      [target, hash, prior.auth_version, self]
    );
    if (!updated.rowCount) throw new HttpError(400, 'Chọn tài khoản cán bộ tổ.');
    req.auditTarget = (self ? 'Đổi PIN cá nhân' : 'Cấp mã kích hoạt') + ' · ' + target;
    await revoke(target);
    if (!self)
      return json(res, 200, { activationCode: pin, expiresAt: updated.rows[0].activation_until });
    cookie('', 0);
    return json(res, 200, { message: 'Đã cập nhật PIN. Cán bộ cần đăng nhập lại.' });
  }
  if (path === '/api/admin/password' && req.method === 'PATCH') {
    const { current, next } = validate(
      passwordChange,
      await readJson(req, 4096),
      'Mật khẩu phải khớp, khác mật khẩu cũ, có chữ và số, dài 12–128 ký tự, không có khoảng trắng đầu cuối.'
    );
    if (!(await matches(user, current))) {
      await countFailure(5);
      throw new HttpError(400, 'Mật khẩu hiện tại chưa đúng.');
    }
    const salt = randomBytes(16).toString('hex');
    const hash = salt + ':' + (await derive(next, salt, 64)).toString('hex');
    const changed = await pool.query(
      "UPDATE users SET password_hash=$2 WHERE id=$1 AND access_group='command' AND password_hash IS NOT DISTINCT FROM $3",
      [user.id, hash, user.password_hash]
    );
    if (!changed.rowCount) throw new HttpError(409, 'Phiên đã thay đổi. Hãy đăng nhập lại.');
    await pool.query('DELETE FROM login_sessions WHERE account_id=$1 AND token_hash<>$2', [
      user.id,
      sid,
    ]);
    session.credential = fingerprint(hash);
    await save();
    return json(res, 200, { message: 'Đã đổi mật khẩu và đăng xuất các phiên khác.' });
  }
  return false;
}
