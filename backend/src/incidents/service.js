import { z } from 'zod';
import { IncidentConflict } from '../db/incident-transaction.js';
import { HttpError } from '../shared/http-errors.js';

const extraType = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[^+]+$/);
const opening = z.object({
  name: z.string().max(200).trim().min(1),
  type: z.string().max(80).trim().min(1),
});
export class PendingWork extends HttpError {
  constructor(pending) {
    super(409, 'Còn tin hoặc lệnh chưa kết thúc. Hoàn tất trước khi kết thúc sự kiện.');
    this.pending = pending;
  }
}
export async function openIncident(repository, body) {
  return repository.edit(async (tx) => {
    const input = opening.safeParse(body);
    if (!input.success) throw new HttpError(400, 'Nhập tên và loại sự kiện.');
    if (tx.active.length) throw new HttpError(409, 'Đã có sự kiện đang mở.');
    await tx.create(input.data.name, input.data.type);
    return 'Đã mở sự kiện.';
  });
}
export async function extendIncident(repository, body) {
  return repository.edit(async (tx) => {
    const active = tx.active[0];
    if (!active || body.incidentId !== active.id) throw new IncidentConflict();
    const extra = extraType.safeParse(body.type).data;
    const name = active.name + ' + ' + extra,
      type = active.type + ' + ' + extra;
    if (
      !extra ||
      type.length > 80 ||
      name.length > 200 ||
      active.type.split('+').some((t) => t.trim().toLowerCase() === extra.toLowerCase())
    )
      throw new HttpError(
        400,
        'Nhập một loại thiên tai mới, không trùng. Tổng loại tối đa 80 ký tự, tên tối đa 200 ký tự.'
      );
    await tx.update(active.id, name, type);
    return 'Đã cập nhật sự kiện kép.';
  });
}
export async function closeIncident(repository, body) {
  return repository.edit(async (tx) => {
    if (tx.active.length !== 1) throw new HttpError(409, 'Chưa có một sự kiện đang mở.');
    const { id } = tx.active[0];
    if (body.incidentId !== id) throw new IncidentConflict();
    const pending = await tx.pending(id);
    if (pending.reports || pending.orders) throw new PendingWork(pending);
    await tx.close(id);
    return 'Đã kết thúc sự kiện.';
  });
}
