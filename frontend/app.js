const el = id => document.getElementById(id);
let map;
let layers;
let activeIncident = null;
function initializeMap() {
  map = L.map('map').setView([20.86, 106.68], 11);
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
    const [data, staff] = await Promise.all([getData('/api/tong-quan'), getData('/api/danh-sach-can-bo')]);
    await loadIncident();
    for (const key of ['areas', 'sites', 'cabinets']) el('count-' + key).textContent = data.counts[key];
    renderList('areas', data.areas, x => x.code + ' · ' + x.name);
    renderList('sites', data.sites, x => x.code + ' · ' + x.name + (x.capacity == null ? ' · Chưa khảo sát sức chứa' : ' · ' + x.capacity + ' chỗ'));
    renderList('staff', staff.data, x => x.name + ' · ' + x.role_name);
    renderMap(data);
    localStorage.setItem('hong-bang-areas', JSON.stringify(data.areas.map(({id,name}) => ({id,name}))));
    const select = el('rescue-area');
    select.replaceChildren(new Option('Chưa xác định', ''));
    for (const area of data.areas) select.add(new Option(area.name, area.id));
    const orderAreas = el('order-areas');
    orderAreas.replaceChildren();
    for (const area of data.areas) orderAreas.add(new Option(area.name, area.id));
    await Promise.all([loadRescues(), loadOrders(), loadOperations()]);
    el('status').textContent = 'Cập nhật lúc ' + new Date(data.updatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  } catch (error) {
    el('status').textContent = error.message || 'Chưa kết nối được hệ thống.';
  } finally { el('refresh').disabled = false; }
}
initializeMap();
try { activeIncident=JSON.parse(localStorage.getItem('hong-bang-active-incident')||'null'); } catch {}
try {
  for (const area of JSON.parse(localStorage.getItem('hong-bang-areas') || '[]'))
    el('rescue-area').add(new Option(area.name, area.id));
} catch {}
el('refresh').addEventListener('click', refresh);
refresh();

async function postRescue(path, body) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Chưa lưu được dữ liệu.');
  return result;
}
async function loadRescues() {
  const [reports, teams] = await Promise.all([getData('/api/dieu-hanh/cau-cuu'), getData('/api/dieu-hanh/doi')]);
  const list = el('rescue-list');
  list.replaceChildren();
  const labels = { moi_nhan: 'Mới nhận', dang_xac_minh: 'Đang xác minh', da_phan_cong: 'Đã phân công', da_ket_thuc: 'Đã kết thúc' };
  const actions = { moi_nhan: ['xac_minh', 'Xác minh'], dang_xac_minh: ['phan_cong', 'Phân công'], da_phan_cong: ['ket_thuc', 'Kết thúc'] };
  if (!reports.data.length) list.textContent = 'Chưa có tin.';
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
          await postRescue('/api/dieu-hanh/cau-cuu/' + report.id, { action: action[0], teamId: team?.value });
          el('rescue-status').textContent = 'Đã cập nhật tin.';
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
  if (!activeIncident) { el('rescue-status').textContent = 'Chưa mở sự kiện điều hành.'; return; }
  const form = event.currentTarget;
  const button = form.querySelector('button');
  button.disabled = true;
  const body = { incidentId: activeIncident?.id, requestId: crypto.randomUUID(), areaId: el('rescue-area').value,
    peopleCount: Number(el('rescue-count').value), notes: el('rescue-notes').value };
  try {
    const result = await postRescue('/api/dieu-hanh/cau-cuu', body);
    el('rescue-status').textContent = result.message;
    el('rescue-notes').value = '';
    await loadRescues();
  } catch (error) {
    if (error instanceof TypeError) {
      await savePendingRescue(body);
      el('rescue-status').textContent = 'Tin đang chờ gửi. Chưa được tiếp nhận.';
      el('rescue-notes').value = '';
    } else el('rescue-status').textContent = error.message;
  }
  finally { button.disabled = false; }
});

