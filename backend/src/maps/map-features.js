import { z } from 'zod';
import { validate, nameOf } from '../shared/schemas.js';
const feature = z.object({
  name: nameOf(200),
  symbol: z.enum(['pin', 'person', 'flag', 'flood', 'slide', 'tree']).default('pin'),
  published: z.boolean().optional(),
  geometry: z.custom((value) => validGeometry(value)),
});
import { readJson } from '../shared/http-errors.js';
import { validGeometry } from '../shared/geometry.js';
import { pool } from '../db/database.js';

export async function handleMapFeatures(req, path, json, res) {
  if (req.method === 'GET' && ['/api/ban-do', '/api/ban-do/cong-khai'].includes(path)) {
    const result = await pool.query(
      `SELECT id,name,geometry,published,symbol,false AS hazard FROM map_features
      WHERE demo_area_id IS NULL AND ($1 OR published)
      UNION ALL SELECT h.id,h.kind,jsonb_build_object('type','Point','coordinates',jsonb_build_array(h.lng,h.lat)),
      true,CASE WHEN h.kind='Cháy nổ' THEN 'fire' ELSE 'flag' END,true FROM field_hazards h JOIN incidents i ON i.id=h.incident_id
      WHERE h.approved AND i.status='dang_dien_ra' AND i.mode='thuc'`,
      [path === '/api/ban-do']
    );
    return json(res, 200, { data: result.rows });
  }
  const item = path.match(/^\/api\/ban-do\/([0-9a-f-]{36})$/i);
  if (req.method === 'PATCH' && item) {
    const body = await readJson(req, 1000);
    if (typeof body?.published !== 'boolean')
      return json(res, 400, { message: 'Chọn trạng thái hiển thị.' });
    const result = await pool.query(
      'UPDATE map_features SET published=$1 WHERE demo_area_id IS NULL AND id=$2 RETURNING id',
      [body.published, item[1]]
    );
    return json(res, result.rowCount ? 200 : 404, {
      message: result.rowCount ? 'Đã cập nhật.' : 'Không tìm thấy.',
    });
  }
  if (req.method === 'DELETE' && item) {
    const result = await pool.query(
      'DELETE FROM map_features WHERE demo_area_id IS NULL AND id=$1 RETURNING id',
      [item[1]]
    );
    return json(res, result.rowCount ? 200 : 404, {
      message: result.rowCount ? 'Đã xóa.' : 'Không tìm thấy.',
    });
  }
  if (path !== '/api/ban-do' || req.method !== 'POST') return false;
  const body = await readJson(req, 30000);
  const g = body?.geometry;
  const { symbol } = validate(
    feature,
    body,
    g?.type === 'Polygon'
      ? 'Kiểm tra tên, biểu tượng và 3–200 đỉnh, tránh cạnh tự cắt, điểm trùng hoặc ba đỉnh liên tiếp thẳng hàng.'
      : 'Nhập tên, biểu tượng và tọa độ hợp lệ.'
  );
  const result = await pool.query(
    'INSERT INTO map_features(name,geometry,published,symbol) VALUES ($1,$2,$3,$4) RETURNING id',
    [body.name.trim(), JSON.stringify(g), body.published === true, symbol]
  );
  return json(res, 200, { id: result.rows[0].id, message: 'Đã lưu đối tượng bản đồ.' });
}
