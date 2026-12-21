const el = id => document.getElementById(id);
let map;
let layers;
function initializeMap() {
  map = L.map('map').setView([21, 106], 7);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);
  layers = { areas: L.layerGroup().addTo(map), sites: L.layerGroup().addTo(map), cabinets: L.layerGroup().addTo(map) };
  for (const key of Object.keys(layers)) {
    el('layer-' + key).addEventListener('change', event => {
      if (event.target.checked) layers[key].addTo(map);
      else map.removeLayer(layers[key]);
    });
  }
}
async function getData(path) {
  const response = await fetch(path);
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || 'Chưa lấy được dữ liệu.');
  return body;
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
async function refresh() {
  el('status').textContent = 'Đang tải dữ liệu…';
  el('refresh').disabled = true;
  try {
    const [data, staff] = await Promise.all([getData('/api/tong-quan'), getData('/api/can-bo-minh-hoa')]);
    for (const key of ['areas', 'sites', 'cabinets']) el('count-' + key).textContent = data.counts[key];
    renderList('areas', data.areas, x => x.code + ' · ' + x.name);
    renderList('sites', data.sites, x => x.code + ' · ' + x.name + (x.capacity == null ? ' · Chưa khảo sát sức chứa' : ' · ' + x.capacity + ' chỗ'));
    renderList('staff', staff.data, x => x.name + ' · ' + x.role_name);
    renderMap(data);
    el('status').textContent = 'Cập nhật lúc ' + new Date(data.updatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  } catch (error) {
    el('status').textContent = error.message || 'Chưa kết nối được hệ thống.';
  } finally { el('refresh').disabled = false; }
}
initializeMap();
el('refresh').addEventListener('click', refresh);
refresh();
