import { z } from 'zod';
const text = (limit) =>
  z
    .string()
    .max(limit)
    .refine((value) => value.trim().length > 0);
export const orderDraft = z.object({
  title: text(200),
  summary: text(2000),
  areaIds: z
    .array(z.string().regex(/^[0-9a-f-]{36}$/i))
    .min(1)
    .max(100),
});
export const rescueDraft = z
  .object({
    requestId: z.string().min(1).max(100),
    areaId: z
      .string()
      .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
      .nullish(),
    latitude: z.number().min(-90).max(90).nullish(),
    longitude: z.number().min(-180).max(180).nullish(),
    landmark: z.string().max(200).nullish(),
    priority: z.enum(['thap', 'thuong', 'cao', 'khan_cap']).nullish(),
    notes: text(1000),
    peopleCount: z.number().int().min(1).max(1000),
  })
  .refine((row) => (row.latitude == null) === (row.longitude == null));
