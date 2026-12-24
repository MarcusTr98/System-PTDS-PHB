import test from 'node:test';
import assert from 'node:assert/strict';
import { ViewData } from '../frontend/src/services/view-data.js';
const rows = [
  { status: 'moi_nhan', area_id: 'a', received_at: '2026-12-20T18:00:00Z' },
  { status: 'da_ket_thuc', area_id: 'b', received_at: '2026-12-20T08:00:00Z' },
  { status: 'moi_nhan', area_id: 'a', received_at: 'invalid' }
];
test('Lọc theo trạng thái và địa bàn', () => {
  assert.equal(ViewData.filterReports(rows, { status: 'moi_nhan', area: 'a' }).length, 2);
  assert.equal(ViewData.filterReports(rows, { status: 'moi_nhan', area: 'b' }).length, 0);
});
test('Lọc ngày theo giờ Việt Nam và bỏ qua ngày không hợp lệ', () => {
  assert.deepEqual(ViewData.filterReports(rows, { date: '2026-12-21' }), [rows[0]]);
  assert.equal(ViewData.filterReports(rows, {}).length, 3);
});
test('Lọc lệnh theo tổ nhận và ngày tạo', () => {
  const orders = [{ status: 'nhap', created_at: '2026-12-20T18:00:00Z', recipients: [{ areaId: 'a' }] }];
  assert.deepEqual(ViewData.filterOrders(orders, { status: 'nhap', area: 'a', date: '2026-12-21' }), orders);
  assert.equal(ViewData.filterOrders(orders, { area: 'b' }).length, 0);
});
