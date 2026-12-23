import test from 'node:test';
import assert from 'node:assert/strict';
import { IncidentConflict, lockActiveIncident, withIncidentTransaction } from '../backend/src/db/incident-transaction.js';

test('Chỉ ghi khi sự kiện còn mở', async () => {
  await assert.rejects(lockActiveIncident({ query: async () => ({ rowCount: 0 }) }, 'old'), IncidentConflict);
  await assert.rejects(lockActiveIncident({}, null), IncidentConflict);
  let sql;
  await lockActiveIncident({ query: async text => { sql = text; return { rowCount: 1 }; } }, 'current');
  assert.match(sql, /FOR SHARE/);
});
test('Giao dịch hoàn tất và luôn trả kết nối', async () => {
  const steps = [];
  const client = { query: async sql => { steps.push(sql); return { rowCount: 1 }; }, release: () => steps.push('release') };
  const result = await withIncidentTransaction({ connect: async () => client }, 'id', async () => 42);
  assert.equal(result, 42);
  assert.equal(steps[0], 'BEGIN');
  assert.deepEqual(steps.slice(-2), ['COMMIT','release']);
});
test('Giao dịch hoàn tác khi sự kiện đã đóng', async () => {
  const steps = [];
  const client = { query: async sql => { steps.push(sql); return { rowCount: 0 }; }, release: () => steps.push('release') };
  await assert.rejects(withIncidentTransaction({ connect: async () => client }, 'id', async () => assert.fail()), IncidentConflict);
  assert.deepEqual(steps.slice(-2), ['ROLLBACK','release']);
});
