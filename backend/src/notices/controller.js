import { contest } from '../config/env.js';
import { readJson } from '../shared/http-errors.js';
import { latest, activeAlerts, saveAlert } from './repository.js';
import { publish, topics, actionSchema } from './service.js';
export async function handlePublicNotices(req, json, res) {
  if (req.method === 'GET') {
    const [r, alerts] = await Promise.all([latest(), activeAlerts()]);
    return json(res, 200, {
      data: r.rows,
      alerts: alerts.rows,
      topics,
      simulation: process.env.HB_MODE === 'preview' || process.env.NODE_ENV !== 'production',
    });
  }
  if (req.method !== 'POST') return false;
  if (req.user?.access_group !== 'command')
    return json(res, 403, { message: 'Chỉ Ban chỉ huy được công bố.' });
  if (contest)
    return json(res, 403, {
      message: 'Hội thi chỉ cho xem trước, không công bố thông báo hoặc cảnh báo.',
    });
  const body = await readJson(req, 24000);
  if (body?.action !== undefined) {
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success)
      return json(res, 400, { message: 'Kiểm tra nội dung, khu vực, hạn và xác nhận công bố.' });
    const result = await saveAlert(parsed.data);
    if (!result.rowCount) return json(res, 409, { message: 'Cảnh báo đã hết hạn hoặc được gỡ.' });
    req.auditTarget = parsed.data.action + ' ' + result.rows[0].id;
    return json(res, 200, { id: result.rows[0].id });
  }
  if (!(await publish(body))) return json(res, 400, { message: 'Nhập tiêu đề và nội dung.' });
  return json(res, 200, { message: 'Đã công bố thông báo.' });
}
