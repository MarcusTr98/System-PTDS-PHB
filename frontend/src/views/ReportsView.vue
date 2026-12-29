<script setup>
import { display } from '../composables/useDisplay.js';
import { defineAsyncComponent, onMounted, onUnmounted, ref } from 'vue';
const ReportPanel = defineAsyncComponent(() => import('../components/ReportPanel.vue'));
const opened = ref(false);
function activate({ detail }) {
  if (detail === 'reports' && document.body.dataset.group === 'command') opened.value = true;
}
onMounted(() => window.addEventListener('pagechanged', activate));
onUnmounted(() => window.removeEventListener('pagechanged', activate));
</script>
<template>
  <div data-view="reports" :hidden="display.page !== 'reports'">
    <div class="page-heading">
      <p class="eyebrow">TỔNG HỢP</p>
      <h1>Báo cáo tình hình và kết quả</h1>
    </div>
    <ReportPanel v-if="opened" />
  </div>
</template>
