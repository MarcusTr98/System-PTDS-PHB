import { roleLabels } from './role-labels.js';
import { pool } from '../db/database.js';
export async function readStaffDirectory() {
  const [staff, roles, areas] = await Promise.all([
    pool.query(`SELECT s.id,s.name,s.active,COALESCE(json_agg(DISTINCT r.code)
        FILTER (WHERE r.code IS NOT NULL),'[]') AS roles FROM staff s
        LEFT JOIN staff_work_roles sr ON sr.staff_id=s.id LEFT JOIN work_roles r ON r.code=sr.role_code
        WHERE s.is_example=false AND s.role<>'THU_KY' GROUP BY s.id ORDER BY s.name`),
    pool.query(
      `SELECT code,name,description FROM ${roleLabels} roles WHERE code<>'THU_KY' ORDER BY name`
    ),
    pool.query('SELECT id,code,name FROM areas WHERE is_example=false ORDER BY code'),
  ]);
  return { staff: staff.rows, roles: roles.rows, areas: areas.rows };
}
