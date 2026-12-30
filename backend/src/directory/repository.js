import { roleLabels } from './role-labels.js';
const queries = new Map([
  [
    '/api/danh-sach-can-bo',
    `SELECT s.id,s.login_phone AS phone,r.code AS role_code,s.active,u.enabled,u.id AS user_id,(u.password_hash IS NOT NULL) AS has_pin,u.access_group,u.last_login_at,CASE WHEN u.access_group='command' THEN u.username ELSE s.login_phone END AS login,s.name, r.name AS role_name,a.name AS area,a.code AS area_code
    FROM staff s JOIN staff_work_roles sr ON sr.staff_id = s.id
    JOIN ${roleLabels} r ON r.code = sr.role_code
    LEFT JOIN users u ON u.staff_id=s.id
    LEFT JOIN staff_assignments sa ON sa.staff_id=s.id AND sa.role=r.code AND sa.ends_at IS NULL
    LEFT JOIN areas a ON a.id=sa.area_id
    WHERE s.is_example=false AND s.role<>'THU_KY' ORDER BY s.active DESC,(r.code='CHI_HUY_TRUONG') DESC,(r.code='CHI_HUY_PHO') DESC,(r.code='THU_KY') DESC,a.code NULLS FIRST, r.code='CHI_HUY_TRUONG' DESC,r.code='CHI_HUY_PHO' DESC,r.code='THU_KY' DESC,r.code='TO_TRUONG' DESC,s.name`,
  ],
  ['/api/to-dan-pho', 'SELECT code, name FROM areas WHERE is_example=false ORDER BY code'],
  [
    '/api/diem-so-tan',
    'SELECT code, name, address, capacity,latitude,longitude,assumptions,approach,photo FROM sites WHERE is_example=false ORDER BY code',
  ],
]);
export function directoryRepository(pool) {
  return {
    has: (path) => queries.has(path),
    list: (path) => pool.query(queries.get(path)),
    overview: () =>
      Promise.all([
        pool.query(`SELECT (SELECT count(*)::int FROM areas WHERE is_example=false) AS areas,
          (SELECT count(*)::int FROM sites WHERE is_example=false) AS sites,
          (SELECT count(*)::int FROM cabinets) AS cabinets`),
        pool.query(
          'SELECT a.id,a.code,a.name,a.boundary,f.id AS marker_id,f.geometry AS marker FROM areas a LEFT JOIN map_features f ON f.demo_area_id=a.id WHERE NOT a.is_example ORDER BY a.code'
        ),
        pool.query(
          'SELECT id, code, name, address, capacity, latitude, longitude,assumptions,approach,photo FROM sites WHERE is_example=false ORDER BY code'
        ),
        pool.query(
          'SELECT id,code,name,route,latitude,longitude,life_jackets,buoys FROM cabinet_directory ORDER BY name'
        ),
      ]),
  };
}

export function catalogRepository(pool) {
  const lists = {
    roles: `SELECT code,name,description FROM ${roleLabels} roles WHERE code<>'THU_KY' ORDER BY name`,
    sites: 'SELECT code,name,address,capacity FROM sites WHERE is_example=false ORDER BY code',
    teams: 'SELECT id,name FROM teams WHERE is_example=false ORDER BY name',
  };
  return {
    list: async (kind) => (await pool.query(lists[kind])).rows,
    async addSite(name, fields) {
      const { code, address, capacity, latitude, longitude } = fields;
      const result = await pool.query(
        `INSERT INTO sites(code,name,address,capacity,latitude,longitude)
 VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(code) DO NOTHING RETURNING id`,
        [code, name, address || null, capacity ?? null, latitude ?? null, longitude ?? null]
      );
      return result.rows[0]?.id;
    },
    async addTeam(name) {
      const result = await pool.query(
        "INSERT INTO teams(name,availability) VALUES($1,'san_sang') RETURNING id",
        [name]
      );
      return result.rows[0].id;
    },
  };
}
