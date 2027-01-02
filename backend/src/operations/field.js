import { validate } from '../shared/schemas.js';
import { reportContent, hazardDraft, hazardDecision, reportClaim } from './schemas.js';
import { fieldHazards, reportHistory } from './read-repository.js';
import { limit } from '../realtime/request.js';
import { pool } from '../db/database.js';
import { readJson, HttpError } from '../shared/http-errors.js';
import { withIncidentTransaction } from '../db/incident-transaction.js';
import { currentIncident } from './su-kien.js';
import { reportSnapshot } from './reports.js';

export async function field(req, path, json, res) {
  const post = req.method === 'POST';
  const actor = req.user?.username;
  const send = (data) => json(res, 200, { data });
  if (path === '/api/nguy-co' && post) {
    limit(req, 'hazard', 5);
    const { kind, note, lat, lng, incident } = validate(
      hazardDraft,
      await readJson(req, 3000),
      'Kiểm tra sự kiện, vị trí và mô tả nguy cơ.'
    );
    if (incident !== (await currentIncident())?.id)
      throw new HttpError(400, 'Kiểm tra sự kiện, vị trí và mô tả nguy cơ.');
    await withIncidentTransaction(pool, incident, async (c) => {
      await c.query('SELECT pg_advisory_xact_lock(827310)');
      const result = await c.query(
        `INSERT INTO field_hazards(incident_id,kind,note,lat,lng)
        SELECT $1,$2,$3,$4,$5 WHERE NOT EXISTS(SELECT FROM field_hazards WHERE incident_id=$1 AND kind=$2
        AND abs(lat-$4)<0.0003 AND abs(lng-$5)<0.0003 AND created_at>now()-interval '10 minutes')`,
        [incident, kind, note.trim(), lat, lng]
      );
      if (!result.rowCount) throw new HttpError(409, 'Đã có tin tương tự tại đây trong 10 phút qua.');
    });
    return send(true);
  }
  if (path === '/api/nguy-co' && req.method === 'PATCH') {
    if (!['admin', 'truongban', 'chihuypho'].includes(actor))
      throw new HttpError(403, 'Chỉ IT và lãnh đạo BCH được sửa vị trí.');
    const { id, kind, note, lat, lng, incident } = validate(
      hazardDraft.extend({ id: hazardDecision.shape.id }),
      await readJson(req, 3000),
      'Kiểm tra điểm nguy cơ.'
    );
    const changed = await withIncidentTransaction(pool, incident, (c) =>
      c.query(
        'UPDATE field_hazards SET kind=$1,note=$2,lat=$3,lng=$4,approved=NULL,reviewer=NULL,reviewed_at=NULL WHERE id=$5 AND incident_id=$6 AND approved IS NOT FALSE',
        [kind, note, lat, lng, id, incident]
      )
    );
    if (!changed.rowCount) throw new HttpError(409, 'Tin không còn hiệu lực.');
    return send(true);
  }
  if (path === '/api/nguy-co' && req.method === 'GET') {
    const incident = await currentIncident();
    return send((await fieldHazards(incident?.id)).rows);
  }
  if (path === '/api/duyet' && post) {
    const { id, approved } = validate(
      hazardDecision,
      await readJson(req, 512),
      'Chọn kết quả xác minh.'
    );
    await withIncidentTransaction(pool, (await currentIncident())?.id, async (c) => {
      const row = (
        await c.query(
          `UPDATE field_hazards SET approved=$2, reviewer=$3,reviewed_at=now()
        WHERE id::text=$1 AND (approved IS NULL OR (approved AND NOT $2)) AND incident_id IN (SELECT id FROM incidents WHERE status='dang_dien_ra' AND mode='thuc') RETURNING *`,
          [id, approved, actor]
        )
      ).rows[0];
      if (!row) throw new HttpError(409, 'Tin không còn chờ duyệt.');
    });
    return send(true);
  }
  if (path === '/api/nhan-tin' && post) {
    const { id, incidentId, assignArea } = validate(
      reportClaim,
      await readJson(req, 512),
      'Kiểm tra lại tin và sự kiện.',
      409
    );
    if (assignArea) {
      if (req.user?.access_group !== 'command') throw new HttpError(403, 'Chỉ BCH được gán tổ.');
      const updated = await withIncidentTransaction(pool, incidentId, async (c) => {
        const report = await c.query(
          "UPDATE citizen_status_reports SET area_id=$2 WHERE id=$1 AND incident_id=$3 AND area_id IS NULL AND completed_at IS NULL AND status='can_ho_tro' AND EXISTS(SELECT FROM areas WHERE id=$2 AND NOT is_example) RETURNING id",
          [id, assignArea, incidentId]
        );
        if (report.rowCount)
          await c.query(
            'UPDATE sos_reports SET area_id=$2 WHERE citizen_report_id=$1 AND area_id IS NULL',
            [id, assignArea]
          );
        return report;
      });
      if (!updated.rowCount)
        throw new HttpError(409, 'Tin đã thay đổi hoặc tổ không khả dụng. Hãy tải lại.');
      req.auditTarget = 'Gán tổ · ' + id + ' · ' + assignArea;
      return send(true);
    }
    const result = await withIncidentTransaction(pool, (await currentIncident())?.id, async (c) => {
      const accepted = await c.query(
        `UPDATE citizen_status_reports SET accepted_at=now(),accepted_by=$2 WHERE id::text=$1 AND incident_id::text=$3
       AND accepted_at IS NULL AND completed_at IS NULL AND status='can_ho_tro'
       AND incident_id IN (SELECT id FROM incidents WHERE status='dang_dien_ra' AND mode='thuc') RETURNING id`,
        [id, req.user.id, incidentId]
      );
      if (accepted.rowCount)
        await c.query('DELETE FROM help_jobs WHERE report_id=$1', [accepted.rows[0].id]);
      return accepted;
    });
    if (!result.rowCount) throw new HttpError(409, 'Tin đã được tiếp nhận hoặc đã đóng.');
    req.auditTarget = 'Tiếp nhận tin · ' + id;
    return send(true);
  }
  if (path === '/api/kho' && (post || req.method === 'GET')) {
    const b = post ? await readJson(req, 1500000) : {};
    const id = post ? b.incident : new URL(req.url, 'http://localhost').searchParams.get('id');
    if (
      !(
        await pool.query(
          "SELECT FROM incidents WHERE id::text=$1 AND (mode='thuc' OR (mode='dien_tap' AND status='da_ket_thuc'))",
          [id]
        )
      ).rowCount
    )
      throw new HttpError(400, 'Chọn sự kiện.');
    if (post) {
      validate(reportContent, b, 'Nhập nội dung báo cáo tối đa 10.000 ký tự.');
      const {
        hazards,
        needs,
        tasks,
        coordination,
        districts,
        sites,
        reports,
        incident,
        updatedAt,
        citizens,
        areas,
        revision,
      } = await reportSnapshot(id);
      const districtIds = new Set(districts.map((d) => d.id));
      const selected = new Set(b.form?.ids);
      if (
        b.form &&
        (!b.revision ||
          b.form.ids.some((key) => !districtIds.has(key)) ||
          selected.size !== b.form.ids.length ||
          Object.keys(b.form.losses ?? {}).some((key) => !selected.has(key)) ||
          Object.keys(b.form.changes).some((key) => !selected.has(key)))
      )
        throw new HttpError(400, 'Kiểm tra lại tổ và số liệu.');
      if (b.revision !== undefined && b.revision !== revision)
        throw new HttpError(
          409,
          'Số liệu đã thay đổi. Bấm Cập nhật báo cáo và đối chiếu lại trước khi lưu.'
        );
      const totals = { an_toan: 0, can_ho_tro: 0, done: 0 };
      for (const r of citizens) totals[r.completed_at ? 'done' : r.status] += r.people_count;
      await pool.query(
        'INSERT INTO report_versions(incident_id,author,content,snapshot) VALUES($1,$2,$3,$4)',
        [
          id,
          actor,
          b.content.trim(),
          {
            hazards,
            needs,
            tasks,
            coordination,
            districts,
            sites,
            reports,
            incident,
            updatedAt,
            totals,
            areas,
            form: b.form,
          },
        ]
      );
    }
    return send((await reportHistory(id)).rows);
  }
  throw new HttpError(405, 'Phương thức không hỗ trợ.');
}
