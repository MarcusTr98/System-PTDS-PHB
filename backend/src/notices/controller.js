import { readJson } from '../shared/http-errors.js';
import { latest } from './repository.js';
import { publish } from './service.js';
export async function handlePublicNotices(req, json, res) {
  if (req.method === 'GET') {
    const r = await latest();
    return json(res, 200, { data: r.rows });
  }
  if (req.method !== 'POST') return false;
  const body = await readJson(req, 16000);
  if (!(await publish(body))) return json(res, 400, { message: 'Nhập tiêu đề và nội dung.' });
  return json(res, 200, { message: 'Đã công bố thông báo.' });
}
