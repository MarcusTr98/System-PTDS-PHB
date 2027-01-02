<script setup>
import { contactPopup } from '../maps/contacts.js';
import { facility } from '../services/phoneBook.js';
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { addViewReset, addStreetMap, healthIcon, mapSymbol } from '../maps/leaflet.js';
const props = defineProps({ units: { type: Array, required: true }, ticket: Object });
const host = ref(),
  error = ref('');
let map, layer, observer;
const symbols = {
  'Công an': 'CA',
  'Điện lực': 'ĐL',
  'Môi trường': 'MT',
  'Thoát nước': 'TN',
  'PCCC và CNCH': 'CC',
  'Chính quyền': 'UB',
  'Vận chuyển và sơ tán': 'VC',
};
function render() {
  if (!map) return;
  layer.clearLayers();
  const bounds = L.latLngBounds([]);
  function pin(point, title, icon, row) {
    const name = document.createElement('strong');
    name.textContent = title;
    const marker = L.marker(point, { icon, title, alt: title });
    if (row) contactPopup(marker, { title, row: facility(row) });
    else marker.bindPopup(name);
    marker.addTo(layer);
    bounds.extend(point);
  }
  for (const r of props.units) {
    const badge = document.createElement('span');
    badge.textContent = symbols[r.category] || '•';
    if (r.details.state === 'Tạm ngừng') badge.className = 'paused';
    pin(
      r.point,
      [
        r.name,
        r.details.approximate && 'Vị trí gần đúng',
        r.details.state !== 'Chưa xác nhận' && r.details.state,
        r.details.address,
      ]
        .filter(Boolean)
        .join(' · '),
      r.category === 'Y tế'
        ? healthIcon()
        : L.divIcon({ className: 'unit-marker', html: badge, iconSize: [32, 32] }),
      r
    );
  }
  if (props.ticket?.point) pin(props.ticket.point, props.ticket.label, mapSymbol('pin', '#a51d30'));
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 16, animate: false });
}
onMounted(() => {
  map = L.map(host.value, { scrollWheelZoom: false }).setView([20.86, 106.68], 14);
  addViewReset(map, render);
  layer = L.layerGroup().addTo(map);
  observer = new ResizeObserver(() => map?.invalidateSize());
  observer.observe(host.value);
  render();
  addStreetMap(map, () => {
    error.value = 'Chưa tải được nền đường. Đối chiếu địa chỉ trong danh sách.';
  });
});
watch(() => [props.units, props.ticket], render);
onBeforeUnmount(() => {
  observer?.disconnect();
  map?.remove();
  map = null;
});
</script>
<template>
  <div ref="host" class="partner-map" aria-label="Bản đồ cơ quan, đơn vị và cơ sở"></div>
  <p v-if="error" role="alert">{{ error }}</p>
</template>
<style scoped>
.partner-map {
  height: clamp(260px, 42vh, 480px);
  isolation: isolate;
  border-radius: 12px;
  background: #eff8f8;
}
.partner-map :deep(.unit-marker:not(.health-marker) span) {
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--data-color);
  color: white;
  font: 600 14px system-ui;
  height: 100%;
  border: 2px solid white;
  box-sizing: border-box;
}
.partner-map :deep(.unit-marker .paused) {
  background: #475569;
  border-style: dashed;
}
</style>
