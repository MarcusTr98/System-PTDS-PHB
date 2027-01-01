import { pool } from '../db/database.js';
import { readJson, HttpError } from '../shared/http-errors.js';
import { disconnectDevice } from '../realtime/updates.js';
import { login } from './login.js';
import { production, live, environment, digest, fingerprint, accountSql, profile } from './identity.js';
export const publicReads = new Set([
  '/api/public-updates',
  '/api/public-partners',
  '/api/tong-quan',
  '/api/to-dan-pho',
  '/api/diem-so-tan',
  '/api/bai-viet',
  '/api/thong-bao-cong-khai',
  '/api/ban-do/cong-khai',
  '/api/cong-dan/trang-thai',
]);
const staffReads = new Set([
  '/api/partners',
  '/api/updates',
  '/api/tinh-hinh',
  '/api/dieu-hanh/thong-bao',
  '/api/dieu-hanh/diem',
  '/api/dieu-hanh/chi-so',
  '/api/danh-muc/vai-tro',
  '/api/su-kien/hien-tai',
]);
export async function authorize(req, path, json, res, dispatch) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)hb_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
  const now = Date.now();
  const sid = token && digest(token);
  const read = req.method === 'GET';
  if (read && publicReads.has(path)) return false;
  const account =
    token &&
    (
      await pool.query(
        `SELECT ls.state AS session, current_user_data.* FROM login_sessions ls
    JOIN LATERAL (${accountSql} AND u.id=ls.account_id) AS current_user_data ON true
    WHERE ls.token_hash=$1 AND ls.expires>$2 AND ls.deadline>$2 AND ls.state->>'environment'=$3`,
        [sid, now, environment]
      )
    ).rows[0];
  const session = account?.session;
  if (account) delete account.session;
  const forget = () => pool.query('DELETE FROM login_sessions WHERE token_hash=$1', [sid]);
  const save = () =>
    pool.query('UPDATE login_sessions SET state=$2 WHERE token_hash=$1', [sid, session]);
  async function countFailure(max) {
    const row = (
      await pool.query(
        'UPDATE login_sessions SET failures=failures+1 WHERE token_hash=$1 RETURNING failures',
        [sid]
      )
    ).rows[0];
    if (!row || row.failures >= max) {
      await forget();
      throw new HttpError(429, 'Vui lòng đăng nhập lại.');
    }
  }
  res.setHeader('Cache-Control', 'no-store');
  const cookie = (value, age) =>
    res.setHeader(
      'Set-Cookie',
      'hb_admin=' +
        value +
        '; HttpOnly; SameSite=Strict; Path=/; Max-Age=' +
        age +
        (req.socket.encrypted || process.env.APP_PUBLIC_URL?.startsWith('https://') ? '; Secure' : '')
    );
  if (['/api/admin/login', '/api/admin/phone'].includes(path) && req.method === 'POST') {
    return login({ req, path, json, res, now, cookie, forget });
  }
  if (path === '/api/admin/logout' && req.method === 'POST') {
    req.user = session;
    if (session && (req.headers['transfer-encoding'] || Number(req.headers['content-length']) > 0)) {
      const body = await readJson(req);
      if (typeof body?.endpoint === 'string' && body.endpoint)
        await pool.query('DELETE FROM push_devices WHERE user_id=$1 AND endpoint=$2', [
          session.id,
          body.endpoint,
        ]);
    }
    await forget();
    cookie('', 0);
    return json(res, 200, { active: false });
  }
  const guestWrite =
    req.method === 'POST' &&
    [
      '/api/visit',
      '/api/diem-danh',
      '/api/cong-dan/trang-thai',
      '/api/nguy-co',
      '/api/push-confirm',
      '/api/tra-cuu',
    ].includes(path);
  let user = account || null;
  if (
    user &&
    (user.auth_version !== session.version ||
      user.area_id !== session.area ||
      user.role !== session.role ||
      fingerprint(user.password_hash) !== session.credential ||
      fingerprint(user.totp_secret) !== session.factor ||
      user.username !== session.username ||
      user.access_group !== session.group)
  )
    user = null;
  if (user?.access_group === 'staff' && (!user.login_phone || user.login_phone !== session.phone))
    user = null;
  if (!user && token) {
    await forget();
    cookie('', 0);
  }
  if (
    production &&
    user?.access_group === 'command' &&
    (!user.password_hash || (live && !user.totp_secret))
  ) {
    const allowed = user.password_hash ? '/api/admin/mfa' : '/api/admin/password';
    if (path !== allowed) {
      if (path === '/api/admin/session') return json(res, 200, profile(null));
      if (guestWrite) user = null;
      else throw new HttpError(403, 'Hoàn tất đổi mật khẩu và xác thực hai bước.');
    }
  }
  if (guestWrite) {
    req.user = user?.access_group === 'staff' && session.initialPin ? null : user;
    return false;
  }
  if (user?.access_group === 'staff' && session.initialPin && path !== '/api/admin/my-pin') {
    if (path === '/api/admin/session') return json(res, 200, profile(null));
    throw new HttpError(403, 'Đổi PIN ban đầu trước khi sử dụng.');
  }
  if (path === '/api/admin/session' && read && (!user || req.headers['x-hb-active'] !== '1'))
    return json(res, 200, profile(user));
  const activity = path === '/api/admin/session' && read;
  const staffOrder =
    user?.access_group === 'staff' &&
    user.area_id &&
    ((read && path === '/api/dieu-hanh/lenh') ||
      (req.method === 'POST' && /^\/api\/dieu-hanh\/lenh\/[a-f0-9-]{36}$/i.test(path)));
  if (
    !user ||
    (!activity &&
      !staffOrder &&
      user.access_group !== 'command' &&
      path !== '/api/admin/devices' &&
      !(read && staffReads.has(path)) &&
      !['/api/xuat-csv', '/api/push', '/api/da-doc', '/api/admin/my-pin', '/api/admin/mfa'].includes(
        path
      ))
  )
    throw new HttpError(403, 'Tài khoản không có quyền truy cập.');
  req.user = user;
  req.device = session.device;
  if ((!read || activity) && !session.initialPin) {
    const renewed = await pool.query(
      `UPDATE login_sessions SET expires=least(deadline,$2::bigint+3600000)
      WHERE token_hash=$1 AND expires<$2::bigint+900000 AND deadline>expires RETURNING expires`,
      [sid, now]
    );
    if (renewed.rowCount) cookie(token, Math.floor((renewed.rows[0].expires - now) / 1000));
  }
  if (path === '/api/admin/devices') {
    if (read) {
      const { rows } = await pool.query(
        `SELECT state->>'device' AS id,state->>'agent' AS agent,state->>'started' AS started,
        token_hash=$2 AS current,expires FROM login_sessions WHERE account_id=$1 AND expires>$3 AND deadline>$3
        AND state->>'environment'=$4 AND state->>'version'=$5 ORDER BY expires DESC`,
        [user.id, sid, now, environment, String(user.auth_version)]
      );
      return json(res, 200, { rows });
    }
    if (req.method !== 'POST') throw new HttpError(405, 'Sai phương thức.');
    const { device } = await readJson(req, 512);
    if (typeof device !== 'string' || !/^[0-9a-f]{32}$/.test(device))
      throw new HttpError(400, 'Thiết bị không hợp lệ.');
    const removed = await pool.query(
      `WITH revoked AS (
      DELETE FROM login_sessions WHERE account_id=$1 AND token_hash<>$2 AND state->>'device'=$3
      RETURNING state->>'push' AS endpoint
    ), detached AS (
      DELETE FROM push_devices WHERE user_id=$1 AND endpoint IN (SELECT endpoint FROM revoked)
    ) SELECT 1 FROM revoked`,
      [user.id, sid, device]
    );
    if (!removed.rowCount) throw new HttpError(404, 'Không tìm thấy phiên khác.');
    disconnectDevice(device);
    req.auditTarget = 'Thu hồi phiên từ xa';
    return json(res, 200, { ok: true });
  }
  if (activity) return json(res, 200, profile(user));
  return dispatch({ req, path, json, res, read, user, session, countFailure, cookie, save, sid });
}
