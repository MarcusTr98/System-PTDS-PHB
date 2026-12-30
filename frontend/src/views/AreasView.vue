<script setup>
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import UiSearchInput from '../components/UiSearchInput.vue';
import PageNumbers from '../components/PageNumbers.vue';
import { watch } from 'vue';
import RecordActions from '../components/RecordActions.vue';
import { focusPoint } from '../services/fieldTools.js';

import { display } from '../composables/useDisplay.js';
import { computed, ref, shallowRef } from 'vue';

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
const page = ref(1);
watch([query, areas, mobile], () => (page.value = 1));
function move(n) {
  page.value = n;
  document.getElementById('area-total').scrollIntoView({ block: 'center' });
}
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
        <div class="search-label">
          <label for="area-search">Tìm tổ</label
          ><UiSearchInput id="area-search" placeholder="Nhập tên hoặc mã tổ" v-model="query" />
        </div>
      </div>
      <p id="area-total" role="status">
        <template v-if="ready">{{
          matches.length
            ? matches.length + ' / ' + areas.length + ' tổ dân phố'
            : 'Không tìm thấy tổ phù hợp.'
        }}</template>
      </p>
      <ul id="areas" class="list directory">
        <li
          v-for="area in mobile ? matches.slice((page - 1) * 6, page * 6) : matches"
          :key="area.id"
          :data-search="area.code + ' ' + area.name"
        >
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
      <PageNumbers
        v-if="mobile"
        label="Tổ dân phố"
        :pages="Math.ceil(matches.length / 6)"
        :page="page"
        @move="move"
      />
    </section>
  </div>
</template>
