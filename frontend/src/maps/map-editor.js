import { h, render } from 'vue';
import { MapPin, Move, Eye, EyeOff, PencilLine, Trash2 } from 'lucide-vue-next';
import { officeFeature, officeName, officeAddress } from '../services/officeLocation.js';
import { ask } from '../services/ui.js';
import { map, mapLayer, onMapReady } from './leaflet.js';
function featureButton(label, tone, icon) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.tone = tone;
  render(h(icon, { size: 18, 'aria-hidden': true }), button);
  button.append(label);
  return button;
}
const featureLayer = mapLayer(L.layerGroup(), () => document.getElementById('layer-features').checked);
const drawingLayer = mapLayer(L.layerGroup());
document.getElementById('layer-features').addEventListener('change', (event) => {
  if (event.target.checked) featureLayer.addTo(map);
  else map.removeLayer(featureLayer);
});
const editor = document.getElementById('map-editor');
const editorStatus = document.getElementById('map-editor-status');
const risks = [...document.querySelectorAll('[data-risk]')];
for (const input of risks) input.addEventListener('change', loadMapFeatures);
let drawMode = null;
const types = document.getElementById('feature-symbol');
const choices = document.createElement('div');
choices.className = 'symbol-picker';
choices.setAttribute('role', 'group');
choices.setAttribute('aria-label', 'Chọn biểu tượng ghim');
const colors = {
  pin: '#0968ad',
  person: '#00766e',
  tree: '#41751a',
  slide: '#b34a13',
  flood: '#1263b5',
  flag: '#a51d30',
};
function markerIcon() {
  return mapSymbol(types.value, colors[types.value]);
}
types.closest('label').before(choices);
types.closest('label').classList.add('symbol-select');
for (const option of types.options) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary';
  button.title = option.textContent;
  button.setAttribute('aria-label', option.textContent);
  button.dataset.tone = 'neutral';
  button.append(mapSymbol(option.value, colors[option.value]).createIcon());
  button.onclick = () => {
    types.value = option.value;
    types.dispatchEvent(new Event('change'));
    syncChoices();
    if (!drawMode && !editor.dataset.editId) startDrawing('point');
    else redrawDraft();
  };
  choices.append(button);
}
function syncChoices() {
  Array.from(choices.children).forEach((button, i) =>
    button.setAttribute('aria-pressed', String(types.selectedIndex === i))
  );
}
syncChoices();
types.form.addEventListener('reset', () => queueMicrotask(syncChoices));
const radius = document.getElementById('radius-m');
radius.oninput = redrawDraft;
for (const meters of [100, 250, 500, 1000]) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'secondary';
  b.textContent = meters + ' m';
  b.onclick = () => {
    radius.value = meters;
    redrawDraft();
  };
  document.getElementById('radius-presets').append(b);
}
function setMode(mode) {
  drawMode = mode;
  document.getElementById('map').classList.toggle('drawing-active', !!mode);
  document.getElementById('radius-presets').hidden = mode !== 'radius';
  radius.disabled = document.getElementById('radius-box').hidden = mode !== 'radius';
  choices.hidden = ['zone', 'radius', 'line'].includes(mode);
  for (const key of ['point', 'line', 'zone', 'radius'])
    document.getElementById('draw-' + key).setAttribute('aria-pressed', String(mode === key));
}
window.addEventListener('placingfixed', clearDrawing);
let vertices = [];
let featureRequest = 0;
import { mapSymbol } from '../services/directory.js';
export { mapSymbol };
function redrawDraft() {
  const last = vertices.at(-1);
  for (const [i, key] of ['feature-lat', 'feature-lng'].entries()) {
    const input = document.getElementById(key);
    input.value = last ? last[i].toFixed(6) : '';
    input.readOnly = !!last;
  }
  document.getElementById('draw-hint').textContent = last
    ? 'Đã chọn ' + vertices.length + ' điểm · ' + last.map((n) => n.toFixed(6)).join(', ')
    : 'Chưa chọn điểm';
  drawingLayer.clearLayers();
  if (map && !map.hasLayer(drawingLayer)) drawingLayer.addTo(map);
  for (const [index, point] of vertices.entries()) {
    const latest = index === vertices.length - 1;
    const center = drawMode === 'radius';
    const single = drawMode === 'point';
    const badge = document.createElement('span');
    badge.textContent = center ? '⊕' : String(index + 1);
    const icon = single
      ? markerIcon()
      : L.divIcon({
          className: 'draft-vertex draft-' + drawMode,
          html: badge,
          iconSize: [32, 32],
          iconAnchor: [16, 39],
        });
    const marker = L.marker(point, {
      icon,
      zIndexOffset: latest ? 6000 : 5000,
      interactive: false,
      keyboard: false,
    });
    if (latest) {
      const label = single
        ? 'Ghim nháp'
        : center
          ? 'Tâm vùng tròn'
          : (drawMode === 'line' ? 'Điểm đường ' : 'Đỉnh vùng ') + (index + 1);
      marker.bindTooltip(label + ' · Chưa lưu', {
        permanent: true,
        direction: 'top',
        offset: [0, single ? -27 : -39],
        className: 'draft-pin-label',
      });
    }
    marker.addTo(drawingLayer);
  }
  if (drawMode === 'radius' && last && radius.validity.valid)
    L.circle(last, {
      radius: radius.valueAsNumber,
      color: '#bb263a',
      dashArray: '6 5',
      interactive: false,
    }).addTo(drawingLayer);
  if (drawMode === 'zone' && vertices.length >= 3)
    L.polygon(vertices, { color: '#bb263a', dashArray: '6 5', interactive: false }).addTo(drawingLayer);
  else if (vertices.length > 1)
    L.polyline(vertices, { color: '#176b62', interactive: false, dashArray: '6 5' }).addTo(drawingLayer);
}
function clearDrawing() {
  delete editor.dataset.editId;
  setMode(null);
  vertices = [];
  redrawDraft();
}
function startDrawing(mode) {
  document.getElementById('cancel-place').click();
  clearDrawing();
  setMode(mode);
  document.getElementById('map').scrollIntoView({ block: 'center' });
  editorStatus.textContent = {
    point: 'Bấm bản đồ để ghim điểm.',
    line: 'Chọn ít nhất hai điểm trên đường.',
    zone: 'Chọn ít nhất 3 đỉnh theo thứ tự quanh vùng. Không cần bấm lại điểm đầu.',
    radius: 'Nhập bán kính 10–50.000 m và chạm bản đồ để đặt tâm.',
  }[mode];
  document.getElementById('draw-hint').textContent = editorStatus.textContent;
}
document.getElementById('draw-point').onclick = () => startDrawing('point');
document.getElementById('draw-zone').onclick = () => startDrawing('zone');
document.getElementById('draw-radius').onclick = () => startDrawing('radius');
document.getElementById('draw-line').onclick = () => startDrawing('line');
document.getElementById('draw-cancel').onclick = () => {
  clearDrawing();
  editorStatus.textContent = '';
};
document.getElementById('draw-undo').onclick = () => {
  vertices.pop();
  redrawDraft();
};
onMapReady((instance) =>
  instance.on('click', (event) => {
    if (document.body.dataset.page !== 'map' || !drawMode || document.body.dataset.group !== 'command')
      return;
    const point = [event.latlng.lat, event.latlng.lng];
    if (drawMode === 'point' || drawMode === 'radius') vertices = [point];
    else if (vertices.length < (drawMode === 'zone' ? 200 : 1000)) vertices.push(point);
    redrawDraft();
    editorStatus.textContent = document.getElementById('draw-hint').textContent + ' · Chưa lưu';
    document.getElementById('draw-hint').textContent = editorStatus.textContent;
  })
);
const list = document.getElementById('map-feature-list');
const prev = document.getElementById('features-prev'),
  next = document.getElementById('features-next');
