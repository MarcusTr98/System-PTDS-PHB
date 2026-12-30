<script setup>
import { Bell, X } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { display } from '../composables/useDisplay.js';
import { pending, fresh, mark, openTicket, viewReport } from '../composables/useTriage.js';
import { onUnmounted } from 'vue';
const clock = ref(Date.now());
const timer = setInterval(() => (clock.value = Date.now()), 30000);
onUnmounted(() => clearInterval(timer));
const dialog = ref(null);
const unread = computed(() => new Set(fresh.value.map((r) => r.id)));
const urgent = computed(() => pending.value.filter((r) => r.urgent).length);
const rows = computed(() =>
  [...pending.value].sort(
    (a, b) =>
      Number(!!b.urgent) - Number(!!a.urgent) ||
      Number(unread.value.has(b.id)) - Number(unread.value.has(a.id)) ||
      Date.parse(a.created_at) - Date.parse(b.created_at)
  )
);
function read(row) {
  dialog.value.close();
  if (!display.command) return viewReport(row);
  if (unread.value.has(row.id)) void mark(row);
  openTicket(row.id);
}
</script>
<template>
  <button
    class="alert-bell"
    type="button"
    data-tone="neutral"
    title="Mở tin cầu cứu"
    aria-haspopup="dialog"
    :aria-label="'Tin cầu cứu · ' + urgent + ' khẩn cấp · ' + fresh.length + ' chưa đọc'"
    @click="dialog.showModal()"
  >
    <Bell :size="20" aria-hidden="true" /><span v-if="urgent">{{ urgent }}</span
    ><i v-else-if="fresh.length"></i>
  </button>
  <dialog ref="dialog" class="intake-inbox" aria-labelledby="inbox-title">
    <div>
      <h2 id="inbox-title">Tin cầu cứu</h2>
      <button type="button" aria-label="Đóng" data-tone="neutral" @click="dialog.close()">
        <X :size="18" />
      </button>
    </div>
    <p aria-live="polite">
      {{ urgent }} khẩn cấp · {{ fresh.length }} chưa đọc · {{ rows.length }} chưa hoàn tất
    </p>
    <p v-if="!rows.length">Không có tin cầu cứu đang chờ xử lý.</p>
    <button v-for="r in rows" :key="r.id" type="button" data-tone="secondary" @click="read(r)">
      <span
        ><b v-if="r.urgent">Khẩn cấp · </b><b v-if="r.overdue">Quá hạn · </b
        >{{ r.area || 'Chưa rõ tổ' }} · {{ r.people_count }} người</span
      >
      <small
        >{{ new Date(r.created_at).toLocaleString('vi-VN') }} ·
        {{ unread.has(r.id) ? 'Chưa đọc' : 'Đã đọc' }} · {{ r.accepted_at ? 'Đã tiếp nhận' : 'Chờ nhận'
        }}<span class="mobile-only">
          ·
          {{
            r.accepted_at
              ? ''
              : 'Chờ ' +
                Math.max(0, Math.floor((clock - Date.parse(r.created_at)) / 60000)) +
                ' phút · '
          }}Mở tin →</span
        ></small
      >
    </button>
  </dialog>
</template>
