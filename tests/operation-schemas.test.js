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

import { citizenDraft, stockChange, logQuery } from '../backend/src/operations/schemas.js';
import { passwordChange, position } from '../backend/src/auth/schemas.js';
import { randomUUID } from 'node:crypto';
test('Tin ngoài đợt và vị trí phải nhất quán', () => {
  const draft = {
    requestId: randomUUID(),
    duty: true,
    landmark:'Cổng trường QA',status: 'can_ho_tro',
    peopleCount: 1,
    urgent: true,
  };
  assert.ok(citizenDraft.safeParse(draft).success);
  const missing={...draft,landmark:'  ',areaId:randomUUID()};
  assert.equal(citizenDraft.safeParse(missing).success,false);
  for(const patch of [{unknownLocation:true},{callback:'+84123456789'},{latitude:20,longitude:106}])
    assert.ok(citizenDraft.safeParse({...missing,...patch}).success);
  for (const patch of [
    { incidentId: randomUUID() },
    { peopleCount: 0 },
    { latitude: 20 },
    { status: 'an_toan' },
    { code: 'bad' },
  ])
    assert.equal(citizenDraft.safeParse({ ...draft, ...patch }).success, false);
  assert.equal(
    position.safeParse({ id: randomUUID(), latitude: 91, longitude: 106, site: true }).success,
    false
  );
});
test('Kiểm kê bằng 0, giới hạn bộ lọc và quy tắc đổi mật khẩu', () => {
  const row = {
    id: randomUUID(),
    requestId: randomUUID(),
    action: 'Kiểm kê',
    item: 'Phao',
    count: 0,
    note: '',
  };
  assert.ok(stockChange.safeParse(row).success);
  assert.ok(!stockChange.safeParse({ ...row, action: 'Nhập' }).success);
  assert.ok(!logQuery.safeParse({ before: '-1', term: '', kind: '' }).success);
  const next = randomUUID() + 'a1';
  assert.ok(passwordChange.safeParse({ current: 'old', next, repeat: next }).success);
  assert.ok(!passwordChange.safeParse({ current: next, next, repeat: next }).success);
});

import {siteVisit,siteNeed,qrChange,orderReport,reportContent} from '../backend/src/operations/schemas.js';
test('Lượt thủ công, nhu cầu, QR và nội dung báo cáo',()=>{
 const visit={direction:'den',count:1000,requestId:randomUUID()};
 assert.ok(siteVisit.safeParse(visit).success);
 for(const patch of [{requestId:'qr-reserved'},{count:1001},{count:0},{count:1.5},{direction:'other'}])assert.equal(siteVisit.safeParse({...visit,...patch}).success,false);
 const need={category:'nuoc',quantity:1,unit:'chai'};
 assert.ok(siteNeed.safeParse(need).success);
 for(const patch of [{quantity:0},{unit:' '},{quantity:2147483648},{category:'other'}])assert.equal(siteNeed.safeParse({...need,...patch}).success,false);
 assert.ok(qrChange.safeParse({action:'rotate',revision:'a'.repeat(32)}).success);
 assert.equal(qrChange.safeParse({action:'delete',revision:'a'.repeat(32)}).success,false);
 assert.equal(orderReport.safeParse({report:' '.repeat(10)}).success,false);
 assert.equal(reportContent.safeParse({content:'a'.repeat(10001)}).success,false);
});
