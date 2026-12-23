import {saveCatalog} from '../auth/admin.js';
import { readJson } from '../shared/http-errors.js';
import { pool } from '../db/database.js';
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
    const b = await readJson(req, 8000);
    if (typeof b.name !== 'string' || !b.name.trim() || b.name.length > 150 ||
        typeof b.role !== 'string' || (b.areaId && typeof b.areaId !== 'string'))
      return json(res,400,{message:'Nhập tên và vai trò.'});
    const result=await saveCatalog(req,{table:'staff',rows:[{
      name:b.name,role:b.role,area:b.areaId||'',active:true,login_phone:b.login_phone||''
    }]});
    return json(res,200,result);
  }
  return false;
}
