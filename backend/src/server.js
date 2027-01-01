import { contest, contestName } from './config/env.js';
import { dutyPhone } from './shared/schemas.js';
import { retainCitizenData } from './maintenance/citizen-data.js';
import { audit } from './realtime/activity.js';
import { wakeHelp } from './realtime/notifications.js';
import { operations } from './routes/operations.js';
import { acceptRequest, setHeaders } from './middleware/http.js';
import { serveAsset, hasAsset } from './middleware/static.js';
import { directoryRouter } from './directory/router.js';
import { watchChanges } from './realtime/updates.js';
import { publicReads } from './auth/session.js';
import { adminGate } from './auth/admin.js';
import { HttpError } from './shared/http-errors.js';
import { IncidentConflict } from './db/incident-transaction.js';
import { createServer } from 'node:http';
import { createServer as createHttps } from 'node:https';
import { pool, preview, demoPin, dbUnavailable, poolStats } from './db/database.js';
function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}
const localNeon = process.env.HB_LOCAL_NEON === '1' && process.env.RENDER !== 'true';
const readOnly = process.env.HB_READ_ONLY === '1';
if (readOnly && (await pool.query('SHOW transaction_read_only')).rows[0].transaction_read_only !== 'on')
  throw Error('Kết nối chưa ở chế độ chỉ đọc.');
if (contest) {
  const { rows } = await pool.query('SELECT current_database() AS name');
  if (rows[0].name !== contestName) throw Error('Sai cơ sở dữ liệu hội thi.');
}
const directory = directoryRouter(pool);
const wifi =
  contest && process.env.HB_WIFI === '1' ? (await import('./contest-wifi.js')).wifiOptions() : null;
