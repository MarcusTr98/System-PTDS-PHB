import { z } from 'zod';
import { HttpError } from './http-errors.js';
export const id = z.guid();
export const latitude = z.number().min(-90).max(90);
export const longitude = z.number().min(-180).max(180);
export const cursor = z
  .string()
  .regex(/^\d{1,18}$/)
  .or(z.literal(''))
  .nullish();
export const dutyPhone = z.string().regex(/^(?:0|\+84)\d{9,10}$/);
export const nameOf = (max) => z.string().max(max).trim().min(1);
export function validate(schema, value, message = 'Kiểm tra dữ liệu gửi lên.', status = 400) {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(status, message);
  return result.data;
}
