import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { prepare } from '../frontend/src/services/contest-report.js';
import { word, excel } from '../frontend/src/services/office.js';

const report = {
  districts: [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
  ],
  updatedAt: '2026-12-29T10:00:00Z',
  incident: { name: 'Mưa & gió' },
  sites: [{ name: 'Trường A', arrivals: 10, departures: 4, qr: 5, capacity: 20 }],
  tasks: [
    { area_id: 'a', title: '=1+1', reported_at: 1, result: { people: 12, evacuated: 6 } },
    { area_id: 'a', title: 'Kiểm tra', acknowledged_at: 1 },
    { area_id: 'b', title: 'Dọn đường', reported_at: 1, result: { people: 2, evacuated: 0 } },
  ],
  hazards: [{ kind: 'Cây đổ', count: 1 }],
  needs: [{ category: 'nuoc', quantity: '5', unit: 'chai' }],
};
const form = { ids: ['a'], author: 'Cán bộ', changes: { a: { people: 10, evacuated: 5 } } };
test('Tách số gốc và số chốt, không cộng tin tổ khác hay tự khai QR', () => {
  const one = prepare(report, form, 'Ghi chú');
  assert.deepEqual(one.total, ['Tổng', 2, 1, 1, 10, 5]);
  assert.equal(one.detail.length, 2);
  assert.deepEqual(one.sheets['Đối chiếu'][1], ['A', 12, 6, 10, 5]);
  assert.equal(one.sheets['Điểm sơ tán'], undefined);
  const all = prepare(report, { ...form, ids: ['a', 'b'] }, 'Ghi chú');
  assert.deepEqual(all.total, ['Tổng', 3, 2, 1, 12, 5]);
  assert.deepEqual(all.sheets['Điểm sơ tán'][1].slice(4), [6, 5, 30]);
  assert.deepEqual(all.sheets['Nhu cầu'][1], ['Nước', 5, 'chai']);
  assert.equal(report.tasks[0].result.people, 12);
});
test('Tệp Office giữ ký tự đặc biệt, không biến tiêu đề nhiệm vụ thành công thức', () => {
  const data = prepare(report, { ...form, ids: ['a', 'b'] }, 'Mưa <lớn>');
  assert.match(strFromU8(unzipSync(word(data))['word/document.xml']), /Độc lập - Tự do - Hạnh phúc/);
  const sheet = unzipSync(excel(data));
  assert.equal(Object.keys(sheet).filter((k) => k.startsWith('xl/charts/')).length, 5);
  const xml = strFromU8(sheet['xl/worksheets/sheet2.xml']);
  assert.match(xml, /<t xml:space="preserve">=1\+1<\/t>/);
  assert.doesNotMatch(xml, /<f>/);
  assert.match(strFromU8(unzipSync(word(data))['word/document.xml']), /Mưa &lt;lớn&gt;/);
});
test('Báo cáo đánh giá cuối đợt tách số liệu thiệt hại khỏi lượt hỗ trợ', () => {
  const doc = prepare(
    report,
    {
      ...form,
      stage: 'final',
      damage: 'Thiệt hại chưa xác minh',
      recovery: 'Kiểm tra lại',
      recipient: 'Đơn vị thử',
    },
    'Diễn biến'
  );
  const files = unzipSync(word(doc));
  const xml = strFromU8(files['word/document.xml']);
  for (const line of [
    'Tổng hợp đánh giá thiệt hại',
    'Thiệt hại chưa xác minh',
    'Kiểm tra lại',
    'Kính gửi: Đơn vị thử',
    'Nơi nhận:',
    'TRƯỞNG BAN',
    'w:titlePg',
  ])
    assert.ok(xml.includes(line));
  assert.match(strFromU8(files['word/header1.xml']), /PAGE/);
  assert.match(prepare(report, form, '').intro[6], /Tình hình thiệt hại/);
});
