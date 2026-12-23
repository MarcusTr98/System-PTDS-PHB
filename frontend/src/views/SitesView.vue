<script setup>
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
import { el, postRescue } from '../../core/core.js';
const saving = ref(false);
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
    el('site-status').textContent = response.message;
    form.reset();
    const { refresh } = await import('../../core/app.js');
    await refresh();
  } catch (error) {
    el('site-status').textContent = error.message;
  } finally {
    saving.value = false;
  }
}
</script>
<template>
  <div data-view="sites" hidden>
    <div class="page-heading">
      <p class="eyebrow">NGHIỆP VỤ</p>
      <h1>Điểm sơ tán</h1>
      <p class="muted">Ghi lượt đến, đi, nhu cầu và xem mã QR.</p>
    </div>
    <section>
      <h2>Thêm điểm sơ tán</h2>
      <form id="site-form" @submit.prevent="saveSite" class="stack-form">
        <label
          >Mã điểm <UiInput id="site-code" maxlength="40" pattern="[A-Za-z0-9_\-]+" required
        /></label>
        <label>Tên điểm <UiInput id="site-name" maxlength="200" required /></label>
        <label>Địa chỉ <UiInput id="site-address" maxlength="300" /></label>
        <label>Sức chứa <UiInput id="site-capacity" type="number" min="1" /></label>
        <label>Vĩ độ <UiInput id="site-lat" type="number" step="any" min="-90" max="90" /></label>
        <label>Kinh độ <UiInput id="site-lng" type="number" step="any" min="-180" max="180" /></label>
        <UiButton type="submit" :busy="saving">Lưu điểm</UiButton>
      </form>
      <p id="site-status" role="status"></p>
    </section>
    <section>
      <div class="panel-heading">
        <h2>Danh sách điểm</h2>
        <UiButton id="sites-sync" class="secondary">Cập nhật</UiButton>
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
          v-for="site in sites?.data"
          :key="(sites.incidentId ?? '') + '-' + site.code"
          :site="site"
          :hidden="!filtered.has(site.code)"
        />
      </div>
    </section>
  </div>
</template>
