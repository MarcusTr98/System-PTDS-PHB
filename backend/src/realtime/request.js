import { source } from '../auth/source.js';
import { createHash } from 'node:crypto';
import { HttpError } from '../shared/http-errors.js';
export const hashCode = (code) => createHash('sha256').update(code).digest('hex');
const limits = new Map();
export function limit(req, kind, max) {
  const now = Date.now();
  for (const [key, v] of limits) if (v.until < now) limits.delete(key);
  const key = kind + source(req);
  if (!limits.has(key)) limits.set(key, { until: now + 60000, n: 0 });
  if (++limits.get(key).n > max) throw new HttpError(429, 'Quá nhiều lần gửi. Vui lòng chờ một phút.');
}
