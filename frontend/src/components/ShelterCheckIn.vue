<script setup>
import { onMounted, ref, computed } from 'vue';
import { postRescue } from '../services/api.js';
const key = new URLSearchParams(location.search).get('diem');
const dialog = ref(null),
  site = ref(null),
  count = ref(1),
  busy = ref(false),
  done = ref(false),
  message = ref('Đang kiểm tra mã…');
let device, pending;
const capacity = computed(
  () => site.value?.inside || Math.min(100, (site.value?.capacity || 0) - (site.value?.occupied || 0))
);
const send = async (body) => (await postRescue('/api/diem-danh', { device, key, ...body })).data;
onMounted(async () => {
  if (key?.length !== 36) return;
  dialog.value.showModal();
  try {
    device = localStorage.getItem('hb-qr-device') || crypto.randomUUID();
    localStorage.setItem('hb-qr-device', device);
    site.value = await send({});
    count.value = site.value.inside || 1;
    message.value =
      capacity.value <= 0
        ? 'Chưa thể ghi lượt đến. Vui lòng liên hệ cán bộ tại điểm.'
        : site.value.inside
          ? 'Nhập số người rời đi.'
          : 'Mỗi nhóm chỉ tự khai một lần. Gặp cán bộ để xác nhận số người. Dùng lại trình duyệt này khi rời điểm.';
  } catch (e) {
    message.value = e.message || 'Không thể điểm danh. Nhờ cán bộ ghi tay.';
  }
});
async function submit() {
  if (busy.value || done.value) return;
  busy.value = true;
  try {
    const { inside, incidentId } = site.value;
    if (pending?.count !== count.value)
      pending = {
        count: count.value,
        direction: inside ? 'di' : 'den',
        requestId: crypto.randomUUID(),
        incidentId,
      };
    const result = await send(pending);
    done.value = true;
    message.value =
      'Đã lưu tự khai cho ' +
      pending.count +
      ' người ' +
      (inside ? 'rời điểm.' : 'đến điểm.') +
      ' Nhóm còn ' +
      result.inside +
      ' người theo tự khai. Vui lòng báo cán bộ xác nhận lượt này.';
  } catch (e) {
    message.value = e.message || 'Chưa xác nhận được. Thử lại trên thiết bị này.';
  } finally {
    busy.value = false;
  }
}
function close() {
  const url = new URL(location.href);
  url.searchParams.delete('diem');
  history.replaceState(null, '', url);
}
</script>
<template>
  <dialog v-if="key?.length === 36" ref="dialog" class="qr-check" @close="close">
    <h2>{{ site?.name || 'Điểm danh tại nơi sơ tán' }}</h2>
    <p v-if="site">{{ site.address }} · {{ site.event }}</p>
    <p v-if="site && !done" class="report-note">
      {{ site.inside ? 'Rời điểm' : 'Đến điểm' }} · Chỉ nhập số người trong nhóm. Sau khi gửi, báo cán bộ
      tại điểm để xác nhận.
    </p>
    <form v-if="site && !done && capacity > 0" class="stack-form" @submit.prevent="submit">
      <label
        >Số người (tối đa {{ capacity }})<input
          v-model.number="count"
          type="number"
          name="count"
          inputmode="numeric"
          min="1"
          :max="capacity"
          required
      /></label>
      <button data-tone="primary" data-action="save" :disabled="busy">
        {{ site.inside ? 'Tự khai rời điểm' : 'Tự khai đã đến' }}
      </button>
    </form>
    <p role="status">{{ message }}</p>

    <button
      data-tone="neutral"
      type="button"
      class="dialog-close"
      aria-label="Đóng hộp thoại"
      @click="dialog.close()"
    >
      ×
    </button>
  </dialog>
</template>
