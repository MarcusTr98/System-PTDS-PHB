import './env.js';
import { z } from 'zod';
const environment = z
  .enum(['development', 'test', 'staging', 'production'])
  .parse(process.env.APP_ENV ?? process.env.NODE_ENV ?? 'development');
if (['production', 'staging'].includes(environment) && process.env.NODE_ENV !== 'production')
  throw Error('Staging và Production cần NODE_ENV=production');
export const runtime = {
  environment,
  cache: process.env.NODE_ENV === 'production',
  ui: z.enum(['auto', 'vue', 'legacy']).default('auto').parse(process.env.FRONTEND_MODE),
};
