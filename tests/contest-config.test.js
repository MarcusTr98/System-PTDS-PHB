import test from 'node:test';
import assert from 'node:assert/strict';
import { contestDatabase } from '../backend/src/config/contest.js';
test('Tách hội thi khỏi vận hành và chặn URL đổi đích PostgreSQL', () => {
  const demo = { HB_CONTEST: '1', DATABASE_URL: 'postgresql://localhost/hoi_thi_demo' };
  assert.equal(contestDatabase(demo), 'hoi_thi_demo');
  assert.equal(contestDatabase({}), null);
  for (const DATABASE_URL of [
    'postgresql://localhost/van_hanh',
    'postgresql://outside.invalid/db_demo',
    'postgresql://localhost/db_demo?host=other',
    'postgresql://localhost/demo_test',
  ])
    assert.throws(() => contestDatabase({ ...demo, DATABASE_URL }));
  for (const opts of [
    { NODE_ENV: 'production' },
    { RENDER: 'true' },
    { APP_PUBLIC_URL: 'http://localhost' },
    { APP_PUBLIC_URL: 'https://demo.invalid/x' },
  ])
    assert.throws(() => contestDatabase({ ...demo, ...opts }));
});
