import { pool } from './database.js';

function validPosition(p) {
  return Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) &&
    Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
}
export async function handleMapFeatures(req, path, json, res) {
  if (req.method==='GET' && ['/api/ban-do','/api/ban-do/cong-khai'].includes(path)) {
    const result=await pool.query(`SELECT id,name,geometry,published,symbol,false AS hazard FROM map_features
      WHERE demo_area_id IS NULL AND ($1 OR published)
      UNION ALL SELECT h.id,h.kind,jsonb_build_object('type','Point','coordinates',jsonb_build_array(h.lng,h.lat)),
      true,'flag',true FROM field_hazards h JOIN incidents i ON i.id=h.incident_id
      WHERE h.approved AND i.status='dang_dien_ra' AND i.mode='thuc'`,[path==='/api/ban-do']);
    return json(res,200,{data:result.rows});
  }
  const item = path.match(/^\/api\/ban-do\/([0-9a-f-]{36})$/i);
  if (req.method === 'PATCH' && item) {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk.toString();
      if (raw.length > 1000) return json(res, 400, { message: 'Dữ liệu quá dài.' });
    }
    let body;
    try { body = JSON.parse(raw); } catch { return json(res, 400, { message: 'Dữ liệu chưa đúng.' }); }
    if (typeof body?.published !== 'boolean') return json(res, 400, { message: 'Chọn trạng thái hiển thị.' });
    const result = await pool.query('UPDATE map_features SET published=$1 WHERE demo_area_id IS NULL AND id=$2 RETURNING id', [body.published, item[1]]);
    return json(res, result.rowCount ? 200 : 404, { message: result.rowCount ? 'Đã cập nhật.' : 'Không tìm thấy.' });
  }
  if (req.method === 'DELETE' && item) {
    const result = await pool.query('DELETE FROM map_features WHERE demo_area_id IS NULL AND id=$1 RETURNING id', [item[1]]);
    return json(res, result.rowCount ? 200 : 404, { message: result.rowCount ? 'Đã xóa.' : 'Không tìm thấy.' });
  }
  if (path !== '/api/ban-do' || req.method !== 'POST') return false;
  let raw = '';
  for await (const chunk of req) {
    raw += chunk.toString();
    if (raw.length > 30000) return json(res, 400, { message: 'Đường quá dài.' });
  }
  let body;
  try { body = JSON.parse(raw); } catch { return json(res, 400, { message: 'Dữ liệu chưa đúng.' }); }
  const g = body?.geometry;
  const valid = g?.type === 'Point' ? validPosition(g.coordinates) :
    g?.type === 'LineString' && Array.isArray(g.coordinates) &&
    g.coordinates.length >= 2 && g.coordinates.length <= 1000 && g.coordinates.every(validPosition);
  if (typeof body?.name !== 'string' || !body.name.trim() || body.name.length > 200 || !valid)
    return json(res, 400, { message: 'Nhập tên và chọn tọa độ hợp lệ.' });
  const symbol = body.symbol || 'pin';
  if (!['pin','person','flag'].includes(symbol)) return json(res, 400, { message: 'Biểu tượng chưa hợp lệ.' });
  const result = await pool.query('INSERT INTO map_features(name,geometry,published,symbol) VALUES ($1,$2,$3,$4) RETURNING id',
    [body.name.trim(), JSON.stringify(g), body.published === true, symbol]);
  return json(res, 200, { id: result.rows[0].id, message: 'Đã lưu đối tượng bản đồ.' });
}
