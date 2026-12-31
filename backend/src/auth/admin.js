import { dutyPhone } from '../shared/schemas.js';
import { authorize } from './session.js';
import { live } from './identity.js';
import { accounts } from './accounts.js';
import { credentials } from './credentials.js';
import { catalog } from './catalog.js';
import { pool } from '../db/database.js';
import { HttpError } from '../shared/http-errors.js';
import { checklistSql } from '../maintenance/checklist.js';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
let backingUp = false;
async function backup(req) {
  if (!['admin', 'truongban', 'chihuypho'].includes(req.user.username))
    throw new HttpError(403, 'Chỉ Ban chỉ huy được sao lưu.');
  if (process.env.RENDER === 'true' || process.env.HB_LOCAL_NEON === '1')
    throw new HttpError(409, 'Chạy npm run neon:backup trên máy quản trị để sao lưu Neon.');
  if (backingUp) throw new HttpError(409, 'Một bản sao đang được tạo.');
  backingUp = true;
  try {
    await promisify(execFile)(process.execPath, [
      fileURLToPath(new URL('../maintenance/backup.js', import.meta.url)),
    ]);
    req.auditTarget = 'Đã phục hồi thử và đối chiếu dữ liệu';
    return {
      message:
        'Đã sao lưu và kiểm tra phục hồi lúc ' +
        new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) +
        '.',
    };
  } catch {
    throw new HttpError(
      500,
      'Sao lưu thất bại. Kiểm tra PostgreSQL, dung lượng và quyền tạo cơ sở dữ liệu tạm.'
    );
  } finally {
    backingUp = false;
  }
}

export function adminGate(req, path, json, res) {
  return authorize(req, path, json, res, dispatch);
}
async function dispatch(context) {
  const { req, path, json, res, read, user } = context;
  if (path === '/api/admin/readiness' && read) {
    if (!['admin', 'truongban', 'chihuypho'].includes(user.username))
      throw new HttpError(403, 'Chỉ quản trị viên được rà soát.');
    const { rows } = await pool.query(checklistSql);
    if (live) {
      const missing = await pool.query(`SELECT username AS code,
        CASE WHEN password_hash IS NULL THEN 'Chỉ huy cần đổi mật khẩu' ELSE 'Chỉ huy chưa bật MFA' END AS issue
        FROM users WHERE access_group='command' AND enabled AND (password_hash IS NULL OR totp_secret IS NULL)`);
      rows.push(...missing.rows);
    }
    if (!dutyPhone.safeParse(process.env.DUTY_PHONE).success)
      rows.push({ issue: 'Chưa có số trực ban đã xác minh', code: 'DUTY_PHONE' });
    return json(res, 200, {
      rows,
      https: !!process.env.APP_PUBLIC_URL?.startsWith('https://'),
      mirror: !!process.env.BACKUP_MIRROR_DIR,
    });
  }
  if (path === '/api/admin/backup' && req.method === 'POST') return json(res, 200, await backup(req));
  if (
    ['/api/admin/users', '/api/admin/pin'].includes(path) &&
    !['admin', 'truongban', 'chihuypho'].includes(user.username)
  )
    throw new HttpError(403, 'Chỉ Ban chỉ huy được quản lý tài khoản.');
  switch (path) {
    case '/api/admin/command-profile':
    case '/api/admin/users':
      return accounts(context);
    case '/api/admin/password':
    case '/api/admin/my-pin':
    case '/api/admin/pin':
    case '/api/admin/mfa':
      return credentials(context);
    case '/api/admin/position':
    case '/api/admin/catalog':
      return catalog(context);
    default:
      return false;
  }
}
