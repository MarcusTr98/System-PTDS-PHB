import { contest } from '../config/env.js';
import { HttpError, readJson } from '../shared/http-errors.js';
import { activityLog, visit } from './activity.js';
import { lookup } from './lookup.js';
import { recordExport } from './csv.js';
import { push, vapid, markRead } from './notifications.js';
export async function priority(req, path, json, res) {
  if (contest && (path === '/api/push' || path === '/api/push-confirm'))
    throw new HttpError(403, 'Đã tắt thông báo nền trong hội thi.');
  const send = (data) => json(res, 200, { data });
  if (req.method === 'GET' && path === '/api/nhat-ky') {
    return activityLog(req, res, json);
  }
  if (req.method === 'GET' && path === '/api/push') return send((await vapid()).public_key);
  if (req.method !== 'POST') throw new HttpError(405, 'Sai phương thức.');
  const b = await readJson(req, 5000);
  switch (path) {
    case '/api/push':
    case '/api/push-confirm':
      return push(req, path, b, send);
    case '/api/visit':
      return visit(req, res, b, send);
    case '/api/xuat-csv':
      return recordExport(req, b, send);
    case '/api/da-doc':
      return markRead(req, b, send);
    case '/api/tra-cuu':
      return lookup(req, b, send);
    default:
      throw new HttpError(404, 'Không tìm thấy chức năng.');
  }
}
