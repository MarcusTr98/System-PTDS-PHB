<script setup>
import { ref, onUnmounted } from 'vue';
import { display } from '../composables/useDisplay.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { map as leaflet, onMapReady } from '../maps/leaflet.js';
import UiButton from './UiButton.vue';
import { el, postRescue } from '../services/api.js';
const saving = ref(false),
  picking = ref(false),
  siteMessage = ref(''),
  latitude = ref(''),
  longitude = ref('');
let marker;
const stop = onMapReady((instance) => instance.on('click', place));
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
function pick() {
  if (!leaflet) return;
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
  stop();
  leaflet?.off('click', place);
});

async function saveSite(event) {
  if (saving.value) return;
  const form = event.currentTarget;
  const values = new FormData(form);
  const number = (key) => (values.get(key) === '' ? null : Number(values.get(key)));
  saving.value = true;
  try {
    const response = await postRescue('/api/danh-muc/diem', {
      code: values.get('site-code'),
      name: values.get('site-name'),
      address: values.get('site-address'),
      capacity: number('site-capacity'),
      latitude: number('site-lat'),
      longitude: number('site-lng'),
    });
    siteMessage.value = response.message;
    form.reset();
    resetPin();
    latitude.value = longitude.value = '';
    const { refresh } = await import('../services/directory.js');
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
      <label
        >Mã điểm
        <input
          class="min-w-[0]"
          id="site-code"
          name="site-code"
          maxlength="40"
          pattern="[A-Za-z0-9_\-]+"
          required
      /></label>
      <label
        >Tên điểm <input class="min-w-[0]" id="site-name" name="site-name" maxlength="200" required
      /></label>
      <label
        >Địa chỉ <input class="min-w-[0]" id="site-address" name="site-address" maxlength="300"
      /></label>
      <label
        >Sức chứa <input class="min-w-[0]" id="site-capacity" name="site-capacity" type="number" min="1"
      /></label>
      <label
        >Vĩ độ
        <input
          class="min-w-[0]"
          id="site-lat"
          name="site-lat"
          v-model="latitude"
          type="number"
          step="any"
          min="-90"
          max="90"
      /></label>
      <label
        >Kinh độ
        <input
          class="min-w-[0]"
          id="site-lng"
          name="site-lng"
          v-model="longitude"
          type="number"
          step="any"
          min="-180"
          max="180"
      /></label>
      <UiButton type="button" @click="pick">{{
        picking ? 'Hủy chọn' : latitude ? 'Chọn lại' : 'Chọn ghim'
      }}</UiButton><UiButton data-tone="primary" type="submit" :busy="saving">Lưu điểm</UiButton>
    </form>
    <p id="site-status" role="status">{{ siteMessage }}</p>
  </section>
</template>
