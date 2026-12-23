import { pool } from '../db/database.js';
export async function handlePublicNotices(req, json, res) {
  if (req.method === 'GET') {
    const r = await pool.query('SELECT id,title,body,published_at FROM public_notices ORDER BY published_at DESC LIMIT 50');
    return json(res, 200, { data: r.rows });
  }
  if (req.method !== 'POST') return false;
  let raw = '';
  for await (const chunk of req) {
    raw += chunk.toString();
    if (raw.length > 8000) return json(res, 400, { message: 'Nội dung quá dài.' });
  }
  let body;
  try { body = JSON.parse(raw); } catch { return json(res, 400, { message: 'Dữ liệu chưa đúng.' }); }
  if (typeof body?.title !== 'string' || !body.title.trim() || body.title.length > 200 ||
      typeof body.body !== 'string' || !body.body.trim() || body.body.length > 3000)
    return json(res, 400, { message: 'Nhập tiêu đề và nội dung.' });
  await pool.query('INSERT INTO public_notices(title,body) VALUES ($1,$2)', [body.title.trim(),body.body.trim()]);
  return json(res, 200, { message: 'Đã công bố thông báo.' });
}
