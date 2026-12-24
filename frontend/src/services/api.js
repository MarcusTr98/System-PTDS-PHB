export const el = (id) => document.getElementById(id);
export const state = { activeIncident: null, ready: false };

export async function apiRequest(path, options = {}) {
  const response = await fetch(path, { signal: AbortSignal.timeout?.(15000), ...options });
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error('Phản hồi của hệ thống chưa đúng định dạng.');
  }
  if (!response.ok) {
    const error = new Error(body.message || 'Chưa xử lý được yêu cầu.');
    error.status = response.status;
    throw error;
  }
  return body;
}
// Share only concurrent reads in the same task. A later SSE event must read fresh data.
const reads = new Map();
export function getData(path) {
  if (!reads.has(path)) {
    reads.set(path, apiRequest(path));
    queueMicrotask(() => reads.delete(path));
  }
  return reads.get(path);
}
export function postRescue(path, body) {
  return apiRequest(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Incident-Id': body.incidentId || state.activeIncident?.id || '',
    },
    body: JSON.stringify(body),
  });
}

// Không sử dụng ghim mẫu đang mâu thuẫn với địa chỉ trường công bố.
export function locationConflict(s) {
  return (
    /phan ch[uâ]+u? trinh/i.test(s.name) &&
    (/11\s+Hùng Vương/i.test(s.address) || (+s.latitude === 20.8655 && +s.longitude === 106.6632))
  );
}
