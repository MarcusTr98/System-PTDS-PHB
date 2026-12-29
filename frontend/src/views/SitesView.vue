<script setup>
import PageNumbers from '../components/PageNumbers.vue';
const page = ref(1);
const size = 4;

import RecordActions from '../components/RecordActions.vue';
import { watch, nextTick } from 'vue';
import { focusSite } from '../composables/useSites.js';
const cards = new Map();
watch(focusSite, async (code) => {
  if (!code) return;
  room.value = '';
  page.value = Math.max(
    1,
    1 + Math.floor((sites.value?.data ?? []).findIndex((s) => s.code === code) / size)
  );
  await nextTick();
  requestAnimationFrame(() => cards.get(code)?.$el.scrollIntoView({ block: 'center' }));
});

import { display, refreshDirectory } from '../composables/useDisplay.js';
import UiButton from '../components/UiButton.vue';

import { ref, computed, defineAsyncComponent, onMounted, onUnmounted } from 'vue';
import { sites, sameIncident, timestamp, loadSites } from '../composables/useSites.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
const SiteCard = defineAsyncComponent(() => import('../components/SiteCard.vue'));
const room = ref('');
const filtered = computed(() => {
  return new Set(
    (sites.value?.data ?? [])
      .filter((site) => {
        const capacity = !site.capacity ? 'unknown' : site.occupied >= site.capacity ? 'full' : 'free';
        return !room.value || capacity === room.value;
      })
      .map((site) => site.code)
  );
});
const pages = computed(() => Math.ceil(filtered.value.size / size));
watch(room, () => (page.value = 1), { flush: 'sync' });
watch(pages, (n) => (page.value = Math.max(1, Math.min(n, page.value))));
const shown = computed(
  () => new Set([...filtered.value].slice((page.value - 1) * size, page.value * size))
);
function flip(n) {
  page.value = n;
  document.getElementById('site-matches').scrollIntoView({ block: 'center' });
}
let timer,
  polling = false;
async function poll() {
  if (document.hidden || document.body.dataset.page !== 'sites' || polling) return;
  polling = true;
  try {
    await loadSites(true);
  } catch {
    timestamp.value = 'Chưa cập nhật được. Số liệu có thể đã cũ.';
  } finally {
    polling = false;
  }
}
useWindowEvent('siteschanged', poll);
useWindowEvent('online', poll);
useWindowEvent('pagechanged', ({ detail }) => {
  clearInterval(timer);
  if (detail === 'sites') timer = setInterval(poll, 10000);
});
onMounted(() => document.addEventListener('visibilitychange', poll));
onUnmounted(() => {
  clearInterval(timer);
  document.removeEventListener('visibilitychange', poll);
});
</script>
<template>
  <div data-view="sites" :hidden="display.page !== 'sites'">
    <div class="page-heading">
      <p class="eyebrow">NGHIỆP VỤ</p>
      <h1>Điểm sơ tán</h1>
      <p class="muted">Ghi lượt đến, đi, nhu cầu và xem mã QR.</p>
    </div>

    <section>
      <div class="panel-heading">
        <h2>Danh sách điểm</h2>
        <div class="site-toolbar">
          <RecordActions /><UiButton
            data-tone="secondary"
            id="sites-sync"
            @click="refreshDirectory"
            class="secondary"
            >Cập nhật</UiButton
          ><select id="room-filter" v-model="room" aria-label="Lọc theo sức chứa">
            <option value="">Tất cả điểm</option>
            <option value="free">Còn chỗ</option>
            <option value="full">Đã đầy</option>
            <option value="unknown">Chưa rõ sức chứa</option>
          </select>
        </div>
      </div>
      <p id="sites-time" role="status" class="muted">{{ timestamp }}</p>
      <p id="site-matches" role="status">
        <template v-if="sites">{{
          filtered.size
            ? 'Hiển thị ' + filtered.size + ' / ' + sites.data.length + ' điểm'
            : 'Không có điểm phù hợp.'
        }}</template>
      </p>
      <div id="site-operations" :inert="!sameIncident" :data-ready="sites ? 'true' : undefined">
        <p v-if="sites?.data.length && !sites.qrReady">
          Cấu hình HTTPS trước khi phát mã QR cho người dân.
        </p>
        <SiteCard
          :ref="(card) => (card ? cards.set(site.code, card) : cards.delete(site.code))"
          v-for="site in sites?.data"
          :key="(sites.incidentId ?? '') + '-' + site.code"
          :site="site"
          :hidden="!shown.has(site.code)"
        />
        <PageNumbers label="Điểm sơ tán" :pages="pages" :page="page" @move="flip" />
      </div>
    </section>
  </div>
</template>
