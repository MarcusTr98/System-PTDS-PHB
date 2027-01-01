import { annex } from './report-annex.js';
export const headers = ['Tổ dân phố', 'Giao', 'Xong', 'Còn', 'Lượt hỗ trợ', 'Lượt sơ tán'];
// Archived reports from before area IDs and order IDs must not display invented totals.
function situationSummary(data, groups) {
  if (!data.areas || data.areas.some((a) => !a.response)) return [];
  const selected = new Set(groups.map((g) => g.id));
  const all = selected.size === data.districts.length;
  const areas = data.areas.filter((a) => all || selected.has(a.areaId));
  const sum = (field) => areas.reduce((n, a) => n + a[field], 0);
  const tasks = groups.flatMap((g) => g.tasks);
  const lines = [
    'Tin người dân: ' +
      sum('tickets') +
      ' tin, trong đó ' +
      sum('urgent') +
      ' tin khẩn. Còn ' +
      sum('unresolved') +
      ' tin cần hỗ trợ chưa hoàn tất.',
  ];
  if (tasks.every((t) => t.order_id)) {
    const orders = new Set(tasks.map((t) => t.order_id));
    lines.push(
      'Đã phát ' +
        orders.size +
        ' lệnh. Hoàn thành ' +
        tasks.filter((t) => t.reported_at).length +
        '/' +
        tasks.length +
        ' nhiệm vụ.'
    );
  }
  for (const [key, label] of [
    ['response', 'tiếp nhận'],
    ['completion', 'hoàn tất'],
  ]) {
    const count = areas.reduce((n, a) => n + a[key].count, 0);
    if (!count) continue;
    const ms = areas.reduce((n, a) => n + a[key].ms, 0);
    lines.push(
      'Từ khi gửi tin cần hỗ trợ đến khi ' +
        label +
        ' trung bình ' +
        Math.round(ms / count / 1000) +
        ' giây (' +
        count +
        ' tin có đủ mốc thời gian).'
    );
  }
  return lines;
}

