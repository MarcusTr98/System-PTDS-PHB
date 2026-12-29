import { shelterOverview } from './read-repository.js';
import { readJson } from '../shared/http-errors.js';
import { lockActiveIncident, withIncidentTransaction } from '../db/incident-transaction.js';
import { pool } from '../db/database.js';
import { manageQr } from './qr.js';
import { siteVisit, siteNeed } from './schemas.js';
import { validate } from '../shared/schemas.js';
import { visitTotalAfter } from '../shared/workflow.js';

export async function notify(client, type, incident, channel = 'trong_ung_dung') {
  await client.query(
    `INSERT INTO notifications (incident_id,event_type,recipient_ref,channel,status,sent_at)
    VALUES ($1,$2,'can_bo',$3,'moi',now())`,
    [incident, type, channel]
  );
}
export async function handleSites(req, path, json, res) {
  const incident = req.incidentId;
  const base = '/api/dieu-hanh/diem';
  if (path === base && req.method === 'GET') {
    const r = await shelterOverview(incident, req.user.access_group === 'command');
    const qrReady = /^https:\/\//i.test(process.env.APP_PUBLIC_URL || '');
    return json(res, 200, { data: r.rows, qrReady, incidentId: incident });
  }
  const qr = path.match(/^\/api\/dieu-hanh\/diem\/([A-Za-z0-9_-]+)\/qr$/);
  if (qr && ['GET', 'POST'].includes(req.method)) return manageQr(req, qr[1], json, res);
  const visit = path.match(/^\/api\/dieu-hanh\/diem\/([A-Za-z0-9_-]+)\/luot$/);
  if (visit && req.method === 'POST') {
    const b = validate(siteVisit, await readJson(req, 12000), 'Kiểm tra loại lượt và số người.');
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await lockActiveIncident(c, incident);
      const site = await c.query(
        'SELECT id,capacity FROM sites WHERE code=$1 AND is_example=false FOR UPDATE',
        [visit[1]]
      );
      if (!site.rowCount) {
        await c.query('ROLLBACK');
        return json(res, 404, { message: 'Không tìm thấy điểm.' });
      }
      const id = site.rows[0].id;
      const old = await c.query(
        'SELECT id,incident_id,site_id,direction,count FROM shelter_visits WHERE client_request_id=$1',
        [b.requestId]
      );
      if (old.rowCount) {
        const prior = old.rows[0];
        await c.query('ROLLBACK');
        if (
          prior.incident_id !== incident ||
          prior.site_id !== id ||
          prior.direction !== b.direction ||
          prior.count !== b.count
        )
          return json(res, 409, { message: 'Mã yêu cầu đã được dùng cho nội dung khác.' });
        return json(res, 200, { id: prior.id, message: 'Lượt đã được ghi nhận.' });
      }
      const total = await c.query(
        `SELECT COALESCE(sum(CASE WHEN direction='den' THEN count ELSE -count END),0)::int AS n
        FROM shelter_visits WHERE incident_id=$1 AND site_id=$2 AND qr_hash IS NULL`,
        [incident, id]
      );
      const result = visitTotalAfter(total.rows[0].n, b.direction, b.count, site.rows[0].capacity);
      const after = result.total;
      if (!result.valid) {
        await c.query('ROLLBACK');
        return json(res, 409, {
          message:
            site.rows[0].capacity == null
              ? 'Cần xác nhận sức chứa trước khi ghi lượt đến.'
              : 'Số người sau cập nhật vượt sức chứa hoặc nhỏ hơn 0.',
        });
      }
      const inserted = await c.query(
        `INSERT INTO shelter_visits (incident_id,site_id,direction,count,client_request_id,recorded_at,operator_id)
        VALUES ($1,$2,$3,$4,$5,now(),$6) ON CONFLICT (client_request_id) DO NOTHING RETURNING id`,
        [incident, id, b.direction, b.count, b.requestId, req.user.staff_id]
      );
      if (!inserted.rowCount) {
        await c.query('ROLLBACK');
        return json(res, 409, { message: 'Mã yêu cầu đã được dùng. Vui lòng kiểm tra lượt đã ghi.' });
      }
      if (
        site.rows[0].capacity &&
        total.rows[0].n < site.rows[0].capacity * 0.9 &&
        after >= site.rows[0].capacity * 0.9
      )
        await notify(c, 'diem_gan_day', incident);
      await c.query('COMMIT');
      return json(res, 200, { id: inserted.rows[0].id, message: 'Đã ghi nhận lượt.' });
    } catch (e) {
      await c.query('ROLLBACK');
      throw e;
    } finally {
      c.release();
    }
  }
  const need = path.match(/^\/api\/dieu-hanh\/diem\/([A-Za-z0-9_-]+)\/nhu-cau$/);
  if (need && req.method === 'POST') {
    const b = validate(siteNeed, await readJson(req, 12000), 'Kiểm tra nhóm, số lượng và đơn vị.');
    const r = await withIncidentTransaction(pool, incident, (c) =>
      c.query(
        `INSERT INTO site_needs (incident_id,site_id,category,quantity,unit,status)
      SELECT $1,id,$2,$3,$4,'moi' FROM sites WHERE code=$5 AND is_example=false RETURNING id`,
        [incident, b.category, b.quantity, b.unit.trim(), need[1]]
      )
    );
    return json(res, r.rowCount ? 200 : 404, {
      message: r.rowCount ? 'Đã ghi nhu cầu.' : 'Không tìm thấy điểm.',
    });
  }
  if (path === '/api/dieu-hanh/thong-bao' && req.method === 'GET') {
    const r = await pool.query(
      `SELECT n.id,n.event_type,n.status,n.created_at,a.name AS area,o.title,
 x.result_data->>'people' AS people,x.result_data->>'evacuated' AS evacuated FROM notifications n
 LEFT JOIN order_recipients x ON n.event_type='hoan_thanh' AND x.id::text=n.recipient_ref
 LEFT JOIN areas a ON a.id=x.area_id LEFT JOIN orders o ON o.id=x.order_id
 WHERE n.incident_id=$1 AND n.channel='trong_ung_dung' AND ($2 OR n.event_type<>'hoan_thanh') ORDER BY n.created_at DESC LIMIT 100`,
      [incident, req.user.access_group === 'command']
    );
    return json(res, 200, { data: r.rows });
  }
  const read = path.match(/^\/api\/dieu-hanh\/thong-bao\/([0-9a-f-]{36})$/i);
  if (read && req.method === 'POST') {
    await withIncidentTransaction(pool, incident, (c) =>
      c.query(
        "UPDATE notifications SET status='da_doc' WHERE id=$1 AND incident_id=$2 AND channel='trong_ung_dung'",
        [read[1], incident]
      )
    );
    return json(res, 200, { message: 'Đã đánh dấu đã đọc.' });
  }
  return false;
}
