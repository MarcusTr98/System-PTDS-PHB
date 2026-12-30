export const headers = ['Tổ dân phố', 'Giao', 'Xong', 'Còn', 'Lượt hỗ trợ', 'Lượt sơ tán'];
export function prepare(data, form, notes) {
  const groups = data.districts
    .filter((d) => form.ids.includes(d.id))
    .map((d) => {
      const tasks = data.tasks.filter((t) => t.area_id === d.id);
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
    ])
  );
  const title =
    groups.length === 1
      ? 'BÁO CÁO CHI TIẾT · ' + groups[0].name
      : 'BÁO CÁO TỔNG HỢP · ' + groups.length + ' TỔ DÂN PHỐ';
  const date = new Date(data.updatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const intro = [
    'BAN CHỈ HUY PHÒNG THỦ DÂN SỰ PHƯỜNG HỒNG BÀNG',
    'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
    'Độc lập - Tự do - Hạnh phúc',
    'Số: …/BC-BCH',
    'Hồng Bàng, ngày … tháng … năm …',
    title,
    'Kính gửi: …',
    (data.incident.mode === 'dien_tap' ? 'DIỄN TẬP · ' : '') +
      data.incident.name +
      ' · Số liệu đến ' +
      date,
  ];
  const lines = [
    ...(groups.length === 1 ? detail.map((r) => r.slice(1, 5).filter(Boolean).join(' · ')) : []),
    'Số liệu tính theo lượt, không dùng để đếm người duy nhất. Nhiệm vụ chưa nhập số liệu không cộng vào tổng.',
    'Tình hình, thiệt hại và kiến nghị',
    notes,
    'Người lập: ' + form.author,
    'ĐẠI DIỆN BAN CHỈ HUY (ký, ghi rõ họ tên)',
  ];
  const sheets = {
    'Tổng hợp': [
      headers,
      ...rows,
      total,
      [],
      ...intro.map((x) => [x]),
      ...lines.slice(-4).map((x) => [x]),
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
  return { groups, rows, total, detail, intro, lines, sheets };
}
