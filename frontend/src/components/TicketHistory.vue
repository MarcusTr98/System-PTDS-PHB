<script setup>
import { ref, computed } from 'vue';
import { History, X } from 'lucide-vue-next';
import UiButton from './UiButton.vue';
import UiDialog from './UiDialog.vue';
import { getData } from '../services/api.js';
const props = defineProps({ id: String, triggerless: Boolean });
defineExpose({ open });
const dialog = ref(),
  data = ref(null),
  error = ref(''),
  busy = ref(false);
async function open() {
  dialog.value.showModal();
  busy.value = true;
  error.value = '';
  try {
    data.value = await getData('/api/chi-huy?id=' + props.id);
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
const events = computed(() => {
  const { ticket: t, tasks } = data.value;
  const list = [];
  const add = (at, title, note) => {
    if (at) list.push({ at, title, note });
  };
  add(t.created_at, 'Nhận tin', t.details);
  add(t.accepted_at, 'Tiếp nhận');
  for (const [key, title] of [
    ['verification', 'Xác minh'],
    ['briefing', 'Báo cáo BCH'],
    ['directive', 'Chỉ đạo'],
  ])
    add(t[key]?.at, title, t[key]?.note);
  for (const item of data.value.coordination ?? []) {
    add(item.created_at, 'Đề nghị phối hợp · ' + item.unit_name, item.request);
    add(item.finished_at, 'Kết quả phối hợp · ' + item.unit_name, item.result);
  }
  for (const r of tasks) {
    add(r.created_at, 'Lập lệnh · ' + r.name, r.title);
    add(r.published_at, 'Phát lệnh · ' + r.name, r.title);
    add(r.acknowledged_at, 'Nhận lệnh · ' + r.name);
    for (const p of r.progress)
      add(
        p.at,
        'Tiến độ · ' + r.name,
        [p.note, p.unit, p.personnel + ' người', p.vehicles + ' phương tiện', p.equipment]
          .filter(Boolean)
          .join(' · ')
      );
    add(r.reported_at, 'Hoàn thành · ' + r.name, r.report);
  }
  add(t.completed_at, 'Kết thúc hỗ trợ');
  return list.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
});
</script>
<template>
  <UiButton
    class="history-trigger"
    v-if="!triggerless"
    type="button"
    data-tone="navigate"
    :busy="busy"
    @click="open"
    ><History :size="18" aria-hidden="true" />Xem hồ sơ tin</UiButton
  >
  <Teleport to="body">
    <UiDialog ref="dialog" class="history" aria-label="Nhật trình xử lý" @close="data = null">
      <template #close
        ><UiButton
          type="button"
          data-tone="neutral"
          class="dialog-close"
          aria-label="Đóng"
          title="Đóng"
          @click="dialog.close()"
          ><X :size="18" aria-hidden="true" /></UiButton
      ></template>
      <h2>Nhật trình xử lý</h2>
      <p v-if="busy">Đang tải…</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <template v-if="data">
        <div class="ticket-facts">
          <span
            >Mã tin <strong class="data-value">{{ id.slice(0, 8) }}</strong></span
          >
          <strong v-if="data.ticket.case_kind" class="data-value">{{ data.ticket.case_kind }}</strong>
          <strong class="data-value">{{ data.ticket.people_count }} người</strong>
          <strong v-if="data.ticket.landmark" class="data-value">{{ data.ticket.landmark }}</strong>
        </div>
        <img v-if="data.ticket.scene_photo" :src="data.ticket.scene_photo" alt="Ảnh hiện trường" />
        <ol>
          <li v-for="(e, i) in events" :key="i">
            <time :datetime="e.at">{{ new Date(e.at).toLocaleString('vi-VN') }}</time><b>{{
              e.title
            }}</b>
            <p v-if="e.note">{{ e.note }}</p>
          </li>
        </ol></template
      >
    </UiDialog>
  </Teleport>
</template>
<style scoped>
.history {
  width: min(600px, 94vw);
  box-sizing: border-box;
  overflow: auto;
  max-height: 90dvh;
  overflow-wrap: anywhere;
  margin: auto;
}
.history-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
dialog.history {
  color: var(--ink);
  font-size: 15px;
  line-height: 1.55;
  padding: 20px;
}
dialog.history h2 {
  padding-right: 48px;
  font-size: 20px;
  margin: 0 0 12px;
}
.ticket-facts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
  padding-right: 36px;
}
dialog.history .ticket-facts strong.data-value {
  display: inline;
  font-size: 15px;
  line-height: inherit;
  margin: 0;
}
.history img {
  max-width: 100%;
  max-height: 40dvh;
  margin-top: 12px;
  object-fit: contain;
}
.history ol {
  list-style: none;
  padding: 0;
  margin: 16px 0 0;
}
.history li {
  display: grid;
  gap: 4px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}
.history li + li {
  margin-top: 12px;
}
.history li time {
  font-size: 14px;
  color: var(--muted);
}
.history li b {
  font-size: 16px;
}
dialog.history li p {
  margin: 0;
  color: var(--ink);
  font-size: 15px;
  font-weight: 400;
}
</style>
