import { dutyPhone } from './shared/schemas.js';
import { retainCitizenData } from './maintenance/citizen-data.js';
import { audit } from './realtime/activity.js';
import { wakeHelp } from './realtime/notifications.js';
import { operations } from './routes/operations.js';
import { acceptRequest, setHeaders } from './middleware/http.js';
import { serveAsset, hasAsset } from './middleware/static.js';
import { directoryRouter } from './directory/router.js';
import { watchChanges } from './realtime/updates.js';
import { adminGate } from './auth/admin.js';
import { HttpError } from './shared/http-errors.js';
import { IncidentConflict } from './db/incident-transaction.js';
import { createServer } from 'node:http';
import { pool, preview, demoPin, dbUnavailable, poolStats } from './db/database.js';
function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}
const directory = directoryRouter(pool);
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  setHeaders(res, path);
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
      unit: UNIT_NAME,
      logo: UNIT_LOGO?.startsWith('https://') ? UNIT_LOGO : null,
      color: /^#[a-f0-9]{6}$/i.test(UNIT_COLOR) ? UNIT_COLOR : null,
      demoPin,
    });
  }
  audit(req, res, path);
  try {
    if (!acceptRequest(req, path, res, json)) return;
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
});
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
const schema = await pool.query(`SELECT
  bool_and(coalesce(has_table_privilege(to_regclass(name),'SELECT')
    AND has_table_privilege(to_regclass(name),'INSERT')
    AND has_table_privilege(to_regclass(name),'UPDATE')
    AND has_table_privilege(to_regclass(name),'DELETE'),false))
  AND EXISTS(SELECT FROM information_schema.columns WHERE table_schema='public' AND table_name='citizen_status_reports' AND column_name='callback_phone')
  AND EXISTS(SELECT FROM information_schema.columns WHERE table_schema='public' AND table_name='sites' AND column_name='qr_enabled')
  AND EXISTS(SELECT FROM information_schema.columns WHERE table_schema='public' AND table_name='citizen_status_reports' AND column_name='submission_hash')
  AS ready FROM unnest(ARRAY['public.trusted_devices','public.login_limits','public.login_sessions','public.help_jobs']) AS tables(name)`);
if (!schema.rows[0].ready) {
  await pool.end();
  throw Error(
    'Kiểm tra migration 042 và quyền đọc, ghi trên trusted_devices, login_limits, login_sessions, help_jobs. Dùng tài khoản quản trị riêng để chạy npm run db:migrate.'
  );
}
if (process.env.PG_LOG_STATS === '1') setInterval(() => console.info('pg', poolStats()), 30000).unref();
if (process.env.RETENTION_AUTO === '1' || (preview && process.env.RETENTION_AUTO !== '0')) {
  const cleanup = () =>
    retainCitizenData(true).catch((error) => console.error('Lỗi xóa dữ liệu hết hạn', error.code));
  cleanup();
  setInterval(cleanup, 86400000).unref();
}
wakeHelp();
server.listen(Number(process.env.PORT || 3000), preview ? '0.0.0.0' : '127.0.0.1', () => {
  console.log('Ứng dụng đang chạy tại http://localhost:' + (process.env.PORT || 3000));
});
