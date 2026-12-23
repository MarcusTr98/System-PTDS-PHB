import { preliminaryReport } from '../operations/reports.js';
import { currentIncident } from '../operations/su-kien.js';
import { situation, incidents, metrics } from './read-repository.js';
export async function readOperations(req, path, res, json) {
  if (path === '/api/tinh-hinh' && req.method === 'GET') {
    const incident = await currentIncident();
    const rows = incident ? (await situation(incident, req.user)).rows : [];
    return json(res, 200, { incident, rows });
  }
  if (path === '/api/bao-cao/su-kien' && req.method === 'GET') {
    const result = await incidents();
    return json(res, 200, { data: result.rows });
  }
  if (path === '/api/bao-cao/so-bo' && req.method === 'GET') {
    const id = new URL(req.url, 'http://localhost').searchParams.get('incident');
    if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))
      return json(res, 400, { message: 'Chọn sự kiện cần tổng hợp.' });
    return await preliminaryReport(id, json, res);
  }
  if (path === '/api/dieu-hanh/chi-so' && req.method === 'GET') {
    const r = await metrics(req.incidentId);
    return json(res, 200, { data: r.rows[0] });
  }
  return false;
}
