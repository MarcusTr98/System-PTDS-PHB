import { z } from 'zod';
import { insert } from './repository.js';
const notice = z.object({
  title: z.string().max(200).trim().min(1),
  body: z.string().max(3000).trim().min(1),
});
export async function publish(input) {
  const result = notice.safeParse(input);
  if (!result.success) return false;
  await insert(result.data);
  return true;
}
