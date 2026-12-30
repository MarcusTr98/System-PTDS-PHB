<script setup>
import PagedGrid from '../components/PagedGrid.vue';
import IncidentContact from './IncidentContact.vue';
import { ref, watch, computed } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { display } from '../composables/useDisplay.js';
import { apiRequest, getData, postRescue } from '../services/api.js';
import { focusPoint } from '../services/fieldTools.js';
import { ask } from '../services/ui.js';
const pins = ref([]),
  pinError = ref('');
const rows = ref([]),
  error = ref(''),
  busy = ref(false);
const mode = ref('waiting');
const filtered = computed(() =>
  rows.value.filter((h) => mode.value === 'all' || (mode.value === 'live' ? h.approved : !h.approved))
);
const editing = ref(null);
const verified = ref({});
async function save() {
  if (busy.value || !(await ask('Lưu thay đổi và chuyển ghim về chờ xác minh?'))) return;
  busy.value = true;
  try {
    const { id, kind, note, lat, lng, incident_id } = editing.value;
    await apiRequest('/api/nguy-co', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, kind, note, lat, lng, incident: incident_id }),
    });
    delete verified.value[id];
    editing.value = null;
    await load();
    await import('../maps/map-editor.js').then((m) => m.loadMapFeatures());
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
let version = 0;
async function load() {
  const current = ++version;
  getData('/api/ban-do')
    .then(({ data }) => {
      if (current !== version) return;
      pins.value = data.filter(
        (p) => !p.hazard && p.geometry.type === 'Point' && ['tree', 'slide', 'flood'].includes(p.symbol)
      );
      pinError.value = '';
    })
    .catch(() => {
      if (current === version) pinError.value = 'Chưa tải được ghim nguy cơ.';
    });
  try {
    const { data } = await getData('/api/nguy-co');
    if (version === current) {
      rows.value = data;
      error.value = '';
    }
  } catch (e) {
    if (version === current) error.value = e.message;
  }
}
async function decide(id, approved) {
  if (
    busy.value ||
    (approved &&
      !(await ask(
        'Đã kiểm chứng vị trí và loại nguy cơ? Chỉ loại nguy cơ và ghim sẽ được công khai trong sự kiện.'
      )))
  )
    return;
  busy.value = true;
  try {
    await postRescue('/api/duyet', { id, approved });
    await load();
    const { loadMapFeatures } = await import('../maps/map-editor.js');
    await loadMapFeatures();
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
useWindowEvent('hazardschanged', load);
watch(
  () => display.page,
  (page) => {
    if (page === 'rescue') void load();
  },
  { immediate: true }
);
</script>
<template>
  <section class="hazard-review">
    <div class="risk-pins">
      <h3>Điểm nguy cơ đã ghim · {{ pins.length }}</h3>
      <p v-if="pinError">{{ pinError }}</p>
      <PagedGrid :items="pins" :size="4" label="Điểm nguy cơ" v-slot="{ rows: points }"
        ><article class="rescue-card" v-for="pin in points" :key="pin.id">
          <strong>{{ pin.name }}</strong> · {{ pin.published ? 'Công khai' : 'Bản nháp' }}
          <IncidentContact
            :label="pin.name"
            :lat="pin.geometry.coordinates[1]"
            :lng="pin.geometry.coordinates[0]"
          /></article
      ></PagedGrid>
    </div>
    <div class="panel-heading risk-heading">
      <h2>Tin báo nguy cơ · {{ rows.filter((h) => !h.approved).length }} chờ xác minh</h2>
      <button data-tone="secondary" class="secondary" @click="load">Cập nhật tin nguy cơ</button>
    </div>
    <div class="hazard-feed">
      <div class="choice-bar">
        <button
          type="button"
          v-for="[key, label] in [
            ['waiting', 'Chờ xác minh'],
            ['live', 'Đã công khai'],
            ['all', 'Tất cả'],
          ]"
          :key="key"
          :aria-pressed="mode === key"
          :data-tone="mode === key ? 'primary' : 'secondary'"
          @click="mode = key"
        >
          {{ label }}
        </button>
      </div>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else-if="!filtered.length">Không có tin trong nhóm này.</p>
      <article v-for="h in filtered" :key="h.id" class="rescue-card">
        <strong>{{ h.kind }}</strong>
        <span class="risk-state">{{ h.approved ? 'Đang công khai' : 'Chờ xác minh' }}</span>
        <p class="case-detail">{{ h.note }} · {{ new Date(h.created_at).toLocaleString('vi-VN') }}</p>
        <div class="case-actions">
          <IncidentContact />
          <button data-tone="navigate" class="secondary" @click="focusPoint([h.lat, h.lng], h.kind)">
            Xem vị trí
          </button>
          <button
            data-tone="edit"
            v-if="['admin', 'truongban', 'chihuypho'].includes(display.staff?.login)"
            class="secondary"
            @click="editing = { ...h }"
          >
            Sửa điểm nguy cơ
          </button>
          <form v-if="editing?.id === h.id" class="stack-form" @submit.prevent="save">
            <label
              >Loại<select v-model="editing.kind">
                <option
                  v-for="kind in [
                    'Ngập lụt',
                    'Sạt lở',
                    'Cây có nguy cơ gãy đổ',
                    'Cây đổ',
                    'Cần di dời',
                    'Nguy cơ khác',
                  ]"
                  :key="kind"
                >
                  {{ kind }}
                </option>
              </select></label
            >
            <label>Vĩ độ<input type="number" step="any" v-model.number="editing.lat" required /></label
            ><label
              >Kinh độ<input type="number" step="any" v-model.number="editing.lng" required
            /></label>
            <label>Mô tả<textarea v-model.trim="editing.note" maxlength="300" required /></label
            ><button data-tone="primary" :disabled="busy">Lưu</button
            ><button data-tone="neutral" type="button" @click="editing = null">Hủy</button>
          </form>
          <label class="verify-risk" v-if="!h.approved"
            ><input
              type="checkbox"
              v-model="verified[h.id]"
              :true-value="JSON.stringify([h.kind, h.lat, h.lng, h.note])"
            />
            Đã kiểm tra vị trí và loại nguy cơ</label
          ><button
            data-tone="primary"
            class="publish-risk"
            v-if="!h.approved"
            :disabled="busy || verified[h.id] !== JSON.stringify([h.kind, h.lat, h.lng, h.note])"
            @click="decide(h.id, true)"
          >
            Công khai
          </button>
          <button
            :data-tone="h.approved ? 'danger' : 'neutral'"
            class="skip-risk"
            :disabled="busy"
            @click="decide(h.id, false)"
          >
            {{ h.approved ? 'Gỡ cảnh báo' : 'Bỏ qua' }}
          </button>
        </div>
      </article>
    </div>
  </section>
</template>