const guestPosts = new Set(['/api/cong-dan/trang-thai', '/api/nguy-co', '/api/tra-cuu', '/api/visit']);
async function handle(req, res) {
  const path = new URL(req.url, 'http://localhost').pathname;
  setHeaders(res, path);
  if (wifi && req.socket.encrypted) {
    if (
      'https://' + req.headers.host !== wifi.origin ||
      (req.headers.origin && req.headers.origin !== wifi.origin)
    )
      return json(res, 403, { message: 'Sai địa chỉ hội thi.' });
    delete req.headers.cookie;
    if (req.method === 'GET' && path === '/api/admin/session')
      return json(res, 200, { group: 'public' });
    const allowed =
      req.method === 'GET'
        ? publicReads.has(path) || path === '/api/branding' || hasAsset(path)
        : req.method === 'POST' && guestPosts.has(path);
    if (!allowed) return json(res, 403, { message: 'Cổng Wi-Fi chỉ dành cho người dân báo tin.' });
  }
  if (localNeon && req.headers.host !== 'localhost:3003')
    return json(res, 403, { message: 'Chỉ truy cập từ localhost:3003.' });
  if (readOnly) {
    if (req.method !== 'GET') return json(res, 403, { message: 'Bản xem trước Neon chỉ cho phép đọc.' });
    if (path === '/api/admin/session') return json(res, 200, { group: 'public' });
    if (path.startsWith('/api/') && path !== '/api/branding' && !publicReads.has(path))
      return json(res, 403, { message: 'Chỉ xem thông tin công khai.' });
  }
  if (path === '/livez' && req.method === 'GET') return json(res, 200, { ok: true });
  if (path === '/healthz' && req.method === 'GET') {
    if (preview && /^[a-f0-9]{40}$/.test(process.env.RENDER_GIT_COMMIT || ''))
      res.setHeader('X-Revision', process.env.RENDER_GIT_COMMIT);
    res.setHeader('Cache-Control', 'no-store');
    try {
      await pool.query({ text: 'SELECT 1', query_timeout: 3000 });
      return json(res, 200, { ok: true });
    } catch {
      return json(res, 503, { ok: false });
    }
  }
  if (preview) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    if (path === '/demo') {
      res.writeHead(303, { Location: '/' });
      return res.end();
    }
  }
  if (path === '/api/branding' && req.method === 'GET') {
    const { UNIT_NAME, UNIT_LOGO, UNIT_COLOR } = process.env;
    return json(res, 200, {
      qrOrigin:
        wifi?.origin ??
        (!preview && process.env.NODE_ENV === 'production' ? process.env.APP_PUBLIC_URL : undefined),
      readOnly,
      contest,
      unit: UNIT_NAME,
      logo: UNIT_LOGO?.startsWith('https://') ? UNIT_LOGO : null,
      color: /^#[a-f0-9]{6}$/i.test(UNIT_COLOR) ? UNIT_COLOR : null,
      demoPin,
      contestPin: !!preview,
    });
  }
  audit(req, res, path);
  try {
    if (!acceptRequest(req, path, res, json, req.socket.encrypted ? wifi?.origin : undefined)) return;
    if (req.method !== 'GET') watchChanges(req, res, path);
    if (path.startsWith('/api/') && (await adminGate(req, path, json, res)) !== false) return;
    if (req.method === 'GET' && watchChanges(req, res, path)) return;
    if (path.startsWith('/api/') && (await operations(req, path, res, json)) !== false) return;
    if (req.method !== 'GET') return json(res, 405, { message: 'Phương thức chưa hỗ trợ.' });
    if (hasAsset(path)) return await serveAsset(req, res, path, preview);
    if (await directory(path, res, json)) return;
    return json(res, 404, { message: 'Không tìm thấy trang.' });
  } catch (error) {
    if (error.status === 429) res.setHeader('Retry-After', Math.max(1, error.retryAfter || 60));
    if (error instanceof HttpError || error instanceof IncidentConflict)
      return json(res, error.status, { message: error.message });
    if (dbUnavailable(error))
      return json(res, 503, { message: 'Dịch vụ dữ liệu tạm thời chưa sẵn sàng.' });
    console.error(error.message);
    return json(res, 500, { message: 'Chưa xử lý được yêu cầu. Vui lòng thử lại.' });
  }
}
const server = createServer(handle);
if (process.env.NODE_ENV === 'production') {
  const { rows } = await pool.query(`SELECT current_database() ~* '_(demo|test)$'
    OR EXISTS(SELECT FROM staff WHERE demo_key IS NOT NULL)
    OR EXISTS(SELECT FROM sites WHERE code LIKE 'DEMO-%')
    OR EXISTS(SELECT FROM map_features WHERE marker_origin <> 'catalog') AS demo`);
  if (preview && !rows[0].demo) throw Error('Bản thử chỉ dùng dữ liệu diễn tập.');
  if (!preview) {
    const origin = process.env.APP_PUBLIC_URL;
    if (!origin?.startsWith('https://') || !URL.canParse(origin) || new URL(origin).origin !== origin)
      throw Error('APP_PUBLIC_URL phải là origin HTTPS của đơn vị, không kèm đường dẫn.');
    if (!dutyPhone.safeParse(process.env.DUTY_PHONE).success || process.env.DUTY_PHONE_VERIFIED !== '1')
      throw Error('Xác minh DUTY_PHONE của đơn vị rồi đặt DUTY_PHONE_VERIFIED=1.');
    if (!/^[0-8]$/.test(process.env.TRUST_PROXY_HOPS ?? ''))
      throw Error('Đặt TRUST_PROXY_HOPS theo số proxy tin cậy, 0 nếu kết nối trực tiếp.');
  }
  if (!preview && rows[0].demo) throw Error('Không dùng cơ sở dữ liệu diễn tập cho vận hành.');
}
// The runtime role must never need DDL privileges.
const schema = await pool.query(`
  WITH required_tables AS (
    SELECT name, to_regclass('public.' || name) AS oid
    FROM unnest(ARRAY['trusted_devices','login_limits','login_sessions','help_jobs']) AS t(name)
  ), required_columns(table_name,column_name) AS (
    VALUES ('citizen_status_reports','callback_phone'), ('sites','qr_enabled'),
           ('citizen_status_reports','submission_hash'), ('citizen_status_reports','case_kind'), ('orders','source_report_id'), ('order_recipients','progress'), ('citizen_status_reports','scene_photo')
  )
  SELECT 'Thiếu bảng ' || name AS issue FROM required_tables WHERE oid IS NULL
  UNION ALL
  SELECT 'Thiếu quyền ' || op || ' trên ' || name
  FROM required_tables CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE']) AS p(op)
  WHERE oid IS NOT NULL AND NOT has_table_privilege(oid, op)
  UNION ALL
  SELECT 'Không thấy cột ' || r.table_name || '.' || r.column_name ||
    CASE WHEN r.column_name='callback_phone' THEN ' (migration 042)' ELSE '' END
  FROM required_columns r WHERE NOT EXISTS (
    SELECT FROM information_schema.columns c WHERE c.table_schema='public'
      AND c.table_name=r.table_name AND c.column_name=r.column_name
  )`);
if (schema.rowCount) {
  await pool.end();
  throw Error(
    schema.rows.map(({ issue }) => issue).join('. ') +
      '. Kiểm tra quyền ứng dụng. Nếu thiếu migration, dùng tài khoản quản trị riêng chạy npm run db:migrate.'
  );
}
if (process.env.PG_LOG_STATS === '1') setInterval(() => console.info('pg', poolStats()), 30000).unref();
if (
  !readOnly &&
  (process.env.RETENTION_AUTO === '1' || (preview && process.env.RETENTION_AUTO !== '0'))
) {
  const cleanup = () =>
    retainCitizenData(true).catch((error) => console.error('Lỗi xóa dữ liệu hết hạn', error.code));
  cleanup();
  setInterval(cleanup, 86400000).unref();
}
if (!readOnly && !localNeon) wakeHelp();
server.listen(Number(process.env.PORT || 3001), preview && !localNeon ? '0.0.0.0' : '127.0.0.1', () => {
  if (wifi)
    createHttps(wifi.tls, handle).listen(3443, wifi.ip, () => console.log('Wi-Fi báo tin', wifi.origin));
  console.log('Ứng dụng đang chạy tại http://localhost:' + (process.env.PORT || 3001));
});
