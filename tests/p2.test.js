import test from 'node:test';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { migrationFiles } from '../backend/src/db/migrations.js';
import { getData } from '../frontend/src/services/api.js';
import { summary, sections } from '../frontend/src/services/report-data.js';
const read = (file) => readFileSync(file, 'utf8');
test('Cột trong từ điển và ERD khớp DBML, lịch sử cài mới đủ migration', () => {
  const dictionary = read('docs/TU_DIEN_DU_LIEU.md');
  const erd = read('database/release/ERD.md');
  const model = read('database/schema.dbml');
  const install = read('database/release/install.sql');
  for (const file of migrationFiles) assert.ok(install.includes("VALUES ('" + file + "',"), file);
  for (const [, table, fields] of model.matchAll(/^Table (\w+) \{\n(.*?)  indexes \{/gms)) {
    const columns = Array.from(fields.matchAll(/^  (\w+) "/gm), (m) => m[1]);
    const block = dictionary
      .split('<a id="' + table + '"></a>')[1]
      ?.split(/\n<a id=|\n## Khung nhìn/)[0];
    assert.ok(block, table);
    assert.deepEqual(
      Array.from(block.matchAll(/^\| `(\w+)` \|/gm), (m) => m[1]),
      columns,
      table
    );
    const diagram = erd.split('  ' + table + ' {\n')[1]?.split('  }')[0];
    assert.ok(diagram, table);
    assert.deepEqual(
      diagram
        .trim()
        .split('\n')
        .map((line) => line.trim().split(' ')[1]),
      columns,
      table
    );
  }
});
test('Gộp GET đồng thời và đọc lại sau khi dữ liệu thay đổi', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => Response.json({ n: ++calls }));
  const path = '/api/tong-quan';
  assert.deepEqual(await Promise.all([getData(path), getData(path)]), [{ n: 1 }, { n: 1 }]);
  assert.deepEqual(await getData(path), { n: 2 });
});
test('Báo cáo tách QR và người đang trú, loại tin đã hỗ trợ khỏi số còn chờ', () => {
  const data = {
    citizens: [
      { status: 'can_ho_tro', people_count: 3, completed_at: 'done' },
      { status: 'can_ho_tro', people_count: 2 },
    ],
    sites: [{ arrivals: 8, departures: 3, qr: 4, manual: 5, capacity: 6 }],
    areas: [],
    reports: [],
  };
  assert.deepEqual(
    summary(data).map((row) => row[1]),
    [0, 5, 3, 2, 5]
  );
  assert.equal(sections(data)[1][2][0].at(-1), 'Còn 1 chỗ');
});

test('Các ID tĩnh của giao diện P0/P1 vẫn có trong template Vue', () => {
  const ids = (source) => Array.from(source.matchAll(/\sid="([^"]+)"/g), (match) => match[1]);
  const templates = globSync('frontend/src/**/*.vue').map(read);
  const available = new Set(templates.flatMap(ids));
  for(const source of templates)for(const [,prefix] of source.matchAll(/<UiNumberStepper[^>]*prefix="([^"]+)"/g)){
    available.add(prefix+'-less');
    available.add(prefix+'-more');
  }
  assert.deepEqual(JSON.parse(read('tests/ui-ids.json')).filter((id) => !available.has(id)), []);
});

test('Composable Vue không truy cập biểu mẫu theo ID', () => {
  const files = globSync('frontend/src/composables/*.js');
  assert.ok(files.length > 0);
  for (const file of files) assert.doesNotMatch(read(file), /\b(?:el|getElementById)\s*\(/, file);
});
