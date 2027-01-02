import { id, cursor, latitude, longitude } from '../shared/schemas.js';
import { z } from 'zod';
const text = (limit) =>
  z
    .string()
    .max(limit)
    .refine((value) => value.trim().length > 0);
export const orderDraft = z.object({
  sourceReportId: z.uuid().optional(),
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
    caseKind: z.enum(['Cháy nổ', 'Ngập lụt', 'Khác']).optional(),
    pointRole: z.enum(['reporter', 'scene']).optional(),
    photo: z
      .string()
      .max(180000)
      .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/)
      .optional(),
    fromQr: z.boolean().optional(),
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
      (!r.pointRole || r.latitude != null) &&
      (!r.photo || r.status === 'can_ho_tro') &&
      (!r.caseKind || r.status === 'can_ho_tro') &&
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
const quantity = z.int().min(0).max(1000000);
const losses = z
  .object({
    deceased: quantity.optional(),
    missing: quantity.optional(),
    injured: quantity.optional(),
    homes: quantity.optional(),
    infrastructure: quantity.optional(),
    assetMillions: z.int().min(0).max(1000000000).optional(),
    verified: z.boolean(),
    source: z.string().trim().max(150),
    recovery: z.string().max(500),
  })
  .strict()
  .refine((r) => !r.verified || !!r.source);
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
      losses: z.record(z.uuid(), losses).optional(),
      appendix: z
        .array(
          z
            .object({
              label: text(160),
              src: z
                .string()
                .max(300000)
                .regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/),
            })
            .strict()
        )
        .max(4)
        .optional(),
      stage: z.enum(['quick', 'update', 'final']).optional(),
      recipient: z.string().trim().max(300).optional(),
      autoNotes: z.boolean().optional(),
      execution: z.string().trim().max(4000).optional(),
      evacuation: z.string().trim().max(4000).optional(),
      logistics: z.string().trim().max(4000).optional(),
      damage: z.string().trim().max(4000).optional(),
      recovery: z.string().trim().max(4000).optional(),
    })
    .strict()
    .optional(),
});
export const fieldUpdate = z.object({
  evacuation: z.object({ siteId: z.uuid(), planned: quantity, moved: quantity }).strict().optional(),
  used: z.string().max(300).optional(),
  areaId: z.uuid(),
  note: text(600),
  unit: z.string().trim().max(100),
  personnel: z.int().min(0).max(100000),
  equipment: z.string().trim().max(200),
  vehicles: z.int().min(0).max(10000),
});
export const orderReply = z.object({ action: z.enum(['xac_nhan', 'bao_cao']), areaId: z.string() });
export const orderReport = z.object({
  report: text(2000),
  result: z
    .object({
      people: z.int().min(0).max(1000000),
      evacuated: z.int().min(0).max(1000000),
      location: z.string().max(160),
      used: z.string().max(300).optional(),
      photo: z
        .string()
        .max(180000)
        .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/)
        .optional(),
    })
    .strict()
    .optional(),
});
