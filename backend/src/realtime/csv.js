import { validate } from '../shared/schemas.js';
import { HttpError } from '../shared/http-errors.js';
import { z } from 'zod';
import { limit } from './request.js';
export function recordExport(req, b, send) {
  if (!req.user) throw new HttpError(403, 'Cần đăng nhập để xuất dữ liệu.');
  limit(req, 'export', 60);
  if (b.type === 'staff' && !['admin', 'truongban', 'chihuypho'].includes(req.user?.username))
    throw new HttpError(403, 'Chỉ quản trị viên được xuất danh sách cán bộ.');
  if (
    req.user?.access_group !== 'command' &&
    !['sites', 'areas', 'map_features', 'cabinets', 'public_notices', 'notifications'].includes(b.type)
  )
    throw new HttpError(403, 'Không có quyền xuất danh mục này.');
  const types = {
    staff: 'Cán bộ',
    sites: 'Điểm sơ tán',
    areas: 'Tổ dân phố',
    teams: 'Đội',
    cabinets: 'Tủ cứu hộ',
    public_notices: 'Thông báo công khai',
    map_features: 'Bản đồ',
    reports: 'Báo cáo',
    rescue: 'Cầu cứu',
    orders: 'Lệnh',
    notifications: 'Thông báo',
  };
  validate(
    z
      .object({
        type: z.enum(Object.keys(types)),
        rows: z.int().nonnegative(),
        incident: z.guid().nullish(),
      })
      .refine((v) => v.type !== 'reports' || v.incident),
    b,
    'Kiểm tra loại tệp.'
  );
  req.auditTarget =
    'Xuất CSV · ' +
    types[b.type] +
    ' · ' +
    b.rows +
    ' dòng' +
    (b.type === 'reports' ? ' · ' + b.incident : '');
  return send(true);
}
