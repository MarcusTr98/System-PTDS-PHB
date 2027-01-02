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
test('Đếm lệnh theo ID, lọc tin đúng tổ và giữ mốc thời gian trong Word, Excel', () => {
  const data = {
    ...report,
    tasks: report.tasks.map((t, i) => ({ ...t, order_id: i === 1 ? 'hai' : 'mot' })),
    areas: [
      {
        areaId: 'a',
        tickets: 2,
        urgent: 1,
        unresolved: 1,
        response: { count: 2, ms: 60000 },
        completion: { count: 1, ms: 70000 },
      },
      {
        areaId: null,
        tickets: 3,
        urgent: 0,
        unresolved: 0,
        response: { count: 0, ms: 0 },
        completion: { count: 0, ms: 0 },
      },
    ],
  };
  assert.match(prepare(data, form, '').blocks.find((b) => b.text).text, /2 tin/);
  const doc = prepare(data, { ...form, ids: ['a', 'b'] }, '');
  for (const xml of [
    strFromU8(unzipSync(word(doc))['word/document.xml']),
    strFromU8(unzipSync(excel(doc))['xl/worksheets/sheet1.xml']),
  ]) {
    for (const label of ['5 tin', '2 lệnh', '2/3 nhiệm vụ', '30 giây', '70 giây'])
      assert.ok(xml.includes(label), label);
  }
});

test('Tách ba loại báo cáo, chỉ cộng thiệt hại đã xác minh và giữ số chưa rõ', () => {
  const losses = {
    a: {
      verified: true,
      source: 'Biên bản',
      injured: 0,
      homes: 1,
      assetMillions: 12,
      recovery: 'Dọn cây',
    },
    b: { verified: false, injured: 3, homes: 4, missing: 5 },
  };
  const make = (stage) => prepare(report, { ...form, ids: ['a', 'b'], losses, stage }, 'Ghi chú');
  const final = make('final');
  assert.deepEqual(final.sheets['Thiệt hại'].at(-1).slice(2), ['', '', 0, 1, '', 12]);
  assert.match(final.blocks.at(-3).title, /kết quả khắc phục/);
  assert.match(make('update').intro[6], /công tác ứng phó/);
  assert.match(make('quick').blocks.at(-3).title, /biện pháp khẩn cấp/);
  assert.equal(make('quick').appendix.length, 0);
  assert.ok(final.appendix.some((line) => line.includes('Dọn cây')));
});

test('Xuất tổng hợp giữ kết quả và huy động, bỏ nhật trình lặp của từng nhiệm vụ', () => {
  const task = {
    ...report.tasks[0],
    created_at: 1,
    published_at: 2,
    acknowledged_at: 3,
    reported_at: 6,
    progress: [
      { at: 4, personnel: 3, note: 'Mốc thử nội bộ' },
      { at: 5, personnel: 7, vehicles: 2 },
    ],
    report: 'Đã hỗ trợ xong',
  };
  const data = { ...report, tasks: [task] };
  for (const stage of ['quick', 'update', 'final']) {
    const doc = prepare(data, { ...form, stage }, 'Đã kiểm tra');
    const xml = strFromU8(unzipSync(word(doc))['word/document.xml']);
    const files = unzipSync(excel(doc));
    assert.doesNotMatch(xml, /Nhật trình|Mốc thử nội bộ/);
    assert.doesNotMatch(strFromU8(files['xl/workbook.xml']), /Nhật trình/);
    assert.match(xml, /Đã hỗ trợ xong/);
    assert.match(xml, /7 lượt người, 2 lượt phương tiện/);
    assert.deepEqual(doc.total, ['Tổng', 1, 1, 0, 10, 5]);
    assert.equal(task.progress.length, 2);
  }
});

test('Năm mục dùng số chốt, tách QR và không đưa số liệu toàn phường vào báo cáo một tổ', () => {
  const full = prepare(report, { ...form, ids: ['a', 'b'] }, 'Diễn biến');
  assert.equal(full.blocks.filter((b) => b.title).length, 5);
  const tables = full.blocks.filter((b) => b.headers);
  assert.deepEqual(tables[0].rows.at(-1).slice(-2), [12, 5]);
  assert.deepEqual(tables[1].rows.at(-1).slice(1), [10, 4, 6, 5]);
  for (const doc of [full, prepare(report, form, 'Diễn biến')]) {
    const xml = strFromU8(unzipSync(word(doc))['word/document.xml']);
    for (const block of doc.blocks.filter((b) => b.title)) {
      assert.ok(xml.includes(block.title));
      assert.ok(doc.sheets['Tổng hợp'].some((r) => r[0] === block.title));
    }
    if (doc === full) assert.match(xml, /Chênh lệch 5 lượt/);
    else assert.doesNotMatch(xml, /Trường A|Cây đổ|QR riêng/);
  }
});

test('Lời văn tự cập nhật theo phạm vi và giữ đoạn sửa riêng trong cả hai tệp', () => {
  const input = { ...form, ids: ['a', 'b'], logistics: 'Đối chiếu vật tư tại điểm tiếp nhận' };
  const doc = prepare(report, input, '');
  assert.equal(doc.blocks.filter((b) => b.field).length, 6);
  assert.match(doc.blocks.find((b) => b.field === 'execution').text, /12 lượt hỗ trợ/);
  const scoped = prepare(report, { ...input, ids: ['a'] }, '');
  assert.match(scoped.blocks.find((b) => b.field === 'execution').text, /10 lượt hỗ trợ/);
  assert.equal(
    scoped.blocks.some((b) => b.field === 'evacuation'),
    false
  );
  for (const xml of [
    unzipSync(word(doc))['word/document.xml'],
    unzipSync(excel(doc))['xl/worksheets/sheet1.xml'],
  ]) {
    for (const block of doc.blocks.filter((b) => b.field))
      assert.ok(strFromU8(xml).includes(block.text.replaceAll('&', '&amp;')), block.field);
  }
});
