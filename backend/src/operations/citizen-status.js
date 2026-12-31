import { contest } from '../config/env.js';
import { dutyPhone, validate } from '../shared/schemas.js';
import { citizenDraft } from './schemas.js';
import {
  withIncidentTransaction,
  withTransaction,
  IncidentConflict,
} from '../db/incident-transaction.js';
import { networkLimit } from '../auth/rate-limit.js';
import { hashCode } from '../realtime/request.js';
import { wakeHelp } from '../realtime/notifications.js';
import { readJson } from '../shared/http-errors.js';
import { pool, preview } from '../db/database.js';
import { currentIncident } from './su-kien.js';

export async function handleCitizenStatus(req, path, json, res) {
  if (path !== '/api/cong-dan/trang-thai') return false;
  if (req.method === 'GET') {
    const incident = await currentIncident();
    return json(res, 200, {
      data: {
        exercise: !!preview || process.env.NODE_ENV !== 'production',
        duty: dutyPhone.safeParse(process.env.DUTY_PHONE).data ?? null,
        accepting: true,
        incident: incident ? { id: incident.id, name: incident.name } : null,
      },
    });
  }
  if (req.method !== 'POST') return false;
  await networkLimit(req, 'status', 150);
  const body = validate(
    citizenDraft,
    await readJson(req, 195000),
    'Kiểm tra mã gửi, trạng thái, số người, số gọi lại và vị trí. Nếu chưa biết vị trí, hãy xác nhận gửi ngoại lệ.'
  );
  const incident = await currentIncident();
  const staleQr = () =>
    json(res, 409, { message: 'Mã QR không còn hiệu lực. Hãy quét mã của sự kiện đang mở.' });
  if (body.fromQr && (!incident || body.incidentId !== incident.id)) return staleQr();
  const urgent = body.urgent ?? false;
  if (
    body.areaId &&
    !(await pool.query('SELECT FROM areas WHERE id=$1 AND NOT is_example', [body.areaId])).rowCount
  )
    return json(res, 400, { message: 'Kiểm tra lại tổ dân phố.' });
  const requestId = body.requestId;
  let duty = body.incidentId == null && (!incident || body.duty === true);
  if (body.incidentId && body.incidentId !== incident?.id) {
    duty = !!(
      await pool.query("SELECT 1 FROM incidents WHERE id=$1 AND mode='thuc' AND status='da_ket_thuc'", [
        body.incidentId,
      ])
    ).rowCount;
  }
  if (!duty && (!incident || body.incidentId !== incident.id))
    return json(res, 409, { message: 'Sự kiện đã thay đổi. Hãy tải lại trang.' });
  const receipt = body.code ? hashCode(body.code) : null;
  const fingerprint = hashCode(
    JSON.stringify([
      body.incidentId ?? null,
      receipt,
      body.status,
      body.peopleCount,
      urgent,
      body.areaId ?? null,
      body.latitude ?? null,
      body.longitude ?? null,
      body.landmark?.trim() || null,
      body.details?.trim() || null,
      ...(body.caseKind || body.pointRole ? [body.caseKind ?? null, body.pointRole ?? null] : []),
      ...(body.photo ? [body.photo] : []),
      ...(body.callback ? [body.callback] : []),
    ])
  );
  const save = async (client) => {
    // Enqueue only newly inserted requests, in the same database round trip.
    return client.query(
      `WITH saved AS (INSERT INTO citizen_status_reports
    (incident_id,request_id,status,people_count,area_id,latitude,longitude,landmark,details,receipt_hash,urgent,submission_hash,callback_phone,case_kind,point_role,scene_photo)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    ON CONFLICT DO NOTHING RETURNING id,created_at,status),
    queued AS (
      INSERT INTO help_jobs(report_id)
      SELECT id FROM saved WHERE status='can_ho_tro' AND NOT $17::boolean
    )
    SELECT id,created_at FROM saved`,
      [
        duty ? null : incident.id,
        requestId,
        body.status,
        body.peopleCount,
        body.areaId || null,
        body.latitude ?? null,
        body.longitude ?? null,
        body.landmark?.trim() || null,
        body.details?.trim() || null,
        receipt,
        urgent,
        fingerprint,
        body.callback ?? null,
        body.caseKind ?? null,
        body.pointRole ?? null,
        body.photo ?? null,
        contest,
      ]
    );
  };
  let result;
  try {
    result = duty
      ? await withTransaction(pool, save)
      : await withIncidentTransaction(pool, incident.id, save);
  } catch (e) {
    if (!(e instanceof IncidentConflict)) throw e;
    if (body.fromQr) return staleQr();
    duty = true;
    result = await withTransaction(pool, save);
  }
  if (result.rowCount) {
    req.auditTarget = result.rows[0].id;
    if (body.status === 'can_ho_tro') wakeHelp();
  }
  if (result.rowCount)
    return json(res, 201, {
      data: { id: result.rows[0].id, createdAt: result.rows[0].created_at, status: 'da_gui' },
    });
  const replay = await pool.query(
    'SELECT id,created_at FROM citizen_status_reports WHERE request_id=$1 AND submission_hash=$2',
    [requestId, fingerprint]
  );
  if (replay.rowCount)
    return json(res, 200, {
      data: { id: replay.rows[0].id, createdAt: replay.rows[0].created_at, status: 'da_gui_truoc_do' },
    });
  const old = await pool.query(
    `SELECT id,created_at,incident_id,transferred_at,status,people_count FROM citizen_status_reports
    WHERE request_id=$1 AND (submission_hash IS NULL OR incident_id IS NOT NULL) AND urgent=$8 AND receipt_hash IS NOT DISTINCT FROM $2 AND area_id IS NOT DISTINCT FROM $3
    AND latitude IS NOT DISTINCT FROM $4 AND longitude IS NOT DISTINCT FROM $5
    AND landmark IS NOT DISTINCT FROM $6 AND details IS NOT DISTINCT FROM $7 AND callback_phone IS NOT DISTINCT FROM $9 AND case_kind IS NOT DISTINCT FROM $10 AND point_role IS NOT DISTINCT FROM $11 AND scene_photo IS NOT DISTINCT FROM $12`,
    [
      requestId,
      receipt,
      body.areaId || null,
      body.latitude ?? null,
      body.longitude ?? null,
      body.landmark?.trim() || null,
      body.details?.trim() || null,
      urgent,
      body.callback ?? null,
      body.caseKind ?? null,
      body.pointRole ?? null,
      body.photo ?? null,
    ]
  );
  if (
    !old.rowCount ||
    (duty
      ? old.rows[0].incident_id &&
        old.rows[0].incident_id !== body.incidentId &&
        !old.rows[0].transferred_at
      : old.rows[0].incident_id !== incident.id) ||
    old.rows[0].status !== body.status ||
    old.rows[0].people_count !== body.peopleCount
  )
    return json(res, 409, { message: 'Mã gửi đã được dùng cho một báo cáo khác.' });
  return json(res, 200, {
    data: { id: old.rows[0].id, createdAt: old.rows[0].created_at, status: 'da_gui_truoc_do' },
  });
}

export async function completeCitizenReport(req, id, json, res) {
  const result = await withIncidentTransaction(pool, req.incidentId, async (client) => {
    await client.query(
      'SELECT id FROM citizen_status_reports WHERE id=$1 AND incident_id=$2 FOR UPDATE',
      [id, req.incidentId]
    );
    return client.query(
      `UPDATE citizen_status_reports SET completed_at=now()
      WHERE id=$1 AND incident_id=$2 AND status='can_ho_tro' AND accepted_at IS NOT NULL AND completed_at IS NULL
      AND NOT EXISTS(SELECT FROM sos_reports WHERE citizen_report_id=$1)`,
      [id, req.incidentId]
    );
  });
  req.auditTarget = 'Hỗ trợ tại chỗ · ' + id;
  return result.rowCount
    ? json(res, 200, { message: 'Đã hoàn thành.' })
    : json(res, 409, { message: 'Tin không còn chờ hỗ trợ.' });
}
