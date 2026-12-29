<script setup>
import ReadinessPanel from '../components/ReadinessPanel.vue';

import { display } from '../composables/useDisplay.js';
import UiButton from '../components/UiButton.vue';
import { ref } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { ask } from '../services/ui.js';
const admin = ref(false),
  busy = ref(false),
  result = ref('');
useWindowEvent('commandready', (e) => {
  admin.value = ['admin', 'truongban', 'chihuypho'].includes(e.detail);
});
async function backup() {
  if (
    !admin.value ||
    busy.value ||
    !(await ask('Tạo bản sao mã hóa mới và kiểm tra phục hồi trên máy chủ?'))
  )
    return;
  busy.value = true;
  result.value = 'Đang sao lưu và đối chiếu dữ liệu…';
  try {
    const response = await fetch('/api/admin/backup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    result.value = (await response.json()).message;
  } catch {
    result.value = 'Mất kết nối. Kiểm tra kết nối trước khi thử lại.';
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div data-view="system" :hidden="display.page !== 'system'">
    <div class="page-heading">
      <p class="eyebrow">BAN CHỈ HUY</p>
      <h1>Quản trị hệ thống</h1>
    </div>
    <ReadinessPanel v-if="admin" />
    <section id="backup-panel" :hidden="!admin">
      <h2>Sao lưu hệ thống</h2>
      <p>Bản sao được mã hóa sau khi phục hồi thử. Với Neon, thực hiện sao lưu từ máy quản trị.</p>
      <UiButton data-tone="export" id="backup-now" :busy="busy" @click="backup" type="button"
        >Sao lưu hệ thống</UiButton
      >
      <p id="backup-result" role="status">{{ result }}</p>
    </section>
  </div>
</template>
