import {ask} from './ui.js';
import { map } from './app.js';
const featureLayer = L.layerGroup().addTo(map);
const drawingLayer = L.layerGroup().addTo(map);
document.getElementById('layer-features').addEventListener('change', event => {
  if (event.target.checked) featureLayer.addTo(map); else map.removeLayer(featureLayer);
});
const editor = document.getElementById('map-editor');
const editorStatus = document.getElementById('map-editor-status');
let drawMode = null;
window.addEventListener('placingfixed',clearDrawing);
let vertices = [];
let featureRequest = 0;
import { mapSymbol } from './app.js';
export { mapSymbol };
function redrawDraft() {
  const last=vertices.at(-1);
  for(const [i,key] of ['feature-lat','feature-lng'].entries()){
    const input=document.getElementById(key);
    input.value=last?last[i].toFixed(6):'';
    input.readOnly=!!last;
  }
  document.getElementById('draw-hint').textContent=last?'Đã chọn '+vertices.length+' điểm · '+last.map(n=>n.toFixed(6)).join(', '):'Chưa chọn điểm';
  drawingLayer.clearLayers();
  for (const point of vertices) L.circleMarker(point, { radius: 6 }).addTo(drawingLayer);
  if (vertices.length > 1) L.polyline(vertices, { color: '#176b62', dashArray: '6 5' }).addTo(drawingLayer);
}
function clearDrawing() {
  drawMode = null;
  vertices = [];
  redrawDraft();
}
function startDrawing(mode) {
  document.getElementById('cancel-place').click();
  clearDrawing();
  drawMode = mode;
  document.getElementById('map').scrollIntoView({ block: 'center' });
  editorStatus.textContent = mode === 'point' ? 'Bấm bản đồ để ghim điểm.' : 'Bấm lần lượt các đỉnh của đường.';
  document.getElementById('draw-hint').textContent = editorStatus.textContent;
}
document.getElementById('draw-point').onclick = () => startDrawing('point');
document.getElementById('draw-line').onclick = () => startDrawing('line');
document.getElementById('draw-cancel').onclick = () => { clearDrawing(); editorStatus.textContent = 'Đã hủy.'; };
document.getElementById('draw-undo').onclick = () => { vertices.pop(); redrawDraft(); };
map.on('click', event => {
  if (document.body.dataset.page!=='map'||!drawMode || document.body.dataset.group !== 'command') return;
  const point = [event.latlng.lat, event.latlng.lng];
  if (drawMode === 'point') vertices = [point];
  else if (vertices.length < 1000) vertices.push(point);
  redrawDraft();
  editorStatus.textContent = document.getElementById('draw-hint').textContent+' · Chưa lưu';
  document.getElementById('draw-hint').textContent = editorStatus.textContent;
});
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
    const list = document.getElementById('map-feature-list');
    list.replaceChildren();
    for (const feature of data) {
      const label = document.createElement('span'); label.textContent = feature.name;
      const color = feature.hazard?'#bc1c2a':feature.published ? '#176b62' : '#b36a18';
      L.geoJSON(feature.geometry, { style: { color }, pointToLayer: (_, latlng) => L.marker(latlng, { icon:mapSymbol(feature.symbol, color) }) })
        .bindTooltip(label,{direction:'top'}).addTo(featureLayer);
      if (!isPublic && !feature.hazard) {
        const row = document.createElement('p');
        const description=document.createElement('span');
        description.textContent=feature.name+(feature.published?' · Công khai':' · Bản nháp');
        row.append(description);
        const publish = document.createElement('button'); publish.type = 'button';
        publish.textContent = feature.published ? 'Ẩn công khai' : 'Công khai';
        publish.onclick = async () => {
          try {
            const r = await fetch('/api/ban-do/' + feature.id, { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ published: !feature.published }) });
            if (!r.ok) throw new Error();
            await loadMapFeatures();
          } catch { editorStatus.textContent = 'Chưa cập nhật được trạng thái.'; }
        };
        const remove = document.createElement('button'); remove.type = 'button'; remove.dataset.action='delete';remove.textContent = 'Xóa';
        remove.onclick = async () => {
          if (!await ask('Xóa đối tượng này?')) return;
          try {
            const r = await fetch('/api/ban-do/' + feature.id, { method: 'DELETE' });
            if (!r.ok) throw new Error();
            await loadMapFeatures();
          } catch { editorStatus.textContent = 'Chưa xóa được đối tượng.'; }
        };
        row.append(publish, remove); list.append(row);
      }
    }
  } catch {
    if (request === featureRequest) editorStatus.textContent = 'Chưa tải được lớp ghim và đường. Kiểm tra cập nhật cơ sở dữ liệu.';
  }
}
document.getElementById('map-feature-form').addEventListener('submit', async event => {
  event.preventDefault();
  const lat = document.getElementById('feature-lat').value;
  const lng = document.getElementById('feature-lng').value;
  const manualPoint = lat !== '' && lng !== '' && !drawMode;
  if (!manualPoint && (!drawMode || vertices.length < (drawMode === 'point' ? 1 : 2))) {
    editorStatus.textContent = 'Chọn công cụ và đặt đủ điểm trước khi lưu.'; return;
  }
  const positions = vertices.map(([lat, lng]) => [lng, lat]);
  const geometry = manualPoint ? { type: 'Point', coordinates: [Number(lng), Number(lat)] } :
    drawMode === 'point' ? { type: 'Point', coordinates: positions[0] } :
    { type: 'LineString', coordinates: positions };
  const form = event.currentTarget;
  const submit = form.querySelector('button[type=submit]');
  submit.disabled = true;
  try {
    const response = await fetch('/api/ban-do', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: document.getElementById('feature-name').value, geometry,
        symbol: document.getElementById('feature-symbol').value,
        published: document.getElementById('feature-published').checked }) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    clearDrawing(); form.reset(); editorStatus.textContent = result.message;
    await loadMapFeatures();
  } catch (error) { editorStatus.textContent = error.message || 'Chưa lưu được.'; }
  finally { submit.disabled = false; }
});
window.addEventListener('viewgroupchange', loadMapFeatures);
