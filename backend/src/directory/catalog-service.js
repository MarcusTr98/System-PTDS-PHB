import { HttpError } from '../shared/http-errors.js';
import { invalid } from './catalog-validation.js';
import { catalogs, writeCatalog } from './catalog-repository.js';
export async function saveCatalog(req, body) {
  const { table } = body;
  if (typeof table !== 'string' || !Object.hasOwn(catalogs, table)) invalid();
  const rows = req.method === 'POST' ? body.rows : [body];
  if (
    req.user.username !== 'admin' &&
    ((req.method === 'DELETE' &&
      !(
        ['truongban', 'chihuypho'].includes(req.user.username) &&
        ['areas', 'sites', 'cabinets', 'map_features'].includes(table)
      )) ||
      body.source === 'csv' ||
      rows?.length > 1 ||
      table === 'staff')
  )
    throw new HttpError(403, 'Chỉ quản trị viên được quản lý cán bộ, xóa hoặc nhập hàng loạt.');
  const category = {
    staff: 'Cán bộ',
    areas: 'Tổ dân phố',
    sites: 'Điểm sơ tán',
    teams: 'Đội hỗ trợ',
    cabinets: 'Tủ cứu hộ',
    map_features: 'Bản đồ',
    public_notices: 'Thông báo',
  }[table];
  req.auditTarget = (body.source === 'csv' ? 'Nhập CSV · ' : '') + category;
  if (!Array.isArray(rows) || !rows.length || rows.length > 1000) invalid();
  return writeCatalog(req, table, rows, body);
}
