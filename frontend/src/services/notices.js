import { getData, apiRequest } from '../../core/core.js';
export async function fetchNotices() {
  const { data } = await getData('/api/thong-bao-cong-khai');
  return data;
}

export function publishNotice(title, body) {
  return apiRequest('/api/thong-bao-cong-khai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, body }),
  });
}
