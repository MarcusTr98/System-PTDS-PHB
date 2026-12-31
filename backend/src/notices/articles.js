import { z } from 'zod';
import { withTransaction } from '../db/incident-transaction.js';
import { pool } from '../db/database.js';
import { HttpError, readJson } from '../shared/http-errors.js';

const target = { id: z.uuid(), revision: z.int().positive() };
const categories = [
  'Tin chung',
  'Phòng chống cháy nổ',
  'Thiên tai',
  'Cứu hộ cứu nạn',
  'Thời tiết',
  'Y tế và dịch bệnh',
  'Môi trường',
  'An toàn cộng đồng',
];
const fields = {
  category: z.enum(categories).optional(),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(20000),
  caption: z.string().trim().max(300),
};
const image = z.string().max(1000100).startsWith('data:image/jpeg;base64,');
const input = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('publish'), ...fields, photo: image }),
  z.strictObject({ action: z.literal('edit'), ...target, ...fields, photo: image.optional() }),
  z.strictObject({ action: z.literal('feature'), ...target }),
  z.strictObject({ action: z.literal('unfeature'), ...target }),
  z.strictObject({ action: z.literal('remove'), ...target }),
]);

function decodePhoto(value) {
  const encoded = value.slice('data:image/jpeg;base64,'.length);
  const bytes = Buffer.from(encoded, 'base64');
  if (
    bytes.length < 32 ||
    bytes.length > 750000 ||
    bytes.toString('base64') !== encoded ||
    bytes.readUInt16BE(0) !== 0xffd8 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
  )
    throw new HttpError(400, 'Ảnh JPEG không hợp lệ hoặc vượt quá 750 KB.');
  // Accept the baseline JPEG output of the browser canvas.
  for (let pos = 2; pos + 10 < bytes.length && bytes[pos] === 255;) {
    const marker = bytes[pos + 1],
      size = bytes.readUInt16BE(pos + 2);
    if (size < 2 || pos + 2 + size > bytes.length || marker === 0xda) break;
    if (marker === 0xc0 && size >= 11) {
      const height = bytes.readUInt16BE(pos + 5),
        width = bytes.readUInt16BE(pos + 7);
      if (width && height && Math.max(width, height) <= 1600) return bytes;
      break;
    }
    pos += 2 + size;
  }
  throw new HttpError(400, 'Ảnh không hợp lệ. Hãy chọn lại ảnh.');
}
export async function articles(req, res, json) {
  if (req.method === 'GET') {
    const params = new URL(req.url, 'http://localhost').searchParams;
    if (params.has('image')) {
      const id = params.get('image');
      if (!z.uuid().safeParse(id).success) throw new HttpError(400, 'Mã ảnh không hợp lệ.');
      const { rows } = await pool.query('SELECT photo FROM portal_articles WHERE id=$1', [id]);
      if (!rows.length) throw new HttpError(404, 'Ảnh không còn trên cổng tin.');
      res.setHeader('Content-Type', 'image/jpeg');
      return res.end(rows[0].photo);
    }
    if (params.has('index')) {
      const { rows } =
        await pool.query(`SELECT id,category,title, left(body,240) AS summary, published_at,revision,featured
        FROM portal_articles ORDER BY published_at DESC,id DESC`);
      return json(res, 200, { data: rows });
    }
    if (params.has('id')) {
      const id = params.get('id');
      if (!z.uuid().safeParse(id).success) throw new HttpError(400, 'Mã bài không hợp lệ.');
      const { rows } = await pool.query(
        'SELECT id,category,title,body,caption,published_at,revision,featured FROM portal_articles WHERE id=$1',
        [id]
      );
      if (!rows.length) throw new HttpError(404, 'Bài viết đã được gỡ.');
      return json(res, 200, { data: rows[0] });
    }
    const page = Number(params.get('page') ?? 1);
    if (!Number.isSafeInteger(page) || page < 1 || page > 1000000)
      throw new HttpError(400, 'Trang không hợp lệ.');
    const { rows } = await pool.query(
      `SELECT id,category,title,body,caption,published_at,revision,featured
 FROM portal_articles ORDER BY published_at DESC,id DESC LIMIT 2 OFFSET $1`,
      [(page - 1) * 2]
    );
    const total = await pool.query('SELECT count(*)::int AS n FROM portal_articles');
    return json(res, 200, { data: rows, categories, pages: Math.ceil(total.rows[0].n / 2) });
  }
  if (req.method !== 'POST') throw new HttpError(405, 'Sai phương thức.');
  if (req.user?.access_group !== 'command') throw new HttpError(403, 'Chỉ Ban chỉ huy được đăng tin.');
  const result = input.safeParse(await readJson(req, 1150000));
  if (!result.success) throw new HttpError(400, 'Kiểm tra lại tiêu đề, nội dung và ảnh bài viết.');
  const { action, category, id, title, body, caption, revision, photo } = result.data;
  const bytes = photo === undefined ? null : decodePhoto(photo);
  let saved;
  if (action === 'publish')
    saved = await pool.query(
      'INSERT INTO portal_articles(title,body,caption,photo,category) VALUES($1,$2,$3,$4,$5) RETURNING id',
      [title, body, caption, bytes, category ?? categories[0]]
    );
  else if (action === 'feature' || action === 'unfeature') {
    saved = await withTransaction(pool, async (client) => {
      await client.query('SELECT pg_advisory_xact_lock(734281944)');
      if (action === 'feature')
        await client.query(
          'UPDATE portal_articles SET featured=false,revision=revision+1 WHERE featured AND id<>$1',
          [id]
        );
      const result = await client.query(
        'UPDATE portal_articles SET featured=$3,revision=revision+1 WHERE id=$1 AND revision=$2 AND featured<>$3 RETURNING id',
        [id, revision, action === 'feature']
      );
      if (!result.rowCount) throw new HttpError(409, 'Bài đã thay đổi. Làm mới danh sách để kiểm tra.');
      return result;
    });
  } else if (action === 'edit')
    saved = await pool.query(
      'UPDATE portal_articles SET category=coalesce($7,category),title=$3,body=$4,caption=$5,photo=coalesce($6,photo),revision=revision+1 WHERE id=$1 AND revision=$2 RETURNING id',
      [id, revision, title, body, caption, bytes, category]
    );
  else
    saved = await pool.query('DELETE FROM portal_articles WHERE id=$1 AND revision=$2 RETURNING id', [
      id,
      revision,
    ]);
  if (!saved.rowCount)
    throw new HttpError(409, 'Bài đã thay đổi hoặc đã gỡ. Làm mới danh sách để kiểm tra.');
  req.auditTarget = action + ' ' + saved.rows[0].id;
  return json(res, 200, { id: saved.rows[0].id });
}
