import { validate } from '../shared/schemas.js';
import { position } from './schemas.js';
import { pool } from '../db/database.js';
import { readJson, HttpError } from '../shared/http-errors.js';
import { saveCatalog } from '../directory/catalog-service.js';
import { readCatalog } from '../directory/catalog-repository.js';
export async function catalog({ req, path, json, res, user }) {
  if (path === '/api/admin/position' && req.method === 'PATCH') {
    if (!['admin', 'truongban', 'chihuypho'].includes(user.username))
      throw new HttpError(403, 'Chỉ IT và lãnh đạo BCH được đổi vị trí.');
    const { id, latitude, longitude, site, cabinet } = validate(
      position,
      await readJson(req),
      'Kiểm tra tọa độ và địa điểm.'
    );
    const result =
      cabinet === true
        ? await pool.query('UPDATE cabinets SET latitude=$2,longitude=$3 WHERE id::text=$1', [
            id,
            latitude,
            longitude,
          ])
        : site
          ? await pool.query(
              'UPDATE sites SET latitude=$2,longitude=$3 WHERE id::text=$1 AND NOT is_example',
              [id, latitude, longitude]
            )
          : await pool.query(
              `INSERT INTO map_features(demo_area_id,name,geometry)
        SELECT id,name,$2 FROM areas WHERE id::text=$1 AND NOT is_example
        ON CONFLICT(demo_area_id) DO UPDATE SET geometry=excluded.geometry`,
              [id, { type: 'Point', coordinates: [longitude, latitude] }]
            );
    if (!result.rowCount) throw new HttpError(404, 'Không tìm thấy địa điểm.');
    return json(res, 200, { message: 'Đã lưu vị trí.' });
  }
  if (path === '/api/admin/catalog' && req.method === 'GET') {
    const data = await readCatalog();
    return json(res, 200, data);
  }
  if (path === '/api/admin/catalog' && ['POST', 'PATCH', 'DELETE'].includes(req.method))
    return json(res, 200, await saveCatalog(req, await readJson(req, 4 * 1024 * 1024)));
  return false;
}
