// Operator must match a reviewed record exactly. Never promote seeded markers.
import { pool } from '../db/database.js';
const [code, lat, lng, reviewer] = process.argv.slice(2);
try {
  if (
    !code ||
    !lat?.trim() ||
    !lng?.trim() ||
    !reviewer?.trim() ||
    reviewer.length > 80 ||
    !(Math.abs(Number(lat)) <= 90 && Math.abs(Number(lng)) <= 180)
  )
    throw Error('Cần mã tổ, vĩ độ, kinh độ và người xác nhận.');
  const result = await pool.query(
    `WITH approved AS (
    UPDATE map_features f SET marker_origin='catalog' FROM areas a
    WHERE a.code=$1 AND a.id=f.demo_area_id AND NOT a.is_example AND f.marker_origin='review'
      AND f.geometry->>'type'='Point' AND (f.geometry->'coordinates'->>1)::float8=$2
      AND (f.geometry->'coordinates'->>0)::float8=$3
      AND NOT EXISTS(SELECT FROM staff WHERE demo_key IS NOT NULL)
      AND NOT EXISTS(SELECT FROM sites WHERE code LIKE 'DEMO-%')
    RETURNING f.id)
    INSERT INTO activity_log(actor,method,route,status,target)
    SELECT $4,'PATCH','/maintenance/marker',200,'Xác minh ghim '||$1||' · '||id FROM approved`,
    [code, Number(lat), Number(lng), reviewer.trim()]
  );
  if (!result.rowCount) throw Error('Không khớp ghim cần xác minh hoặc còn dữ liệu mẫu.');
  console.log('Đã xác nhận', code);
} finally {
  await pool.end();
}