export function prepare(data, form, notes) {
  const tasksByArea = new Map();
  for (const task of data.tasks) {
    if (!tasksByArea.has(task.area_id)) tasksByArea.set(task.area_id, []);
    tasksByArea.get(task.area_id).push(task);
  }
  const groups = data.districts
    .filter((d) => form.ids.includes(d.id))
    .map((d) => {
      const tasks = tasksByArea.get(d.id) ?? [];
      const done = tasks.filter((t) => t.reported_at);
      const sum = (k) => done.reduce((n, t) => n + (t.result?.[k] ?? 0), 0);
      const original = { people: sum('people'), evacuated: sum('evacuated') };
      const numbers = form.changes[d.id] ?? original;
      return {
        ...d,
        original,
        tasks,
        values: [
          d.name,
          tasks.length,
          done.length,
          tasks.length - done.length,
          numbers.people,
          numbers.evacuated,
        ],
      };
    });
  const rows = groups.map((g) => g.values);
  const total = headers.map((_, i) => (i ? rows.reduce((n, r) => n + r[i], 0) : 'Tổng'));
  const detail = groups.flatMap((g) =>
    g.tasks.map((t) => [
      g.name,
      t.title,
      t.reported_at ? 'Hoàn thành' : t.acknowledged_at ? 'Đã nhận' : 'Chờ nhận',
      t.report ?? '',
      t.result?.location ?? '',
      t.result?.people ?? '',
      t.result?.evacuated ?? '',
      t.reported_at ? new Date(t.reported_at).toLocaleString('vi-VN') : '',
      t.source_report_id ?? '',
      t.order_id ?? '',
      t.id ?? '',
    ])
  );
  const title =
    form.stage === 'quick'
      ? 'Báo cáo nhanh sự cố và nhu cầu hỗ trợ'
      : form.stage === 'final'
        ? 'Tổng hợp đánh giá thiệt hại sau khi kết thúc khắc phục hậu quả'
        : 'Tình hình thiệt hại và công tác ứng phó';
  const date = new Date(data.updatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const intro = [
    'UBND PHƯỜNG HỒNG BÀNG\nBAN CHỈ HUY PHÒNG THỦ DÂN SỰ',
    'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
    'Độc lập - Tự do - Hạnh phúc',
    'Số: …/BC-BCH',
    'Hồng Bàng, ngày … tháng … năm …',
    'BÁO CÁO',
    title,
    (data.incident.mode === 'dien_tap' ? 'DIỄN TẬP · ' : '') +
      data.incident.name +
      ' · Số liệu đến ' +
      date,
    'Kính gửi: ' + (form.recipient?.trim() || '…'),
    'Phạm vi báo cáo gồm ' + groups.length + '/' + data.districts.length + ' tổ dân phố.',
  ];
  const selectedAreas = new Set(groups.map((g) => g.id));
  const coordination = (data.coordination ?? []).filter(
    (r) => groups.length === data.districts.length || selectedAreas.has(r.area_id)
  );
  const extra = annex(groups, form, coordination);
  const summary = [...situationSummary(data, groups), ...extra.lines];
  const lines = [
    ...summary,
    ...(groups.length === 1 ? detail.map((r) => r.slice(1, 5).filter(Boolean).join(' · ')) : []),
    'Số liệu tính theo lượt, không dùng để đếm người duy nhất. Nhiệm vụ chưa nhập số liệu không cộng vào tổng.',
    form.stage === 'quick'
      ? 'I. Thời điểm, địa điểm và nguy cơ trước mắt'
      : 'I. Diễn biến, nguyên nhân và nhận xét',
    notes,
    form.stage === 'quick' ? 'II. Thiệt hại sơ bộ' : 'II. Thống kê và đánh giá thiệt hại',
    form.damage?.trim() || 'Chưa cập nhật số liệu thiệt hại.',
    form.stage === 'quick'
      ? 'III. Biện pháp khẩn cấp và nhu cầu hỗ trợ'
      : form.stage === 'final'
        ? 'III. Kết quả khắc phục, tồn tại và kiến nghị'
        : 'III. Công tác ứng phó, khắc phục và kiến nghị',
    form.recovery?.trim() || 'Chưa cập nhật.',
    'Người lập: ' + form.author,
  ];
  const sheets = {
    'Tổng hợp': [
      headers,
      ...rows,
      total,
      [],
      ...intro.map((x) => [x]),
      ...[...summary, ...lines.slice(-7)].map((x) => [x]),
    ],
    'Nhiệm vụ': [
      [
        'Tổ dân phố',
        'Nhiệm vụ',
        'Trạng thái',
        'Kết quả',
        'Vị trí',
        'Lượt hỗ trợ gốc',
        'Lượt sơ tán gốc',
        'Hoàn thành',
        'Mã tin nguồn',
        'Mã lệnh',
        'Mã nhiệm vụ',
      ],
      ...detail,
    ],
    'Đối chiếu': [
      ['Tổ dân phố', 'Hỗ trợ gốc', 'Sơ tán gốc', 'Hỗ trợ chốt', 'Sơ tán chốt'],
      ...groups.map((g) => [g.name, g.original.people, g.original.evacuated, ...g.values.slice(4)]),
    ],
  };
  if (groups.length === data.districts.length) {
    sheets['Điểm sơ tán'] = [
      ['Điểm', 'Sức chứa', 'Đến', 'Đi', 'Đang trú', 'QR riêng', 'Tỷ lệ sử dụng (%)'],
      ...data.sites.map((s) => [
        s.name,
        s.capacity ?? '',
        s.arrivals,
        s.departures,
        s.arrivals - s.departures,
        s.qr,
        s.capacity ? Math.round((100 * (s.arrivals - s.departures)) / s.capacity) : '',
      ]),
    ];
    const labels = { nuoc: 'Nước', thuc_an: 'Thức ăn', y_te: 'Y tế', dien: 'Điện', khac: 'Khác' };
    sheets['Sự cố'] = [
      ['Nguy cơ đã duyệt', 'Số điểm'],
      ...(data.hazards ?? []).map((h) => [h.kind, h.count]),
    ];
    sheets['Nhu cầu'] = [
      ['Nhóm nhu cầu', 'Số lượng', 'Đơn vị'],
      ...(data.needs ?? []).map((n) => [labels[n.category] ?? n.category, Number(n.quantity), n.unit]),
    ];
  }
  Object.assign(sheets, extra.sheets);
  const images = form.appendix ?? [];
  if (images.length) sheets['Hình ảnh'] = [['Phụ lục'], ...images.map((i) => [i.label])];
  return { groups, rows, total, detail, intro, lines, sheets, appendix: extra.appendix, images };
}
