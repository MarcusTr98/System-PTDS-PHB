import { fieldUpdate, orderDraft, orderReply, orderReport } from './schemas.js';
import { listOrders } from './read-repository.js';
import { readJson } from '../shared/http-errors.js';
import { lockActiveIncident } from '../db/incident-transaction.js';
import { pool } from '../db/database.js';
import { orderTransition } from '../shared/workflow.js';
import { notify } from './diem-so-tan.js';

async function audit(client, action, id, staffId) {
  await client.query(
    `INSERT INTO audit_events (actor_id, action, entity_type, entity_id, occurred_at, summary)
    VALUES ($3, $1, 'orders', $2, now(), 'Lệnh điều hành')`,
    [action, id, staffId]
  );
}
export async function handleOrders(req, path, json, res) {
  const incident = req.incidentId;
  const local = req.user.access_group === 'staff';
  const base = '/api/dieu-hanh/lenh';
  if (path === base && req.method === 'GET') {
    if (new URL(req.url, 'http://localhost').searchParams.get('bell') === '1') {
      // Read committed milestones, without transferring reports or photos to the header.
      const { rows } = await pool.query(
        `SELECT x.id, o.id AS "orderId", o.title, a.name AS area, x.area_id AS "areaId",
          e.kind, e.at AS time
         FROM orders o JOIN order_recipients x ON x.order_id=o.id
         JOIN areas a ON a.id=x.area_id
         CROSS JOIN LATERAL (VALUES ('sent',o.published_at),('received',x.acknowledged_at),
           ('completed',x.reported_at)) e(kind,at)
         WHERE o.incident_id=$1 AND o.status IN ('da_phat','da_dong') AND e.at IS NOT NULL
           AND CASE WHEN $2::boolean THEN x.area_id=$3 AND e.kind='sent'
                    ELSE e.kind<>'sent' END
         ORDER BY e.at DESC,x.id,e.kind LIMIT 100`,
        [incident, local, req.user.area_id]
      );
      return json(res, 200, { data: rows });
    }
    const r = await listOrders(incident, req.user.staff_id, !local, req.user.area_id);
    return json(res, 200, { data: r.rows, incidentId: incident });
  }
  if (req.method !== 'POST') return false;
  if (path === base) {
    if (!req.user.staff_id)
      return json(res, 403, { message: 'Cần liên kết hồ sơ cán bộ trước khi lập lệnh.' });
    const b = await readJson(req);
    if (!orderDraft.safeParse(b).success)
      return json(res, 400, { message: 'Nhập tiêu đề, nội dung và chọn ít nhất một tổ.' });
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await lockActiveIncident(client, incident);
      const ids = [...new Set(b.areaIds)];
      const found = await client.query('SELECT id FROM areas WHERE id=ANY($1::uuid[])', [ids]);
      if (found.rowCount !== ids.length) {
        await client.query('ROLLBACK');
        return json(res, 400, { message: 'Có tổ dân phố chưa tồn tại.' });
      }
      if (b.sourceReportId) {
        const source = await client.query(
          `SELECT id FROM citizen_status_reports WHERE id=$1 AND incident_id=$2 AND status='can_ho_tro'
           AND accepted_at IS NOT NULL AND completed_at IS NULL FOR UPDATE`,
          [b.sourceReportId, incident]
        );
        if (!source.rowCount) {
          await client.query('ROLLBACK');
          return json(res, 409, {
            message: 'Tin nguồn chưa tiếp nhận, đã hoàn thành hoặc khác sự kiện.',
          });
        }
      }
      const order = await client.query(
        `INSERT INTO orders (incident_id, title, summary, status, source_report_id)
        VALUES ($1,$2,$3,'nhap',$4) RETURNING id`,
        [incident, b.title.trim(), b.summary.trim(), b.sourceReportId ?? null]
      );
      const id = order.rows[0].id;
      await client.query(
        `INSERT INTO order_recipients (order_id, area_id)
        SELECT $1, unnest($2::uuid[])`,
        [id, ids]
      );
      req.auditTarget = 'Lệnh nháp · ' + id;
      await audit(client, 'tao_nhap', id, req.user.staff_id);
      await client.query('COMMIT');
      return json(res, 200, { id, message: 'Đã lưu lệnh nháp.' });
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  const match = path.match(/^\/api\/dieu-hanh\/lenh\/([0-9a-f-]{36})$/i);
  if (!match) return false;
  const b = await readJson(req, 210000);
  if (
    local &&
    (!['xac_nhan', 'bao_cao', 'tien_do'].includes(b.action) ||
      !req.user.area_id ||
      b.areaId !== req.user.area_id)
  )
    return json(res, 403, { message: 'Chỉ được phản hồi lệnh của tổ phụ trách.' });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await lockActiveIncident(client, incident);
    const row = await client.query(
      "SELECT status FROM orders WHERE id=$1 AND incident_id=$2 AND ($3::boolean OR (status='da_phat' AND EXISTS(SELECT FROM order_recipients WHERE order_id=$1 AND area_id=$4))) FOR UPDATE",
      [match[1], incident, !local, req.user.area_id]
    );
    if (!row.rowCount) {
      await client.query('ROLLBACK');
      return json(res, 404, { message: 'Không tìm thấy lệnh.' });
    }
    const status = row.rows[0].status;
    const next = orderTransition(b.action, status);
    if (next) {
      if (['duyet', 'phat'].includes(b.action)) {
        const author = await client.query(
          "SELECT actor_id FROM audit_events WHERE entity_type='orders' AND entity_id=$1 AND action='tao_nhap'",
          [match[1]]
        );
        if (
          !['admin', 'truongban', 'chihuypho'].includes(req.user.username) ||
          !req.user.staff_id ||
          (b.action === 'duyet' &&
            (!author.rows[0]?.actor_id || author.rows[0].actor_id === req.user.staff_id))
        ) {
          await client.query('ROLLBACK');
          return json(res, 403, {
            message: 'Cần chỉ huy có hồ sơ, người duyệt khác người lập. Tạo lại nháp nếu thiếu tác giả.',
          });
        }
      }
      if (b.action === 'dong') {
        const pending = await client.query(
          'SELECT count(*)::int AS n FROM order_recipients WHERE order_id=$1 AND reported_at IS NULL',
          [match[1]]
        );
        if (pending.rows[0].n) {
          await client.query('ROLLBACK');
          return json(res, 409, { message: 'Còn tổ chưa báo cáo.' });
        }
      }
      await client.query(
        `UPDATE orders SET status=$1,
        approved_by=CASE WHEN $2='duyet' THEN $4 ELSE approved_by END,
        published_at=CASE WHEN $2='phat' THEN now() ELSE published_at END WHERE id=$3`,
        [next[1], b.action, match[1], req.user.staff_id]
      );
      if (b.action === 'phat') await notify(client, 'lenh_da_phat', incident);
    } else if (status === 'da_phat' && b.action === 'tien_do') {
      const parsed = fieldUpdate.safeParse(b);
      if (!parsed.success) {
        await client.query('ROLLBACK');
        return json(res, 400, { message: 'Kiểm tra tiến độ và lực lượng huy động.' });
      }
      const plan = parsed.data.evacuation;
      if (plan) {
        const {
          rows: [site],
        } = await client.query('SELECT code,name FROM sites WHERE id=$1 AND NOT is_example FOR SHARE', [
          plan.siteId,
        ]);
        if (!site) {
          await client.query('ROLLBACK');
          return json(res, 409, { message: 'Điểm tiếp nhận không còn khả dụng.' });
        }
        Object.assign(plan, site);
      }
      const result = await client.query(
        `UPDATE order_recipients SET progress=progress||jsonb_build_array($3::jsonb||jsonb_build_object('at',now()))
      WHERE order_id=$1 AND area_id=$2 AND acknowledged_at IS NOT NULL AND reported_at IS NULL RETURNING id`,
        [match[1], b.areaId, { ...parsed.data, actor: req.user.username }]
      );
      if (!result.rowCount) {
        await client.query('ROLLBACK');
        return json(res, 409, { message: 'Cần nhận lệnh và chưa hoàn thành để cập nhật.' });
      }
    } else if (status === 'da_phat' && orderReply.safeParse(b).success) {
      let result;
      if (b.action === 'xac_nhan') {
        result = await client.query(
          `UPDATE order_recipients SET acknowledged_at=now(),acknowledged_by=$3,ack_staff=(SELECT staff_id FROM users WHERE id=$3)
          WHERE order_id=$1 AND area_id::text=$2 AND acknowledged_at IS NULL RETURNING id`,
          [match[1], b.areaId, req.user.id]
        );
      } else {
        if (!orderReport.safeParse(b).success) {
          await client.query('ROLLBACK');
          return json(res, 400, { message: 'Nhập báo cáo tối đa 2.000 ký tự.' });
        }
        result = await client.query(
          `UPDATE order_recipients SET report=$1,result_data=$5, reported_at=now(),reported_by=$4,report_staff=(SELECT staff_id FROM users WHERE id=$4)
          WHERE order_id=$2 AND area_id::text=$3 AND acknowledged_at IS NOT NULL AND reported_at IS NULL RETURNING id`,
          [b.report.trim(), match[1], b.areaId, req.user.id, b.result ?? null]
        );
      }
      if (result.rowCount && b.action === 'bao_cao') {
        await client.query(
          "INSERT INTO notifications(incident_id,event_type,recipient_ref,channel,status,sent_at) VALUES($1,'hoan_thanh',$2,'trong_ung_dung','moi',now())",
          [incident, result.rows[0].id]
        );
      }
      if (!result.rowCount) {
        await client.query('ROLLBACK');
        return json(res, 409, { message: 'Tổ chưa xác nhận hoặc đã báo cáo.' });
      }
    } else {
      await client.query('ROLLBACK');
      return json(res, 409, { message: 'Lệnh chưa ở trạng thái phù hợp.' });
    }
    req.auditTarget =
      'Lệnh ' +
      match[1] +
      ' · ' +
      b.action +
      (['xac_nhan', 'bao_cao'].includes(b.action)
        ? (local ? ' · tại tổ ' : ' · ghi hộ tổ ') + b.areaId
        : '');
    await audit(client, b.action, match[1], req.user.staff_id);
    await client.query('COMMIT');
    return json(res, 200, { message: 'Đã cập nhật lệnh.' });
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
