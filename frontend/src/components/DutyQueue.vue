<script setup>
import { ref, onUnmounted } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { getData, postRescue } from '../../core/core.js';
import { ask } from '../../core/ui.js';
const props = defineProps({ incident: Object });
const rows = ref([]),
  error = ref(''),
  busy = ref(false),
  now = ref(Date.now()),
  phone = ref('');
let version = 0;
async function load() {
  if (document.body.dataset.group !== 'command' || document.hidden) return;
  const id = ++version;
  try {
    const result = await getData('/api/truc-ban');
    if (id !== version) return;
    rows.value = result.rows;
    now.value = Date.now();
    error.value = '';
  } catch (e) {
    if (id === version) error.value = e.message;
  }
}
async function save(row, target) {
  if (busy.value) return;
  if (target && !(await ask('Chuyển tin vào đợt ' + target.name + '?'))) return;
  busy.value = true;
  try {
    await postRescue('/api/truc-ban', { id: row.id, incidentId: target?.id });
    await load();
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
useWindowEvent('incidentchange', async () => {
  if (document.body.dataset.group !== 'command') return;
  void load();
  try {
    phone.value = (await getData('/api/cong-dan/trang-thai')).data.duty || '';
  } catch {}
});
useWindowEvent('dutychange', load);
useWindowEvent('focus', load);
const timer = setInterval(load, 30000);
onUnmounted(() => clearInterval(timer));
const minutes = (row) => Math.max(0, Math.floor((now.value - Date.parse(row.created_at)) / 60000));
</script>
<template>
  <section class="panel duty-queue">
    <div class="duty-summary">
      <h2>Trực ban</h2>
      <span class="duty-count">{{ rows.length }} tin ngoài đợt</span>
      <p v-if="!phone">Chưa cấu hình số điện thoại trực ban.</p>
      <p v-else>Điện thoại trực ban · {{ phone }}</p>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <article v-for="row in rows" :key="row.id">
      <strong
        >{{ row.urgent ? 'KHẨN · ' : '' }}{{ row.status === 'an_toan' ? 'An toàn' : 'Cần hỗ trợ' }} ·
        {{ row.people_count }} người</strong
      >
      <p>
        {{
          [
            row.area,
            row.landmark,
            row.details,
            row.latitude != null ? [row.latitude, row.longitude].join(', ') : '',
          ]
            .filter(Boolean)
            .join(' · ')
        }}
      </p>
      <p v-if="row.accepted_at">
        {{ row.operator }} đã nhận lúc {{ new Date(row.accepted_at).toLocaleString('vi-VN') }}
      </p>
      <p v-else :class="{ late: minutes(row) >= (row.urgent ? 1 : 3) }">
        Đã chờ {{ minutes(row) }} phút
      </p>
      <button v-if="!row.accepted_at" type="button" :disabled="busy" @click="save(row)">
        Tiếp nhận
      </button>
      <button v-if="props.incident" type="button" :disabled="busy" @click="save(row, props.incident)">
        Chuyển vào {{ props.incident.name }}
      </button>
    </article>
  </section>
</template>
<style scoped>
.duty-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  align-items: center;
}
.duty-summary h2,
.duty-summary p {
  margin: 0;
}
.duty-summary p {
  color: var(--muted);
  font-size: 14px;
}
.duty-count {
  padding: 5px 12px;
  border-radius: 20px;
  background: #e5f6f2;
  color: #075e59;
  font-size: 14px;
  font-weight: 600;
}
.duty-summary + article {
  margin-top: 16px;
}
@media (min-width: 1000px) {
  .duty-summary p {
    margin-left: auto;
  }
}
@media (max-width: 600px) {
  .duty-summary p {
    flex-basis: 100%;
  }
}

article {
  border-top: 1px solid #c9dcda;
  padding: 12px 0;
  overflow-wrap: anywhere;
}
button {
  margin: 4px;
}
.late {
  color: #a32116;
  font-weight: 700;
}
</style>
