import { saveCatalog } from './catalog-service.js';
import { HttpError } from '../shared/http-errors.js';
export function staffRow(b) {
  if (
    typeof b.name !== 'string' ||
    !b.name.trim() ||
    b.name.length > 150 ||
    typeof b.role !== 'string' ||
    (b.areaId && typeof b.areaId !== 'string')
  )
    throw new HttpError(400, 'Nhập tên và vai trò.');
  return {
    name: b.name,
    role: b.role,
    area: b.areaId || '',
    active: true,
    login_phone: b.login_phone || '',
  };
}
export function createStaff(req, body) {
  return saveCatalog(req, { table: 'staff', rows: [staffRow(body)] });
}
