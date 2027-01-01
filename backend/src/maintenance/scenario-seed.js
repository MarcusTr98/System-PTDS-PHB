import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import assert from 'node:assert/strict';
import pg from 'pg';
import { contestDatabase } from '../config/contest.js';

const tag = '[Giả định] ';
const plans = {
  flood: {
    kind: 'Ngập lụt',
    points: 8,
    areas: 5,
    people: [5, 5, 5, 5, 5, 5, 7, 7, 7, 7, 7, 7, 6, 6, 6, 6, 6, 6, 6, 6],
    help: 6,
    units: [
      [
        'Vận chuyển và sơ tán',
        'Đội cơ động',
        20,
        '2 xe tải, 2 xuồng',
        '40 áo phao, 8 phao tròn',
        'Hỗ trợ di chuyển, dự kiến sơ tán 120 người về 3 điểm',
      ],
      [
        'Thoát nước',
        'Đội bơm tiêu',
        15,
        '2 xe chuyên dụng',
        '4 máy bơm, 200 m ống',
        'Rà soát điểm ngập và chuẩn bị bơm tiêu',
      ],
      [
        'Y tế',
        'Đội y tế lưu động',
        10,
        '1 xe cứu thương',
        '10 túi sơ cứu, 120 chai nước',
        'Bố trí hỗ trợ tại điểm sơ tán',
      ],
    ],
    orders: [
      [0, [0, 1, 2, 3, 4]],
      [1, [0, 1]],
      [2, [2, 3, 4]],
    ],
  },
  fire: {
    kind: 'Cháy nổ',
    points: 1,
    areas: 1,
    people: [1, 1, 1, 12, 10],
    help: 3,
    units: [
      [
        'PCCC và CNCH',
        'Đội chữa cháy',
        12,
        '2 xe chữa cháy',
        '6 bình chữa cháy, 100 m vòi',
        'Phối hợp chữa cháy và cứu nạn',
      ],
      [
        'Công an',
        'Đội bảo đảm địa bàn',
        8,
        '2 xe tuần tra',
        '12 cọc tiêu, 100 m dây cảnh giới',
        'Hỗ trợ sơ tán dự kiến 25 người thuộc 8 hộ',
      ],
      [
        'Điện lực',
        'Đội kỹ thuật điện',
        4,
        '1 xe chuyên dụng',
        '4 bộ bảo hộ',
        'Kiểm tra sự cố điện theo phân công',
      ],
      [
        'Y tế',
        'Đội cấp cứu',
        6,
        '1 xe cứu thương',
        '2 cáng, 6 túi sơ cứu',
        'Hỗ trợ y tế cho 3 người cần trợ giúp',
      ],
    ],
    orders: [
      [0, [0]],
      [1, [0]],
    ],
  },
};
async function publishPins(db) {
  for (const pin of [
    ['Điểm Trạm Y tế Hồng Bàng số 6', '05 Phạm Phú Thứ', 20.86015, 106.674124, 3],
    ['UBND phường Hồng Bàng', '01 Đinh Tiên Hoàng', 20.8638851, 106.6826716, 4],
    ['Công ty TNHH MTV Môi trường đô thị Hải Phòng', '01 Lý Tự Trọng', 20.8647572, 106.6865125, 4],
  ]) {
    const {
      rows: [row],
    } = await db.query(
      `SELECT id,version,details FROM partners WHERE NOT archived AND name=$1
 AND details->>'address'=$2||', phường Hồng Bàng, Hải Phòng' AND details @> '{"published":true}'
 AND (details->>'latitude')::numeric=$3 AND (details->>'longitude')::numeric=$4 FOR UPDATE`,
      pin.slice(0, 4)
    );
    assert.ok(row, pin[0]);
    if (row.details.publishPoint === true) continue;
    assert.equal(row.version, pin[4]);
    await db.query(
      `UPDATE partners SET details=details||'{"publishPoint":true}'::jsonb,version=version+1 WHERE id=$1`,
      [row.id]
    );
  }
}
async function seed(db, key) {
  const plan = plans[key],
    name = tag + plan.kind + ' · Hồng Bàng';
  const existing = await db.query('SELECT id FROM incidents WHERE name=$1', [name]);
  if (existing.rowCount) return existing.rows[0].id;
  // Only the cloned database changes active context. Retain all previous records.
  const old = await db.query(`UPDATE incidents SET mode='dien_tap',status='da_ket_thuc',ends_at=now()
 WHERE mode='thuc' AND status='dang_dien_ra' AND name='[Diễn tập] Mưa lớn, cây đổ và ngập đường'`);
  assert.equal(old.rowCount, 1);
  const {
    rows: [event],
  } = await db.query(
    `INSERT INTO incidents(name,type,mode,status,starts_at) VALUES($1,'Mô phỏng','thuc','dang_dien_ra',now()) RETURNING id`,
    [name]
  );
  const { rows: areas } = await db.query(
    `SELECT a.id,a.name,(m.geometry->'coordinates'->>0)::float lng,(m.geometry->'coordinates'->>1)::float lat
 FROM areas a JOIN map_features m ON m.demo_area_id=a.id WHERE a.code BETWEEN 'TDP-01' AND 'TDP-05' ORDER BY a.code LIMIT $1`,
    [plan.areas]
  );
  assert.equal(new Set(areas.map((a) => a.id)).size, plan.areas);
  const locations = [];
  for (let i = 0; i < plan.points; i++) {
    const a = areas[i % areas.length],
      lat = a.lat + (i < 5 ? 0.0005 : -0.0006),
      lng = a.lng + 0.00045;
    const note = tag + plan.kind + ' · Điểm ' + (i + 1) + ' · ' + a.name;
    locations.push({ a, lat, lng, note });
    await db.query(
      'INSERT INTO field_hazards(incident_id,kind,note,lat,lng,approved) VALUES($1,$2,$3,$4,$5,NULL)',
      [event.id, plan.kind, note, lat, lng]
    );
  }
  for (const [i, n] of plan.people.entries()) {
    const { a, lat, lng, note } = locations[i % locations.length],
      help = i < plan.help;
    await db.query(
      `INSERT INTO citizen_status_reports(incident_id,request_id,status,people_count,area_id,latitude,longitude,landmark,details,urgent,case_kind,point_role)
 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'scene')`,
      [
        event.id,
        'scenario-' + key + '-' + i,
        help ? 'can_ho_tro' : 'an_toan',
        n,
        a.id,
        lat,
        lng,
        note,
        tag +
          'Tin ' +
          (i + 1) +
          ' · ' +
          (help ? 'Cần hỗ trợ di chuyển' : 'Tự báo an toàn tại thời điểm gửi'),
        i < 2,
        plan.kind,
      ]
    );
  }
  for (const [category, label, personnel, vehicles, equipment, duties] of plan.units) {
    const unit = tag + label;
    await db.query(`INSERT INTO partners(name,category,details) VALUES($1,$2,$3)`, [
      unit,
      category,
      {
        personnel,
        vehicles: tag + vehicles,
        equipment: tag + equipment,
        duties: tag + duties,
        published: false,
        state: 'Chưa xác nhận',
      },
    ]);
    await db.query("INSERT INTO teams(name,availability) VALUES($1,'san_sang')", [
      unit + ' · ' + personnel + ' người',
    ]);
  }
  // The fixture author is inactive, has no login, and never represents a real officer.
  const {
    rows: [author],
  } = await db.query(
    `INSERT INTO staff(name,role,active,is_example) VALUES($1,'CHI_HUY_TRUONG',false,true) RETURNING id`,
    [tag + 'Người lập dữ liệu mẫu']
  );
  assert.equal((await db.query('SELECT FROM users WHERE staff_id=$1', [author.id])).rowCount, 0);
  for (const [index, targets] of plan.orders) {
    const [, unit, n, vehicles, equipment, task] = plan.units[index];
    const {
      rows: [order],
    } = await db.query(
      `INSERT INTO orders(incident_id,title,summary,status) VALUES($1,$2,$3,'nhap') RETURNING id`,
      [event.id, tag + unit, tag + task + ' · Dự kiến ' + n + ' người, ' + vehicles + ', ' + equipment]
    );
    await db.query('INSERT INTO order_recipients(order_id,area_id) SELECT $1,unnest($2::uuid[])', [
      order.id,
      targets.map((t) => areas[t].id),
    ]);
    await db.query(
      `INSERT INTO audit_events(actor_id,action,entity_type,entity_id,occurred_at,summary) VALUES($1,'tao_nhap','orders',$2,now(),$3)`,
      [author.id, order.id, tag + 'Lệnh nháp từ kịch bản ' + plan.kind]
    );
  }
  return event.id;
}
const key = process.argv[2];
assert.ok(['pins', 'flood', 'fire'].includes(key));
const profile = parseEnv(readFileSync('.env.contest.local', 'utf8'));
const url = new URL(profile.DATABASE_URL);
assert.equal(url.pathname, '/hong_bang_hoi_thi_demo');
if (key !== 'pins') {
  const target = parseEnv(readFileSync('.env.scenarios.local', 'utf8'))[key];
  assert.match(target, /^hb_replay_[a-f0-9]{32}_demo$/);
  url.pathname = '/' + target;
}
const expected = contestDatabase({ ...process.env, HB_CONTEST: '1', DATABASE_URL: url.href });
const db = new pg.Client({ connectionString: url.href });
await db.connect();
try {
  await db.query('BEGIN');
  assert.equal((await db.query('SELECT current_database() db')).rows[0].db, expected);
  await db.query('SELECT pg_advisory_xact_lock(734281904)');
  await publishPins(db);
  if (key !== 'pins') {
    const id = await seed(db, key);
    const {
      rows: [counts],
    } = await db.query(
      `SELECT
 (SELECT count(*)::int FROM field_hazards WHERE incident_id=$1 AND note LIKE '[Giả định]%') points,
 (SELECT count(*)::int FROM citizen_status_reports WHERE incident_id=$1 AND details LIKE '[Giả định]%') reports,
 (SELECT count(*)::int FROM orders WHERE incident_id=$1 AND title LIKE '[Giả định]%') orders,
 (SELECT sum((details->>'personnel')::int)::int FROM partners WHERE name LIKE '[Giả định]%' AND details->>'published'='false') personnel`,
      [id]
    );
    assert.deepEqual(
      counts,
      key === 'flood'
        ? { points: 8, reports: 20, orders: 3, personnel: 45 }
        : { points: 1, reports: 5, orders: 2, personnel: 30 }
    );
    console.log(key, counts);
  }
  await db.query('COMMIT');
  console.log('Đã kiểm tra ba ghim công khai', expected);
} catch (error) {
  await db.query('ROLLBACK');
  throw error;
} finally {
  await db.end();
}
