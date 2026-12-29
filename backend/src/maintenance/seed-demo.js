import { contestFixture } from './contest-fixture.js';
import { fillDemoStock } from './demo-stock.js';
import { readFile } from 'node:fs/promises';
import { pool } from '../db/database.js';

const bridges = [
  [
    'CAU-HVT',
    'Cầu Hoàng Văn Thụ',
    'Sông Cấm',
    20.8665,
    106.6838,
    'Hạn chế/cấm xe thô sơ, xe máy khi gió bão từ cấp 7–8 trở lên',
  ],
  [
    'CAU-BINH',
    'Cầu Bính',
    'Sông Cấm',
    20.8738,
    106.6635,
    'Thường cấm phương tiện thô sơ khi bão đổ bộ do gió giật mạnh',
  ],
  [
    'CAU-LL',
    'Cầu Lạc Long',
    'Sông Tam Bạc',
    20.8628,
    106.6788,
    'Trục chính nối vùng lõi ra phía sông Cấm',
  ],
  [
    'CAU-TB',
    'Cầu Tam Bạc (Cầu Quay)',
    'Sông Tam Bạc',
    20.8615,
    106.6675,
    'Mặt cầu hẹp, chỉ dành cho tàu hỏa, xe máy và người đi bộ',
  ],
  [
    'CAU-XM',
    'Cầu Xi Măng',
    'Sông Tam Bạc',
    20.8632,
    106.6638,
    'Nút giao hay ùn ứ giờ cao điểm hoặc khi có sự cố',
  ],
  [
    'CAU-TL',
    'Cầu Thượng Lý',
    'Sông Tam Bạc',
    20.8648,
    106.6622,
    'Tuyến kết nối khu Trại Chuối – Thượng Lý',
  ],
  [
    'CAU-BD',
    'Cầu Bạch Đằng (Vinhomes)',
    'Sông Tam Bạc',
    20.8645,
    106.6735,
    'Kết nối trực tiếp khu KĐT Vinhomes Imperia',
  ],
  [
    'CAU-AD',
    'Cầu An Dương (Cầu Rế)',
    'Sông Rế',
    20.8652,
    106.6468,
    'Khu vực cống Cái Tắt dễ ngập sâu hai đầu cầu khi mưa lớn',
  ],
  [
    'CAU-NCB',
    'Cầu vượt Nam Cầu Bính',
    'Nút giao Hồng Bàng',
    20.8705,
    106.6602,
    'Điểm phân luồng giao thông chính khu vực Sở Dầu',
  ],
];
const schools = [
  ['THPT Hồng Bàng', '991 Tôn Đức Thắng, Hồng Bàng', 20.8698, 106.6492],
  ['THPT Lê Hồng Phong', '4 Phạm Phú Thứ, Hồng Bàng', 20.8612, 106.6738],
  ['THPT Lương Thế Vinh', 'Lô TH, KĐT Him Lam, Hồng Bàng', 20.8768, 106.6415],
  ['Vinschool Imperia', 'KĐT Vinhomes Imperia, Thượng Lý, Hồng Bàng', 20.8685, 106.6715],
];
if (
  process.env.NODE_ENV === 'production' ||
  !/_(demo|test)$/.test(decodeURIComponent(new URL(process.env.DATABASE_URL).pathname)) ||
  !['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env.DATABASE_URL).hostname)
)
  throw Error('Chỉ seed PostgreSQL cục bộ dành cho demo.');
const assumptions = [
  [
    900,
    1200,
    700,
    950,
    'Khuôn viên lớn, khoảng 45–50 phòng học cao tầng',
    'Trục đường rộng, xe tải và xe cứu hộ ra vào thuận tiện nhất.',
  ],
  [
    700,
    900,
    550,
    750,
    'Khuôn viên trung tâm, khoảng 35–40 phòng học',
    'Nền cao, ít ngập, phù hợp làm điểm trú ẩn vùng lõi.',
  ],
  [
    600,
    800,
    450,
    650,
    'Cơ sở mới tại KĐT Him Lam, khoảng 30–35 phòng học',
    'Hạ tầng mới, thoát nước tốt, kết cấu chịu bão cao.',
  ],
  [
    1000,
    1500,
    800,
    1200,
    'Hệ thống liên cấp quy mô lớn, nhiều khối nhà',
    'Có máy phát điện dự phòng lớn, cần hiệp đồng trước với BQL KĐT.',
  ],
];
const rows = (await readFile(new URL('../../../database/fixtures/moc-tdp.txt', import.meta.url), 'utf8'))
  .trim()
  .split(/\r?\n/);
if (rows.length !== 38) throw Error('Cần đủ 38 mốc.');
const db = await pool.connect();
async function addStaff(name, role, code = '', area = null) {
  const staff = await db.query(
    'INSERT INTO staff(name,role,demo_key,login_phone) VALUES($1,$2,$3,$4) ON CONFLICT(demo_key) DO NOTHING RETURNING id',
    [
      name,
      role,
      role + code,
      area ? '0000000' + (role === 'TO_TRUONG' ? '1' : '2') + code.slice(-2) : null,
    ]
  );
  if (!staff.rowCount) return;
  const id = staff.rows[0].id;
  await db.query('INSERT INTO staff_work_roles VALUES($1,$2)', [id, role]);
  if (area)
    await db.query(
      'INSERT INTO staff_assignments(staff_id,area_id,role,starts_at) VALUES($1,$2,$3,now())',
      [id, area, role]
    );
}
try {
  await db.query('BEGIN');
  await addStaff('Nguyễn Hoàng Việt', 'CHI_HUY_TRUONG');
  await addStaff('Trần Quang Bằng', 'CHI_HUY_PHO');
  for (const [label, symbol, longitude, latitude] of [
    ['Cơ quan thường trực · BCH quân sự phường Hồng Bàng', 'flag', 106.675, 20.864],
    ['Điểm thường xuyên ngập úng', 'flood', 106.682, 20.861],
    ['Nguy cơ sạt lở ven sông', 'slide', 106.662, 20.874],
    ['Cây có nguy cơ gãy đổ', 'tree', 106.672, 20.859],
  ])
    await db.query(
      'INSERT INTO map_features(name,symbol,geometry,published) SELECT $1,$2,$3,false WHERE NOT EXISTS (SELECT FROM map_features WHERE name=$1)',
      ['[Giả định] ' + label, symbol, { type: 'Point', coordinates: [longitude, latitude] }]
    );
  await addStaff('Vũ Văn C', 'THU_KY');
  for (const [i, line] of rows.entries()) {
    const [name, place, lat, lng] = line.split('|');
    const num = String(i + 1).padStart(2, '0');
    const code = 'TDP-' + num;
    await db.query('INSERT INTO areas(code,name) VALUES($1,$2) ON CONFLICT(code) DO NOTHING', [
      code,
      name,
    ]);
    const area = (
      await db.query(
        'SELECT id FROM areas WHERE code=$1 AND NOT is_example AND (name=$2 OR id IN (SELECT demo_area_id FROM map_features))',
        [code, name]
      )
    ).rows[0];
    if (!area) throw Error('Sai địa bàn ' + code);
    await db.query(
      "INSERT INTO map_features(name,geometry,demo_area_id,marker_origin) VALUES($1,$2,$3,'seed') ON CONFLICT(demo_area_id) DO NOTHING",
      [
        'TDP ' + name + ' · ' + place,
        { type: 'Point', coordinates: [Number(lng), Number(lat)] },
        area.id,
      ]
    );
    await addStaff('Nguyễn Văn An ' + num, 'TO_TRUONG', code, area.id);
    await addStaff('Lê Văn Bình ' + num, 'THUONG_TRUC_DAN_SU', code, area.id);
  }
  for (const bridge of bridges)
    await db.query(
      "INSERT INTO cabinets(code,name,route,latitude,longitude,note,status) VALUES($1,$2,$3,$4,$5,$6,'chua_kiem_ke') ON CONFLICT(code) DO NOTHING",
      bridge
    );
  await fillDemoStock(db);
  for (const [i, [name, address, lat, lng]] of schools.entries()) {
    const [low, high, upperLow, upperHigh, facility, note] = assumptions[i];
    await db.query(
      `INSERT INTO sites(code,name,address,assumptions,latitude,longitude,capacity) VALUES($1,$2,$3,$4,$5,$6,$7)
      ON CONFLICT(code) DO UPDATE SET assumptions=COALESCE(sites.assumptions,excluded.assumptions),
      latitude=COALESCE(sites.latitude,excluded.latitude),longitude=COALESCE(sites.longitude,excluded.longitude)
      WHERE sites.name=excluded.name AND sites.latitude IS NULL AND sites.longitude IS NULL`,
      [
        'DEMO-TRU-' + (i === 3 ? 5 : i + 1),
        name,
        address,
        { low, high, upperLow, upperHigh, facility, note },
        lat,
        lng,
        new URL(process.env.DATABASE_URL).pathname.endsWith('_demo') ? low : null,
      ]
    );
  }
  if (new URL(process.env.DATABASE_URL).pathname.endsWith('_demo')) await contestFixture(db);
  await db.query('COMMIT');
  console.log('Đã seed danh mục demo.');
} catch (error) {
  await db.query('ROLLBACK');
  throw error;
} finally {
  db.release();
  await pool.end();
}
