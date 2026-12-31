import { existsSync } from 'node:fs';

// Explicit deployment and test profiles always take precedence over the local preset.
const local =
  !process.env.APP_ENV &&
  !process.env.DATABASE_URL &&
  !['production', 'test'].includes(process.env.NODE_ENV) &&
  process.env.RENDER !== 'true' &&
  existsSync('.env.contest.local');
if (local) await import('./contest.js');
else await import('./server.js');
