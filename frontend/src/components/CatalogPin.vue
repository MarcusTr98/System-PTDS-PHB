<script setup>
import { addViewReset, addStreetMap, mapSymbol } from '../maps/leaflet.js';
import { ref, onMounted, onBeforeUnmount } from 'vue';
const host = ref(null),
  caption = ref('');
let map, marker, observer, form;
function sync() {
  const { latitude, longitude } = form.elements;
  if (!latitude.value || !longitude.value || !latitude.validity.valid || !longitude.validity.valid) {
    marker?.remove();
    marker = null;
    caption.value = 'Bấm bản đồ để đặt ghim hoặc nhập tọa độ.';
    return;
  }
  const point = [Number(latitude.value), Number(longitude.value)];
  if (!marker)
    marker = L.marker(point, { draggable: true, icon: mapSymbol('pin', '#0968ad') })
      .addTo(map)
      .on('dragend', () => pick(marker.getLatLng()));
  marker.setLatLng(point);
  map.panTo(point, { animate: false });
  caption.value = 'Vị trí đã chọn · ' + point.join(', ');
}
function pick(point) {
  for (const [name, value] of [
    ['latitude', point.lat],
    ['longitude', point.wrap().lng],
  ]) {
    const input = form.elements[name];
    input.value = value.toFixed(6);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  sync();
}
onMounted(() => {
  form = host.value.closest('form');
  map = L.map(host.value, { scrollWheelZoom: false }).setView([20.86, 106.68], 14);
  addViewReset(map, () => map.setView(marker?.getLatLng() || [20.86, 106.68], 14, { animate: false }));
  addStreetMap(map, () => {
    caption.value = 'Chưa tải được nền đường. Kiểm tra kết nối.';
  });
  map.on('click', (e) => pick(e.latlng));
  observer = new ResizeObserver(() => map.invalidateSize());
  observer.observe(host.value);
  form.addEventListener('change', sync);
  sync();
});
onBeforeUnmount(() => {
  observer?.disconnect();
  form?.removeEventListener('change', sync);
  map?.remove();
});
</script>
<template>
  <div style="grid-column: 1/-1; min-width: 0">
    <b>Ghim vị trí</b>
    <p role="status">{{ caption }}</p>
    <div
      ref="host"
      style="height: 260px; border-radius: 12px; isolation: isolate"
      aria-label="Chọn vị trí trên bản đồ"
    ></div>
  </div>
</template>
