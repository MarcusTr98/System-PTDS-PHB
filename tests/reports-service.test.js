import test from 'node:test';
import assert from 'node:assert/strict';
import { assembleReport } from '../backend/src/reports/service.js';
import { readSnapshot } from '../backend/src/reports/repository.js';

test('Báo cáo phân nhóm theo địa bàn và chỉ đổi phiên bản khi dữ liệu thay đổi', () => {
  const data = {
    event: { rows: [{ id: 'event', as_of: 1 }] },
    sites: { rows: [] },
    reports: { rows: [] },
    citizens: {
      rows: [
        { area_id: 'a', area: 'A', people_count: 3, status: 'an_toan' },
        { area_id: 'a', area: 'A', people_count: 2, completed_at: 1, latitude: 0, longitude: 0 },
        { area_id: 'b', area: 'B', people_count: 1 },
      ],
    },
  };
  const report = assembleReport(data);
  assert.deepEqual(
    report.areas.map((a) => [a.name, a.waiting, a.done, a.safe, a.noLocation]),
    [
      ['B', 1, 0, 0, 1],
      ['A', 0, 2, 3, 1],
    ]
  );
  data.event.rows[0].as_of = 2;
  assert.equal(assembleReport(data).revision, report.revision);
  data.citizens.rows[2].completed_at = 2;
  assert.notEqual(assembleReport(data).revision, report.revision);
});
test('Đọc báo cáo lỗi luôn hoàn tác và trả kết nối', async () => {
  const calls = [];
  const db = {
    async query(sql) {
      calls.push(sql.split(' ')[0]);
      if (sql.includes('shelter_visits')) throw Error('read failed');
      return { rows: [] };
    },
    release() {
      calls.push('release');
    },
  };
  await assert.rejects(readSnapshot('event', { connect: async () => db }), /read failed/);
  assert.deepEqual(calls, ['BEGIN', 'SELECT', 'SELECT', 'ROLLBACK', 'release']);
});
