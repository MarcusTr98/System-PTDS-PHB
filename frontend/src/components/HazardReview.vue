<script setup>
import { ref } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { getData, postRescue } from '../services/api.js';
import { focusPoint } from '../services/fieldTools.js';
import { ask } from '../services/ui.js';
const rows = ref([]),
  error = ref(''),
  busy = ref(false);
let version = 0;
async function load() {
  const current = ++version;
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
useWindowEvent('pagechanged', (e) => {
  if (e.detail === 'rescue') void load();
});
</script>
<template>
  <section>
    <div class="panel-heading risk-heading">
      <h2>Nguy cơ · Xác minh và gỡ cảnh báo</h2>
      <button class="secondary" @click="load">Cập nhật tin nguy cơ</button>
    </div>
    <div>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else-if="!rows.length">Không có tin cần xác minh.</p>
      <article v-for="h in rows" :key="h.id" class="rescue-card">
        <strong>{{ h.kind }}{{ h.approved ? ' · Đang công khai' : '' }}</strong>
        <p>{{ h.note }} · {{ new Date(h.created_at).toLocaleString('vi-VN') }}</p>
        <button class="secondary" @click="focusPoint([h.lat, h.lng], h.kind)">Xem vị trí</button>
        <button class="secondary" v-if="!h.approved" :disabled="busy" @click="decide(h.id, true)">
          Đã xác minh · Công khai
        </button>
        <button class="secondary" :disabled="busy" @click="decide(h.id, false)">
          {{ h.approved ? 'Gỡ cảnh báo' : 'Bỏ qua' }}
        </button>
      </article>
    </div>
  </section>
</template>
