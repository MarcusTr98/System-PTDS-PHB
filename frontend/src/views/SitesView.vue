<script setup>
import RecordActions from '../components/RecordActions.vue';
import { watch, nextTick } from 'vue';
import { focusSite } from '../composables/useSites.js';
const cards = new Map();
watch(focusSite, async (code) => {
  if (!code) return;
  query.value = room.value = '';
  await nextTick();
  requestAnimationFrame(() => cards.get(code)?.$el.scrollIntoView({ block: 'center' }));
});

import { display, refreshDirectory } from '../composables/useDisplay.js';
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';
import { ref, computed, defineAsyncComponent, onMounted, onUnmounted } from 'vue';
import { sites, sameIncident, timestamp, loadSites } from '../composables/useSites.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
const SiteCard = defineAsyncComponent(() => import('../components/SiteCard.vue'));
const query = ref(''),
  room = ref('');
const normalize = (value) =>
  value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replaceAll('đ', 'd');
const filtered = computed(() => {
  const phrase = normalize(query.value.trim());
  return new Set(
    (sites.value?.data ?? [])
      .filter((site) => {
        const capacity = !site.capacity ? 'unknown' : site.occupied >= site.capacity ? 'full' : 'free';
        return (
          (!room.value || capacity === room.value) &&
          normalize([site.code, site.name, site.address].join(' ')).includes(phrase)
        );
      })
      .map((site) => site.code)
  );
});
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
        <RecordActions />
        <UiButton id="sites-sync" @click="refreshDirectory" class="secondary">Cập nhật</UiButton>
      </div>
      <p id="sites-time" role="status" class="muted">{{ timestamp }}</p>
      <div class="site-search">
        <UiInput
          type="search"
          id="find-site"
          @input="query = $event.target.value"
          aria-label="Tìm điểm sơ tán"
          placeholder="Tên, mã điểm hoặc địa chỉ"
        />
        <select id="room-filter" v-model="room" aria-label="Lọc theo sức chứa">
          <option value="">Tất cả điểm</option>
          <option value="free">Còn chỗ</option>
          <option value="full">Đã đầy</option>
          <option value="unknown">Chưa rõ sức chứa</option>
        </select>
      </div>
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
          :hidden="!filtered.has(site.code)"
        />
      </div>
    </section>
  </div>
</template>
