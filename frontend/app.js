import { el, getData, state } from './core.js';
export let map;
let layers;
export function updateMapGroup(group) {
  if (!map || !layers) return;
  for (const key of Object.keys(layers)) {
    const visible = el('layer-' + key).checked && !(group === 'public' && key === 'cabinets');
    if (visible) layers[key].addTo(map); else map.removeLayer(layers[key]);
  }
}
function initializeMap() {
  map = L.map('map', { zoomControl: false }).setView([20.86, 106.68], 11);
  L.control.zoom({ zoomInTitle: 'Phóng to', zoomOutTitle: 'Thu nhỏ', zoomInText: '+', zoomOutText: '−' }).addTo(map);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; Những người đóng góp OpenStreetMap',
    maxZoom: 19
  }).addTo(map);
  layers = { areas: L.layerGroup().addTo(map), sites: L.layerGroup().addTo(map), cabinets: L.layerGroup().addTo(map) };
  for (const key of Object.keys(layers)) {
    el('layer-' + key).addEventListener('change', event => {
      updateMapGroup(document.body.dataset.group);
    });
  }
}
function renderList(id, items, describe) {
  const list = el(id);
  list.replaceChildren();
  if (!items.length) items = [null];
  for (const item of items) {
    const row = document.createElement('li');
    row.textContent = item ? describe(item) : 'Chưa có dữ liệu.';
    list.append(row);
  }
}
function renderMap(data) {
  Object.values(layers).forEach(layer => layer.clearLayers());
  const bounds = L.latLngBounds([]);
  for (const area of data.areas) {
    if (!area.boundary) continue;
    try {
      const shape = L.geoJSON(area.boundary);
      const label = document.createElement('span');
      label.textContent = area.name;
      shape.bindPopup(label).addTo(layers.areas);
      if (shape.getBounds().isValid()) bounds.extend(shape.getBounds());
    } catch { /* Bỏ qua GeoJSON chưa hợp lệ */ }
  }
  let points = 0;
  for (const key of ['sites', 'cabinets']) {
    for (const item of data[key]) {
      const { latitude: lat, longitude: lng } = item;
      if (lat == null || lng == null || !Number.isFinite(lat) || !Number.isFinite(lng) ||
          Math.abs(lat) > 90 || Math.abs(lng) > 180) continue;
      const label = document.createElement('span');
      label.textContent = item.code + ' · ' + item.name;
      L.circleMarker([lat, lng], { radius: 7, color: key === 'sites' ? '#087064' : '#b36a18', fillOpacity: .85 })
        .bindPopup(label).addTo(layers[key]);
      bounds.extend([lat, lng]);
      points++;
    }
  }
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16 });
  el('map-note').textContent = bounds.isValid()
    ? 'Màu xanh là điểm sơ tán, màu cam là tủ cứu hộ. Chưa có tọa độ sẽ chưa hiện trên bản đồ.'
    : 'Chưa có tọa độ hoặc ranh giới khảo sát. Bản đồ đang ở chế độ xem tổng quát.';
}
export async function refresh() {
  el('status').textContent = 'Đang tải dữ liệu…';
  el('refresh').disabled = true;
  try {
    const data = await getData('/api/tong-quan');
    const { loadIncident } = await import('./workflows.js');
    await loadIncident();
    for (const key of ['areas', 'sites', 'cabinets']) el('count-' + key).textContent = data.counts[key];
    renderList('areas', data.areas, x => x.code + ' · ' + x.name);
    renderList('sites', data.sites, x => x.code + ' · ' + x.name + (x.capacity == null ? ' · Chưa khảo sát sức chứa' : ' · ' + x.capacity + ' chỗ'));
    renderMap(data);
    localStorage.setItem('hong-bang-areas', JSON.stringify(data.areas.map(({id,name}) => ({id,name}))));
    const select = el('rescue-area');
    select.replaceChildren(new Option('Chưa xác định', ''));
    for (const area of data.areas) select.add(new Option(area.name, area.id));
    const filterArea = el('rescue-filter-area');
    filterArea.replaceChildren(new Option('Tất cả', ''));
    for (const area of data.areas) filterArea.add(new Option(area.name, area.id));
    const orderAreas = el('order-areas');
    orderAreas.replaceChildren();
    for (const area of data.areas) orderAreas.add(new Option(area.name, area.id));
    const orderFilter = el('order-filter-area');
    orderFilter.replaceChildren(new Option('Tất cả', ''));
    for (const area of data.areas) orderFilter.add(new Option(area.name, area.id));
    state.ready = true;
    await loadPageData(document.body.dataset.page);
    el('status').textContent = 'Cập nhật lúc ' + new Date(data.updatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  } catch (error) {
    el('status').textContent = error.message || 'Chưa kết nối được hệ thống.';
  } finally { el('refresh').disabled = false; }
}
initializeMap();
try { state.activeIncident=JSON.parse(localStorage.getItem('hong-bang-active-incident')||'null'); } catch {}
try {
  for (const area of JSON.parse(localStorage.getItem('hong-bang-areas') || '[]'))
    el('rescue-area').add(new Option(area.name, area.id));
} catch {}
el('refresh').addEventListener('click', refresh);



async function loadStaffDirectory() {
  const staff = await getData('/api/danh-sach-can-bo');
  renderList('staff', staff.data, x => x.name + ' · ' + x.role_name);
}
const pageLoads = new Map();
export async function loadPageData(page) {
  const loaders = {
    overview: () => Promise.all([import('./operations.js').then(m => m.loadMetrics()), import('./workflows.js').then(m => m.loadRescues())]),
    rescue: () => import('./workflows.js').then(m => m.loadRescues()),
    orders: () => import('./workflows.js').then(m => m.loadOrders()),
    sites: () => import('./operations.js').then(m => m.loadOperations('sites')),
    staff: () => Promise.all([import('./operations.js').then(m => m.loadOperations('staff')), loadStaffDirectory()]),
    notifications: () => import('./operations.js').then(m => m.loadOperations('notifications')),
    workspaces: () => import('./workspaces.js').then(m => m.loadWorkspace())
  };
  if (!loaders[page]) return;
  const request = (pageLoads.get(page) || 0) + 1;
  pageLoads.set(page, request);
  const status = el('page-load-status');
  if (status) { status.hidden = false; status.textContent = 'Đang tải dữ liệu…'; }
  try {
    await loaders[page]();
    if (status && document.body.dataset.page === page && pageLoads.get(page) === request) status.hidden = true;
  } catch (error) {
    if (status && document.body.dataset.page === page && pageLoads.get(page) === request)
      status.textContent = error.message || 'Chưa tải được dữ liệu.';
  }
}
