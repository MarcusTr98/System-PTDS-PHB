import { pool } from '../db/database.js';
import { incidentRepository } from '../incidents/repository.js';
import { openIncident, extendIncident, closeIncident } from '../incidents/service.js';
import { writeIncident } from '../incidents/controller.js';
const repository = incidentRepository(pool);
export const currentIncident = repository.current;
const actions = new Map([
  ['/api/su-kien/hien-tai', openIncident],
  ['/api/su-kien/bo-sung', extendIncident],
  ['/api/su-kien/ket-thuc', closeIncident],
]);
export async function handleIncidents(req, path, json, res) {
  if (req.method === 'GET' && path === '/api/su-kien/hien-tai')
    return json(res, 200, { data: await currentIncident() });
  const action = actions.get(path);
  if (req.method !== 'POST' || !action) return false;
  return writeIncident(repository, action, req, res, json);
}
