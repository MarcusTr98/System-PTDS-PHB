import { id, cursor, latitude, longitude } from '../shared/schemas.js';
import { z } from 'zod';
const text = (limit) =>
  z
    .string()
    .max(limit)
    .refine((value) => value.trim().length > 0);
export const orderDraft = z.object({
  title: text(200),
  summary: text(2000),
  areaIds: z.array(id).min(1).max(100),
});
export const rescueDraft = z
  .object({
    requestId: z.string().min(1).max(100),
    areaId: z
      .string()
      .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
      .nullish(),
    latitude: latitude.nullish(),
    longitude: longitude.nullish(),
    landmark: z.string().max(200).nullish(),
    priority: z.enum(['thap', 'thuong', 'cao', 'khan_cap']).nullish(),
    notes: text(1000),
    peopleCount: z.number().int().min(1).max(1000),
  })
  .refine((row) => (row.latitude == null) === (row.longitude == null));
export const citizenDraft = z
  .object({
    requestId: text(100),
    incidentId: id.nullish(),
    duty: z.boolean().optional(),
    callback: z
      .string()
      .trim()
      .regex(/^(0[1-9]\d{8,9}|\+84[1-9]\d{8,9})$/)
      .optional(),
    unknownLocation: z.boolean().optional(),
    code: z.uuid().nullish(),
    status: z.enum(['an_toan', 'can_ho_tro']),
    peopleCount: z.number().int().min(1).max(1000),
    urgent: z.boolean().optional(),
    areaId: z.uuid().nullish(),
    latitude: latitude.nullish(),
    longitude: longitude.nullish(),
    landmark: z.string().max(200).nullish(),
    details: z.string().max(1000).nullish(),
  })
  .refine(
    (r) =>
      (r.latitude == null) === (r.longitude == null) &&
      (!r.urgent || r.status === 'can_ho_tro') &&
      !(r.duty && r.incidentId) &&
      (r.status === 'an_toan'
        ? !r.callback
        : !!(r.latitude != null || r.landmark?.trim() || r.callback || r.unknownLocation))
  );
export const stockChange = z
  .object({
    id,
    requestId: id,
    item: z.enum(['Áo phao', 'Phao']),
    action: z.enum(['Kiểm kê', 'Nhập', 'Xuất']),
    count: z.number().int().min(0).max(1000000),
    note: z.string().max(300),
    expected: z.number().int().nonnegative().nullish(),
  })
  .refine((row) => row.action === 'Kiểm kê' || row.count > 0);
export const scanKey = z.object({ key: id, device: id });
export const scanEntry = z.object({
  requestId: id,
  direction: z.enum(['den', 'di']),
  count: z.number().int().min(1).max(100),
});
export const stockQuery = z.object({ id, before: cursor });
export const logQuery = z.object({
  before: cursor,
  term: z.string().max(80),
  kind: z.enum([
    '',
    'business',
    'visit',
    'login',
    'create',
    'update',
    'delete',
    'import',
    'export',
    'csv',
    'error',
    'other',
  ]),
});
export const hazardDraft = z.object({
  kind: z.enum([
    'Ngập lụt',
    'Sạt lở',
    'Cây có nguy cơ gãy đổ',
    'Cây đổ',
    'Cháy nổ',
    'Cần di dời',
    'Nguy cơ khác',
  ]),
  note: text(300),
  lat: latitude,
  lng: longitude,
  incident: id,
});
export const hazardDecision = z.object({ id, approved: z.boolean() });
export const reportClaim = z.object({ id, incidentId: id, assignArea: id.optional() });

export const siteVisit = z.object({
  direction: z.enum(['den', 'di']),
  count: z.int().min(1).max(1000),
  requestId: text(100).refine((key) => !key.startsWith('qr-')),
});
export const siteNeed = z.object({
  category: z.enum(['nuoc', 'thuc_an', 'y_te', 'dien', 'khac']),
  quantity: z.int().min(1).max(2147483647),
  unit: text(30),
});
export const qrChange = z.object({
  action: z.enum(['rotate', 'revoke']),
  revision: z.string().regex(/^[0-9a-f]{32}$/),
});
export const reportContent = z.object({
  content: text(10000),
  form: z
    .object({
      ids: z.array(z.uuid()).min(1).max(500),
      changes: z.record(
        z.uuid(),
        z
          .object({ people: z.int().min(0).max(100000000), evacuated: z.int().min(0).max(100000000) })
          .strict()
      ),
      author: text(100),
      stage: z.enum(['update', 'final']).optional(),
      recipient: z.string().trim().max(300).optional(),
      damage: z.string().trim().max(4000).optional(),
      recovery: z.string().trim().max(4000).optional(),
    })
    .strict()
    .optional(),
});
export const orderReply = z.object({ action: z.enum(['xac_nhan', 'bao_cao']), areaId: z.string() });
export const orderReport = z.object({
  report: text(2000),
  result: z
    .object({
      people: z.int().min(0).max(1000000),
      evacuated: z.int().min(0).max(1000000),
      location: z.string().max(160),
      photo: z
        .string()
        .max(180000)
        .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/)
        .optional(),
    })
    .strict()
    .optional(),
});
