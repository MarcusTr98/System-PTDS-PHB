import { z } from 'zod';
import { HttpError } from '../shared/http-errors.js';
const name = z.string().max(200).trim().min(1);
const site = z
  .object({
    code: z.string().regex(/^[A-Za-z0-9_-]{1,40}$/),
    address: z.string().max(300).nullish(),
    capacity: z.number().int().min(1).max(2147483647).nullish(),
    latitude: z.number().min(-90).max(90).nullish(),
    longitude: z.number().min(-180).max(180).nullish(),
  })
  .refine((row) => (row.latitude == null) === (row.longitude == null));

export async function addCatalogItem(repository, kind, body) {
  const label = name.safeParse(body.name);
  if (!label.success) throw new HttpError(400, 'Nhập tên danh mục.');
  const isSite = kind === 'sites';
  let id;
  if (isSite) {
    const fields = site.safeParse(body);
    if (!fields.success) throw new HttpError(400, 'Kiểm tra mã, sức chứa và cặp tọa độ.');
    id = await repository.addSite(label.data, fields.data);
    if (!id) throw new HttpError(409, 'Mã điểm đã tồn tại.');
  } else id = await repository.addTeam(label.data);
  return (
    (body.source === 'csv' ? 'Nhập CSV · ' : '') +
    (isSite ? 'Điểm sơ tán' : 'Đội hỗ trợ') +
    ' · ' +
    label.data +
    ' · ' +
    id
  );
}
