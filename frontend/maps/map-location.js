import { map } from '../core/app.js';
import { mapSymbol } from './map-editor.js';

const locationLayer = L.layerGroup().addTo(map);
const sharedLocationLayer = L.layerGroup().addTo(map);
const locationStatus = document.getElementById('location-status');
const shareLocation = document.getElementById('share-location');
const stopLocation = document.getElementById('stop-location');
let myPosition = null;
let sharedPositionId = null;
function locationLabel(name) {
  const label = document.createElement('span');
  label.textContent = name;
  return label;
}
document.getElementById('locate-me').onclick = () => {
  if (!navigator.geolocation) {
    locationStatus.textContent = 'Trình duyệt chưa hỗ trợ định vị.';
    return;
  }
  locationStatus.textContent = 'Đang xin quyền định vị…';
  navigator.geolocation.getCurrentPosition(
    (position) => {
      myPosition = [position.coords.latitude, position.coords.longitude];
      window.dispatchEvent(new CustomEvent('located', { detail: myPosition }));
      locationLayer.clearLayers();
      L.marker(myPosition, { icon: mapSymbol('person', '#2563eb') })
        .bindTooltip(locationLabel('Vị trí của tôi'))
        .addTo(locationLayer);
      map.setView(myPosition, 15);
      shareLocation.disabled = false;
      locationStatus.textContent = 'Đã định vị trên thiết bị. Bạn có thể chọn chia sẻ vị trí gần đúng.';
    },
    (error) => {
      locationStatus.textContent =
        error.code === 1
          ? 'Quyền vị trí chưa được cho phép. Mở hướng dẫn bên dưới rồi tải lại trang.'
          : 'Không lấy được vị trí. Kiểm tra dịch vụ định vị và mở trang bằng HTTPS hoặc localhost.';
    },
    { timeout: 12000, maximumAge: 30000 }
  );
};
shareLocation.onclick = async () => {
  const name = document.getElementById('location-name').value.trim();
  if (!name || !myPosition) {
    locationStatus.textContent = 'Nhập tên hiển thị và định vị trước.';
    return;
  }
  try {
    if (sharedPositionId) await stopSharing();
    const response = await fetch('/api/vi-tri-chia-se', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        lat: Number(myPosition[0].toFixed(3)),
        lng: Number(myPosition[1].toFixed(3)),
      }),
    });
    if (!response.ok) throw new Error();
    sharedPositionId = (await response.json()).id;
    stopLocation.disabled = false;
    locationStatus.textContent = 'Đã chia sẻ tên và vị trí gần đúng trong 15 phút.';
    await refreshSharedLocations();
  } catch {
    locationStatus.textContent = 'Chưa chia sẻ được vị trí.';
  }
};
async function stopSharing() {
  if (!sharedPositionId) return;
  const response = await fetch('/api/vi-tri-chia-se/' + sharedPositionId, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
  });
  if (!response.ok) throw new Error();
  sharedPositionId = null;
  stopLocation.disabled = true;
}
stopLocation.onclick = async () => {
  try {
    await stopSharing();
    await refreshSharedLocations();
    locationStatus.textContent = 'Đã dừng chia sẻ.';
  } catch {
    locationStatus.textContent = 'Chưa dừng được chia sẻ. Hãy thử lại.';
  }
};
async function refreshSharedLocations() {
  if (document.body.dataset.group !== 'command') return;
  try {
    const response = await fetch('/api/vi-tri-chia-se');
    if (!response.ok) return;
    const { data } = await response.json();
    sharedLocationLayer.clearLayers();
    for (const item of data) {
      if (item.id === sharedPositionId) continue;
      L.marker([item.lat, item.lng], { icon: mapSymbol('person', '#8054a8') })
        .bindTooltip(locationLabel(item.name + ' · Vị trí chia sẻ gần đúng'))
        .addTo(sharedLocationLayer);
    }
  } catch {}
}
document.getElementById('show-shared-location').onchange = (event) => {
  if (event.target.checked) sharedLocationLayer.addTo(map);
  else map.removeLayer(sharedLocationLayer);
};
document.getElementById('open-map-editor').onclick = () => {
  if (document.body.dataset.group !== 'command') return;
  document.getElementById('map-editor').scrollIntoView({ block: 'nearest' });
};
refreshSharedLocations();
window.addEventListener('positionschanged', refreshSharedLocations);
setInterval(refreshSharedLocations, 30000);
