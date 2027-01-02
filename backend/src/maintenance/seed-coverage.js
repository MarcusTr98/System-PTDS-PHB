// node --env-file=.env backend/src/maintenance/seed-coverage.js [--apply]
import pg from 'pg';
import { parseEnv } from 'node:util';
import { readFileSync } from 'node:fs';
import { neonUrl } from '../auth/preview.js';
import { readSnapshotRows } from '../reports/repository.js';
import { assembleReport } from '../reports/service.js';

const settings = parseEnv(readFileSync('.env.render', 'utf8'));
const app = neonUrl(settings.DATABASE_URL);
const owner = neonUrl(process.env.NEON_DATABASE_URL);
if (
  process.env.RENDER === 'true' ||
  settings.HB_MODE !== 'preview' ||
  app.host !== owner.host ||
  app.pathname !== owner.pathname ||
  app.username === owner.username
)
  throw Error('Kiểm tra Neon preview.');
const db = new pg.Client({ connectionString: owner.href });
const counts = {};
async function insert(table, values) {
  const fields = Object.keys(values);
  const result = await db.query(
    `INSERT INTO ${table} (${fields.join(',')}) VALUES (${fields.map((_, i) => '$' + (i + 1)).join(',')}) ON CONFLICT(id) DO NOTHING`,
    Object.values(values)
  );
  counts[table] = (counts[table] ?? 0) + result.rowCount;
}
const templates = [
  [
    'Rà soát địa bàn',
    'Kiểm tra các điểm có nguy cơ, ghi rõ vị trí, thời điểm và người phụ trách theo dõi.',
  ],
  [
    'Tổng hợp nhu cầu hỗ trợ',
    'Thống kê theo từng nhóm nhu cầu, nêu số lượng, đơn vị tính và phần còn thiếu.',
  ],
  ['Kiểm kê tủ cứu hộ', 'Đối chiếu số lượng, tình trạng trang thiết bị và lập danh sách cần bổ sung.'],
  [
    'Rà soát điểm sơ tán',
    'Đối chiếu sức chứa và số người được cán bộ xác nhận. Tách riêng lượt tự khai QR.',
  ],
  [
    'Cập nhật tình hình',
    'Báo cáo việc đã hoàn thành, nội dung còn vướng và thời gian dự kiến cập nhật tiếp theo.',
  ],
  [
    'Tổng hợp sau khắc phục',
    'Tổng hợp kết quả, thiệt hại có căn cứ và kiến nghị. Ghi rõ các số liệu còn chờ đối chiếu.',
  ],
];
const key = (n) => 'db1256ec-25a8-48ca-a161-' + String(n).padStart(12, '0');
await db.connect();
try {
  await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
  const { rows } = await db.query(
    "SELECT id,starts_at FROM incidents WHERE name=$1 AND mode='dien_tap' AND status='da_ket_thuc' AND ends_at<now() AND ends_at-starts_at>=interval '2 hours' FOR UPDATE",
    ['[Giả định] Mưa lớn và sơ tán tại Hồng Bàng']
  );
  if (rows.length !== 1) throw Error('Không xác định được sự kiện diễn tập đã đóng.');
  const { id: incident_id, starts_at } = rows[0];
  const at = (m) => new Date(starts_at.getTime() + 60000 * m);
  for (const [i, [name, content]] of templates.entries())
    await insert('order_templates', { id: key(i), name, content });
  counts.landmarks = (
    await db.query(`INSERT INTO landmarks(id,name,kind,latitude,longitude)
 SELECT s.id,s.name,'diem_so_tan',s.latitude,s.longitude FROM sites s WHERE NOT s.is_example AND s.latitude IS NOT NULL AND s.longitude IS NOT NULL AND NOT EXISTS(SELECT FROM landmarks l WHERE l.name=s.name) ON CONFLICT(id) DO NOTHING`)
  ).rowCount;
  const areas = (await db.query('SELECT id FROM areas WHERE NOT is_example ORDER BY code,id LIMIT 3'))
    .rows;
  const cabinets = (await db.query('SELECT id FROM cabinets ORDER BY code,id LIMIT 3')).rows;
  const partners = (
    await db.query(
      "SELECT id,name FROM partners WHERE NOT archived AND details->>'published'='true' ORDER BY name,id LIMIT 3"
    )
  ).rows;
  if (Math.min(areas.length, cabinets.length, partners.length) < 3) throw Error('Thiếu danh mục');
  for (const [i, { id: area_id }] of areas.entries()) {
    const team_id = key(10 + i),
      household_id = key(20 + i),
      sos_id = key(30 + i);
    const outcome = '[Diễn tập] Đã hoàn thành tình huống hỗ trợ di chuyển.';
    await insert('teams', {
      id: team_id,
      name: '[Diễn tập] Nhóm hỗ trợ ' + (i + 1),
      availability: 'dien_tap',
      is_example: true,
    });
    await insert('households', {
      id: household_id,
      area_id,
      code: 'HB-DT-20261229-0' + (i + 1),
      member_count: i + 2,
      assistance_notes: '[Diễn tập] Hộ mô phỏng, không có thông tin cá nhân.',
    });
    await insert('safe_reports', {
      id: key(40 + i),
      incident_id,
      area_id,
      household_id,
      count: i + 2,
      client_request_id: 'dt-safe-' + household_id,
      received_at: at(75 + i),
    });
    await insert('sos_reports', {
      id: sos_id,
      incident_id,
      area_id,
      people_count: i + 2,
      client_request_id: 'dt-sos-' + sos_id,
      notes: '[Diễn tập] Hỗ trợ di chuyển',
      status: 'da_ket_thuc',
      received_at: at(10 + i),
      outcome,
    });
    await insert('assignments', {
      id: key(50 + i),
      sos_id,
      team_id,
      assigned_at: at(15 + i),
      accepted_at: at(20 + i),
      completed_at: at(60 + i),
      outcome,
    });
    await insert('cabinet_reports', {
      id: key(60 + i),
      cabinet_id: cabinets[i].id,
      incident_id,
      kind: 'kiem_tra',
      message: '[Diễn tập] Mô phỏng kiểm kê, không thay đổi tồn kho.',
      status: 'da_ket_thuc',
      received_at: at(30 + i),
    });
    await insert('partner_requests', {
      id: key(70 + i),
      partner_id: partners[i].id,
      incident_id,
      unit_name: '[Diễn tập] ' + partners[i].name,
      request: '[Diễn tập] Rà soát nhu cầu hỗ trợ tại điểm sơ tán.',
      result: 'Kết thúc mô phỏng, không liên hệ thực tế.',
      created_at: at(25 + i),
      finished_at: at(50 + i),
    });
  }
  const { citizens, revision, ...snapshot } = assembleReport(await readSnapshotRows(incident_id, db));
  const author = '[Diễn tập] Ban chỉ huy';
  snapshot.totals = { an_toan: 0, can_ho_tro: 0, done: 0 };
  for (const r of citizens) snapshot.totals[r.completed_at ? 'done' : r.status] += r.people_count;
  snapshot.form = {
    ids: snapshot.districts.map((d) => d.id),
    author,
    stage: 'update',
    changes: {},
    losses: {},
    appendix: [],
    damage: 'Chưa đánh giá thiệt hại.',
    recovery: 'Đã kết thúc diễn tập.',
    recipient: 'Ban chỉ huy',
  };
  await insert('report_versions', {
    id: key(80),
    incident_id,
    author,
    content: '[Diễn tập] Tổng hợp tình hình sơ tán và điều phối tại Hồng Bàng. Chỉ dùng để minh họa.',
    snapshot,
  });
  const apply = process.argv[2] === '--apply';
  await db.query(apply ? 'COMMIT' : 'ROLLBACK');
  console.log(apply ? 'Đã ghi' : 'Chạy thử', counts);
} finally {
  await db.end();
}
