<script setup>
import { computed, ref, shallowRef, onUnmounted } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { display } from '../composables/useDisplay.js';
import { postRescue, locationConflict } from '../services/api.js';
import { setOrigin } from '../services/fieldTools.js';
import { map, onMapReady } from '../maps/leaflet.js';
import PublicSite from './PublicSite.vue';
const sites = shallowRef([]),
  origin = ref(null),
  status = ref(''),
  risk = ref(false),
  busy = ref(false),
  kind = ref('Ngập lụt'),
  note = ref('');
let point, mode, marker;
const nearby = computed(() => {
  if (!origin.value) return [];
  const distance = (s) => L.latLng(origin.value).distanceTo([s.latitude, s.longitude]);
  return sites.value
    .filter((s) => s.latitude != null && !locationConflict(s))
    .sort((a, b) => distance(a) - distance(b));
});
function locate(value) {
  origin.value = value;
  setOrigin(value);
  window.dispatchEvent(new CustomEvent('attachpoint', { detail: value }));
}
useWindowEvent('directoryready', (e) => {
  sites.value = e.detail.sites;
});
useWindowEvent('located', (e) => locate(e.detail));
useWindowEvent('clearpoint', clearMarker);
useWindowEvent('statussent', clearMarker);
function clearMarker() {
  marker?.remove();
  marker = null;
}
function report() {
  if (!origin.value) return;
  location.hash = display.group === 'staff' ? 'page/workspaces' : 'page/public';
  locate(origin.value);
  requestAnimationFrame(() => window.dispatchEvent(new Event('openintake')));
}
function pick(key) {
  mode = key;
  risk.value = false;
  clearMarker();
  status.value = key
    ? 'Chạm bản đồ để đặt ghim ' + (key === 'risk' ? 'nguy cơ' : 'vị trí cần báo') + '.'
    : '';
  if (key) map.getContainer().scrollIntoView({ block: 'center' });
  else {
    origin.value = null;
    setOrigin(null);
    window.dispatchEvent(new Event('clearpoint'));
  }
}
function select(e) {
  if (!mode || busy.value) return;
  point = [e.latlng.lat, e.latlng.lng];
  clearMarker();
  marker = L.circleMarker(point, { color: '#bb2433' }).addTo(map);
  status.value = 'Đã ghim ' + point.map((n) => n.toFixed(6)).join(', ');
  if (mode === 'person') {
    mode = null;
    origin.value = point;
    report();
  } else risk.value = true;
}
const stop = onMapReady((instance) => instance.on('click', select));
onUnmounted(() => {
  stop();
  map?.off('click', select);
  clearMarker();
});
async function submit() {
  if (busy.value) return;
  busy.value = true;
  try {
    await postRescue('/api/nguy-co', {
      incident: display.intakeId || undefined,
      kind: kind.value,
      note: note.value,
      lat: point[0],
      lng: point[1],
    });
    status.value = 'Đã gửi, đang chờ xác minh.';
    mode = null;
    risk.value = false;
    note.value = '';
    kind.value = 'Ngập lụt';
    clearMarker();
  } catch (e) {
    status.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="map-tool-actions">
    <button class="secondary" :hidden="!origin" @click="report">
      Báo tình trạng tại vị trí của tôi
    </button>
    <button class="secondary" @click="pick('person')">Ghim để báo tình trạng</button
    ><button class="secondary" @click="pick('risk')">Báo vùng nguy hiểm</button
    ><button class="secondary" @click="pick(null)">Hủy ghim</button>
  </div>
  <p role="status">{{ status }}</p>
  <details v-if="origin" open class="route-list">
    <summary>Điểm sơ tán theo khoảng cách gần nhất</summary>
    <ul>
      <PublicSite v-for="site in nearby" :key="site.id" :site="site" class="rescue-card" />
    </ul>
  </details>
  <form v-if="risk" class="stack-form" @submit.prevent="submit">
    <label
      >Loại nguy cơ<select v-model="kind">
        <option>Ngập lụt</option>
        <option>Sạt lở</option>
        <option>Cây có nguy cơ gãy đổ</option>
        <option>Cây đổ</option>
        <option>Cần di dời</option>
        <option>Nguy cơ khác</option>
      </select></label
    ><label>Mô tả hiện trường<textarea v-model="note" maxlength="300" required></textarea></label
    ><button :disabled="busy">Gửi chỉ huy xác minh</button>
  </form>
</template>
