import { z } from 'zod';
import { validate, latitude, longitude, nameOf } from '../shared/schemas.js';
const presence = z.object({ name: nameOf(80), lat: latitude, lng: longitude });
import { readJson } from '../shared/http-errors.js';
import { randomUUID } from 'node:crypto';
const shared = new Map();
const lifetime = 15 * 60 * 1000;
export async function handlePresence(req, path, json, res) {
  const now = Date.now();
  for (const [id, item] of shared) if (item.expiresAt <= now) shared.delete(id);
  if (req.method === 'GET' && path === '/api/vi-tri-chia-se')
    return json(res, 200, { data: [...shared.entries()].map(([id, item]) => ({ id, ...item })) });
  const match = path.match(/^\/api\/vi-tri-chia-se\/([0-9a-f-]{36})$/i);
  if (req.method === 'DELETE' && match) {
    shared.delete(match[1]);
    return json(res, 200, { message: 'Đã dừng chia sẻ.' });
  }
  if (req.method !== 'POST' || path !== '/api/vi-tri-chia-se') return false;
  const body = validate(presence, await readJson(req, 1000), 'Kiểm tra tên và vị trí.');
  const id = randomUUID();
  shared.set(id, { name: body.name.trim(), lat: body.lat, lng: body.lng, expiresAt: now + lifetime });
  return json(res, 200, { id });
}
