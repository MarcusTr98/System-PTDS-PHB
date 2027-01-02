import { contactPopup } from '../maps/contacts.js';
import { display, areaOptions } from '../composables/useDisplay.js';
import { ask } from './ui.js';
import { el, getData, state, locationConflict } from './api.js';
import { map, mapSymbol, layers, onMapReady, setDefaultBounds } from '../maps/leaflet.js';
export { locationConflict } from './api.js';
export { map, mapSymbol, markerGroup, updateMapGroup } from '../maps/leaflet.js';
let lastDirectory;
onMapReady(() => {
  if (lastDirectory) renderMap(lastDirectory);
});
const places = el('fixed-place');
const hint = el('position-status');
let placing = null;
function cancelPlacement() {
  placing = null;
  el('cancel-place').hidden = true;
  places.disabled = false;
  hint.textContent = '';
}
function showPositionTools() {
  cancelPlacement();
  el('position-tools').hidden =
    !['admin', 'truongban', 'chihuypho'].includes(document.body.dataset.operator) ||
    document.body.dataset.group !== 'command';
}
window.addEventListener('adminready', showPositionTools);
window.addEventListener('viewgroupchange', showPositionTools);
window.addEventListener('hashchange', cancelPlacement);
el('cancel-place').onclick = cancelPlacement;
el('move-place').onclick = () => {
  if (!places.value) return;
  window.dispatchEvent(new Event('placingfixed'));
  placing = places.selectedOptions[0];
  places.disabled = true;
  el('cancel-place').hidden = false;
  hint.textContent = 'Bấm lên bản đồ để đặt ghim ' + placing.textContent;
};
async function placeOnClick({ latlng }) {
  if (!placing) return;
  const option = placing;
  cancelPlacement();
  if (
    !(await ask([
      'Lưu vị trí ',
      option.textContent,
      ' tại ',
      latlng.lat.toFixed(6) + ', ' + latlng.lng.toFixed(6),
      '?',
    ]))
  )
    return;
  try {
    const response = await fetch('/api/admin/position', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cabinet: option.dataset.cabinet === 'true',
        site: option.dataset.site === 'true',
        id: option.value,
        latitude: latlng.lat,
        longitude: latlng.lng,
      }),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.message);
    await refresh();
    window.dispatchEvent(new Event('positionchanged'));
    hint.textContent = 'Đã lưu vị trí.';
  } catch (error) {
    hint.textContent = error.message;
  }
}
function renderMap(data) {
  lastDirectory = data;
  if (!map) return;
  const previous = places.value;
  const options = document.createDocumentFragment();
  for (const key of ['sites', 'cabinets', 'areas']) {
    const prefix = key === 'areas' ? 'TDP ' : key === 'cabinets' ? 'Tủ cứu hộ · ' : '';
    for (const item of data[key]) {
      const missing = key === 'areas' ? !item.marker : item.latitude == null;
      const opt = new Option(prefix + item.name + (missing ? ' · chưa đặt' : ''), item.id);
      opt.dataset.cabinet = String(key === 'cabinets');
      opt.dataset.site = String(key === 'sites');
      if (previous === item.id) opt.selected = true;
      options.append(opt);
    }
  }
  places.replaceChildren(options);
  const pins = { areas: [], sites: [], cabinets: [] };
  Object.values(layers).forEach((layer) => layer.clearLayers());
  const bounds = L.latLngBounds([]);
  for (const area of data.areas) {
    if (area.marker?.type === 'Point') {
      const [lng, lat] = area.marker.coordinates;
      const label = document.createElement('span');
      label.textContent = 'TDP ' + area.name;
      pins.areas.push(
        contactPopup(
          L.marker([lat, lng], { title: label.textContent, icon: mapSymbol('pin', '#2362aa') }),
          { title: label.textContent, areaId: area.id }
        ).bindTooltip(label, {
          direction: 'top',
          offset: [0, -24],
        })
      );
      bounds.extend([lat, lng]);
    }
    if (!area.boundary) continue;
    try {
      const shape = L.geoJSON(area.boundary);
      const label = document.createElement('span');
      label.textContent = area.name;
      shape.bindTooltip(label).addTo(layers.areas);
      if (shape.getBounds().isValid()) bounds.extend(shape.getBounds());
    } catch {
      /* Bỏ qua GeoJSON chưa hợp lệ */
    }
  }
  for (const key of ['sites', 'cabinets']) {
    for (const item of data[key]) {
      if (key === 'sites' && locationConflict(item)) continue;
      const { latitude: lat, longitude: lng } = item;
      if (
        lat == null ||
        lng == null ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        Math.abs(lat) > 90 ||
        Math.abs(lng) > 180
      )
        continue;
      const label = document.createElement('span');
      label.textContent =
        item.name + (item.assumptions || item.code?.startsWith('DEMO-') ? ' · Vị trí tham khảo' : '');
      if (key === 'cabinets') label.textContent = 'Tủ cứu hộ · ' + item.name;
      const color = { sites: '#087064', cabinets: '#db580e' }[key];
      const pin = L.marker([lat, lng], { icon: mapSymbol(key, color) }).bindTooltip(label, {
        direction: 'top',
        offset: [0, -24],
      });
      pins[key].push(pin);
      if (key === 'cabinets')
        pin.bindPopup(() => {
          const box = document.createElement('div');
          const heading = document.createElement('strong');
          heading.textContent = 'Tủ cứu hộ · ' + item.name;
          box.append(
            heading,
            document.createElement('br'),
            'Áo phao · ' + (item.life_jackets ?? '—'),
            document.createElement('br'),
            'Phao · ' + (item.buoys ?? '—')
          );
          const directions = document.createElement('a');
          directions.href =
            'https://www.google.com/maps/dir/?' +
            new URLSearchParams({ api: 1, destination: [lat, lng].join(',') });
          directions.target = '_blank';
          directions.rel = 'noopener noreferrer';
          directions.textContent = 'Chỉ đường Google Maps ↗';
          box.append(document.createElement('br'), directions);
          if (document.body.dataset.group === 'command') {
            const link = document.createElement('a');
            link.textContent = 'Mở sổ tủ →';
            link.href = '#page/areas/cabinets';
            link.onclick = () =>
              window.dispatchEvent(new CustomEvent('opencabinet', { detail: item.id }));
            box.append(document.createElement('br'), link);
          }
          return box;
        });
      if (key === 'sites')
        pin.bindPopup(() => {
          const popup = document.createElement('div');
          const title = document.createElement('strong');
          title.textContent = item.name;
          popup.append(title, document.createElement('br'), item.address || '');
          window.dispatchEvent(
            new CustomEvent('siteinfo', { detail: { item: popup, site: item, popup: true } })
          );
          return popup;
        });
      bounds.extend([lat, lng]);
    }
  }
  for (const key of Object.keys(pins)) layers[key].addLayers(pins[key]);
  setDefaultBounds(map, bounds);
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 16 });
  display.mapNote = bounds.isValid()
    ? 'Chạm hoặc rê chuột lên ghim để xem tên. Chọn cụm số để phóng to.'
    : 'Bản đồ tổng quan địa bàn.';
}
export async function refresh() {
  display.status = 'Đang tải dữ liệu…';
  display.loading = true;
  try {
    const key = 'hb-public-map-v1';
    let data,
      offline = false;
    try {
      data = await getData('/api/tong-quan');
      const { counts, updatedAt, sites, areas } = data;
      try {
        localStorage.setItem(
          key,
          JSON.stringify({
            counts,
            updatedAt,
            sites: sites.map(({ photo, ...s }) => s),
            areas,
            cabinets: [],
          })
        );
      } catch {}
    } catch (error) {
      data = JSON.parse(localStorage.getItem(key) || 'null');
      if (!data) throw error;
      offline = true;
    }
    if (!offline && document.body.dataset.group !== 'public') {
      const { loadIncident } = await import('../composables/useIncident.js');
      await loadIncident();
    }

    renderMap(data);

    areaOptions.value = data.areas.map(({ id, name, code }) => ({ id, name, code }));
    try {
      localStorage.setItem('hong-bang-areas', JSON.stringify(areaOptions.value));
    } catch {}
    window.dispatchEvent(new CustomEvent('directoryready', { detail: data }));
    state.ready = true;
    if (!offline) await loadPageData(document.body.dataset.page);
    display.status =
      (offline ? 'Ngoại tuyến · Dữ liệu công khai lúc ' : 'Cập nhật lúc ') +
      new Date(data.updatedAt).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  } catch (error) {
    display.status = error.message || 'Chưa kết nối được hệ thống.';
  } finally {
    display.loading = false;
  }
}
onMapReady((instance) => instance.on('click', placeOnClick));
try {
  state.activeIncident = JSON.parse(localStorage.getItem('hong-bang-active-incident') || 'null');
} catch {}
export async function loadStaffDirectory() {
  const directory = await import('../composables/useStaff.js');
  return directory.loadStaffDirectory();
}
const pageLoads = new Map();
export async function loadPageData(page) {
  if (!['overview', 'rescue', 'orders', 'sites', 'staff', 'notifications', 'workspaces'].includes(page))
    return;
  const request = (pageLoads.get(page) || 0) + 1;
  pageLoads.set(page, request);
  display.pageStatus = 'Đang tải dữ liệu…';
  try {
    const actions = (await import('./pageData.js')).loaders;
    await actions[page]();
    if (document.body.dataset.page === page && pageLoads.get(page) === request) display.pageStatus = '';
  } catch (error) {
    if (document.body.dataset.page === page && pageLoads.get(page) === request)
      display.pageStatus = error.message || 'Chưa tải được dữ liệu.';
  }
}
