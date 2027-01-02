import test from 'node:test';
import assert from 'node:assert/strict';
import { pointOf, distanceKm, coordinationSummary } from '../frontend/src/services/coordination.js';
import { sortPartners, recommended } from '../frontend/src/services/partners.js';
import { annex } from '../frontend/src/services/report-annex.js';
test('Khoảng cách chỉ tính khi có đủ hai tọa độ hợp lệ', () => {
  for (const v of [null, undefined, '', false, NaN, 91])
    assert.equal(pointOf({ latitude: v, longitude: 106 }), null);
  assert.equal(distanceKm(null, [1, 1]), null);
  assert.equal(distanceKm([0, 0], [0, 0]), 0);
  assert.ok(Math.abs(distanceKm([0, 0], [0, 1]) - 111.195) < 0.01);
});
test('Đúng nhóm trước, khoảng cách sau, tạm ngừng cuối', () => {
  const rows = [
    ['Y tế', 0],
    ['PCCC và CNCH', null],
    ['PCCC và CNCH', 4],
    ['PCCC và CNCH', 1],
    ['PCCC và CNCH', 0, 'Tạm ngừng'],
  ].map(([category, km, state], i) => ({ category, km, details: { state }, name: String(i) }));
  assert.deepEqual(
    sortPartners(rows, recommended('Cháy nổ')).map((r) => r.name),
    ['3', '2', '1', '0', '4']
  );
});
test('Đếm một đơn vị theo ID dù đổi tên giữa hai lượt ghi nhận', () => {
  const rows = [
    { partner_id: 'a', unit_name: 'A', result: 'Đã nhận' },
    { partner_id: 'a', unit_name: 'B' },
  ];
  assert.deepEqual(coordinationSummary(rows), { units: 1, total: 2, completed: 1, pending: 1 });
  assert.match(
    annex([], { stage: 'quick' }, rows).lines.join(' '),
    /1 đơn vị, 2 lượt ghi nhận, 1 đã ghi kết quả, 1 chờ kết quả/
  );
});
