<script setup>
import RecordActions from '../components/RecordActions.vue';
import { focusPoint } from '../services/fieldTools.js';

import { display } from '../composables/useDisplay.js';
import { computed, ref, shallowRef } from 'vue';
import UiInput from '../components/UiInput.vue';
import UiButton from '../components/UiButton.vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
const areas = shallowRef([]),
  query = ref(''),
  ready = ref(false);
const normalize = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase();
useWindowEvent('directoryready', ({ detail }) => {
  areas.value = detail.areas.map((a) => ({
    ...a,
    search: normalize(a.code + ' ' + a.name).replace(/[^a-z0-9]/g, ''),
  }));
  ready.value = true;
});
const matches = computed(() => {
  const tokens = normalize(query.value.trim())
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  return areas.value.filter((a) => tokens.every((token) => a.search.includes(token)));
});
async function locate(area) {
  focusPoint([...area.marker.coordinates].reverse(), area.name);
}
</script>
<template>
  <div data-view="areas" :hidden="display.page !== 'areas'">
    <div class="page-heading">
      <p class="eyebrow">DANH MỤC</p>
      <h1>Địa bàn dân phố</h1>
      <p class="muted">Tìm tổ dân phố và xem vị trí trên bản đồ.</p>
    </div>
    <section>
      <h2>Tổ dân phố</h2>
      <RecordActions />
      <div class="area-tools">
        <label class="search-label"
          >Tìm tổ
          <UiInput
            id="area-search"
            type="search"
            placeholder="Nhập tên hoặc mã tổ"
            @input="query = $event.target.value"
        /></label>
      </div>
      <p id="area-total" role="status">
        <template v-if="ready">{{
          matches.length
            ? matches.length + ' / ' + areas.length + ' tổ dân phố'
            : 'Không tìm thấy tổ phù hợp.'
        }}</template>
      </p>
      <ul id="areas" class="list directory">
        <li v-for="area in matches" :key="area.id" :data-search="area.code + ' ' + area.name">
          <small>{{ area.code }}</small><strong>{{ area.name }}</strong
          ><UiButton
            data-tone="navigate"
            v-if="area.marker?.coordinates"
            class="secondary"
            type="button"
            @click="locate(area)"
            >Xem</UiButton
          >
          <RecordActions :record="area" />
        </li>
      </ul>
    </section>
  </div>
</template>
