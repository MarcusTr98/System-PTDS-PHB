import { z } from 'zod';
import { pool } from '../db/database.js';
import { withIncidentTransaction } from '../db/incident-transaction.js';
import { HttpError, readJson } from '../shared/http-errors.js';

const base = z.object({ id: z.uuid(), incidentId: z.uuid(), note: z.string().trim().min(1).max(1000) });
const review = z.discriminatedUnion('step', [
  base.extend({
    step: z.literal('verification'),
    kind: z.enum(['Cháy nổ', 'Ngập lụt', 'Khác']),
    risk: z.enum(['Khẩn cấp', 'Cao', 'Thông thường']),
  }),
  base.extend({ step: z.literal('briefing') }),
  base.extend({ step: z.literal('directive') }),
]);
export async function reviewReport(req, res, json) {
  if (req.method !== 'POST') throw new HttpError(405, 'Chỉ nhận POST.');
  if (req.user?.access_group !== 'command') throw new HttpError(403, 'Chỉ dành cho BCH.');
  const parsed = review.safeParse(await readJson(req, 6000));
  if (!parsed.success) throw new HttpError(400, 'Kiểm tra nội dung và phân loại tin.');
  const { id, incidentId, step, ...fields } = parsed.data;
  await withIncidentTransaction(pool, incidentId, async (client) => {
    const {
      rows: [row],
    } = await client.query(
      `SELECT verification,briefing,directive FROM citizen_status_reports
 WHERE id=$1 AND incident_id=$2 AND accepted_at IS NOT NULL AND completed_at IS NULL AND status='can_ho_tro' FOR UPDATE`,
      [id, incidentId]
    );
    if (
      !row ||
      row[step] ||
      (step === 'briefing' && !row.verification) ||
      (step === 'directive' && !row.briefing)
    )
      throw new HttpError(409, 'Trạng thái tin đã thay đổi. Hãy cập nhật lại.');
    if (step === 'directive' && row.briefing.actor === req.user.id)
      throw new HttpError(403, 'Cần chỉ huy khác với người gửi báo cáo.');
    // Only the three literal column names validated above are allowed.
    await client.query(
      `UPDATE citizen_status_reports SET ${step}=$2::jsonb || jsonb_build_object('at',now()) WHERE id=$1`,
      [id, { ...fields, actor: req.user.id, account: req.user.username }]
    );
  });
  req.auditTarget = id;
  return json(res, 200, { ok: true });
}
