<script setup>
import { ref } from 'vue';
import UiButton from './UiButton.vue';
import { notifications, loadNotifications } from '../composables/useWorkspace.js';
import { postRescue } from '../services/api.js';
const labels = {
  hoan_thanh: 'Đã hoàn thành',
  cau_cuu_moi: 'Có tin cầu cứu mới',
  lenh_da_phat: 'Đã phát lệnh',
  diem_gan_day: 'Điểm sơ tán gần đầy',
};
const failures = ref({}),
  pending = ref(new Set());
async function mark(id) {
  pending.value.add(id);
  try {
    await postRescue('/api/dieu-hanh/thong-bao/' + id, {});
    await loadNotifications();
  } catch (error) {
    failures.value[id] = error.message;
  } finally {
    pending.value.delete(id);
  }
}
</script>
<template>
  <div id="notifications">
    <template v-if="notifications && !notifications.data.length">Không có thông báo mới.</template>
    <p v-for="item in notifications?.data" :key="item.id">
      {{ labels[item.event_type] || item.event_type }} ·
      <a v-if="item.area" href="#page/reports"
        ><strong class="data-value">{{ item.area }}</strong> ·
        <strong class="data-value">{{ item.title }}</strong> · hỗ trợ {{ item.people ?? '—' }} · sơ tán
        {{ item.evacuated ?? '—' }}</a
      >
      <time :datetime="item.created_at">{{ new Date(item.created_at).toLocaleString('vi-VN') }}</time>
      <UiButton
        data-tone="secondary"
        v-if="notifications.command && item.status === 'moi'"
        :busy="pending.has(item.id)"
        @click="mark(item.id)"
        >Đã đọc</UiButton
      >{{ failures[item.id] }}
    </p>
  </div>
</template>
