export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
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
  try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw new HttpError(400, 'Nội dung gửi chưa đúng định dạng.'); }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new HttpError(400, 'Nội dung gửi phải là một đối tượng.');
  if(typeof value.id==='string'&&/^[a-f0-9-]{36}$/i.test(value.id))req.auditTarget=value.id;
  if(typeof value.table==='string'&&/^[a-z_]{1,32}$/.test(value.table))req.auditTarget=value.table+' '+(req.auditTarget||'');
  if(value.source==='csv'&&req.user?.access_group==='command'&&req.user.username!=='admin')
    throw new HttpError(403,'Chỉ quản trị viên được nhập CSV.');
  if(value.source==='csv'&&req.user?.access_group==='command')req.auditTarget='Nhập CSV · '+(req.auditTarget||'1 dòng');
  return value;
}
