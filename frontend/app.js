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
    const select = el('rescue-area');
    select.replaceChildren(new Option('Chưa xác định', ''));
    for (const area of data.areas) select.add(new Option(area.name, area.id));
    await loadRescues();
    el('status').textContent = 'Cập nhật lúc ' + new Date(data.updatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  } catch (error) {
    el('status').textContent = error.message || 'Chưa kết nối được hệ thống.';
  } finally { el('refresh').disabled = false; }
}
initializeMap();
el('refresh').addEventListener('click', refresh);
refresh();

async function postRescue(path, body) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Chưa lưu được dữ liệu.');
  return result;
}
async function loadRescues() {
  const [reports, teams] = await Promise.all([getData('/api/dien-tap/cau-cuu'), getData('/api/dien-tap/doi')]);
  const list = el('rescue-list');
  list.replaceChildren();
  const labels = { moi_nhan: 'Mới nhận', dang_xac_minh: 'Đang xác minh', da_phan_cong: 'Đã phân công', da_ket_thuc: 'Đã kết thúc' };
  const actions = { moi_nhan: ['xac_minh', 'Xác minh'], dang_xac_minh: ['phan_cong', 'Phân công'], da_phan_cong: ['ket_thuc', 'Kết thúc'] };
  if (!reports.data.length) list.textContent = 'Chưa có tin diễn tập.';
  for (const report of reports.data) {
    const card = document.createElement('article');
    card.className = 'rescue-card';
    const title = document.createElement('strong');
    title.textContent = (labels[report.status] || report.status) + ' · ' + (report.area_name || 'Chưa xác định tổ');
    const detail = document.createElement('p');
    detail.textContent = report.notes + ' · ' + report.people_count + ' người' + (report.team_name ? ' · ' + report.team_name : '');
    card.append(title, detail);
    const action = actions[report.status];
    if (action) {
      let team;
      if (action[0] === 'phan_cong') {
        team = document.createElement('select');
        for (const item of teams.data) team.add(new Option(item.name, item.id));
        card.append(team);
      }
      const button = document.createElement('button');
      button.textContent = action[1];
      button.onclick = async () => {
        button.disabled = true;
        try {
          await postRescue('/api/dien-tap/cau-cuu/' + report.id, { action: action[0], teamId: team?.value });
          el('rescue-status').textContent = 'Đã cập nhật tin diễn tập.';
          await loadRescues();
        } catch (error) { el('rescue-status').textContent = error.message; button.disabled = false; }
      };
      card.append(button);
    }
    list.append(card);
  }
}
el('rescue-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button');
  button.disabled = true;
  const requestId = crypto.randomUUID();
  try {
    const result = await postRescue('/api/dien-tap/cau-cuu', { requestId, areaId: el('rescue-area').value,
      peopleCount: Number(el('rescue-count').value), notes: el('rescue-notes').value });
    el('rescue-status').textContent = result.message;
    el('rescue-notes').value = '';
    await loadRescues();
  } catch (error) { el('rescue-status').textContent = error.message; }
  finally { button.disabled = false; }
});