async function orderPost(path, body) {
  const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || 'Chưa lưu được lệnh.');
  return result;
}
async function loadOrders() {
  const { data } = await getData('/api/dieu-hanh/lenh');
  const list = el('order-list');
  list.replaceChildren();
  if (!data.length) list.textContent = 'Chưa có lệnh.';
  const labels = { nhap: 'Bản nháp', da_duyet: 'Đã duyệt', da_phat: 'Đã phát', da_dong: 'Đã đóng' };
  for (const order of data) {
    const card = document.createElement('article');
    card.className = 'rescue-card';
    const title = document.createElement('strong');
    title.textContent = order.title + ' · ' + (labels[order.status] || order.status);
    const summary = document.createElement('p');
    summary.textContent = order.summary;
    card.append(title, summary);
    const act = async body => {
      try {
        await orderPost('/api/dieu-hanh/lenh/' + order.id, body);
        el('order-status').textContent = 'Đã cập nhật lệnh.';
        await loadOrders();
      } catch (error) { el('order-status').textContent = error.message; }
    };
    const addButton = (text, body, target) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.onclick = () => act(body);
      target.append(button);
    };
    if (order.status === 'nhap') addButton('Duyệt lệnh', { action: 'duyet' }, card);
    if (order.status === 'da_duyet') addButton('Phát lệnh', { action: 'phat' }, card);
    for (const recipient of order.recipients) {
      const row = document.createElement('div');
      row.className = 'recipient';
      const text = document.createElement('p');
      text.textContent = recipient.areaName + ' · ' + (recipient.report ? 'Đã báo cáo' : recipient.acknowledgedAt ? 'Đã xác nhận' : 'Chưa xác nhận');
      row.append(text);
      if (order.status === 'da_phat' && !recipient.acknowledgedAt)
        addButton('Xác nhận đã nhận', { action: 'xac_nhan', areaId: recipient.areaId }, row);
      else if (order.status === 'da_phat' && !recipient.report) {
        const input = document.createElement('input');
        input.placeholder = 'Nội dung báo cáo';
        input.maxLength = 2000;
        row.append(input);
        const button = document.createElement('button');
        button.textContent = 'Gửi báo cáo';
        button.onclick = () => act({ action: 'bao_cao', areaId: recipient.areaId, report: input.value });
        row.append(button);
      }
      card.append(row);
    }
    if (order.status === 'da_phat' && order.recipients.every(x => x.report))
      addButton('Đóng lệnh', { action: 'dong' }, card);
    list.append(card);
  }
}
el('select-all-areas').onclick = () => {
  for (const option of el('order-areas').options) option.selected = true;
};
el('order-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const areaIds = Array.from(el('order-areas').selectedOptions, option => option.value);
  try {
    await orderPost('/api/dieu-hanh/lenh', { title: el('order-title').value, summary: el('order-summary').value, areaIds });
    el('order-status').textContent = 'Đã lưu lệnh nháp.';
    form.reset();
    await loadOrders();
  } catch (error) { el('order-status').textContent = error.message; }
});

async function loadIncident() {
  const result=await getData('/api/su-kien/hien-tai');
  activeIncident=result.data;
  if(activeIncident) localStorage.setItem('hong-bang-active-incident',JSON.stringify(activeIncident));
  else localStorage.removeItem('hong-bang-active-incident');
  el('incident-name').textContent=activeIncident ? activeIncident.name : 'Chưa mở sự kiện';
  el('incident-form').hidden=!!activeIncident;
  el('close-incident').hidden=!activeIncident;
}
el('incident-form').addEventListener('submit',async event=>{
  event.preventDefault();
  try {
    await orderPost('/api/su-kien/hien-tai',{name:el('incident-title').value,type:el('incident-type').value});
    el('incident-form').reset(); await refresh();
  }catch(e){el('incident-message').textContent=e.message;}
});
el('close-incident').onclick=async()=>{
  if(!confirm('Kết thúc sự kiện đang mở?'))return;
  try{await orderPost('/api/su-kien/ket-thuc',{});await refresh();}
  catch(e){el('incident-message').textContent=e.message;}
};

function searchableList(inputId,listId) {
  const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase();
  const input=el(inputId);
  input.addEventListener('input',()=>{
    const query=normalize(input.value.trim());
    for(const row of el(listId).children) row.hidden=!!query && !normalize(row.textContent).includes(query);
  });
}
searchableList('area-search','areas');
searchableList('staff-search','staff');
