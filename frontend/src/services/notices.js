import { getData } from '../../core/core.js';
export async function fetchNotices() {
  const { data } = await getData('/api/thong-bao-cong-khai');
  return data;
}
