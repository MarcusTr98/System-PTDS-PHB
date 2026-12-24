<script setup>
import { computed, ref } from 'vue';
import UiButton from './UiButton.vue';
import { postRescue } from '../services/api.js';
import { refreshOrders } from '../composables/useWorkspace.js';
const props = defineProps({
  order: { type: Object, required: true },
  incidentId: { type: String, default: null },
});
const recipient = computed(() => props.order.recipients[0]);
const report = ref(''),
  saving = ref(false),
  status = ref('');
async function send(event) {
  const form = event.currentTarget;
  saving.value = true;
  try {
    await postRescue('/api/dieu-hanh/lenh/' + props.order.id, {
      incidentId: props.incidentId,
      areaId: recipient.value.areaId,
      action: recipient.value.acknowledgedAt ? 'bao_cao' : 'xac_nhan',
      report: report.value,
    });
    delete form.dataset.editing;
    await refreshOrders();
  } catch (error) {
    status.value = error.message;
  } finally {
    saving.value = false;
  }
}
</script>
<template>
  <article class="rescue-card">
    <strong>{{ order.title }} · {{ recipient.areaName }}</strong>
    <p>{{ order.summary }}</p>
    <template v-if="recipient.report || order.status !== 'da_phat'"
      >Đã báo cáo · {{ recipient.report }}</template
    >
    <form v-else @submit.prevent="send">
      <textarea
        v-if="recipient.acknowledgedAt"
        v-model="report"
        maxlength="2000"
        required
        placeholder="Kết quả thực hiện"
        aria-label="Kết quả thực hiện"
      ></textarea>
      <UiButton :busy="saving">{{
        recipient.acknowledgedAt ? 'Gửi báo cáo' : 'Xác nhận đã nhận lệnh'
      }}</UiButton>
      <p role="status">{{ status }}</p>
    </form>
  </article>
</template>
