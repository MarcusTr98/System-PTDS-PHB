import { coordinationSummary } from './coordination.js';
export const indicators = {
  deceased: 'Người tử vong',
  missing: 'Người mất tích',
  injured: 'Người bị thương',
  homes: 'Nhà bị thiệt hại',
  infrastructure: 'Công trình hạ tầng bị hỏng',
  assetMillions: 'Thiệt hại tài sản (triệu đồng)',
};
export function annex(groups, form, coordination = []) {
  const losses = [],
    resources = [],
    journal = [],
    plans = [],
    lines = [];
  const add = (at, g, t, label, note = '') => {
    if (at) journal.push([at, g.name, t.title, label, note]);
  };
  for (const g of groups) {
    const loss = form.losses?.[g.id];
    if (loss) {
      losses.push([
        g.name,
        loss.verified ? 'Đã xác minh' : 'Chờ xác minh',
        ...Object.keys(indicators).map((k) => loss[k] ?? ''),
        loss.source,
        loss.recovery,
      ]);
      if (loss.recovery) lines.push(g.name + ' · Khắc phục · ' + loss.recovery);
    }
    for (const t of g.tasks) {
      const updates = t.progress ?? [],
        last = updates.at(-1);
      add(t.created_at, g, t, 'Lập lệnh');
      add(t.published_at, g, t, 'Phát lệnh');
      add(t.acknowledged_at, g, t, 'Nhận nhiệm vụ');
      for (const p of updates) add(p.at, g, t, 'Tiến độ', p.note);
      add(t.reported_at, g, t, 'Hoàn thành', t.report);
      const used = t.result?.used || last?.used || '';
      if (last || used)
        resources.push([
          g.name,
          t.title,
          last?.unit || '',
          last?.personnel ?? '',
          last?.vehicles ?? '',
          last?.equipment || '',
          used,
        ]);
      const plan = last?.evacuation;
      if (plan) {
        const moved = t.result?.evacuated ?? plan.moved;
        plans.push([
          g.name,
          t.title,
          plan.name,
          plan.planned,
          moved,
          Math.max(0, plan.planned - moved),
          Math.max(0, moved - plan.planned),
        ]);
      }
    }
  }
  const sheets = {};
  if (coordination.length) {
    const time = (value) =>
      value ? new Date(value).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '';
    const { units, total, completed, pending } = coordinationSummary(coordination);
    lines.push(
      'Phối hợp đơn vị · ' +
        units +
        ' đơn vị, ' +
        total +
        ' lượt ghi nhận, ' +
        completed +
        ' đã ghi kết quả, ' +
        pending +
        ' chờ kết quả.'
    );

    sheets['Phối hợp'] = [
      ['Đơn vị', 'Mã tin', 'Thời điểm', 'Nội dung ghi nhận', 'Kết quả', 'Cập nhật'],
      ...coordination.map((r) => [
        r.unit_name,
        r.ticket_id || '',
        time(r.created_at),
        r.request,
        r.result || 'Chưa có kết quả',
        time(r.finished_at),
      ]),
    ];
  }
  if (losses.length) {
    const totals = Object.keys(indicators).map((key, i) => {
      const values = losses
        .filter((r) => r[1] === 'Đã xác minh' && r[i + 2] !== '')
        .map((r) => r[i + 2]);
      return values.length ? values.reduce((a, b) => a + b, 0) : '';
    });
    lines.push(
      'Thiệt hại đã xác minh · ' +
        Object.values(indicators)
          .map((label, i) => label + ' ' + (totals[i] === '' ? 'chưa rõ' : totals[i]))
          .join(' · ')
    );
    sheets['Thiệt hại'] = [
      ['Tổ', 'Xác minh', ...Object.values(indicators), 'Nguồn', 'Khắc phục'],
      ...losses,
      ['Tổng đã xác minh', '', ...totals],
    ];
  }
  if (resources.length) {
    const sum = (k) => resources.reduce((n, r) => n + Number(r[k]), 0);
    lines.push(
      'Huy động theo nhiệm vụ · ' +
        sum(3) +
        ' lượt người, ' +
        sum(4) +
        ' lượt phương tiện. Chỉ lấy lần cập nhật cuối của mỗi nhiệm vụ.'
    );
    sheets['Huy động'] = [
      ['Tổ', 'Nhiệm vụ', 'Phối hợp', 'Quân số', 'Phương tiện', 'Thiết bị', 'Đã dùng'],
      ...resources,
    ];
  }
  if (plans.length) {
    sheets['Kế hoạch sơ tán'] = [
      ['Tổ', 'Nhiệm vụ', 'Điểm đến', 'Kế hoạch', 'Di chuyển', 'Còn', 'Vượt kế hoạch'],
      ...plans,
    ];
    lines.push('Sơ tán theo nhiệm vụ · Số di chuyển khác với kiểm đếm tại điểm và tự khai QR.');
  }
  if (journal.length) {
    journal.sort((a, b) => Date.parse(a[0]) - Date.parse(b[0]));
    for (const r of journal)
      r[0] = new Date(r[0]).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
    sheets['Nhật trình'] = [['Giờ Việt Nam', 'Tổ', 'Nhiệm vụ', 'Mốc', 'Nội dung'], ...journal];
  }
  const appendix = [];
  if (form.stage !== 'quick')
    for (const [title, [head, ...rows]] of Object.entries(sheets)) {
      appendix.push(
        'Phụ lục · ' + title,
        ...rows.map((row) =>
          row
            .map((v, i) => (v !== '' && v != null ? head[i] + ' ' + v : ''))
            .filter(Boolean)
            .join(' · ')
        )
      );
    }
  return { lines, sheets, appendix };
}