let page = 1;
const pageSize = 6;
function showPage(n) {
  const rows = Array.from(list.children),
    count = Math.max(1, Math.ceil(rows.length / pageSize));
  page = Math.max(1, Math.min(n, count));
  rows.forEach((row, i) => {
    row.hidden = Math.floor(i / pageSize) !== page - 1;
  });
  prev.disabled = page === 1;
  next.disabled = page === count;
  const numbers = document.getElementById('features-page');
  numbers.parentElement.hidden = count === 1;
  numbers.replaceChildren();
  const start = Math.max(1, Math.min(page - 1, count - 2));
  for (let n = start; n <= Math.min(start + 2, count); n++) {
    const link = document.createElement('button');
    link.type = 'button';
    link.textContent = n;
    link.setAttribute('aria-label', 'Trang ' + n + ' trên ' + count);
    if (n === page) link.setAttribute('aria-current', 'page');
    link.onclick = () => changePage(n);
    numbers.append(link);
  }
}
function changePage(n) {
  showPage(n);
  document.getElementById('features-heading').scrollIntoView({ block: 'start' });
}
prev.onclick = () => changePage(page - 1);
next.onclick = () => changePage(page + 1);
export async function loadMapFeatures() {
  const request = ++featureRequest;
  const isPublic = document.body.dataset.group !== 'command';
  editor.hidden = isPublic;
  document.getElementById('map-draw-toolbar').hidden = isPublic;
  if (isPublic) clearDrawing();
  try {
    const response = await fetch(isPublic ? '/api/ban-do/cong-khai' : '/api/ban-do');
    if (!response.ok) throw new Error();
    const { data } = await response.json();
    if (request !== featureRequest) return;
    featureLayer.clearLayers();
    list.replaceChildren();
    const existingOffice = data.find(
      (f) =>
        f.name === officeFeature.name &&
        f.geometry.type === 'Point' &&
        f.geometry.coordinates.join(',') === officeFeature.geometry.coordinates.join(',')
    );
    if (existingOffice) data.splice(data.indexOf(existingOffice), 1);
    data.unshift(officeFeature);
    for (const feature of data) {
      const office = feature === officeFeature;
      // Replace only the original unmodified demo pin in this layer.
      if (
        feature.name.replace(/^\[Giả định\] /u, '') ===
          'Cơ quan thường trực · BCH quân sự phường Hồng Bàng' &&
        feature.symbol === 'flag' &&
        feature.geometry.coordinates?.join(',') === '106.675,20.864'
      )
        continue;
      const label = document.createElement('span');
      label.textContent = office
        ? officeFeature.name + ' · ' + officeName + ' · ' + officeAddress
        : feature.name;
      if (risks.some((input) => input.dataset.risk === feature.symbol && !input.checked)) continue;
      const color =
        {
          fire: '#a51d30',
          office: '#0968ad',
          flood: '#1263b5',
          slide: '#b34a13',
          tree: '#41751a',
        }[feature.symbol] || (feature.hazard ? '#bc1c2a' : feature.published ? '#176b62' : '#b36a18');
      const g = feature.geometry;
      const zone = g.type === 'Polygon' || g.radius;
      const style = {
        color: zone ? '#bc1c2a' : color,
        weight: 3,
        fillOpacity: 0.2,
        dashArray: zone && !feature.published ? '6 4' : null,
      };
      if (zone)
        label.textContent +=
          ' · ' +
          (g.radius ? 'Bán kính ' + g.radius + ' m' : 'Vùng nguy hiểm') +
          (feature.published ? '' : ' · Nháp');
      const layer = L.geoJSON(g, {
        style,
        pointToLayer: (_, latlng) =>
          g.radius
            ? L.circle(latlng, { ...style, radius: g.radius })
            : L.marker(latlng, {
                icon: mapSymbol(feature.symbol, color),
                ...(office
                  ? { title: label.textContent, alt: officeFeature.name, zIndexOffset: 700 }
                  : {}),
              }),
      })
        .bindTooltip(label, { direction: 'top' })
        .addTo(featureLayer);
      if (office) layer.bindPopup(label.cloneNode(true));
      if (!isPublic && !feature.hazard) {
        const row = document.createElement('p');
        const description = document.createElement('span');
        description.textContent = zone ? label.textContent.replace(/ · Nháp$/, '') : feature.name;
        const badge = document.createElement('small');
        badge.textContent = feature.published ? 'Công khai' : 'Bản nháp';
        badge.className = feature.published ? 'published' : 'draft';
        const icon = mapSymbol(zone ? 'flag' : feature.symbol, style.color).createIcon();
        icon.className = 'object-icon';
        icon.removeAttribute('style');
        icon.setAttribute('aria-hidden', 'true');
        description.prepend(icon);
        const view = featureButton('Xem trên bản đồ', 'navigate', MapPin);
        view.onclick = () => {
          const toggle = document.getElementById('layer-features');
          if (!toggle.checked) toggle.click();
          map.getContainer().scrollIntoView({ block: 'center' });
          map.invalidateSize();
          map.fitBounds(layer.getBounds(), { padding: [32, 32], maxZoom: 17, animate: false });
          map.openPopup(label.cloneNode(true), layer.getBounds().getCenter(), { autoPan: false });
        };
        const actions = document.createElement('span');
        actions.className = 'feature-buttons';
        actions.append(view);
        row.append(description, badge, actions);
        if (office) {
          badge.textContent = 'Trụ sở';
          row.dataset.office = 'standing';
          list.append(row);
          continue;
        }
        const publish = featureButton(
          feature.published ? 'Ẩn công khai' : 'Công khai',
          'secondary',
          feature.published ? EyeOff : Eye
        );
        publish.onclick = async () => {
          try {
            const r = await fetch('/api/ban-do/' + feature.id, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ published: !feature.published }),
            });
            if (!r.ok) throw new Error();
            await loadMapFeatures();
          } catch {
            editorStatus.textContent = 'Chưa cập nhật được trạng thái.';
          }
        };
        const remove = featureButton('Xóa', 'danger', Trash2);
        remove.dataset.action = 'delete';
        remove.onclick = async () => {
          if (!(await ask(['Xóa đối tượng ', feature.name, '?']))) return;
          try {
            const r = await fetch('/api/ban-do/' + feature.id, { method: 'DELETE' });
            if (!r.ok) throw new Error();
            await loadMapFeatures();
          } catch {
            editorStatus.textContent = 'Chưa xóa được đối tượng.';
          }
        };
        if (g.type === 'Point' && !g.radius) {
          const move = featureButton('Đổi vị trí', 'edit', Move);
          move.onclick = () => {
            view.click();
            startDrawing('point');
            vertices = [[g.coordinates[1], g.coordinates[0]]];
            redrawDraft();
            editor.dataset.editId = feature.id;
            document.getElementById('feature-name').value = feature.name;
            types.value = feature.symbol;
            syncChoices();
            document.getElementById('feature-published').checked = feature.published;
            editorStatus.textContent = 'Đang sửa ghim. Chạm bản đồ để đổi vị trí hoặc lưu thông tin.';
          };
          actions.append(move);
        }

        const edit = featureButton('Sửa', 'edit', PencilLine);
        edit.onclick = () =>
          window.dispatchEvent(
            new CustomEvent('openrecord', { detail: { action: 'edit', record: feature } })
          );
        actions.append(edit, publish, remove);
        list.append(row);
      }
    }
    showPage(page);
  } catch {
    if (request === featureRequest)
      editorStatus.textContent = 'Chưa tải được lớp ghim và đường. Kiểm tra cập nhật cơ sở dữ liệu.';
  }
}
document.getElementById('map-feature-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const lat = document.getElementById('feature-lat').value;
  const lng = document.getElementById('feature-lng').value;
  const manualPoint = lat !== '' && lng !== '' && !drawMode;
  if (
    !manualPoint &&
    (!drawMode || vertices.length < { point: 1, line: 2, zone: 3, radius: 1 }[drawMode])
  ) {
    editorStatus.textContent = 'Chọn công cụ và đặt đủ điểm trước khi lưu.';
    return;
  }
  const positions = vertices.map(([lat, lng]) => [lng, lat]);
  const geometry = manualPoint
    ? { type: 'Point', coordinates: [Number(lng), Number(lat)] }
    : drawMode === 'point'
      ? { type: 'Point', coordinates: positions[0] }
      : drawMode === 'radius'
        ? { type: 'Point', coordinates: positions[0], radius: radius.valueAsNumber }
        : drawMode === 'zone'
          ? { type: 'Polygon', coordinates: [[...positions, positions[0]]] }
          : { type: 'LineString', coordinates: positions };
  if (
    ['zone', 'radius'].includes(drawMode) &&
    document.getElementById('feature-published').checked &&
    !(await ask(
      'Công khai vùng nguy hiểm này? Vùng vẫn hiện sau khi kết thúc sự kiện cho tới khi bạn ẩn hoặc xóa.'
    ))
  )
    return;
  const form = document.getElementById('map-feature-form');
  const submit = form.querySelector('button[type=submit]');
  submit.disabled = true;
  try {
    const id = editor.dataset.editId;
    const response = await fetch(id ? '/api/admin/catalog' : '/api/ban-do', {
      method: id ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...(id ? { id, table: 'map_features' } : {}),
        name: document.getElementById('feature-name').value,
        geometry,
        symbol: document.getElementById('feature-symbol').value,
        published: document.getElementById('feature-published').checked,
      }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    clearDrawing();
    form.reset();
    editorStatus.textContent = result.message || 'Đã cập nhật ghim.';
    window.dispatchEvent(new Event('positionchanged'));
    await loadMapFeatures();
  } catch (error) {
    editorStatus.textContent = error.message || 'Chưa lưu được.';
  } finally {
    submit.disabled = false;
  }
});
window.addEventListener('viewgroupchange', loadMapFeatures);
