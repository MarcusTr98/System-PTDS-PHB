import { getData, apiRequest } from './api.js';
export async function fetchNotices() {
  const { data } = await getData('/api/thong-bao-cong-khai');
  return data;
}

export function publishNotice(title, body, expiresAt) {
  return apiRequest('/api/thong-bao-cong-khai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, body, expiresAt }),
  });
}
