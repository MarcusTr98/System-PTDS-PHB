<script setup>
import UiButton from './UiButton.vue';
import { Flame, MapPin, TriangleAlert, Send } from 'lucide-vue-next';
import { computed, watch, ref, onUnmounted, nextTick } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { display } from '../composables/useDisplay.js';
import { postRescue, locationConflict } from '../services/api.js';
import { setOrigin } from '../services/fieldTools.js';
import { mapSymbol, map, onMapReady } from '../maps/leaflet.js';
import PublicSite from './PublicSite.vue';
const props = defineProps({ sites: { type: Array, required: true } });
const origin = ref(null),
  status = ref(''),
  risk = ref(false),
  busy = ref(false),
  kind = ref('Ngập lụt'),
  note = ref('');
const riskForm = ref(null);
let point, marker;
const mode = ref(null);
const nearby = computed(() => {
  if (!origin.value) return [];
  const distance = (s) => L.latLng(origin.value).distanceTo([s.latitude, s.longitude]);
  return props.sites
    .filter((s) => s.latitude != null && !locationConflict(s))
    .sort((a, b) => distance(a) - distance(b));
});
function locate(value) {
  origin.value = value;
  setOrigin(value);
}
useWindowEvent('located', (e) => locate(e.detail));
useWindowEvent('clearpoint', clearMarker);
useWindowEvent('openintake', () => {
  mode.value = null;
  risk.value = false;
  status.value = '';
});
useWindowEvent('statussent', () => {
  note.value = '';
  clearMarker();
});
function clearMarker() {
  marker?.remove();
  marker = null;
}
function report() {
  if (!origin.value) return;
  locate(origin.value);
  window.dispatchEvent(new CustomEvent('attachpoint', { detail: origin.value }));
  requestAnimationFrame(() => window.dispatchEvent(new Event('openintake')));
}
function markRisk() {
  clearMarker();
  marker = (
    kind.value === 'Cháy nổ'
      ? L.marker(point, {
          icon: mapSymbol('fire', '#a51d30'),
          title: 'Cháy nổ · Chưa gửi',
          interactive: false,
        })
      : L.circleMarker(point, { color: '#bb2433' })
  ).addTo(map);
}
watch(kind, () => {
  if (risk.value && marker) markRisk();
});
useWindowEvent('choose-report-point', ({ detail }) => {
  if (detail === 'flood') kind.value = 'Ngập lụt';
  pick(detail === 'scene' ? 'scene' : 'risk', detail === 'fire');
});
function pick(key, fire = false) {
  if (busy.value) return;
  if (fire) kind.value = 'Cháy nổ';
  else if (key === 'risk' && kind.value === 'Cháy nổ') kind.value = 'Ngập lụt';
  mode.value = key;
  risk.value = false;
  clearMarker();
  status.value = key
    ? 'Chạm bản đồ để đặt ghim ' +
      (fire ? 'cháy nổ' : key === 'risk' ? 'nguy cơ' : 'vị trí cần báo') +
      '.'
    : '';
  if (key) window.dispatchEvent(new Event('closeintake'));
  if (key) map.getContainer().scrollIntoView({ block: 'center' });
  else {
    origin.value = null;
    setOrigin(null);
    window.dispatchEvent(new Event('clearpoint'));
  }
}
function select(e) {
  if (!mode.value || busy.value) return;
  point = [e.latlng.lat, e.latlng.lng];
  clearMarker();
  if (mode.value === 'risk') markRisk();
  else marker = L.circleMarker(point, { color: '#bb2433' }).addTo(map);
  status.value = 'Đã ghim ' + point.map((n) => n.toFixed(6)).join(', ');
  if (mode.value === 'scene') {
    mode.value = null;
    window.dispatchEvent(new CustomEvent('attachpoint', { detail: [...point, 'scene'] }));
    requestAnimationFrame(() => window.dispatchEvent(new Event('openintake')));
  } else if (mode.value === 'person') {
    mode.value = null;
    origin.value = point;
    report();
  } else {
    risk.value = true;
    nextTick(() => riskForm.value?.scrollIntoView({ block: 'center' }));
  }
}
const stop = onMapReady((instance) => instance.on('click', select));
onUnmounted(() => {
  stop();
  map?.off('click', select);
  clearMarker();
});
function requestHelp() {
  window.dispatchEvent(new CustomEvent('attachpoint', { detail: [...point, 'scene'] }));
  window.dispatchEvent(
    new CustomEvent('openintake', { detail: { kind: kind.value, note: note.value } })
  );
}
async function submit() {
  if (busy.value) return;
  busy.value = true;
  try {
    const qrId = new URLSearchParams(location.search).get('baoTin');
    if (qrId !== null && (!qrId || qrId !== display.intakeId))
      throw Error('Mã QR không còn hiệu lực. Vui lòng quét lại.');
    await postRescue('/api/nguy-co', {
      incident: display.intakeId || undefined,
      kind: kind.value,
      note: note.value,
      lat: point[0],
      lng: point[1],
    });
    status.value = 'Đã gửi, đang chờ xác minh.';
    mode.value = null;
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
    <button data-tone="secondary" class="secondary" :hidden="!origin" @click="report">
      Báo tại đây
    </button>
    <button data-tone="secondary" class="secondary" @click="pick('person')">
      <MapPin :size="17" aria-hidden="true" /> Ghim vị trí</button
    ><button data-tone="secondary" class="secondary" @click="pick('risk')">
      <TriangleAlert :size="17" aria-hidden="true" /> Báo nguy cơ</button
    ><button
      type="button"
      data-tone="secondary"
      :aria-pressed="mode === 'risk' && kind === 'Cháy nổ'"
      @click="pick('risk', true)"
    >
      <Flame :size="18" aria-hidden="true" /> Ghim cháy nổ</button
    ><button data-tone="neutral" v-if="origin || mode" class="secondary" @click="pick(null)">
      Hủy ghim
    </button>
  </div>
  <p role="status">{{ status }}</p>
  <details v-if="origin" class="route-list">
    <summary>Điểm sơ tán gần tôi</summary>
    <ul>
      <PublicSite v-for="site in nearby" :key="site.id" :site="site" class="rescue-card" />
    </ul>
  </details>
  <form ref="riskForm" v-if="risk" class="stack-form" @submit.prevent="submit">
    <label
      >Loại nguy cơ<select v-model="kind">
        <option>Ngập lụt</option>
        <option>Sạt lở</option>
        <option>Cây có nguy cơ gãy đổ</option>
        <option>Cây đổ</option>
        <option>Cháy nổ</option>
        <option>Cần di dời</option>
        <option>Nguy cơ khác</option>
      </select></label
    >
    <p v-if="kind === 'Cháy nổ'">
      Ghim gửi BCH xác minh. Khi cần cứu hỏa, gọi <a href="tel:114">114</a>.
    </p>
    <UiButton
      v-if="['Cháy nổ', 'Ngập lụt'].includes(kind)"
      type="button"
      data-tone="navigate"
      @click="requestHelp"
      ><MapPin :size="18" aria-hidden="true" />Báo kèm yêu cầu cứu hộ</UiButton
    >
    <label>Mô tả hiện trường<textarea v-model="note" maxlength="300" required></textarea></label
    ><button data-tone="primary" :disabled="busy">
      <Send :size="17" aria-hidden="true" /> Gửi xác minh
    </button>
  </form>
</template>
