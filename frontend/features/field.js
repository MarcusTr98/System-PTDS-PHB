import { display } from '../src/composables/useDisplay.js';
import { ask } from '../core/ui.js';

import { map, locationConflict } from '../core/app.js';
import { loadMapFeatures } from '../maps/map-editor.js';
import { el, getData, postRescue } from '../core/core.js';

const node = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
function button(text, action) {
  const b = node('button', text, 'secondary');
  b.type = 'button';
  if (text.startsWith('Lưu ')) b.dataset.action = 'save';
  if (text === 'Gỡ cảnh báo') b.dataset.action = 'delete';
  b.onclick = async () => {
    b.disabled = true;
    try {
      await action();
    } catch (e) {
      await ask(e.message, true);
    } finally {
      b.disabled = false;
    }
  };
  return b;
}
export function focusPoint(coords, name) {
  el('map').scrollIntoView({ block: 'center' });
  map.invalidateSize();
  map.flyTo(coords, 17, { duration: 0.45 });
  map.openPopup(node('strong', name), coords, { autoPan: false });
}
let origin;
function destinationMap(item, name, dest, destination, popup = false) {
  if (!popup && dest.every(Number.isFinite)) {
    const frame = node('iframe', null, 'school-map');
    frame.loading = 'lazy';
    frame.title = 'Google Maps · ' + name;
    frame.referrerPolicy = 'no-referrer';
    frame.allowFullscreen = true;
    frame.src =
      'https://www.google.com/maps?' +
      new URLSearchParams({ q: destination, z: 17, t: 'k', hl: 'vi', output: 'embed' });
    item.prepend(frame);
  }
  const actions = node('div', null, 'map-tool-actions');
  if (!popup) actions.append(button('Xem bản đồ', () => focusPoint(dest, name)));
  if (origin)
    actions.append(node('span', (map.distance(origin, dest) / 1000).toFixed(2) + ' km đường chim bay'));
  actions.append(
    button('Chỉ đường Google Maps ↗', () => {
      const params = new URLSearchParams({ api: 1, destination });
      if (origin) params.set('origin', origin.join(','));
      window.open('https://www.google.com/maps/dir/?' + params, '_blank', 'noopener,noreferrer');
    })
  );
  item.append(actions);
}

export function cabinetMap(item, cabinet) {
  if (cabinet.latitude == null || cabinet.longitude == null) {
    item.append(node('small', 'Chưa có tọa độ của tủ.'));
    return;
  }
  const point = [Number(cabinet.latitude), Number(cabinet.longitude)];
  destinationMap(item, cabinet.name, point, point.join(','));
  item.append(node('small', 'Vị trí tham khảo · Kiểm tra lối tiếp cận trước khi đi.'));
}

