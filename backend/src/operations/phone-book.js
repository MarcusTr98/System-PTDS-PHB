import { pool } from '../db/database.js';
import { roleLabels } from '../directory/role-labels.js';
import { id } from '../shared/schemas.js';
import { HttpError } from '../shared/http-errors.js';

// Contact access follows the command-only staff directory. Never accept a role from the client.
export async function phoneBook(req, res, json) {
  if (req.user?.access_group !== 'command')
    throw new HttpError(403, 'Không có quyền xem danh bạ nội bộ.');
  if (req.method !== 'GET') throw new HttpError(405, 'Chỉ hỗ trợ tra cứu.');
  res.setHeader('Cache-Control', 'private, no-store');
  const area = new URL(req.url, 'http://localhost').searchParams.get('areaId');
  if (area !== null && !id.safeParse(area).success) throw new HttpError(400, 'Mã tổ không đúng.');
  const { rows } = await pool.query(
    `
    SELECT DISTINCT s.id, s.name, s.login_phone AS phone, r.code AS role, r.name AS title,
      a.id AS area_id,a.name AS area,a.code AS area_code,m.geometry->'coordinates' AS coordinates
    FROM staff s JOIN staff_work_roles sr ON sr.staff_id=s.id
    JOIN ${roleLabels} r ON r.code=sr.role_code
    LEFT JOIN staff_assignments sa ON sa.staff_id=s.id AND sa.role=r.code
      AND sa.starts_at<=now() AND (sa.ends_at IS NULL OR sa.ends_at>now())
    LEFT JOIN areas a ON a.id=sa.area_id AND NOT a.is_example
    LEFT JOIN map_features m ON m.demo_area_id=a.id AND m.geometry->>'type'='Point'
    WHERE s.active AND NOT s.is_example AND s.role<>'THU_KY' AND r.code<>'THU_KY'
      AND s.login_phone IS NOT NULL AND s.login_phone<>''
      AND (a.id IS NOT NULL OR (r.code NOT IN ('TO_TRUONG','THUONG_TRUC_DAN_SU') AND s.role=r.code))
      AND ($1::uuid IS NULL OR (a.id=$1 AND r.code='TO_TRUONG'))
    ORDER BY a.code, s.name`,
    [area]
  );
  return json(res, 200, { rows });
}
