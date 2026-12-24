import { ref, shallowRef, computed } from 'vue';
import { getData } from '../services/api.js';
import { kind } from '../services/reportStatus.js';
import { display } from './useDisplay.js';
export const timestamp = ref('');
export const snapshotData = shallowRef(null);
export async function dashboard({ incident, rows }) {
  if (document.body.dataset.page !== 'overview') return;
  const snapshot = await getData('/api/dieu-hanh/diem');
  if (snapshot.incidentId !== (incident?.id ?? null)) throw Error('Đã đổi sự kiện.');
  const sites = snapshot.data;
  if (document.body.dataset.page !== 'overview') return;
  const waiting = rows
    .filter((r) => kind(r) === 'help' && !r.accepted_at)
    .sort(
      (a, b) =>
        Number(b.urgent) - Number(a.urgent) || Date.parse(a.created_at) - Date.parse(b.created_at)
    );
  const totals = { help: 0, safe: 0, done: 0 };
  const byArea = new Map();
  for (const row of rows) {
    totals[kind(row)] += row.people_count;
    if (kind(row) !== 'help') continue;
    const name = row.area || 'Chưa xác định tổ';
    byArea.set(name, (byArea.get(name) || 0) + row.people_count);
  }
  const metrics = [
    ['Cần hỗ trợ', totals.help, 'help'],
    ['Báo an toàn', totals.safe, 'safe'],
    ['Đã hỗ trợ', totals.done, 'done'],
    ['Đang trú ẩn', sites.reduce((n, r) => n + r.occupied, 0), 'sites'],
  ];
  const warnings = sites
    .filter((s) => s.capacity > 0 && s.occupied >= s.capacity * 0.9)
    .sort((a, b) => b.occupied / b.capacity - a.occupied / a.capacity);
  const unknown = sites.filter((s) => !s.capacity).length;

  snapshotData.value = {
    incident,
    rows,
    waiting,
    metrics,
    warnings,
    unknown,
    areas: [...byArea].sort((a, b) => b[1] - a[1]),
    sites: incident ? sites.map((s) => [s.name, s.occupied, s.capacity]) : [],
    now: Date.now(),
  };
  timestamp.value = 'Theo tin khai báo · Đơn vị người · ' + new Date().toLocaleTimeString('vi-VN');
}
export function selectMetric(key) {
  if (key === 'sites') return;
  display.query = '';
  display.filter = key;
  display.renderSituation?.();
  display.listOpen = true;
}
export function useHours() {
  const range = ref(6);
  const hours = computed(() => {
    if (!snapshotData.value?.incident) return [];
    const { now, rows } = snapshotData.value;
    const hour = 3600000,
      end = Math.floor(now / hour),
      n = Number(range.value);
    const bins = Array.from({ length: n }, () => [0, 0, 0]);
    function add(date, key, count) {
      const index = Math.floor(Date.parse(date) / hour) - end + n - 1;
      if (bins[index]) bins[index][key] += count;
    }
    for (const r of rows) {
      add(r.created_at, r.status === 'an_toan' ? 1 : 0, r.people_count);
      if (r.completed_at) add(r.completed_at, 2, r.people_count);
    }
    const max = Math.max(1, ...bins.flat());
    const fmt = new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
    return bins.map((counts, i) => {
      const date = new Date((end - n + 1 + i) * hour);
      const text =
        fmt.format(date) +
        ' · Cần hỗ trợ ' +
        counts[0] +
        ' · An toàn ' +
        counts[1] +
        ' · Đã hỗ trợ ' +
        counts[2];
      return {
        text,
        heights: counts.map((count) => (count ? Math.max(3, (100 * count) / max) + '%' : '0')),
        label: String((date.getUTCHours() + 7) % 24).padStart(2, '0') + 'h',
      };
    });
  });
  return { range, hours };
}
