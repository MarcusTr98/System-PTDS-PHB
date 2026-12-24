import { display } from '../src/composables/useDisplay.js';
import { map, markerGroup, loadPageData, refresh } from '../core/app.js';
import { getData, el } from '../core/core.js';

const states = {
  help: ['Cần hỗ trợ', '#c32b32', '!'],
  safe: ['An toàn', '#14744d', '✓'],
  done: ['Đã hỗ trợ', '#435370', '✓'],
};
function kind(r) {
  return r.completed_at ? 'done' : r.status === 'an_toan' ? 'safe' : 'help';
}
function normalized(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd');
}
export function startSituation() {
  const groups = Object.fromEntries(
    Object.keys(states).map((key) => [key, markerGroup(key).addTo(map)])
  );
  const layer = { clearLayers: () => Object.values(groups).forEach((g) => g.clearLayers()) };
  Object.assign(display, { filter: '', query: '', reloadSituation: load, renderSituation: render });
  let rows = [],
    pending = false,
    previous = '';
  function render() {
    layer.clearLayers();
    const items = [];
    let missing = 0;
    const people = { help: 0, safe: 0, done: 0 };
    const search = normalized(display.query.trim());
    const matches = rows.filter(
      (r) =>
        (!display.filter || display.filter === kind(r)) &&
        normalized([r.id, r.area, r.landmark].join(' ')).includes(search)
    );
    matches.sort((a, b) => Number(kind(b) === 'help') - Number(kind(a) === 'help'));
    for (const r of matches) {
      const key = kind(r);
      const [label, color, sign] = states[key];
      people[key] += r.people_count;
      const item = { id: r.id, color };
      items.push(item);
      item.textContent = [
        r.urgent && key === 'help' ? 'KHẨN' : null,
        r.overdue ? 'Quá hạn' : null,
        label,
        r.people_count + ' người',
        r.area,
        r.landmark,
        r.id.slice(0, 8),
      ]
        .filter(Boolean)
        .join(' · ');

      if (r.latitude == null || r.longitude == null) {
        missing++;
        item.textContent += ' · Cần định vị';
        item.disabled = true;
        continue;
      }
      const text = document.createElement('span');
      text.textContent = item.textContent;
      const marker = L.marker([r.latitude, r.longitude], {
        zIndexOffset: key === 'help' ? 2000 : 1000,
        icon: L.divIcon({
          className: 'situation-icon',
          iconSize: [28, 28],
          html: '<b style="background:' + color + '">' + sign + '</b>',
        }),
      })
        .bindTooltip(text, { direction: 'top' })
        .addTo(groups[key]);
      item.onclick = () => {
        map.getContainer().scrollIntoView({ block: 'center' });
        map.setView(marker.getLatLng(), Math.max(map.getZoom(), 16), { animate: false });
        groups[key].zoomToShowLayer(marker, () => marker.openTooltip());
      };
    }
    display.situationItems = items;
    display.situationCount =
      'Theo tin đã lọc · Cần hỗ trợ ' +
      people.help +
      ' · An toàn ' +
      people.safe +
      ' · Đã hỗ trợ ' +
      people.done +
      ' người';
    display.situationTitle = matches.length + ' tin' + (missing ? ' · ' + missing + ' cần định vị' : '');
  }
  let queued = false;
  async function load() {
    if (document.hidden) return;
    if (pending) {
      queued = true;
      return;
    }
    pending = true;
    try {
      const data = await getData('/api/tinh-hinh');
      if (document.body.dataset.page === 'overview')
        await dashboard(data).catch(() => {
          el('dash-time').textContent = 'Chưa cập nhật được số liệu';
        });
      const snapshot = JSON.stringify(data);
      if (previous !== snapshot) {
        previous = snapshot;
        rows = data.rows;
        window.dispatchEvent(new CustomEvent('intake', { detail: data }));
        render();
      }
      lastSync = new Date().toLocaleTimeString('vi-VN');
      stale = false;
      updateBadge();
      display.situationTime = data.incident
        ? data.incident.name + ' · ' + new Date().toLocaleTimeString('vi-VN')
        : 'Chưa mở sự kiện';
    } catch (error) {
      stale = true;
      updateBadge();
      if (error.status === 403) {
        layer.clearLayers();
        history.replaceState(null, '', '/#page/login');
        location.reload();
      }
      el('dash-time').textContent = 'Mất kết nối · số liệu có thể đã cũ';
      display.situationTime = 'Chưa cập nhật được · dữ liệu có thể đã cũ';
    } finally {
      pending = false;
      if (queued) {
        queued = false;
        setTimeout(load, 250);
      }
    }
  }
  document.addEventListener('visibilitychange', load);
  window.addEventListener('pagechanged', load);
  window.addEventListener('incidentchange', load);
  const badge = el('live-state');
  let stream,
    lastSync = '',
    stale = false;
  function updateBadge() {
    const live = stream?.readyState === 1;
    badge.dataset.live = String(live && navigator.onLine && !stale);
    const state = stale
      ? 'Dữ liệu có thể cũ'
      : !navigator.onLine
        ? 'Mất mạng · dữ liệu có thể cũ'
        : live
          ? 'Cập nhật trực tiếp'
          : 'Cập nhật định kỳ';
    badge.textContent = state + (lastSync ? ' · Đồng bộ lúc ' + lastSync : ' · Chưa đồng bộ');
  }
  const changes = new Set();
  let running = false;
  const retry = el('refresh-pending');
  async function sync(topics = []) {
    if (topics.includes('intake')) window.dispatchEvent(new Event('dutychange'));
    for (const t of topics) changes.add(t);
    if (!changes.size || running || document.hidden) return;
    const page = document.body.dataset.page;
    const busy = document.querySelector(
      'dialog[open],main form[data-editing],#report-content textarea:focus,#order-list :focus,#rescue-list :focus'
    );
    if (busy) {
      retry.hidden = false;
      return;
    }
    running = true;
    const batch = new Set(changes);
    if (batch.has('orders')) batch.add('operations');
    changes.clear();
    retry.hidden = true;
    try {
      window.dispatchEvent(new Event('activitychanged'));
      if (batch.has('positions') || batch.has('map'))
        window.dispatchEvent(new Event('positionschanged'));
      const directory = batch.has('directory');
      if (directory || batch.has('incident')) await refresh();
      if (batch.has('map') || directory)
        await import('../maps/map-editor.js').then((m) => m.loadMapFeatures());
      if (batch.has('notices') || directory)
        await import('../src/composables/useNotices.js').then((m) => m.useNotices().reload());
      if (
        batch.has('sites') ||
        batch.has('intake') ||
        batch.has('operations') ||
        batch.has('incident')
      ) {
        await load();
        window.dispatchEvent(new Event('siteschanged'));
      }
      if (
        !directory &&
        !batch.has('incident') &&
        ['overview', 'orders', 'rescue', 'workspaces', 'staff'].includes(page) &&
        batch.has('operations')
      )
        await loadPageData(page);
      if (page === 'workspaces' && batch.has('intake')) await loadPageData(page);
      if (page === 'rescue') window.dispatchEvent(new Event('hazardschanged'));
      if (page === 'reports' && (!batch.has('log') || batch.size > 1))
        window.dispatchEvent(new Event('reportschanged'));
    } catch {
      for (const t of batch) changes.add(t);
      retry.hidden = false;
    } finally {
      running = false;
      if (changes.size && retry.hidden) void sync();
    }
  }
  document.addEventListener('input', (e) => {
    if (
      e.target.form &&
      e.target.type !== 'search' &&
      e.target.closest('main') &&
      !e.target.closest('#mfa-form,#password-form,#activity-log')
    )
      e.target.form.dataset.editing = 'true';
  });
  for (const event of ['reset', 'submit'])
    document.addEventListener(event, (e) => {
      if (e.target.tagName === 'FORM') {
        delete e.target.dataset.editing;
        if (changes.size) setTimeout(() => sync(), 500);
      }
    });
  retry.onclick = () => {
    for (const form of document.querySelectorAll('form[data-editing]')) delete form.dataset.editing;
    void sync();
  };
  let opened = false;
  function connect() {
    stream?.close();
    if (window.EventSource && !document.hidden && navigator.onLine) {
      stream = new EventSource('/api/updates');
      stream.addEventListener('revoked', () => location.reload());
      stream.onopen = () => {
        updateBadge();
        load();
        if (opened)
          void sync([
            'operations',
            'sites',
            'map',
            'notices',
            'intake',
            'orders',
            'directory',
            'incident',
          ]);
        opened = true;
      };
      stream.onerror = updateBadge;
      stream.onmessage = (event) => {
        const topics = event.data.split(' ').slice(1);
        if (topics.includes('intake') && document.querySelector('dialog[open],main form[data-editing]'))
          void load();
        void sync(topics);
      };
    }
    updateBadge();
  }
  document.addEventListener('visibilitychange', connect);
  window.addEventListener('offline', connect);
  window.addEventListener('online', () => {
    connect();
    load();
  });
  window.addEventListener('pagehide', () => stream?.close());
  connect();
  // SSE delivers changes immediately. Poll less often on a healthy stream.
  setInterval(() => {
    if (stream?.readyState !== 1) void load();
  }, 5000);
  setInterval(() => {
    if (stream?.readyState === 1) void load();
  }, 15000);
  setInterval(() => {
    if (stream?.readyState !== 1) void sync(['operations', 'sites', 'map', 'notices']);
  }, 20000);
  load();
}