function siteInfo(item, s, popup = false) {
  if (s.photo && !popup) {
    const img = node('img', null, 'site-photo');
    img.alt = s.name;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.src = s.photo;
    img.onerror = () => img.remove();
    item.prepend(img);
  }
  const details = [s.address, s.manager && 'Phụ trách ' + s.manager].filter(Boolean);
  if (s.occupied != null && details.length) item.append(node('p', details.join(' · ')));
  if (s.approach) item.append(node('p', s.approach));
  if (locationConflict(s)) {
    item.append(
      node(
        'p',
        'Địa chỉ chưa khớp với thông tin trường công bố. Tạm ẩn ghim và chỉ đường để xác minh.',
        'field-error'
      )
    );
  } else if (s.latitude != null && s.longitude != null) {
    const dest = [Number(s.latitude), Number(s.longitude)];
    const sample = [
      [20.8698, 106.6492],
      [20.8612, 106.6738],
      [20.8768, 106.6415],
      [20.8685, 106.6715],
    ].some(([lat, lng]) => lat === dest[0] && lng === dest[1]);
    const address = s.name.includes('Lương Thế Vinh') ? 'Đường số 7, KĐT Him Lam, Hồng Bàng' : s.address;
    const destination = sample
      ? [s.name, address, 'Hải Phòng, Việt Nam'].filter(Boolean).join(', ')
      : dest.join(',');
    if (sample)
      item.append(
        node('br'),
        node('small', 'Google Maps tra theo tên và địa chỉ. Ghim nội bộ và khoảng cách chỉ là ước tính.')
      );
    destinationMap(item, s.name, dest, destination, popup);
    item.append(
      node(
        'small',
        'Tuyến tham khảo, chưa kiểm chứng ngập hoặc đường cấm. Xác nhận điểm đang mở trước khi đi.'
      )
    );
  }
  const names = { nuoc: 'Nước', thuc_an: 'Thức ăn', y_te: 'Y tế', dien: 'Điện', khac: 'Khác' };
  if (s.occupied != null) {
    const needs = node('p', null, 'site-needs');
    const display = (current) => {
      needs.hidden = !current?.length;
      needs.textContent =
        'Nhu cầu đã ghi · ' +
        (current?.map((n) => names[n.category] + ' ' + n.quantity + ' ' + n.unit).join(', ') || '');
    };
    display(s.needs);
    item.addEventListener('needsupdated', (e) => display(e.detail));
    item.append(needs);
  }
}

function hazardReview() {
  const section = node('section'),
    list = node('div');
  async function load() {
    const { data } = await getData('/api/nguy-co');
    list.replaceChildren();
    if (!data.length) list.textContent = 'Không có tin cần xác minh.';
    for (const h of data) {
      const row = node('article', null, 'rescue-card');
      row.append(
        node('strong', h.kind + (h.approved ? ' · Đang công khai' : '')),
        node('p', h.note + ' · ' + new Date(h.created_at).toLocaleString('vi-VN')),
        button('Xem vị trí', () => focusPoint([h.lat, h.lng], h.kind))
      );
      for (const approved of h.approved ? [false] : [true, false])
        row.append(
          button(
            approved ? 'Đã xác minh · Công khai' : h.approved ? 'Gỡ cảnh báo' : 'Bỏ qua',
            async () => {
              if (
                approved &&
                !(await ask(
                  'Đã kiểm chứng vị trí và loại nguy cơ? Chỉ loại nguy cơ và ghim sẽ được công khai trong sự kiện.'
                ))
              )
                return;
              await postRescue('/api/duyet', { id: h.id, approved });
              await load();
              await loadMapFeatures();
            }
          )
        );
      list.append(row);
    }
  }
  const head = node('div', null, 'panel-heading risk-heading');
  head.append(node('h2', 'Nguy cơ · Xác minh và gỡ cảnh báo'), button('Cập nhật tin nguy cơ', load));
  section.append(head, list);
  el('triage').parentElement.after(section);
  window.addEventListener('hazardschanged', () => load().catch((e) => (list.textContent = e.message)));
  window.addEventListener('pagechanged', (e) => {
    if (e.detail === 'rescue') load().catch((e) => (list.textContent = e.message));
  });
}

