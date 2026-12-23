import test from 'node:test';
import assert from 'node:assert/strict';
import { incidentRepository } from '../backend/src/incidents/repository.js';
import {
  openIncident,
  extendIncident,
  closeIncident,
  PendingWork,
} from '../backend/src/incidents/service.js';
import { addCatalogItem } from '../backend/src/directory/catalog.js';
import { IncidentConflict } from '../backend/src/db/incident-transaction.js';

test('Kết thúc sự kiện phải giữ khóa và hoàn tác khi còn tin hoặc lệnh', async () => {
  for (const pending of [
    { reports: 2, orders: 0 },
    { reports: 0, orders: 1 },
    { reports: 0, orders: 0 },
  ]) {
    const steps = [];
    const client = {
      async query(sql, args) {
        steps.push(sql);
        if (sql.includes('FOR UPDATE')) return { rows: [{ id: 'current' }] };
        if (sql.includes('count(*)')) {
          assert.deepEqual(args, ['current']);
          return { rows: [pending] };
        }
      },
      release() {
        steps.push('release');
      },
    };
    const repo = incidentRepository({ connect: async () => client });
    const request = closeIncident(repo, { incidentId: 'current' });
    if (pending.reports || pending.orders) {
      await assert.rejects(
        request,
        (e) => e instanceof PendingWork && e.status === 409 && e.pending === pending
      );
      assert.deepEqual(steps.slice(-2), ['ROLLBACK', 'release']);
      assert.ok(!steps.some((sql) => sql.startsWith('UPDATE')));
    } else {
      await request;
      assert.deepEqual(steps.slice(-2), ['COMMIT', 'release']);
    }
    assert.deepEqual(steps.slice(0, 2), ['BEGIN', 'LOCK TABLE incidents IN SHARE ROW EXCLUSIVE MODE']);
    assert.match(steps[2], /FOR UPDATE/);
  }
});
test('Từ chối sự kiện cũ, trùng thiên tai và tên vượt giới hạn trước khi ghi', async () => {
  const repo = {
    edit: (work) => work({ active: [{ id: 'current', name: 'Mưa', type: 'Mưa + Ngập' }] }),
  };
  await assert.rejects(closeIncident(repo, { incidentId: 'past' }), IncidentConflict);
  await assert.rejects(extendIncident(repo, { incidentId: 'past', type: 'Gió' }), IncidentConflict);
  await assert.rejects(extendIncident(repo, { incidentId: 'current', type: ' ngẬp ' }), { status: 400 });
  await assert.rejects(openIncident(repo, { type: 'Mưa', name: 'x'.repeat(201) }), { status: 400 });
  await assert.rejects(openIncident(repo, { type: 'Mưa', name: 'Sự kiện' }), { status: 409 });
});
test('Danh mục giữ cặp tọa độ, ranh giới số nguyên và nội dung nhật ký CSV', async () => {
  const writes = [];
  const repo = {
    addSite: async (...args) => {
      writes.push(args);
      return 'id';
    },
  };
  const site = { name: ' Điểm A ', code: 'A-1', source: 'csv' };
  for (const values of [
    { capacity: 0 },
    { capacity: 1.1 },
    { capacity: 2147483648 },
    { latitude: 0 },
    { longitude: 0 },
    { latitude: 91, longitude: 0 },
    { latitude: 0, longitude: 181 },
    { code: 'x/' },
    { name: ' ' },
  ])
    await assert.rejects(addCatalogItem(repo, 'sites', { ...site, ...values }), { status: 400 });
  assert.equal(writes.length, 0);
  assert.equal(
    await addCatalogItem(repo, 'sites', { ...site, capacity: 2147483647, latitude: 0, longitude: 0 }),
    'Nhập CSV · Điểm sơ tán · Điểm A · id'
  );
  assert.deepEqual(writes, [
    ['Điểm A', { code: 'A-1', capacity: 2147483647, latitude: 0, longitude: 0 }],
  ]);
  await assert.rejects(addCatalogItem({ addSite: async () => null }, 'sites', site), { status: 409 });
});
