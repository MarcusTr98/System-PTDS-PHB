<script setup>
import { ref, onUnmounted } from 'vue';
import { display } from '../composables/useDisplay.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import UiInput from './UiInput.vue';
import UiButton from './UiButton.vue';
import { el, postRescue } from '../../core/core.js';
const saving = ref(false),
  picking = ref(false),
  siteMessage = ref(''),
  latitude = ref(''),
  longitude = ref('');
let marker, leaflet;
function resetPin() {
  marker?.remove();
  marker = null;
  picking.value = false;
}
function place({ latlng }) {
  if (!picking.value) return;
  resetPin();
  marker = L.circleMarker(latlng).addTo(leaflet);
  latitude.value = latlng.lat.toFixed(6);
  longitude.value = latlng.lng.toFixed(6);
  siteMessage.value = 'Đã chọn tọa độ · Chưa lưu';
}
async function pick() {
  if (!leaflet) {
    leaflet = (await import('../../core/app.js')).map;
    leaflet.on('click', place);
  }
  picking.value = !picking.value;
  siteMessage.value = picking.value ? 'Chạm bản đồ để chọn tọa độ.' : '';
  if (picking.value) {
    el('cancel-place').click();
    leaflet.getContainer().scrollIntoView({ block: 'center' });
  }
}
useWindowEvent('pagechanged', ({ detail }) => {
  display.page = detail;
  if (!display.command) return;
  resetPin();
  el('draw-cancel').click();
  el('cancel-place').click();
});
onUnmounted(() => {
  resetPin();
  leaflet?.off('click', place);
});

async function saveSite(event) {
  if (saving.value) return;
  const form = event.currentTarget;
  const number = (id) => (el(id).value === '' ? null : Number(el(id).value));
  saving.value = true;
  try {
    const response = await postRescue('/api/danh-muc/diem', {
      code: el('site-code').value,
      name: el('site-name').value,
      address: el('site-address').value,
      capacity: number('site-capacity'),
      latitude: number('site-lat'),
      longitude: number('site-lng'),
    });
    siteMessage.value = response.message;
    form.reset();
    resetPin();
    latitude.value = longitude.value = '';
    const { refresh } = await import('../../core/app.js');
    await refresh();
  } catch (error) {
    siteMessage.value = error.message;
  } finally {
    saving.value = false;
  }
}
</script>
<template>
  <section>
    <h2>Thêm điểm sơ tán</h2>
    <form id="site-form" @submit.prevent="saveSite" class="stack-form">
      <label>Mã điểm <UiInput id="site-code" maxlength="40" pattern="[A-Za-z0-9_\-]+" required /></label>
      <label>Tên điểm <UiInput id="site-name" maxlength="200" required /></label>
      <label>Địa chỉ <UiInput id="site-address" maxlength="300" /></label>
      <label>Sức chứa <UiInput id="site-capacity" type="number" min="1" /></label>
      <label
        >Vĩ độ
        <UiInput
          id="site-lat"
          :value="latitude"
          @input="latitude = $event.target.value"
          type="number"
          step="any"
          min="-90"
          max="90"
      /></label>
      <label
        >Kinh độ
        <UiInput
          id="site-lng"
          :value="longitude"
          @input="longitude = $event.target.value"
          type="number"
          step="any"
          min="-180"
          max="180"
      /></label>
      <UiButton type="button" @click="pick">{{
        picking ? 'Hủy chọn' : latitude ? 'Chọn lại' : 'Chọn ghim'
      }}</UiButton><UiButton type="submit" :busy="saving">Lưu điểm</UiButton>
    </form>
    <p id="site-status" role="status">{{ siteMessage }}</p>
  </section>
</template>
