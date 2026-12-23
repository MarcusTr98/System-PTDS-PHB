import { directoryData } from './service.js';
export async function showDirectory(repository, path, res, json) {
  json(res, 200, await directoryData(repository, path));
}
