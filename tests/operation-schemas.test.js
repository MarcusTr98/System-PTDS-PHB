import test from 'node:test';
import assert from 'node:assert/strict';
import { orderDraft, rescueDraft } from '../backend/src/operations/schemas.js';
test('Lệnh giữ giới hạn độ dài, danh sách tổ và nội dung gốc', () => {
  const row = {
    title: ' Lệnh ',
    summary: 'a'.repeat(2000),
    areaIds: Array(100).fill('01234567-1234-1234-1234-123456789012'),
  };
  assert.deepEqual(orderDraft.parse(row), row);
  for (const patch of [
    { title: ' ' },
    { title: 'x'.repeat(201) },
    { summary: row.summary + 'x' },
    { areaIds: [] },
    { areaIds: [...row.areaIds, row.areaIds[0]] },
  ])
    assert.equal(orderDraft.safeParse({ ...row, ...patch }).success, false);
});
test('Phiếu cứu hộ giữ tọa độ theo cặp, chấp nhận 0 và 1 đến 1000 người', () => {
  const row = { requestId: 'test', notes: 'Hỗ trợ', peopleCount: 1000, latitude: 0, longitude: 0 };
  assert.deepEqual(rescueDraft.parse(row), row);
  assert.ok(rescueDraft.safeParse({ ...row, latitude: null, longitude: null, peopleCount: 1 }).success);
  for (const patch of [
    { peopleCount: 0 },
    { peopleCount: 1001 },
    { peopleCount: 1.2 },
    { latitude: null },
    { longitude: 181 },
    { notes: ' ' },
    { priority: 'khac' },
  ])
    assert.equal(rescueDraft.safeParse({ ...row, ...patch }).success, false);
});