async function dashboard({ incident, rows }) {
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
  const panel = el('unclaimed');
  panel.hidden = !waiting.length;
  const link = document.createElement('a');
  link.href = '#page/rescue';
  link.textContent = waiting.length + ' tin chưa tiếp nhận →';
  panel.replaceChildren(link);
  for (const r of waiting.slice(0, 3)) {
    const line = document.createElement('div');
    line.textContent =
      (r.urgent ? 'Khẩn cấp · ' : '') +
      (r.area || 'Chưa rõ tổ') +
      ' · ' +
      r.people_count +
      ' người · ' +
      new Date(r.created_at).toLocaleTimeString('vi-VN');
    panel.append(line);
  }
  overviewExtras(incident, rows, sites);
  const totals = { help: 0, safe: 0, done: 0 };
  const byArea = new Map();
  for (const row of rows) {
    totals[kind(row)] += row.people_count;
    if (kind(row) !== 'help') continue;
    const name = row.area || 'Chưa xác định tổ';
    byArea.set(name, (byArea.get(name) || 0) + row.people_count);
  }
  const cards = el('dash-cards');
  cards.replaceChildren();
  const metrics = [
    ['Cần hỗ trợ', totals.help, 'help'],
    ['Báo an toàn', totals.safe, 'safe'],
    ['Đã hỗ trợ', totals.done, 'done'],
    ['Đang trú ẩn', sites.reduce((n, r) => n + r.occupied, 0), 'sites'],
  ];
  for (const [title, total, key] of metrics) {
    const a = document.createElement('a');
    a.href = key === 'sites' ? '#page/areas/sites' : '#page/map';
    a.className = 'dash-' + key;
    a.textContent = title + ' ↗';
    const value = document.createElement('strong');
    value.textContent = incident ? total.toLocaleString('vi-VN') : '—';
    a.append(value);
    if (key !== 'sites')
      a.onclick = () => {
        display.query = '';
        display.filter = key;
        display.renderSituation();
        display.listOpen = true;
      };
    cards.append(a);
  }
  function chart(id, items, empty) {
    const host = el(id);
    host.replaceChildren();
    if (!items.length) {
      host.textContent = empty;
      return;
    }
    const max = Math.max(1, ...items.map((r) => r[1]));
    for (const [name, count, capacity] of items) {
      const row = document.createElement('div');
      const label = document.createElement('span');
      const number = document.createElement('b');
      label.textContent = name;
      number.textContent = count + (capacity ? ' / ' + capacity : ' người');
      const bar = document.createElement('progress');
      bar.max = capacity || max;
      bar.value = count;
      bar.setAttribute('aria-label', name);
      row.append(label, number);
      if (capacity || id === 'dash-areas') row.append(bar);
      host.append(row);
    }
  }
  chart(
    'dash-areas',
    [...byArea].sort((a, b) => b[1] - a[1]),
    incident ? 'Chưa có tin cần hỗ trợ.' : 'Mở sự kiện để theo dõi tin mới.'
  );
  chart(
    'dash-sites',
    incident ? sites.map((s) => [s.name, s.occupied, s.capacity]) : [],
    incident ? 'Chưa có điểm sơ tán.' : 'Chưa có sự kiện để tính lượt đến và đi.'
  );
  el('dash-time').textContent =
    'Theo tin khai báo · Đơn vị người · ' + new Date().toLocaleTimeString('vi-VN');
}

