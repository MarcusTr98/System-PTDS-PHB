import { getData } from '../../core/core.js';
import { csvDownload } from '../../data/data-exchange.js';
import { caution, sections, summary } from '../../core/report-data.js';
export const incidents = () => getData('/api/bao-cao/su-kien');
export const report = (id) => getData('/api/bao-cao/so-bo?incident=' + encodeURIComponent(id));
export async function complete(id, incident) {
  const response = await fetch('/api/dieu-hanh/trang-thai/' + id, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Incident-Id': incident },
    body: '{}',
  });
  if (!response.ok) throw Error((await response.json()).message);
}
export function download(data) {
  const rows = [
    ['Báo cáo sơ bộ', data.incident.name],
    ['Thời điểm tổng hợp', new Date(data.updatedAt).toLocaleString('vi-VN')],
    ['Theo tin khai báo', 'Số người'],
    ...summary(data),
    [],
    ['Mã sự kiện', data.incident.id],
    [caution],
    ...sections(data).flatMap(([title, headers, rows]) => [[], [title], headers, ...rows]),
  ];
  return csvDownload(
    'bao-cao-' +
      data.incident.id.slice(0, 8) +
      '-' +
      new Date(data.updatedAt).toISOString().slice(0, 10).replaceAll('-', '') +
      '.csv',
    rows,
    'reports',
    data.incident.id
  );
}
