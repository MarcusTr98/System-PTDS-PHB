import { validate } from '../shared/schemas.js';
import { pool } from '../db/database.js';
import { HttpError } from '../shared/http-errors.js';
import { z } from 'zod';
import { limit } from './request.js';
import { logQuery } from '../operations/schemas.js';
import { randomBytes } from 'node:crypto';
function guestName(req) {
  const id = req.headers.cookie?.match(/(?:^|;\s*)hb_visit=([a-f0-9]{12})(?:;|$)/)?.[1];
  return id ? 'Khách #' + id : 'Khách';
}
export function audit(req, res, path) {
  if (
    !path.startsWith('/api/') ||
    req.method === 'GET' ||
    ['/api/visit', '/api/da-doc', '/api/push', '/api/push-confirm'].includes(path)
  )
    return;
  res.once('finish', () => {
    if (req.auditSaved) return;
    const actor =
      req.user?.access_group === 'staff' ? req.user.name : req.user?.username || guestName(req);
    pool
      .query('INSERT INTO activity_log(actor,method,route,status,target) VALUES($1,$2,$3,$4,$5)', [
        actor,
        req.method,
        path.slice(0, 180),
        res.statusCode,
        req.auditTarget || null,
      ])
      .catch(() => console.error('Không ghi được nhật ký thao tác.'));
  });
}
export async function activityLog(req, res, json) {
  const q = new URL(req.url, 'http://localhost').searchParams;
  const before = q.get('before'),
    term = (q.get('q') || '').trim(),
    kind = q.get('kind') || '';
  validate(logQuery, { before, term, kind }, 'Kiểm tra bộ lọc nhật ký.');
  const result = await pool.query(
    `WITH entries AS (
      SELECT *,CASE
        WHEN route='/api/visit' THEN 'visit'
        WHEN route IN ('/api/admin/login','/api/admin/phone','/api/admin/logout') THEN 'login'
        WHEN route='/api/xuat-csv' THEN 'export'
        WHEN target LIKE 'Nhập CSV%' THEN 'import'
        WHEN method='DELETE' THEN 'delete'
        WHEN route LIKE '/api/dieu-hanh/lenh/%' OR route LIKE '/api/dieu-hanh/cau-cuu/%' THEN 'update'
        WHEN route='/api/dieu-hanh/phieu-tu-tin' THEN 'create'
        WHEN method IN ('PATCH','PUT') OR route IN ('/api/admin/pin','/api/admin/my-pin','/api/nhan-tin','/api/duyet') THEN 'update'
        WHEN route IN ('/api/admin/catalog','/api/dieu-hanh/can-bo','/api/dieu-hanh/lenh','/api/dieu-hanh/cau-cuu','/api/cong-dan/trang-thai','/api/thong-bao-cong-khai','/api/nguy-co','/api/danh-muc/diem','/api/danh-muc/doi') THEN 'create'
        ELSE 'other' END AS kind FROM activity_log
        WHERE route NOT IN ('/api/push','/api/da-doc') AND ($1::bigint IS NULL OR id<$1))
      SELECT * FROM entries WHERE strpos(lower(concat_ws(' ',actor,method,route,target,status)),lower($2))>0
      AND ($3='' OR ($3='error' AND status>=400) OR ($3='business' AND kind<>'visit') OR kind=$3 OR ($3='csv' AND kind IN ('import','export')))
      ORDER BY id DESC LIMIT 51`,
    [before || null, term, kind]
  );
  return json(res, 200, { data: result.rows.slice(0, 50), more: result.rowCount > 50 });
}
export async function visit(req, res, b, send) {
  limit(req, 'visit', 180);
  const names = {
    public: 'Cổng thông tin',
    login: 'Đăng nhập',
    map: 'Bản đồ',
    overview: 'Tổng quan',
    rescue: 'Cầu cứu',
    orders: 'Lệnh điều hành',
    areas: 'Tổ dân phố',
    sites: 'Điểm sơ tán',
    cabinets: 'Tủ cứu hộ tại cầu',
    partners: 'Cơ quan, đơn vị và cơ sở',
    articles: 'Tin bài',
    warnings: 'Thông báo',
    emergency: 'Cảnh báo khẩn cấp',
    reports: 'Báo cáo',
    staff: 'Cán bộ',
    workspaces: 'Hồ sơ cá nhân',
    system: 'Quản trị hệ thống',
  };
  validate(z.object({ page: z.enum(Object.keys(names)) }), b, 'Trang không hợp lệ.');
  if (!req.user && !['public', 'login', 'map'].includes(b.page))
    throw new HttpError(400, 'Trang không hợp lệ.');
  let actor = req.user?.access_group === 'staff' ? req.user.name : req.user?.username || guestName(req);
  if (actor === 'Khách') {
    const id = randomBytes(6).toString('hex');
    res.appendHeader(
      'Set-Cookie',
      'hb_visit=' +
        id +
        '; Path=/; SameSite=Strict; HttpOnly' +
        (req.socket.encrypted || process.env.APP_PUBLIC_URL?.startsWith('https://') ? '; Secure' : '')
    );
    actor += ' #' + id;
  }
  await pool.query(
    "INSERT INTO activity_log(actor,method,route,status,target) VALUES($1,'VIEW','/api/visit',200,$2)",
    [actor, names[b.page]]
  );
  return send(true);
}
