import { readStaffDirectory } from '../directory/staff-repository.js';
import { createStaff } from '../directory/staff-service.js';
import { readJson } from '../shared/http-errors.js';
export async function handleStaff(req, path, json, res) {
  if (path !== '/api/dieu-hanh/can-bo') return false;
  if (req.method === 'GET') return json(res, 200, await readStaffDirectory());
  if (req.method === 'POST') return json(res, 200, await createStaff(req, await readJson(req, 8000)));
  return false;
}
