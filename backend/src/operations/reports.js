import { reportSnapshot } from '../reports/service.js';
export { reportSnapshot };
export async function preliminaryReport(incident, json, res) {
  if (!incident) return json(res, 409, { message: 'Chưa mở sự kiện điều hành.' });
  const data = await reportSnapshot(incident);
  if (!data.incident) return json(res, 404, { message: 'Không tìm thấy sự kiện.' });
  return json(res, 200, { data });
}
