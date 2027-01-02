<script setup>
import { computed, shallowRef, ref, onUnmounted, watch, nextTick } from 'vue';
import { Monitor, RefreshCw, X } from 'lucide-vue-next';
import UiButton from './UiButton.vue';
import UiDialog from './UiDialog.vue';
import { getData } from '../services/api.js';
import { addViewReset, addStreetMap } from '../maps/leaflet.js';
const props = defineProps({ incident: String });
const dialog = ref(),
  host = ref(),
  snapshot = shallowRef(),
  filter = ref('Tất cả'),
  error = ref(''),
  busy = ref(false),
  time = ref('');
let map, markers, timer, observer;
const options = ['Tất cả', 'Cháy nổ', 'Ngập lụt', 'Cứu hộ', 'Sơ tán'];
const totals = computed(() => {
  const { rows, tasks } = snapshot.value;
  const sum = (k) => tasks.reduce((n, t) => n + Number(t[k] || 0), 0);
  return [
    ['Tin báo', rows.length],
    ['Khẩn chưa xong', rows.filter((r) => r.urgent && !r.completed_at).length],
    ['Lệnh đã phát', new Set(tasks.map((t) => t.id)).size],
    ['Lượt sơ tán', sum('evacuated')],
    ['Quân số theo nhiệm vụ', sum('personnel')],
    ['Phương tiện', sum('vehicles')],
  ];
});
const feed = computed(() => {
  if (!snapshot.value) return [];
  const events = [];
  const add = (at, label, r) => {
    if (at) events.push({ at, label, point: r?.lat != null ? [r.lat, r.lng] : null });
  };
  const f = filter.value;
  for (const r of [...snapshot.value.rows, ...snapshot.value.hazards]) {
    const help = r.status === 'can_ho_tro';
    if (!(f === 'Tất cả' || f === r.kind || (f === 'Cứu hộ' && help))) continue;
    add(
      r.created_at,
      r.status === 'an_toan' ? 'Báo an toàn' : (help ? 'Cần hỗ trợ · ' : 'Nguy cơ · ') + r.kind,
      r
    );
    for (const [key, label] of [
      ['accepted_at', 'Tiếp nhận'],
      ['verified', 'Xác minh'],
      ['briefed', 'Báo cáo BCH'],
      ['directed', 'Chỉ đạo'],
      ['completed_at', 'Đã hỗ trợ'],
    ])
      add(r[key], label + ' · ' + r.kind);
  }
  if (f === 'Tất cả' || f === 'Sơ tán') {
    const seen = new Set();
    for (const t of snapshot.value.tasks) {
      if (f === 'Sơ tán' && !Number(t.evacuated)) continue;
      if (!seen.has(t.id)) add(t.published_at, 'Phát lệnh');
      seen.add(t.id);
      add(t.acknowledged_at, 'Tổ nhận nhiệm vụ');
      add(t.updated, 'Cập nhật tiến độ');
      add(
        t.reported_at,
        Number(t.evacuated) ? 'Sơ tán · ' + t.evacuated + ' lượt' : 'Hoàn thành nhiệm vụ',
        f === 'Sơ tán' ? t : null
      );
    }
  }
  return events.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
});
watch(feed, (events) => {
  if (!markers) return;
  markers.clearLayers();
  const counts = new Map();
  for (const { point } of events)
    if (point) counts.set(String(point), (counts.get(String(point)) || 0) + 1);
  for (const [key, n] of counts)
    L.circleMarker(key.split(',').map(Number), { radius: 14, color: '#0968AD', fillOpacity: 1 })
      .bindTooltip(String(n), { permanent: true, direction: 'center', className: 'board-marker' })
      .addTo(markers);
});
async function reload() {
  if (busy.value || !map || document.hidden) return;
  busy.value = true;
  try {
    const currentMap = map,
      currentId = props.incident;
    const data = await getData('/api/chi-huy?incident=' + currentId);
    if (map !== currentMap || currentId !== props.incident) return;
    snapshot.value = data;
    time.value = new Date().toLocaleTimeString('vi-VN');
    error.value = '';
  } catch {
    error.value = 'Không cập nhật được. Kiểm tra kết nối và sự kiện.';
  } finally {
    busy.value = false;
  }
}
async function open() {
  dialog.value.showModal();
  await nextTick();
  map = L.map(host.value, { maxZoom: 15, minZoom: 10 }).setView([20.86, 106.68], 13);
  addViewReset(map);
  markers = L.layerGroup().addTo(map);
  observer = new ResizeObserver(() => map?.invalidateSize());
  observer.observe(host.value);
  timer = setInterval(reload, 5000);
  void reload();
  addStreetMap(map, () => {
    error.value = 'Chưa tải được nền đường.';
  });
}
function close() {
  clearInterval(timer);
  observer?.disconnect();
  map?.remove();
  map = null;
  markers = null;
  snapshot.value = null;
}
onUnmounted(close);
</script>
<template>
  <UiButton type="button" data-tone="navigate" @click="open"
    ><Monitor :size="18" aria-hidden="true" />Trình chiếu chỉ huy</UiButton
  >
  <UiDialog ref="dialog" class="command-stage" aria-label="Trung tâm chỉ huy" @close="close">
    <template #close
      ><UiButton
        class="dialog-close"
        data-tone="neutral"
        type="button"
        @click="dialog.close()"
        title="Đóng"
        aria-label="Đóng"
        ><X :size="18" aria-hidden="true" /></UiButton
    ></template>
    <h2>Trung tâm chỉ huy · {{ time }}</h2>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-if="snapshot" class="metrics">
      <div v-for="[title, n] in totals" :key="title">
        {{ title }}<strong class="data-value">{{ n }}</strong>
      </div>
    </div>
    <p class="awaiting" v-if="snapshot">
      Cần hỗ trợ chưa tiếp nhận ·
      <strong class="data-value">{{
        snapshot.rows.filter((r) => r.status === 'can_ho_tro' && !r.completed_at && !r.accepted_at)
          .length
      }}</strong>
    </p>
    <div class="filters">
      <UiButton
        v-for="f in options"
        :key="f"
        data-tone="secondary"
        :aria-pressed="filter === f"
        @click="filter = f"
        >{{ f }}</UiButton
      >
      <UiButton data-tone="secondary" :busy="busy" @click="reload"
        ><RefreshCw :size="18" aria-hidden="true" />Cập nhật</UiButton
      >
    </div>
    <p v-if="snapshot?.coordination?.total" class="coordination-count">
      Phối hợp · <strong class="data-value">{{ snapshot.coordination.units }}</strong> đơn vị ·
      {{ snapshot.coordination.total }} lượt ghi nhận · {{ snapshot.coordination.pending }} chờ kết quả
    </p>
    <div class="panes">
      <div ref="host" class="stage-map" aria-label="Bản đồ tổng hợp"></div>
      <section>
        <h3>Diễn biến gần nhất</h3>
        <p v-if="!feed.length">Chưa có diễn biến.</p>
        <p v-for="(e, i) in feed.slice(0, 30)" :key="i">
          <strong class="data-value">{{ new Date(e.at).toLocaleTimeString('vi-VN') }}</strong> ·
          {{ e.label }}
        </p>
      </section>
    </div>
    <p>
      Số liệu toàn sự kiện · Lọc bản đồ và diễn biến. Vị trí làm tròn 0,01°. Không dùng để dẫn đường.
    </p>
  </UiDialog>
