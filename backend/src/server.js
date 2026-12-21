import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pool } from './database.js';
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']]
]);
const queries = new Map([
  ['/api/to-dan-pho', 'SELECT code, name FROM areas ORDER BY code'],
  ['/api/diem-so-tan', 'SELECT code, name, address, capacity FROM sites ORDER BY code']
]);
function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (req.method !== 'GET') return json(res, 405, { message: 'Phương thức chưa hỗ trợ.' });
  try {
    if (files.has(path)) {
      const [name, type] = files.get(path);
      const content = await readFile(new URL('../../frontend/' + name, import.meta.url));
      res.writeHead(200, { 'Content-Type': type });
      return res.end(content);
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
