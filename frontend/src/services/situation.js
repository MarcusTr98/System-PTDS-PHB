import { kind } from './reportStatus.js';
import { dashboard, timestamp } from '../composables/useDashboard.js';
import { mapLayer } from '../maps/leaflet.js';
import { display } from '../composables/useDisplay.js';
import { map, markerGroup, loadPageData, refresh } from './directory.js';
import { getData } from './api.js';

const states = {
  help: ['Cần hỗ trợ', '#c32b32', '!'],
  safe: ['An toàn', '#14744d', '✓'],
  done: ['Đã hỗ trợ', '#435370', '✓'],
};
function normalized(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd');
}
export function startSituation() {
  const controller = new AbortController();
  const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: controller.signal });
  const timers = new Set();
  let failures = 0;
  function poll(fn, ms) {
    const interval = Math.min(60000, ms * 2 ** failures);
    delay(
      () => {
        if (!document.hidden && navigator.onLine) fn();
        poll(fn, ms);
      },
      interval + Math.random() * 1200
    );
  }
  const delay = (fn, ms) => {
    if (controller.signal.aborted) return;
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  const groups = Object.fromEntries(
    Object.keys(states).map((key) => [key, mapLayer(markerGroup(key), undefined, controller.signal)])
  );
  let markers = new Map();
  function clearMarkers() {
    markers.clear();
    for (const group of Object.values(groups)) group.clearLayers();
  }
  Object.assign(display, { filter: '', query: '', reloadSituation: load, renderSituation: render });
  let rows = [],
    pending = false,
    previous = '';
  function render() {
    const next = new Map();
    const additions = { help: [], safe: [], done: [] };
    const removals = { help: [], safe: [], done: [] };
    const items = [];
    const colocated = new Map();
    let missing = 0;
    const people = { help: 0, safe: 0, done: 0 };
    const search = normalized(display.query.trim());
    const matches = rows.filter(
      (r) =>
        (!display.filter || display.filter === kind(r)) &&
        (!search ||
          normalized([r.id, r.area, r.landmark, r.case_kind, r.verification?.kind].join(' ')).includes(
            search
          ))
    );
    matches.sort((a, b) => Number(kind(b) === 'help') - Number(kind(a) === 'help'));
    for (const r of matches) {
      const key = kind(r);
      const [label, color, sign] = states[key];
      people[key] += r.people_count;
      const item = {
        id: r.id,
        color,
        label,
        people: r.people_count,
        area: r.area,
        landmark: r.landmark === r.area ? '' : r.landmark,
        needsHelp: key === 'help',
        alert: [r.urgent && key === 'help' && 'KHẨN', r.overdue && 'Quá hạn']
          .filter(Boolean)
          .join(' · '),
      };
      items.push(item);
      item.description = [
        r.verification?.kind || r.case_kind,
        r.point_role === 'reporter'
          ? 'Vị trí người báo'
          : r.point_role === 'scene'
            ? 'Nơi xảy ra sự cố'
            : null,
      ]
        .filter(Boolean)
        .join(' · ');
      item.textContent = [
        item.description,
        item.alert,
        label,
        item.people + ' người',
        item.area,
        item.landmark,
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
      item.pointKey = r.latitude + ',' + r.longitude;
      colocated.set(item.pointKey, (colocated.get(item.pointKey) || 0) + 1);
      const old = markers.get(r.id);
      let marker;
      if (old && old.key === key && old.lat === r.latitude && old.lng === r.longitude) {
        marker = old.marker;
        if (old.text.textContent !== item.textContent) {
          old.text.textContent = item.textContent;
          marker.setTooltipContent(old.text);
        }
        next.set(r.id, old);
      } else {
        const text = document.createElement('span');
        text.textContent = item.textContent;
        marker = L.marker([r.latitude, r.longitude], {
          zIndexOffset: key === 'help' ? 2000 : 1000,
          icon: L.divIcon({
            className: 'situation-icon',
            iconSize: [28, 28],
            html: '<b style="background:' + color + '">' + sign + '</b>',
          }),
        }).bindTooltip(text, { direction: 'top' });
        if (display.command)
          marker.on('click', () =>
            window.dispatchEvent(new CustomEvent('marker-history', { detail: r.id }))
          );
        additions[key].push(marker);
        next.set(r.id, { marker, key, text, lat: r.latitude, lng: r.longitude });
      }
      item.onclick = () => {
        map.getContainer().scrollIntoView({ block: 'center' });
        map.setView(marker.getLatLng(), Math.max(map.getZoom(), 16), { animate: false });
        groups[key].zoomToShowLayer(marker, () => marker.openTooltip());
      };
    }
    for (const [id, old] of markers) {
      if (next.get(id) !== old) removals[old.key].push(old.marker);
    }
    for (const key of Object.keys(groups)) {
      if (removals[key].length) groups[key].removeLayers(removals[key]);
      if (additions[key].length) groups[key].addLayers(additions[key]);
    }
    markers = next;
    for (const item of items) item.samePoint = colocated.get(item.pointKey) || 0;
    display.situationItems = items;
    display.situationCount =
      'Số người theo tin đã lọc · Cần hỗ trợ ' +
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
    if (controller.signal.aborted || document.hidden) return;
    if (pending) {
      queued = true;
      return;
    }
    pending = true;
    try {
      const data = await getData('/api/tinh-hinh');
      if (controller.signal.aborted) return;
      if (document.body.dataset.page === 'overview')
        await dashboard(data).catch(() => {
          timestamp.value = 'Chưa cập nhật được số liệu';
        });
      const snapshot = JSON.stringify(data);
      if (previous !== snapshot) {
        previous = snapshot;
        rows = data.rows;
        window.dispatchEvent(new CustomEvent('intake', { detail: data }));
        render();
      }
      lastSync = new Date().toLocaleTimeString('vi-VN');
      failures = 0;
      stale = false;
      updateBadge();
      display.situationTime = data.incident
        ? data.incident.name + ' · ' + new Date().toLocaleTimeString('vi-VN')
        : 'Chưa mở sự kiện';
    } catch (error) {
      failures = Math.min(3, failures + 1);
      stale = true;
      updateBadge();
      if (error.status === 403) {
        clearMarkers();
        history.replaceState(null, '', '/#page/login');
        location.reload();
      }
      timestamp.value = 'Mất kết nối · số liệu có thể đã cũ';
      display.situationTime = 'Chưa cập nhật được · dữ liệu có thể đã cũ';
    } finally {
      pending = false;
      if (queued) {
        queued = false;
        delay(load, 250);
      }
    }
  }
  listen(document, 'visibilitychange', load);
  listen(window, 'pagechanged', load);
  listen(window, 'incidentchange', load);

  let stream,
    lastSync = '',
    stale = false;
  function updateBadge() {
    const live = stream?.readyState === 1;
    display.live = String(live && navigator.onLine && !stale);
    const state = stale
      ? 'Dữ liệu có thể cũ'
      : !navigator.onLine
        ? 'Mất mạng · dữ liệu có thể cũ'
        : live
          ? 'Cập nhật trực tiếp'
          : 'Cập nhật định kỳ';
    display.liveMessage = state + (lastSync ? ' · Đồng bộ lúc ' + lastSync : ' · Chưa đồng bộ');
  }
  const changes = new Set();
  let running = false;
  display.pendingHidden = true;
  async function sync(topics = []) {
    if (topics.includes('orders') || topics.includes('incident'))
      window.dispatchEvent(new Event('orderchange'));
    if (topics.includes('intake')) window.dispatchEvent(new Event('dutychange'));
    for (const t of topics) changes.add(t);
    if (!changes.size || running || document.hidden) return;
    const page = document.body.dataset.page;
    const busy = document.querySelector(
      'dialog[open],.report-overlay,main form[data-editing],#report-content textarea:focus,#order-list :focus,#rescue-list :focus'
    );
    if (busy) {
      display.pendingHidden = false;
      return;
    }
    running = true;
    const batch = new Set(changes);
    if (batch.has('orders')) batch.add('operations');
    changes.clear();
    display.pendingHidden = true;
    try {
      window.dispatchEvent(new Event('activitychanged'));
      if (batch.has('positions') || batch.has('map'))
        window.dispatchEvent(new Event('positionschanged'));
      const directory = batch.has('directory');
      if (directory || batch.has('incident')) await refresh();
      if (batch.has('map') || directory)
        await import('../maps/map-editor.js').then((m) => m.loadMapFeatures());
      if (batch.has('notices') || directory)
        await import('../composables/useNotices.js').then((m) => m.useNotices().reload());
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
      display.pendingHidden = false;
    } finally {
      running = false;
      if (changes.size && display.pendingHidden) void sync();
    }
  }
  listen(document, 'input', (e) => {
    if (
      e.target.form &&
      e.target.type !== 'search' &&
      e.target.closest('main') &&
      !e.target.closest('#mfa-form,#password-form')
    )
      e.target.form.dataset.editing = 'true';
  });
  for (const event of ['reset', 'submit'])
    listen(document, event, (e) => {
      if (e.target.tagName === 'FORM') {
        delete e.target.dataset.editing;
        if (changes.size) delay(() => sync(), 500);
      }
    });
  display.retryUpdates = () => {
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
        if (
          topics.includes('intake') &&
          document.querySelector('dialog[open],.report-overlay,main form[data-editing]')
        )
          void load();
        delay(() => void sync(topics), Math.random() * 450);
      };
    }
    updateBadge();
  }
  listen(document, 'visibilitychange', connect);
  listen(window, 'offline', connect);
  listen(window, 'online', () => {
    connect();
    load();
  });
  listen(window, 'pagehide', () => stream?.close());
  connect();
  // SSE delivers changes immediately. Poll less often on a healthy stream.
  poll(() => {
    if (stream?.readyState !== 1) void load();
  }, 5000);
  poll(() => {
    if (stream?.readyState === 1) void load();
  }, 15000);
  poll(() => {
    if (stream?.readyState !== 1) void sync(['operations', 'sites', 'map', 'notices']);
  }, 20000);
  load();
  return () => {
    controller.abort();
    stream?.close();
    timers.forEach((id) => clearTimeout(id));
    display.retryUpdates = null;
    clearMarkers();
    for (const group of Object.values(groups)) group.remove();
  };
}
