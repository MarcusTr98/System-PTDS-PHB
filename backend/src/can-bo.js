import { pool } from './database.js';
export async function handleStaff(req, path, json, res) {
  const base = '/api/dieu-hanh/can-bo';
  if (path === base && req.method === 'GET') {
    const [staff, roles, areas] = await Promise.all([
      pool.query(`SELECT s.id,s.name,s.active,COALESCE(json_agg(DISTINCT r.code)
        FILTER (WHERE r.code IS NOT NULL),'[]') AS roles FROM staff s
        LEFT JOIN staff_work_roles sr ON sr.staff_id=s.id LEFT JOIN work_roles r ON r.code=sr.role_code
        WHERE s.is_example=false GROUP BY s.id ORDER BY s.name`),
      pool.query('SELECT code,name,description FROM work_roles ORDER BY name'),
      pool.query('SELECT id,code,name FROM areas WHERE is_example=false ORDER BY code')
    ]);
    return json(res,200,{staff:staff.rows,roles:roles.rows,areas:areas.rows});
  }
  if (path === base && req.method === 'POST') {
    let raw = '';
    for await (const chunk of req) { raw += chunk.toString(); if (raw.length > 8000) throw new Error('Nội dung quá dài.'); }
    const b = JSON.parse(raw);
    if (typeof b.name !== 'string' || !b.name.trim() || b.name.length > 150 ||
        typeof b.role !== 'string' || (b.areaId && typeof b.areaId !== 'string'))
      return json(res,400,{message:'Nhập tên và vai trò.'});
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const role = await c.query('SELECT code FROM work_roles WHERE code=$1',[b.role]);
      const area = b.areaId ? await c.query('SELECT id FROM areas WHERE id=$1 AND is_example=false',[b.areaId]) : null;
      if (!role.rowCount || (b.areaId && !area?.rowCount)) { await c.query('ROLLBACK'); return json(res,400,{message:'Vai trò hoặc tổ chưa tồn tại.'}); }
      const s = await c.query('INSERT INTO staff(name,role) VALUES ($1,$2) RETURNING id', [b.name.trim(),b.role]);
      await c.query('INSERT INTO staff_work_roles(staff_id,role_code) VALUES ($1,$2)',[s.rows[0].id,b.role]);
      if (b.areaId) await c.query('INSERT INTO staff_assignments(staff_id,area_id,role,starts_at) VALUES ($1,$2,$3,now())',[s.rows[0].id,b.areaId,b.role]);
      await c.query('COMMIT');
      return json(res,200,{message:'Đã thêm cán bộ và phân công.'});
    } catch(e) { await c.query('ROLLBACK'); throw e; } finally { await c.release(); }
  }
  return false;
}