function guest(session) {
  const tools = node('div', null, 'map-tool-actions'),
    status = node('p'),
    panel = el('citizen-status-panel');
  const hazard = node('form', null, 'stack-form');
  hazard.hidden = true;
  hazard.innerHTML =
    '<label>Loại nguy cơ<select><option>Ngập lụt</option><option>Sạt lở</option><option>Cần di dời</option><option>Nguy cơ khác</option></select></label><label>Mô tả hiện trường<textarea maxlength="300" required></textarea></label><button>Gửi chỉ huy xác minh</button>';
  status.setAttribute('role', 'status');
  el('map').after(tools, status, hazard);
  if (session.group === 'staff') {
    el('workspace-summary').after(el('citizen-status-open'), panel);
    el('citizen-status-title').textContent = 'Báo tình trạng người dân';
  }
  let mode,
    marker,
    point,
    sites = [];
  window.addEventListener('statussent', () => marker?.remove());
  const clearLocation = button('Bỏ tọa độ đính kèm', () => {
    window.dispatchEvent(new Event('clearpoint'));
    marker?.remove();
    el('citizen-location-status').textContent = 'Đã bỏ tọa độ khỏi tin.';
  });
  clearLocation.hidden = true;
  el('citizen-locate').after(clearLocation);
  window.addEventListener('attachpoint', () => {
    clearLocation.hidden = false;
  });
  for (const name of ['clearpoint', 'statussent'])
    window.addEventListener(name, () => {
      clearLocation.hidden = true;
    });
  function report(p) {
    location.hash = session.group === 'staff' ? 'page/workspaces' : 'page/public';
    window.dispatchEvent(new CustomEvent('attachpoint', { detail: p }));
    setTimeout(() => el('citizen-status-open').click(), 80);
  }
  const attach = button('Báo tình trạng tại vị trí của tôi', () => report(origin));
  attach.hidden = true;
  const routes = node('details', null, 'route-list');
  routes.hidden = true;
  status.after(routes);
  function destinations() {
    if (!origin) return;
    routes.hidden = false;
    routes.replaceChildren(node('summary', 'Điểm sơ tán theo khoảng cách gần nhất'));
    const distance = (s) => map.distance(origin, [s.latitude, s.longitude]);
    for (const site of sites
      .filter((s) => s.latitude != null && !locationConflict(s))
      .sort((a, b) => distance(a) - distance(b))) {
      const row = node('article', null, 'rescue-card');
      row.append(node('strong', site.name), node('p', site.address));
      siteInfo(row, site);
      routes.append(row);
    }
  }
  window.addEventListener('directoryready', (e) => {
    sites = e.detail.sites;
    destinations();
  });
  window.addEventListener('located', (e) => {
    origin = e.detail;
    attach.hidden = false;
    destinations();
    routes.open = true;
    window.dispatchEvent(new CustomEvent('attachpoint', { detail: origin }));
  });
  function pick(key) {
    mode = key;
    hazard.hidden = true;
    marker?.remove();
    status.textContent =
      'Chạm bản đồ để đặt ghim ' + (key === 'risk' ? 'nguy cơ' : 'vị trí cần báo') + '.';
    el('map').scrollIntoView({ block: 'center' });
  }
  tools.append(
    attach,
    button('Ghim để báo tình trạng', () => pick('person')),
    button('Báo vùng nguy hiểm', () => pick('risk')),
    button('Hủy ghim', () => {
      mode = null;
      marker?.remove();
      hazard.hidden = true;
      status.textContent = '';
      origin = null;
      routes.hidden = attach.hidden = true;
      window.dispatchEvent(new Event('clearpoint'));
      el('citizen-location-status').textContent = '';
    })
  );
  map.on('click', (e) => {
    if (!mode) return;
    point = [e.latlng.lat, e.latlng.lng];
    marker?.remove();
    marker = L.circleMarker(point, { color: '#bb2433' }).addTo(map);
    status.textContent = 'Đã ghim ' + point.map((n) => n.toFixed(6)).join(', ');
    if (mode === 'person') {
      mode = null;
      origin = point;
      destinations();
      attach.hidden = false;
      report(point);
    } else hazard.hidden = false;
  });
  hazard.onsubmit = async (e) => {
    e.preventDefault();
    const submit = hazard.querySelector('button');
    submit.disabled = true;
    try {
      await postRescue('/api/nguy-co', {
        incident: el('citizen-submit').dataset.incident,
        kind: hazard.elements[0].value,
        note: hazard.elements[1].value,
        lat: point[0],
        lng: point[1],
      });
      status.textContent = 'Đã gửi, đang chờ xác minh.';
      mode = null;
      hazard.hidden = true;
      hazard.reset();
      marker.remove();
    } catch (err) {
      status.textContent = err.message;
    } finally {
      submit.disabled = false;
    }
  };
}

