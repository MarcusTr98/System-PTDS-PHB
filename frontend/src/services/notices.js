import { getData, apiRequest } from './api.js';
export async function fetchNotices() {
  return getData('/api/thong-bao-cong-khai');
}

export function publishNotice(title, body, expiresAt) {
  return sendNotice({ title, body, expiresAt });
}
export function sendNotice(payload) {
  return apiRequest('/api/thong-bao-cong-khai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}
