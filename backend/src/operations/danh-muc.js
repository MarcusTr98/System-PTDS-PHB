import { readJson } from '../shared/http-errors.js';
import { pool } from '../db/database.js';
import { catalogRepository } from '../directory/repository.js';
import { addCatalogItem } from '../directory/catalog.js';
const repository = catalogRepository(pool);
const paths = new Map([
  ['/api/danh-muc/vai-tro', 'roles'],
  ['/api/danh-muc/diem', 'sites'],
  ['/api/danh-muc/doi', 'teams'],
]);
export async function handleDirectory(req, path, json, res) {
  const kind = paths.get(path);
  if (!kind) return false;
  if (req.method === 'GET') return json(res, 200, { data: await repository.list(kind) });
  if (req.method !== 'POST' || kind === 'roles') return false;
  req.auditTarget = await addCatalogItem(repository, kind, await readJson(req, 4000));
  return json(res, 200, { message: 'Đã thêm danh mục.' });
}
