<script setup>
import { computed, ref, watch } from 'vue';
import { Siren, MapPin, CheckCheck } from 'lucide-vue-next';
import UiButton from './UiButton.vue';
import { fresh, overdue, viewReport } from '../composables/useTriage.js';

const dialog = ref();
const acknowledged = ref(new Set());
// A new escalation must surface even if the initial notice was acknowledged.
const key = (row) => [row.id, !!row.urgent, !!row.overdue].join('/');
const alerts = computed(() => {
  const rows = new Map([...overdue.value, ...fresh.value].map((row) => [row.id, row]));
  return [...rows.values()]
    .filter((row) => !acknowledged.value.has(key(row)))
    .sort(
      (a, b) => Number(!!b.urgent) - Number(!!a.urgent) || Number(!!b.overdue) - Number(!!a.overdue)
    );
});
watch(
  [dialog, alerts],
  ([el, rows]) => {
    if (!el) return;
    if (rows.length && !el.open) el.showModal();
    else if (!rows.length && el.open) el.close();
  },
  { flush: 'post' }
);
function review(row) {
  acknowledged.value.add(key(row));
  dialog.value.close();
  void viewReport(row);
}
</script>
<template>
  <dialog
    ref="dialog"
    class="help-alert"
    role="alertdialog"
    aria-labelledby="help-alert-title"
    aria-describedby="help-instructions"
    @cancel.prevent
  >
    <div class="alert-body">
      <h2 id="help-alert-title">
        <Siren :size="22" aria-hidden="true" />Tin cần hỗ trợ ({{ alerts.length }})
      </h2>
      <div class="alerts" tabindex="0" aria-label="Danh sách tin cần hỗ trợ">
        <article v-for="row in alerts" :key="key(row)">
          <b
            >{{ row.urgent ? 'Khẩn cấp' : 'Cần hỗ trợ'
            }}{{ row.overdue ? ' · Quá hạn tiếp nhận' : '' }}</b
          >
          <p>
            <strong class="data-value">{{ row.area || 'Chưa rõ tổ' }}</strong> ·
            <strong class="data-value">{{ row.people_count }}</strong> người
          </p>
          <p v-if="row.landmark">{{ row.landmark }}</p>
          <small>{{ new Date(row.created_at).toLocaleString('vi-VN') }}</small>
          <UiButton v-if="alerts.length === 1" type="button" data-tone="navigate" @click="review(row)"
            ><MapPin :size="18" aria-hidden="true" />Xem tin trên bản đồ</UiButton
          >
        </article>
      </div>
      <p id="help-instructions">
        Xác nhận đã xem cảnh báo chưa phải là tiếp nhận tin. Mở chuông để xem lại từng tin.
      </p>
      <UiButton
        type="button"
        data-tone="primary"
        @click="alerts.forEach((row) => acknowledged.add(key(row)))"
        ><CheckCheck :size="18" aria-hidden="true" />Đã xem cảnh báo</UiButton
      >
    </div>
  </dialog>
</template>
<style scoped>
dialog.help-alert {
  position: fixed;
  inset: 0;
  margin: auto;
  padding: 0;
  width: min(480px, calc(100vw - 24px));
  border: 1px solid var(--line);
  border-radius: 12px;
  background: white;
  color: var(--ink);
  max-height: 94dvh;
  overflow: auto;
}
.help-alert::backdrop {
  background: rgb(10 34 49 / 68%);
}
.alert-body {
  padding: 16px;
  display: grid;
  gap: 12px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
h2,
b {
  color: var(--danger);
}
h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 20px;
}
h2,
p {
  margin: 0;
}
.alerts {
  overflow: auto;
  max-height: 42dvh;
  overscroll-behavior: contain;
}
article {
  display: grid;
  gap: 4px;
  border-top: 1px solid var(--line);
  padding: 12px 0;
}
article button {
  margin-top: 8px;
}
small,
#help-instructions {
  color: var(--muted);
  font-size: 14px;
}
</style>
