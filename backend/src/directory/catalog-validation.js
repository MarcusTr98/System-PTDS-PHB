import { z } from 'zod';
import { id, nameOf } from '../shared/schemas.js';
import { validGeometry } from '../shared/geometry.js';
export const catalogRecord = z.object({ id, name: nameOf(150) });
export const featureFields = z.object({
  symbol: z.enum(['pin', 'person', 'flag', 'flood', 'slide', 'tree']),
  published: z.boolean(),
  geometry: z.unknown().refine(validGeometry),
});
export const staffFields = z.object({ active: z.boolean(), role: z.string() });
export const catalogCode = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/);
import { HttpError } from '../shared/http-errors.js';
function invalid() {
  throw new HttpError(400, 'Kiểm tra tên, tọa độ và các khoảng sức chứa.');
}
const validText = (value, max) => typeof value === 'string' && value.length <= max;
function normalizePhone(value) {
  const phone = typeof value === 'string' ? value.replace(/[ .-]/g, '').replace(/^\+84/, '0') : '';
  return /^0\d{9}$/.test(phone) ? phone : null;
}
export { invalid, validText, normalizePhone };