const drafts = new Map();
function archive({ incident, sites, totals, revision }) {
  const host = el('report-archive') || el('report-content');
  const chart = node('div', null, 'field-chart');
  const series = [...totals, ...sites.map((s) => [s.name, s.arrivals - s.departures])];
  const max = Math.max(1, ...series.map((x) => x[1]));
  for (const [label, count] of series) {
    const bar = node('progress');
    bar.max = max;
    bar.value = count;
    bar.setAttribute('aria-label', label);
    chart.append(node('span', label), bar, node('b', count));
  }
  const input = node('textarea'),
    versions = node('div'),
    msg = node('p');
  input.value = drafts.get(incident.id) || '';
  input.oninput = () => drafts.set(incident.id, input.value);
  input.required = true;
  input.maxLength = 10000;
  input.rows = 5;
  input.placeholder = 'Nhận xét, diễn biến và kiến nghị';
  input.setAttribute('aria-label', 'Nội dung báo cáo');
  msg.setAttribute('role', 'status');
  function draw({ data }) {
    versions.replaceChildren();

    for (const v of data) {
      const { totals, sites, incident, reports } = v.snapshot;
      const row = node('details');
      row.append(
        node(
          'summary',
          incident.name + ' · ' + new Date(v.created_at).toLocaleString('vi-VN') + ' · ' + v.author
        ),
        node('p', v.content),
        node(
          'p',
          'An toàn ' +
            totals.an_toan +
            ' · Còn cần hỗ trợ ' +
            totals.can_ho_tro +
            ' · Đã hỗ trợ ' +
            totals.done
        ),
        node('p', sites.map((s) => s.name + ' ' + (s.arrivals - s.departures) + ' người').join(' · ')),
        node(
          'p',
          'Tin người dân · ' +
            (v.snapshot.areas?.reduce((n, a) => n + a.tickets, 0) ?? '—') +
            ' · Thiếu tọa độ ' +
            (v.snapshot.areas?.reduce((n, a) => n + a.noLocation, 0) ?? '—')
        ),
        node('p', 'Tin ghi hộ ' + reports.reduce((n, r) => n + r.count, 0)),
        button('Soạn từ bản này', async () => {
          if (!input.value || (await ask('Thay nội dung đang soạn?'))) {
            input.value = v.content;
            input.oninput();
          }
          input.focus();
        })
      );
      versions.append(row);
    }
  }
  const save = button('Lưu phiên bản báo cáo', async () => {
    if (!input.reportValidity()) return;
    try {
      draw(await postRescue('/api/kho', { incident: incident.id, content: input.value, revision }));
      drafts.delete(incident.id);
      msg.textContent = 'Đã lưu vào kho.';
    } catch (e) {
      msg.textContent = e.message;
    }
  });
  host.append(
    node('h3', 'Tổng hợp theo người'),
    chart,
    node('h3', 'Báo cáo · ' + incident.name),
    node('strong', 'Nội dung báo cáo *'),
    input,
    save,
    msg,
    node('h3', 'Kho phiên bản'),
    versions
  );
  save.disabled = true;
  getData('/api/kho?id=' + incident.id)
    .then(draw)
    .catch((e) => (msg.textContent = e.message))
    .finally(() => (save.disabled = false));
}
export function initField(session) {
  const command = session.group === 'command';
  if (!command) guest(session);

  if (command) hazardReview();
  setInterval(() => {
    if (!document.hidden && !el('shared-map').hidden) void loadMapFeatures();
  }, 30000);
  window.addEventListener('siteinfo', ({ detail: { item, site, popup } }) =>
    siteInfo(item, site, popup)
  );
  window.addEventListener('reportloaded', (e) => archive(e.detail));
  display.staffArea = session.staff?.area || '';
  display.command = command;
}
