import test from 'node:test';
import assert from 'node:assert/strict';
import {
  rankContacts,
  filterContacts,
  priorities,
  facility,
  phoneNumber,
} from '../frontend/src/services/phoneBook.js';

test('Chỉ xếp khoảng cách từ hiện trường, bỏ qua ghim gần đúng', () => {
  const rows = [3, 2, 1].map((id) => ({
    id,
    phone: '0123456789',
    category: 'Y tế',
    point: [20, 106 + id / 100],
    approximate: id === 1,
  }));
  const ticket = { point_role: 'scene', latitude: 20, longitude: 106, details: 'Có người bị thương' };
  const sorted = rankContacts(rows, ticket);
  assert.deepEqual(
    sorted.map((r) => r.id),
    [2, 3, 1]
  );
  assert.equal(sorted[2].km, null);
  assert.ok(rankContacts(rows, { ...ticket, point_role: 'reporter' }).every((r) => r.km === null));
});
test('Chọn tổ trưởng theo ID và tìm số có dấu cách', () => {
  const rows = ['a', 'b'].map((areaId) => ({
    areaId,
    phone: '0000000101',
    leader: true,
    category: 'Tổ trưởng',
  }));
  assert.equal(
    filterContacts(rankContacts(rows, { case_kind: 'Ngập lụt', area_id: 'b' }), '000 0000 101', '')[0]
      .areaId,
    'b'
  );
  assert.deepEqual(priorities({ suggestionKind: 'Cây đổ' }), ['Môi trường', 'Điện lực', 'Công an']);
  assert.equal(phoneNumber('0123456789;123'), '');
  assert.equal(facility({ details: { published: false, publicPhone: '0123456789' } }).phone, '');
});
