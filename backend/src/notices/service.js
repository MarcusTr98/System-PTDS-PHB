import { z } from 'zod';
import { insert } from './repository.js';
const notice = z.object({
  expiresAt: z.iso
    .datetime()
    .refine((v) => Date.parse(v) > Date.now())
    .optional(),
  title: z.string().max(200).trim().min(1),
  body: z.string().max(3000).trim().min(1),
});
export async function publish(input) {
  const result = notice.safeParse(input);
  if (!result.success) return false;
  await insert(result.data);
  return true;
}

export const topics = [
  'Phòng cháy, chữa cháy và phòng ngừa cháy nổ',
  'Thiên tai, bão lũ và ngập úng',
  'Tai nạn giao thông, sự cố công trình',
  'Sự cố môi trường, hóa chất và tràn dầu',
  'Dịch bệnh và sự cố y tế',
  'Sự cố bức xạ, hạt nhân',
  'Hậu quả chiến tranh, bom mìn',
  'Sơ tán, tìm kiếm cứu nạn và cứu hộ',
  'Khắc phục hậu quả và phục hồi',
  'Sự cố khác',
];
export const actionSchema = z.discriminatedUnion('action', [
  z.strictObject({
    action: z.literal('alert'),
    confirmed: z.literal(true),
    topic: z.enum(topics),
    scope: z.string().trim().min(1).max(200),
    ...notice.shape,
    expiresAt: notice.shape.expiresAt.unwrap(),
  }),
  z.strictObject({ action: z.literal('withdraw'), confirmed: z.literal(true), id: z.uuid() }),
]);
