import { saveCatalog } from './catalog-service.js';
import { z } from 'zod';
import { validate, nameOf } from '../shared/schemas.js';
const staff = z.object({
  name: nameOf(150),
  role: z.string(),
  areaId: z.string().nullish(),
  login_phone: z.string().nullish(),
});
export function staffRow(body) {
  const b = validate(staff, body, 'Nhập tên và vai trò.');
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
