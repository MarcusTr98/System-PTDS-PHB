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
const people = ref(0),
  evacuated = ref(0),
  place = ref(''),
  photo = ref(),
  processing = ref(false);
async function attach(event) {
  photo.value = undefined;
  const file = event.target.files[0];
  if (!file) return;
  processing.value = true;
  status.value = '';
  try {
    if (file.size > 12000000) throw Error();
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas'),
      scale = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height));
    canvas.width = bitmap.width * scale;
    canvas.height = bitmap.height * scale;
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const jpeg = canvas.toDataURL('image/jpeg', 0.6);
    if (jpeg.length > 180000) throw Error();
    photo.value = jpeg;
  } catch {
    status.value = 'Không đọc được ảnh hoặc ảnh quá lớn. Chọn ảnh khác.';
    event.target.value = '';
  } finally {
    processing.value = false;
  }
}
async function send(event) {
  if (processing.value || saving.value) return;
  const form = event.currentTarget;
  saving.value = true;
  try {
    await postRescue('/api/dieu-hanh/lenh/' + props.order.id, {
      incidentId: props.incidentId,
      areaId: recipient.value.areaId,
      action: recipient.value.acknowledgedAt ? 'bao_cao' : 'xac_nhan',
      report: report.value,
      result: recipient.value.acknowledgedAt
        ? {
            people: people.value,
            evacuated: evacuated.value,
            location: place.value.trim(),
            photo: photo.value,
          }
        : undefined,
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
    <strong
      >{{ order.title }} · <strong class="data-value">{{ recipient.areaName }}</strong></strong
    >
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
      <template v-if="recipient.acknowledgedAt">
        <label
          >Số lượt người hỗ trợ<input
            type="number"
            min="0"
            max="1000000"
            required
            v-model.number="people"
        /></label>
        <label
          >Số lượt sơ tán<input type="number" min="0" max="1000000" required v-model.number="evacuated"
        /></label>
        <label
          >Vị trí thực hiện<input maxlength="160" v-model="place" placeholder="Địa chỉ hoặc tọa độ"
        /></label>
        <label>Ảnh hiện trường<input type="file" accept="image/*" @change="attach" /></label> </template
      ><UiButton :busy="saving || processing">{{
        recipient.acknowledgedAt ? 'Xác nhận hoàn thành' : 'Xác nhận đã nhận lệnh'
      }}</UiButton>
      <p role="status">{{ status }}</p>
    </form>
  </article>
</template>
