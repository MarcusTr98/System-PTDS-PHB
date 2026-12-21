import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pool } from './database.js';
import { handleRescue } from './cau-cuu.js';
import { handleOrders } from './lenh.js';
import { handleSites } from './diem-so-tan.js';
import { handleStaff } from './can-bo.js';
const files = new Map([
  ['/navigation.js', ['navigation.js', 'text/javascript; charset=utf-8']],
  ['/sw.js', ['sw.js', 'text/javascript; charset=utf-8']],
  ['/offline.js', ['offline.js', 'text/javascript; charset=utf-8']],
  ['/manifest.webmanifest', ['manifest.webmanifest', 'application/manifest+json']],
  ['/icon-192.png', ['icon-192.png', 'image/png']],
  ['/icon-512.png', ['icon-512.png', 'image/png']],
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/leaflet.js', ['../node_modules/leaflet/dist/leaflet.js', 'text/javascript; charset=utf-8']],
  ['/leaflet.css', ['../node_modules/leaflet/dist/leaflet.css', 'text/css; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/operations.js', ['operations.js', 'text/javascript; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']]
]);
const queries = new Map([
  ['/api/can-bo-minh-hoa', `SELECT s.name, r.name AS role_name
    FROM staff s JOIN staff_work_roles sr ON sr.staff_id = s.id
    JOIN work_roles r ON r.code = sr.role_code
    WHERE s.name LIKE '%minh họa%' ORDER BY s.name`],
  ['/api/to-dan-pho', 'SELECT code, name FROM areas ORDER BY code'],
  ['/api/diem-so-tan', 'SELECT code, name, address, capacity FROM sites ORDER BY code']
]);
function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    if (path.startsWith('/api/dien-tap/diem') || path.startsWith('/api/dien-tap/thong-bao')) {
      const handled = await handleSites(req, path, json, res);
      if (handled !== false) return;
    }
    if (path.startsWith('/api/dien-tap/can-bo')) {
      const handled = await handleStaff(req, path, json, res);
      if (handled !== false) return;
    }
    if (path === '/api/dien-tap/chi-so' && req.method === 'GET') {
      const r = await pool.query(`SELECT
        (SELECT count(*)::int FROM sos_reports WHERE incident_id='00000000-0000-4000-8000-000000000601' AND status <> 'da_ket_thuc') AS sos,
        (SELECT count(*)::int FROM orders WHERE incident_id='00000000-0000-4000-8000-000000000601' AND status='da_phat') AS orders,
        (SELECT COALESCE(sum(CASE WHEN direction='den' THEN count ELSE -count END),0)::int FROM shelter_visits WHERE incident_id='00000000-0000-4000-8000-000000000601') AS people,
        (SELECT count(*)::int FROM notifications WHERE incident_id='00000000-0000-4000-8000-000000000601' AND status='moi') AS notifications`);
      return json(res,200,{data:r.rows[0]});
    }
    if (path.startsWith('/api/dien-tap/lenh')) {
      const handled = await handleOrders(req, path, json, res);
      if (handled !== false) return;
    }
    if (path.startsWith('/api/dien-tap/')) {
      const handled = await handleRescue(req, path, json, res);
      if (handled !== false) return;
    }
    if (req.method !== 'GET') return json(res, 405, { message: 'Phương thức chưa hỗ trợ.' });
    if (files.has(path)) {
      const [name, type] = files.get(path);
      const content = await readFile(new URL(name.startsWith('../') ? '../../' + name.slice(3) : '../../frontend/' + name, import.meta.url));
      res.writeHead(200, { 'Content-Type': type });
      return res.end(content);
    }
    if (path === '/api/tong-quan') {
      const [counts, areas, sites, cabinets] = await Promise.all([
        pool.query(`SELECT (SELECT count(*)::int FROM areas) AS areas,
          (SELECT count(*)::int FROM sites) AS sites,
          (SELECT count(*)::int FROM cabinets) AS cabinets`),
        pool.query('SELECT id, code, name, boundary FROM areas ORDER BY code'),
        pool.query('SELECT code, name, address, capacity, latitude, longitude FROM sites ORDER BY code'),
        pool.query('SELECT code, name, latitude, longitude FROM cabinets ORDER BY code')
      ]);
      return json(res, 200, { counts: counts.rows[0], areas: areas.rows,
        sites: sites.rows, cabinets: cabinets.rows, updatedAt: new Date().toISOString() });
    }
    if (queries.has(path)) {
      const result = await pool.query(queries.get(path));
      return json(res, 200, { data: result.rows });
    }
    return json(res, 404, { message: 'Không tìm thấy trang.' });
  } catch (error) {
    console.error(error.message);
    return json(res, 503, { message: 'Chưa lấy được dữ liệu. Vui lòng kiểm tra kết nối cơ sở dữ liệu.' });
  }
});
server.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => {
  console.log('Ứng dụng đang chạy tại http://localhost:' + (process.env.PORT || 3000));
});
