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