</template>
<style scoped>
.awaiting {
  margin: 8px 0 0;
  font-size: 16px;
}

dialog.command-stage {
  box-sizing: border-box;
  width: 100vw;
  max-width: 100vw;
  height: 100dvh;
  max-height: 100dvh;
  margin: auto;
  padding: 20px;
  overflow: auto;
  background: white;
}
h2 {
  padding-right: 48px;
  font-size: 24px;
}
.metrics,
.panes {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 12px;
}
.metrics > div,
section,
.stage-map {
  border: 1px solid var(--line);
  border-radius: 12px;
  min-width: 0;
  padding: 12px;
}
.metrics strong {
  display: block;
  font-size: 28px;
}
.filters {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-block: 16px;
}
.panes {
  grid-template-columns: 2fr 1fr;
}
.stage-map,
section {
  height: max(320px, 53dvh);
  overflow: auto;
  box-sizing: border-box;
}
.stage-map {
  overflow: hidden;
  background: #eff8f8;
  padding: 0;
}
section p {
  margin-block: 12px;
}
:deep(.board-marker) {
  background: transparent;
  border: none;
  color: white;
  font-weight: 700;
  box-shadow: none;
}
@media (max-width: 768px) {
  dialog.command-stage {
    padding: 12px;
  }
  .metrics {
    grid-template-columns: repeat(2, 1fr);
  }
  .panes {
    grid-template-columns: 1fr;
  }
}
@media (min-width: 1024px) {
  .command-stage {
    font-size: clamp(16px, 1.25vw, 22px);
  }
  .metrics strong {
    font-size: clamp(32px, 2.6vw, 48px);
  }
  .command-stage h2 {
    font-size: 28px;
    margin-block: 0 8px;
  }
  .panes {
    grid-template-columns: minmax(0, 3fr) minmax(320px, 2fr);
  }
  .coordination-count {
    margin: 8px 0;
  }
  .coordination-count + .panes :is(.stage-map, section) {
    height: max(280px, calc(100dvh - 392px));
  }
  .stage-map,
  section {
    height: max(320px, calc(100dvh - 344px));
  }
}
</style>
