export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
// Reject invalid transport values before sending them to PostgreSQL.
function validatePayload(value, depth = 0) {
  if (depth > 24) throw new HttpError(400, 'Dữ liệu có quá nhiều cấp lồng nhau.');
  if (typeof value === 'string') {
    if (
      !value.isWellFormed() ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value)
    )
      throw new HttpError(400, 'Văn bản chứa ký tự điều khiển hoặc mã hóa không hợp lệ.');
    if (value && /^[\s\u200b-\u200d\ufeff]+$/u.test(value))
      throw new HttpError(400, 'Không dùng toàn khoảng trắng hoặc ký tự ẩn.');
  } else if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new HttpError(400, 'Giá trị số nằm ngoài giới hạn.');
  } else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      if (['__proto__', 'prototype', 'constructor'].includes(key) || key.includes('\0'))
        throw new HttpError(400, 'Tên trường không hợp lệ.');
      validatePayload(item, depth + 1);
    }
  }
}
export async function readJson(req, limit = 16000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const bytes = Buffer.from(chunk);
    size += bytes.length;
    if (size > limit) throw new HttpError(413, 'Nội dung quá dài.');
    chunks.push(bytes);
  }
  let value;
  try {
    value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw new HttpError(400, 'Nội dung gửi chưa đúng định dạng.');
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new HttpError(400, 'Nội dung gửi phải là một đối tượng.');
  validatePayload(value);
  if (typeof value.id === 'string' && /^[a-f0-9-]{36}$/i.test(value.id)) req.auditTarget = value.id;
  if (typeof value.table === 'string' && /^[a-z_]{1,32}$/.test(value.table))
    req.auditTarget = value.table + ' ' + (req.auditTarget || '');
  if (
    value.source === 'csv' &&
    req.user?.access_group === 'command' &&
    !['admin', 'truongban', 'chihuypho'].includes(req.user.username)
  )
    throw new HttpError(403, 'Chỉ quản trị viên được nhập CSV.');
  if (value.source === 'csv' && req.user?.access_group === 'command')
    req.auditTarget = 'Nhập CSV · ' + (req.auditTarget || '1 dòng');
  return value;
}
