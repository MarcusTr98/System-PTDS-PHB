// The print preview, Word and the Excel summary use the same scoped figures.
export function reportSections(data, form, notes, figures, sheets, extra) {
  const { groups, total, areas, situation, coordination } = figures;
  const all = groups.length === data.districts.length;
  const active = groups.filter(
    (g) => g.tasks.length || g.values[4] || g.values[5] || form.changes[g.id]
  );
  const blocks = [];
  const heading = (title) => blocks.push({ title });
  const line = (text) => blocks.push({ text });
  const field = (key, fallback) => {
    const value = key === 'notes' ? notes : form[key];
    blocks.push({ field: key, text: value?.trim() || fallback });
  };
  const sum = (k) => areas.reduce((n, a) => n + (a[k] ?? 0), 0);
  const stamp = (x) => new Date(x).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  const period = data.incident.starts_at ? ' từ ' + stamp(data.incident.starts_at) : '';
  const end = data.incident.ends_at ? ' đến ' + stamp(data.incident.ends_at) : '';
  const scoped = all ? 'toàn phường' : groups.length + ' tổ dân phố được chọn';
  const pending = sum('unresolved');
  const hasCounts =
    data.areas?.length &&
    areas.every((a) => ['safe', 'done', 'waiting'].every((k) => Number.isFinite(a[k])));
  const confirmed = groups.filter((g) => form.losses?.[g.id]?.verified).length;
  heading('I. Tình hình và kết quả chung');
  if (data.incident.mode === 'dien_tap') line('Số liệu diễn tập dùng để đánh giá tình huống mô phỏng.');
  if (all && data.hazards?.length)
    line(
      'Nguy cơ đã duyệt gồm ' +
        data.hazards.map((h) => h.kind + ' (' + h.count + ' điểm)').join(', ') +
        '.'
    );
  for (const text of situation) line(text);
  field(
    'notes',
    'Ban Chỉ huy tổng hợp tình hình ' +
      data.incident.name +
      ' trên phạm vi ' +
      scoped +
      period +
      end +
      '. ' +
      (hasCounts
        ? 'Các tin tự khai ghi nhận ' +
          sum('safe') +
          ' người an toàn. Các tin đã hoàn tất xử lý liên quan đến ' +
          sum('done') +
          ' người, còn ' +
          sum('waiting') +
          ' người trong các tin chờ xử lý.'
        : 'Báo cáo tổng hợp kết quả từ các nhiệm vụ và số liệu địa bàn đã ghi nhận.')
  );

  heading('II. Kết quả thực hiện theo tổ dân phố');
  field(
    'execution',
    active.length
      ? 'Trong ' +
          groups.length +
          ' tổ thuộc phạm vi báo cáo, ' +
          active.length +
          ' tổ có nhiệm vụ hoặc số liệu. Hệ thống đã chốt ' +
          total[2] +
          '/' +
          total[1] +
          ' nhiệm vụ. Tổng số ghi nhận là ' +
          total[4] +
          ' lượt hỗ trợ và ' +
          total[5] +
          ' lượt sơ tán.'
      : 'Chưa có nhiệm vụ hoặc số liệu trong phạm vi đã chọn.'
  );
  if (active.length) {
    blocks.push({
      headers: ['Tổ dân phố', 'Kết quả hoặc nhiệm vụ', 'Lượt hỗ trợ', 'Lượt sơ tán'],
      groups: active,
      widths: [2350, 3920, 1400, 1400],
      rows: [
        ...active.map((g) => [
          g.name,
          g.tasks
            .map(
              (t) =>
                t.report ||
                [
                  t.title,
                  t.reported_at ? 'Đã báo cáo' : t.acknowledged_at ? 'Đã nhận' : 'Chờ nhận',
                ].join(' – ')
            )
            .join('\n') || 'Số liệu nhập tay',
          ...g.values.slice(4),
        ]),
        ['Tổng cộng', total[2] + '/' + total[1] + ' nhiệm vụ đã báo cáo', ...total.slice(4)],
      ],
    });
    line(
      'Số liệu tính theo lượt. Không cộng lượt hỗ trợ với lượt sơ tán để tính số người. Nhiệm vụ chưa nhập số liệu không cộng vào tổng.'
    );
  }
  heading('III. Đối chiếu tại các điểm sơ tán');
  if (!all) line('Chỉ đối chiếu số liệu tại điểm khi chọn toàn bộ tổ dân phố.');
  else if (!data.sites.length) line('Chưa có dữ liệu điểm sơ tán.');
  else {
    const rows = sheets['Điểm sơ tán'].slice(1).map(([name, , a, b, c, q]) => [name, a, b, c, q]);
    const sums = [1, 2, 3, 4].map((j) => rows.reduce((n, r) => n + Number(r[j] ?? 0), 0));
    blocks.push({
      headers: ['Điểm sơ tán', 'Lượt đến', 'Lượt đi', 'Còn lại', 'QR riêng'],
      widths: [3770, 1350, 1350, 1300, 1300],
      rows: [...rows, ['Tổng cộng', ...sums]],
    });
    const diff = total[5] - sums[0];
    field(
      'evacuation',
      'Tại ' +
        rows.length +
        ' điểm, cán bộ ghi nhận ' +
        sums[2] +
        ' lượt rời điểm, số dư theo sổ là ' +
        sums[3] +
        '. ' +
        'Các tổ ghi nhận ' +
        total[5] +
        ' lượt sơ tán, các điểm ghi nhận ' +
        sums[0] +
        ' lượt đến. ' +
        (diff
          ? 'Chênh lệch ' + Math.abs(diff) + ' lượt, cần đối chiếu sổ tiếp nhận.'
          : 'Hai tổng số bằng nhau.') +
        ' Số dư tự khai QR được theo dõi riêng.'
    );
  }
  heading('IV. Tiếp nhận cầu cứu, điều phối và hậu cần');
  field(
    'logistics',
    areas.length
      ? 'Qua ' +
          sum('tickets') +
          ' tin của người dân, ' +
          (pending
            ? 'còn ' + pending + ' tin cần tiếp tục theo dõi và cập nhật kết quả.'
            : 'không còn tin yêu cầu hỗ trợ chờ xử lý trong phạm vi báo cáo.') +
          ' Số người trong tin có thể trùng với số người được hỗ trợ tại địa bàn.'
      : 'Đề nghị các đầu mối đối chiếu nhu cầu của từng địa bàn với khả năng đáp ứng và ghi nhận kết quả điều phối.'
  );
  if (all && data.reports?.length) {
    const count = (rows) => rows.reduce((n, r) => n + Number(r.count), 0);
    line(
      'Đã kết thúc ' +
        count(data.reports.filter((r) => r.status === 'da_ket_thuc')) +
        '/' +
        count(data.reports) +
        ' tin cầu cứu. Không cộng số người trong tin vào lượt sơ tán.'
    );
  }
  for (const text of extra.lines) line(text);
  if (coordination.length)
    line(
      'Cơ sở có ghi nhận điều phối gồm ' +
        [...new Set(coordination.map((r) => r.unit_name))].join(', ') +
        '.'
    );
  if (all && data.needs?.length)
    line(
      'Nhu cầu ghi nhận gồm ' +
        sheets['Nhu cầu']
          .slice(1)
          .map(([name, n, u]) => n + ' ' + u + ' ' + name.toLowerCase())
          .join(', ') +
        '. Cần đối chiếu riêng số đã cấp phát.'
    );
  if (
    !coordination.length &&
    !extra.lines.length &&
    (!all || (!data.needs?.length && !data.reports?.length))
  )
    line('Chưa có thông tin điều phối và hậu cần trong phạm vi báo cáo.');
  heading(
    form.stage === 'quick'
      ? 'V. Thiệt hại sơ bộ, biện pháp khẩn cấp và kiến nghị'
      : form.stage === 'final'
        ? 'V. Thiệt hại, kết quả khắc phục và kiến nghị'
        : 'V. Thiệt hại, công tác ứng phó và kiến nghị'
  );
  field(
    'damage',
    confirmed
      ? 'Có ' +
          confirmed +
          '/' +
          groups.length +
          ' tổ đã xác minh thông tin thiệt hại. Các chỉ tiêu còn thiếu cần được đối chiếu với biên bản tại địa bàn.'
      : 'Chưa có số liệu xác minh thiệt hại về người, tài sản và hạ tầng. Cần đối chiếu với biên bản của từng tổ trước khi xác định mức thiệt hại.'
  );
  field(
    'recovery',
    (pending ? 'Đề nghị trực ban tiếp tục xử lý ' + pending + ' tin còn mở. ' : '') +
      (total[3] ? 'Đề nghị các tổ cập nhật kết quả của ' + total[3] + ' nhiệm vụ chưa báo cáo. ' : '') +
      (form.stage === 'final'
        ? 'Đề nghị Ban Chỉ huy đối chiếu kết quả khắc phục, rà soát phương án sơ tán và tổng hợp các kiến nghị còn tồn tại.'
        : 'Đề nghị các tổ cập nhật diễn biến, kiểm tra nhu cầu hỗ trợ và báo cáo kịp thời các tình huống vượt khả năng xử lý.')
  );
  return blocks;
}
