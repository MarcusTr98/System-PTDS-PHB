export async function csvDownload(filename, rows, type, incident) {
  if (navigator.onLine || document.body.dataset.group === 'command') {
    const response = await fetch('/api/xuat-csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, incident, rows: Math.max(0, rows.length - 1) }),
    });
    if (!response.ok) throw Error('Chưa xác nhận quyền xuất CSV. Kiểm tra phiên đăng nhập.');
  }
  const csv = rows
    .map((row) =>
      row
        .map(
          (value) =>
            '"' +
            String(value ?? '')
              .replace(/^\s*[=+@-]/, "'$&")
              .replace(/"/g, '""') +
            '"'
        )
        .join(',')
    )
    .join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
import { ViewData } from '../core/view-data.js';
function filters(key) {
  const value = (name) => document.getElementById(key + '-filter-' + name).value;
  return { status: value('status'), area: value('area'), date: value('date') };
}
const exports = [
  {
    anchor: 'rescue-form',
    title: 'Tải danh sách cầu cứu theo bộ lọc',
    path: '/api/dieu-hanh/cau-cuu',
    command: true,
    rows: (d) => [
      ['Mã', 'Thời gian', 'Tổ', 'Số người', 'Tình trạng', 'Ưu tiên', 'Mốc', 'Ghi chú', 'Đội'],
      ...ViewData.filterReports(d.data, filters('rescue')).map((r) => [
        r.id,
        r.received_at,
        r.area_name,
        r.people_count,
        r.status,
        r.priority,
        r.landmark,
        r.notes,
        r.team_name,
      ]),
    ],
  },
  {
    anchor: 'order-form',
    title: 'Tải danh sách lệnh theo bộ lọc',
    path: '/api/dieu-hanh/lenh',
    command: true,
    rows: (d) => [
      ['Mã', 'Thời gian', 'Tiêu đề', 'Nội dung', 'Trạng thái', 'Tổ nhận'],
      ...ViewData.filterOrders(d.data, filters('order')).map((r) => [
        r.id,
        r.created_at,
        r.title,
        r.summary,
        r.status,
        r.recipients.map((a) => a.areaName).join(', '),
      ]),
    ],
  },
  {
    anchor: 'public-notice-form',
    title: 'Tải thông báo công khai gần nhất',
    path: '/api/thong-bao-cong-khai',
    rows: (d) => [
      ['Tiêu đề', 'Nội dung', 'Thời gian'],
      ...d.data.map((r) => [r.title, r.body, r.published_at]),
    ],
  },
  {
    anchor: 'notifications',
    title: 'Tải hộp thông báo',
    path: '/api/dieu-hanh/thong-bao',
    command: true,
    rows: (d) => [
      ['Loại', 'Trạng thái', 'Thời gian'],
      ...d.data.map((r) => [r.event_type, r.status, r.created_at]),
    ],
  },
  {
    anchor: 'site-form',
    title: 'Xuất danh mục điểm sơ tán',
    path: '/api/tong-quan',
    rows: (data) => [
      ['Mã', 'Tên', 'Địa chỉ', 'Sức chứa', 'Vĩ độ', 'Kinh độ'],
      ...data.sites.map((x) => [x.code, x.name, x.address, x.capacity, x.latitude, x.longitude]),
    ],
  },
  {
    anchor: 'team-form',
    title: 'Xuất danh mục đội',
    path: '/api/danh-muc/doi',
    rows: (data) => [['Tên'], ...data.data.map((x) => [x.name])],
  },
  {
    anchor: 'area-search',
    title: 'Xuất tất cả tổ dân phố',
    path: '/api/to-dan-pho',
    rows: (data) => [['Mã', 'Tên'], ...data.data.map((x) => [x.code, x.name])],
  },
  {
    anchor: 'map-feature-form',
    title: 'Xuất đối tượng bản đồ',
    path: '/api/ban-do',
    rows: (data) => [
      ['Tên', 'Biểu tượng', 'Hình học', 'Công khai'],
      ...data.data.map((x) => [x.name, x.symbol, JSON.stringify(x.geometry), x.published]),
    ],
  },
];
for (const item of exports) {
  const anchor = document.getElementById(item.anchor);
  if (!anchor) continue;
  const row = document.createElement('div');
  row.className = 'data-exchange';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.textContent = item.title + ' CSV';
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  button.onclick = async () => {
    button.disabled = true;
    try {
      const response = await fetch(item.path);
      if (!response.ok) throw new Error();
      const type = {
        'rescue-form': 'rescue',
        'order-form': 'orders',
        'public-notice-form': 'public_notices',
        notifications: 'notifications',
        'site-form': 'sites',
        'team-form': 'teams',
        'area-search': 'areas',
        'map-feature-form': 'map_features',
      }[item.anchor];
      await csvDownload(item.title + '.csv', item.rows(await response.json()), type);
      status.textContent = 'Đã tạo tệp tải xuống.';
    } catch {
      status.textContent = 'Chưa xuất được dữ liệu.';
    } finally {
      button.disabled = false;
    }
  };
  row.append(button, status);
  if (item.command) {
    row.hidden = document.body.dataset.admin !== 'true';
    window.addEventListener('adminready', () => {
      row.hidden = false;
    });
  }
  if (anchor.matches('form,#notifications')) anchor.insertAdjacentElement('afterend', row);
  else anchor.closest('label')?.insertAdjacentElement('afterend', row);
}

const dataset = document.getElementById('map-dataset');
const download = document.getElementById('map-download');
const message = document.getElementById('map-download-status');
window.addEventListener('pagechanged', ({ detail }) => {
  dataset.value = ['areas', 'cabinets'].includes(detail) ? detail : 'sites';
  message.textContent = '';
});
download.onclick = async () => {
  const key = dataset.value;
  download.disabled = true;
  try {
    const features = key === 'map_features';
    const publicView = document.body.dataset.group !== 'command';
    const response = await fetch(
      features ? (publicView ? '/api/ban-do/cong-khai' : '/api/ban-do') : '/api/tong-quan'
    );
    if (!response.ok) throw Error();
    const data = await response.json();
    const rows = features ? data.data : data[key];
    const [header, values] = {
      sites: [
        [
          'Mã',
          'Điểm sơ tán',
          'Địa chỉ',
          'Sức chứa xác nhận',
          'Tầng 2+ từ (giả định)',
          'Tầng 2+ đến (giả định)',
          'Vĩ độ',
          'Kinh độ',
        ],
        (r) => [
          r.code,
          r.name,
          r.address,
          r.capacity,
          r.assumptions?.upperLow,
          r.assumptions?.upperHigh,
          r.latitude,
          r.longitude,
        ],
      ],
      cabinets: [
        ['Mã', 'Tủ cứu hộ', 'Sông / tuyến đường', 'Áo phao', 'Phao', 'Vĩ độ', 'Kinh độ'],
        (r) => [
          r.code,
          r.name,
          r.route,
          r.life_jackets ?? 'Chưa kiểm kê',
          r.buoys ?? 'Chưa kiểm kê',
          r.latitude,
          r.longitude,
        ],
      ],
      areas: [
        ['Mã', 'Tổ dân phố', 'Vĩ độ', 'Kinh độ'],
        (r) => [r.code, r.name, r.marker?.coordinates[1], r.marker?.coordinates[0]],
      ],
      map_features: [
        ['Tên', 'Biểu tượng', 'GeoJSON', 'Công khai'],
        (r) => [r.name, r.symbol, JSON.stringify(r.geometry), r.published],
      ],
    }[key];
    await csvDownload(
      'Danh sách ' + dataset.selectedOptions[0].text + '.csv',
      [header, ...rows.map(values)],
      key
    );
    message.textContent = 'Đã xuất ' + rows.length + ' bản ghi.';
  } catch {
    message.textContent = 'Chưa tải được danh sách.';
  } finally {
    download.disabled = false;
  }
};
