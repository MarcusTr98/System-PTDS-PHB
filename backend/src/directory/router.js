import { showDirectory } from './controller.js';
import { directoryRepository } from './repository.js';
export function directoryRouter(pool) {
  const repository = directoryRepository(pool);
  return async function route(path, res, json) {
    if (path !== '/api/tong-quan' && !repository.has(path)) return false;
    await showDirectory(repository, path, res, json);
    return true;
  };
}