let lastChart = '',
  lastAlerts = '';
function overviewExtras(incident, rows, sites) {
  const alerts = el('capacity-alerts');
  const warnings = sites
    .filter((s) => s.capacity > 0 && s.occupied >= s.capacity * 0.9)
    .sort((a, b) => b.occupied / b.capacity - a.occupied / a.capacity);
  const unknown = sites.filter((s) => !s.capacity).length;
  const alertKey = JSON.stringify([incident?.id, warnings, unknown]);
  if (lastAlerts !== alertKey) {
    lastAlerts = alertKey;
    alerts.replaceChildren();
    if (incident) {
      for (const s of warnings) {
        const link = document.createElement('a');
        link.className = s.occupied >= s.capacity ? 'at-limit' : 'near-limit';
        link.href = '#page/areas/sites';
        link.textContent =
          s.name +
          ' · ' +
          (s.occupied > s.capacity
            ? 'Vượt sức chứa'
            : s.occupied === s.capacity
              ? 'Hết chỗ'
              : 'Gần đầy') +
          ' · ' +
          s.occupied +
          '/' +
          s.capacity +
          ' người ↗';
        link.onclick = () => sessionStorage.setItem('focus-site', s.code);
        alerts.append(link);
      }
      const note = document.createElement('small');
      note.textContent = unknown
        ? unknown + ' điểm cần xác nhận sức chứa.'
        : 'Cảnh báo khi số người đạt 90% sức chứa.';
      alerts.append(note);
    }
  }
  const range = el('hour-range'),
    chart = el('hour-chart'),
    detail = el('hour-detail');
  range.onchange = () => overviewExtras(incident, rows, sites);
  const hour = 3600000,
    end = Math.floor(Date.now() / hour),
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
  const key = JSON.stringify([incident?.id, end, bins]);
  if (key === lastChart) return;
  lastChart = key;
  chart.replaceChildren();
  detail.textContent = '';
  if (!incident) {
    chart.textContent = 'Mở sự kiện để theo dõi diễn biến.';
    return;
  }
  const max = Math.max(1, ...bins.flat());
  const fmt = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
  bins.forEach((counts, i) => {
    const date = new Date((end - n + 1 + i) * hour);
    const text =
      fmt.format(date) +
      ' · Cần hỗ trợ ' +
      counts[0] +
      ' · An toàn ' +
      counts[1] +
      ' · Đã hỗ trợ ' +
      counts[2];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.title = text;
    btn.setAttribute('aria-label', text);
    for (const count of counts) {
      const bar = document.createElement('span');
      bar.style.height = count ? Math.max(3, (100 * count) / max) + '%' : '0';
      btn.append(bar);
    }
    const label = document.createElement('small');
    label.textContent = String((date.getUTCHours() + 7) % 24).padStart(2, '0') + 'h';
    btn.append(label);
    btn.onclick =
      btn.onfocus =
      btn.onmouseenter =
        () => {
          chart.querySelector('.current')?.classList.remove('current');
          btn.classList.add('current');
          detail.textContent = text;
        };
    chart.append(btn);
  });
  chart.lastChild.onclick();
  chart.scrollLeft = chart.scrollWidth;
}
