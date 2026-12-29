import test from 'node:test';
import assert from 'node:assert/strict';
import { rescueTransition, orderTransition, visitTotalAfter } from '../backend/src/shared/workflow.js';
test('Các bước xử lý tin theo thứ tự', () => {
  assert.deepEqual(rescueTransition('xac_minh'), ['moi_nhan', 'dang_xac_minh']);
  assert.deepEqual(rescueTransition('phan_cong'), ['dang_xac_minh', 'da_phan_cong']);
  assert.deepEqual(rescueTransition('ket_thuc'), ['da_phan_cong', 'da_ket_thuc']);
  assert.deepEqual(rescueTransition('hoan_tat'), ['dang_xac_minh','da_ket_thuc']);
  assert.equal(rescueTransition('khac'), null);
});
test('Vòng đời lệnh yêu cầu đúng trạng thái', () => {
  assert.deepEqual(orderTransition('huy_nhap', 'nhap'), ['nhap', 'da_dong']);
  assert.equal(orderTransition('huy_nhap', 'da_phat'), null);
  assert.deepEqual(orderTransition('duyet', 'nhap'), ['nhap', 'da_duyet']);
  assert.deepEqual(orderTransition('phat', 'da_duyet'), ['da_duyet', 'da_phat']);
  assert.deepEqual(orderTransition('dong', 'da_phat'), ['da_phat', 'da_dong']);
  assert.equal(orderTransition('phat', 'nhap'), null);
  assert.equal(orderTransition('dong', 'da_dong'), null);
});
test('Tổng lượt đến đi và giới hạn sức chứa', () => {
  assert.deepEqual(visitTotalAfter(12, 'di', 2, 100), { valid: true, total: 10 });
  assert.deepEqual(visitTotalAfter(90, 'den', 10, 100), { valid: true, total: 100 });
  assert.equal(visitTotalAfter(90, 'den', 11, 100).valid, false);
  assert.equal(visitTotalAfter(1, 'di', 1, null).valid,true);
  assert.equal(visitTotalAfter(1, 'di', 2, 100).valid, false);
  assert.equal(visitTotalAfter(1, 'den', 0, null).valid, false);
  assert.equal(visitTotalAfter(1, 'den', 2, null).valid, false);
});
