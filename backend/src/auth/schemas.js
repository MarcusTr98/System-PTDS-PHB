import { z } from 'zod';
import { id, nameOf, latitude, longitude } from '../shared/schemas.js';
export const accountChange = z.object({ id, enabled: z.boolean() });
export const position = z.object({
  id,
  latitude,
  longitude,
  site: z.boolean(),
  cabinet: z.boolean().optional(),
});
export const profileInput = z.object({
  login: z.enum(['truongban', 'chihuypho', 'thuky']),
  name: nameOf(100),
});
export const loginInput = z.object({
  username: z.string().optional(),
  phone: z.string().optional(),
  password: z.string().optional(),
  pin: z.string().optional(),
  otp: z.string().optional(),
});
export const newPin = z.string().regex(/^\d{6}$/);
export const passwordChange = z
  .object({
    current: z.string(),
    next: z.string().min(12).max(128).regex(/\p{L}/u).regex(/[0-9]/),
    repeat: z.string(),
  })
  .refine(({ current, next, repeat }) => next === next.trim() && next !== current && next === repeat);
