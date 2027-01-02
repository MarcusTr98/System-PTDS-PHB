import { z } from 'zod';
import { pool } from '../db/database.js';
import { withIncidentTransaction } from '../db/incident-transaction.js';
import { HttpError, readJson } from '../shared/http-errors.js';
import { id, nameOf, latitude, longitude, validate, dutyPhone } from '../shared/schemas.js';

const optionalText = (n) => z.string().trim().max(n).default('');
const details = z
  .strictObject({
    approximate: z.boolean().optional(),
    publishPoint: z.boolean().default(false),
    published: z.boolean().default(false),
    publicPhone: dutyPhone
      .or(z.string().regex(/^(?:1800|1900)\d{4,6}$/))
      .or(z.literal(''))
      .default(''),
    address: optionalText(250),
    contact: optionalText(100),
    phone: dutyPhone.or(z.literal('')).default(''),
    duties: optionalText(500),
    equipment: optionalText(500),
    vehicles: optionalText(300),
    personnel: z.int().min(0).max(100000).nullish(),
    state: z.enum(['Chưa xác nhận', 'Sẵn sàng', 'Đang huy động', 'Tạm ngừng']),
    latitude: latitude.nullish(),
    longitude: longitude.nullish(),
    source: z
      .url({ protocol: /^https?$/ })
      .max(1000)
      .or(z.literal(''))
      .default(''),
    verified: z.iso.date().or(z.literal('')).default(''),
  })
  .refine((d) => !d.publishPoint || (d.published && d.latitude != null && d.longitude != null))
  .refine((d) => (d.latitude == null) === (d.longitude == null));
const existing = { id, version: z.int().positive() };
const unit = {
  name: nameOf(100),
  category: z.enum([
    'Công an',
    'Y tế',
    'PCCC và CNCH',
    'Điện lực',
    'Môi trường',
    'Thoát nước',
    'Vận chuyển và sơ tán',
    'Chính quyền',
    'Khác',
  ]),
  details,
};
const changes = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('add'), ...unit }),
  z.strictObject({ action: z.literal('edit'), ...existing, ...unit }),
  z.strictObject({ action: z.literal('remove'), ...existing }),
  z.strictObject({
    action: z.literal('request'),
    incidentId: id,
    partnerId: id,
    ticketId: id.nullable(),
    id,
    request: nameOf(500),
  }),
  z.strictObject({ action: z.literal('finish'), incidentId: id, id, result: nameOf(500) }),
]);
const conflict = () => new HttpError(409, 'Dữ liệu đã thay đổi. Hãy tải lại và kiểm tra.');
async function coordinate(b) {
  return withIncidentTransaction(pool, b.incidentId, async (db) => {
    if (b.action === 'finish')
      return db.query(
        'UPDATE partner_requests SET result=$3,finished_at=now() WHERE id=$1 AND incident_id=$2 AND finished_at IS NULL RETURNING id',
        [b.id, b.incidentId, b.result]
      );
    if (b.ticketId) {
      const ticket = await db.query(
        'SELECT id FROM citizen_status_reports WHERE id=$1 AND incident_id=$2 AND completed_at IS NULL FOR SHARE',
        [b.ticketId, b.incidentId]
      );
      if (!ticket.rowCount) throw conflict();
    }
    return db.query(
      `INSERT INTO partner_requests(id,incident_id,partner_id,unit_name,ticket_id,request)
 SELECT $1,$2,id,name,$4,$5 FROM partners WHERE id=$3 AND NOT archived AND details->>'state'<>'Tạm ngừng'
 ON CONFLICT DO NOTHING RETURNING id`,
      [b.id, b.incidentId, b.partnerId, b.ticketId, b.request]
    );
  });
}
export async function publicPartners(req, res, json) {
  if (req.method !== 'GET') throw new HttpError(405, 'Chỉ hỗ trợ đọc danh mục.');
  const { rows } = await pool.query(`SELECT id,name,category,details->>'address' AS address,
 details->>'publicPhone' AS phone, details @> '{"approximate":true}' AS approximate,
 CASE WHEN details @> '{"publishPoint":true}' AND jsonb_typeof(details->'latitude')='number'
 AND jsonb_typeof(details->'longitude')='number'
 THEN jsonb_build_array(details->'latitude',details->'longitude') END AS point FROM partners
 WHERE NOT archived AND details->'published'='true'::jsonb ORDER BY category,name,id`);
  return json(res, 200, {
    rows: rows.map(({ point, approximate, ...row }) =>
      point ? { ...row, point, ...(approximate ? { approximate: true } : {}) } : row
    ),
  });
}
export async function partners(req, res, json) {
  const command = req.user?.access_group === 'command';
  const manage = command && ['admin', 'truongban', 'chihuypho'].includes(req.user.username);
  if (req.method === 'GET') {
    const { rows } = await pool.query(
      `SELECT id,name,category,version,CASE WHEN $1 THEN details WHEN details @> '{"published":true}' THEN details-'contact'-'phone' ELSE details-'contact'-'phone'-'publicPhone' END AS details FROM partners WHERE NOT archived ORDER BY category,name,id`,
      [command]
    );
    const requests = command
      ? (
          await pool.query(
            `SELECT r.* FROM partner_requests r JOIN incidents i ON i.id=r.incident_id WHERE i.status='dang_dien_ra' AND i.mode='thuc' ORDER BY r.created_at DESC,r.id`
          )
        ).rows
      : [];
    return json(res, 200, { rows, manage, requests });
  }
  if (req.method !== 'POST') throw new HttpError(405, 'Sai phương thức.');
  if (!command) throw new HttpError(403, 'Chỉ BCH được điều phối.');
  const b = validate(changes, await readJson(req, 16000));
  let result;
  if (b.incidentId) result = await coordinate(b);
  else {
    if (!manage) throw new HttpError(403, 'Không có quyền sửa danh mục.');
    try {
      if (b.action === 'remove')
        result = await pool.query(
          'UPDATE partners SET archived=true,version=version+1 WHERE id=$1 AND version=$2 AND NOT archived RETURNING id',
          [b.id, b.version]
        );
      else if (b.action === 'add')
        result = await pool.query(
          'INSERT INTO partners(name,category,details) VALUES($1,$2,$3) RETURNING id',
          [b.name, b.category, b.details]
        );
      else
        result = await pool.query(
          'UPDATE partners SET name=$3,category=$4,details=$5,version=version+1 WHERE id=$1 AND version=$2 AND NOT archived RETURNING id',
          [b.id, b.version, b.name, b.category, b.details]
        );
    } catch (e) {
      if (e.code === '23505') throw new HttpError(409, 'Tên đơn vị đã có trong danh mục.');
      throw e;
    }
  }
  if (!result.rowCount) throw conflict();
  req.auditTarget = b.action + ' ' + result.rows[0].id;
  return json(res, 200, { id: result.rows[0].id });
}
