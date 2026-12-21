import { pool } from './database.js';
import { notify } from './diem-so-tan.js';
async function readBody(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk.toString();
    if (body.length > 12000) throw new Error('Nội dung quá dài.');
  }
  try { return JSON.parse(body); } catch { throw new Error('Nội dung gửi chưa đúng định dạng.'); }
}
export async function handleRescue(req, path, json, res) {
  const exerciseId = req.incidentId;
  if (path === '/api/dieu-hanh/doi' && req.method === 'GET') {
    const r = await pool.query('SELECT id, name FROM teams WHERE is_example=false ORDER BY name');
    return json(res, 200, { data: r.rows });
  }
  if (path === '/api/dieu-hanh/cau-cuu' && req.method === 'GET') {
    const r = await pool.query(`SELECT s.id, s.status, s.notes, s.people_count, s.received_at,
      a.name AS area_name, t.name AS team_name FROM sos_reports s
      LEFT JOIN areas a ON a.id=s.area_id
      LEFT JOIN LATERAL (SELECT team_id FROM assignments WHERE sos_id=s.id ORDER BY assigned_at DESC LIMIT 1) x ON true
      LEFT JOIN teams t ON t.id=x.team_id WHERE s.incident_id=$1 ORDER BY s.received_at DESC`, [exerciseId]);
    return json(res, 200, { data: r.rows });
  }
  if (path === '/api/dieu-hanh/cau-cuu' && req.method === 'POST') {
    const body = await readBody(req);
    if (body.incidentId !== exerciseId) return json(res,409,{message:'Sự kiện đã thay đổi. Vui lòng tải lại.'});
    if (typeof body.requestId !== 'string' || body.requestId.length > 100 ||
        typeof body.notes !== 'string' || !body.notes.trim() || body.notes.length > 1000 ||
        !Number.isInteger(body.peopleCount) || body.peopleCount < 1 || body.peopleCount > 1000)
      return json(res, 400, { message: 'Nhập nội dung và số người từ 1 đến 1.000.' });
    const r = await pool.query(`INSERT INTO sos_reports
      (incident_id, client_request_id, area_id, people_count, notes, status, received_at)
      VALUES ($1,$2,$3,$4,$5,'moi_nhan',now())
      ON CONFLICT (client_request_id) DO NOTHING RETURNING id`,
      [exerciseId, body.requestId, body.areaId || null, body.peopleCount, body.notes.trim()]);
    if (r.rowCount) await notify(pool, 'cau_cuu_moi', exerciseId);
    return json(res, 200, { id: r.rows[0]?.id, message: r.rowCount ? 'Đã nhận tin.' : 'Tin đã được ghi nhận trước đó.' });
  }
  const match = path.match(/^\/api\/dieu-hanh\/cau-cuu\/([0-9a-f-]{36})$/i);
  if (match && req.method === 'POST') {
    const body = await readBody(req);
    const transitions = { xac_minh: ['moi_nhan', 'dang_xac_minh'], phan_cong: ['dang_xac_minh', 'da_phan_cong'], ket_thuc: ['da_phan_cong', 'da_ket_thuc'] };
    if (!transitions[body.action]) return json(res, 400, { message: 'Thao tác chưa phù hợp.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const [before, after] = transitions[body.action];
      const changed = await client.query(`UPDATE sos_reports SET status=$1
        WHERE id=$2 AND incident_id=$3 AND status=$4 RETURNING id`, [after, match[1], exerciseId, before]);
      if (!changed.rowCount) {
        await client.query('ROLLBACK');
        return json(res, 409, { message: 'Tin đã thay đổi hoặc chưa đến bước này. Hãy tải lại.' });
      }
      if (body.action === 'phan_cong') {
        if (!body.teamId) throw new Error('Chọn đội hỗ trợ.');
        await client.query('INSERT INTO assignments (sos_id, team_id, assigned_at) VALUES ($1,$2,now())', [match[1], body.teamId]);
      }
      await client.query(`INSERT INTO audit_events (actor_id, action, entity_type, entity_id, occurred_at, summary)
        VALUES (NULL,$1,'sos_reports',$2,now(),$3)`, [body.action, match[1], 'Thao tác điều hành']);
      await client.query('COMMIT');
      return json(res, 200, { message: 'Đã cập nhật tin.' });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally { client.release(); }
  }
  return false;
}
