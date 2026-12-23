import { readJson } from '../shared/http-errors.js';
import { PendingWork } from './service.js';
export async function writeIncident(repository, action, req, res, json) {
  const body = await readJson(req, 2000);
  try {
    const message = await action(repository, body);
    return json(res, 200, { message });
  } catch (error) {
    if (error instanceof PendingWork)
      return json(res, error.status, { message: error.message, pending: error.pending });
    throw error;
  }
}
