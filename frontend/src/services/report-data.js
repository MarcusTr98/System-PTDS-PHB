const reportLabels = {
  moi_nhan: 'Mới nhận',
  dang_xac_minh: 'Đang xác minh',
  da_phan_cong: 'Đã phân công',
  da_ket_thuc: 'Đã kết thúc',
};
function summary({ citizens, sites }) {
  const count = (predicate) => citizens.filter(predicate).reduce((n, r) => n + r.people_count, 0);
  return [
    ['Báo an toàn', count((r) => r.status === 'an_toan')],
    ['Tổng cần hỗ trợ', count((r) => r.status === 'can_ho_tro')],
    ['Đã hoàn thành hỗ trợ', count((r) => r.completed_at)],
    ['Còn cần hỗ trợ', count((r) => r.status === 'can_ho_tro' && !r.completed_at)],
    ['Đang trú ẩn', sites.reduce((n, s) => n + s.arrivals - s.departures, 0)],
  ];
}
const caution =
  'Một người có thể xuất hiện trong nhiều tin. Không cộng tin ghi hộ với tin người dân gửi. Số đang trú tính riêng bằng lượt đến trừ lượt đi.';
function sections({ sites, reports, areas }) {
  const check = (s) => {
    const current = s.arrivals - s.departures;
    if (current < 0 || s.qr < 0 || s.manual < 0 || current !== s.manual) return 'Kiểm tra lượt';
    if (s.capacity == null) return 'Cần xác nhận';
    return current > s.capacity
      ? 'Vượt sức chứa'
      : current === s.capacity
        ? 'Đã đầy'
        : 'Còn ' + (s.capacity - current) + ' chỗ';
  };
  return [
    [
      'Tin người dân theo tổ',
      [
        'Tổ dân phố',
        'Số tin',
        'Còn cần hỗ trợ (người)',
        'Đã hỗ trợ (người)',
        'An toàn (người)',
        'Tin thiếu tọa độ',
      ],
      areas.map((a) => [a.name, a.tickets, a.waiting, a.done, a.safe, a.noLocation]),
    ],
    [
      'Đối soát điểm sơ tán',
      [
        'Mã',
        'Điểm',
        'Sức chứa',
        'Đến',
        'Đi',
        'Đang trú',
        'Tự khai QR (riêng)',
        'Cán bộ xác nhận',
        'Đối soát',
      ],
      sites.map((s) => [
        s.code,
        s.name,
        s.capacity ?? 'Chưa rõ',
        s.arrivals,
        s.departures,
        s.arrivals - s.departures,
        s.qr,
        s.manual,
        check(s),
      ]),
    ],
    [
      'Tin cán bộ ghi hộ',
      ['Trạng thái', 'Số tin', 'Số người đã khai', 'Tin thiếu số người'],
      reports.map((r) => [
        reportLabels[r.status] || r.status,
        r.count,
        r.people ?? 'Chưa rõ',
        r.missing,
      ]),
    ],
  ];
}
export { summary, sections, caution };
