export const el = id => document.getElementById(id);
export const state = { activeIncident: null, ready: false };

export async function apiRequest(path, options = {}) {
  const response = await fetch(path, {signal:AbortSignal.timeout?.(15000),...options});
  let body;
  try { body = await response.json(); }
  catch { throw new Error('Phản hồi của hệ thống chưa đúng định dạng.'); }
  if (!response.ok) {
    const error = new Error(body.message || 'Chưa xử lý được yêu cầu.');
    error.status = response.status;
    throw error;
  }
  return body;
}
export const getData = path => apiRequest(path);
export function postRescue(path, body) {
  return apiRequest(path, {
    method:'POST',
    headers:{ 'Content-Type':'application/json', 'X-Incident-Id':body.incidentId || state.activeIncident?.id || '' },
    body:JSON.stringify(body)
  });
}
