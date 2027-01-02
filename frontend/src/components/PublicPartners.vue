<script setup>
import { streetEmbed } from '../maps/streets.js';
import { computed, ref, watch } from 'vue';
import { X, MapPin, Phone, Route, RefreshCw, Hospital, Building2 } from 'lucide-vue-next';
import { normalizeText } from '../services/portal.js';
import { sortPartners, recommended } from '../services/partners.js';
import { getData } from '../services/api.js';
import UiButton from './UiButton.vue';
import UiDialog from './UiDialog.vue';
import UiSearchInput from './UiSearchInput.vue';
import PagedGrid from './PagedGrid.vue';
const dialog = ref(),
  rows = ref([]),
  kind = ref(''),
  group = ref(''),
  query = ref(''),
  loading = ref(false),
  error = ref(''),
  selected = ref(null);
function destination(row) {
  return encodeURIComponent(row.point?.join(',') || row.address);
}
const priority = computed(() => recommended(kind.value));
const groups = computed(() => [...new Set(rows.value.map((r) => r.category))]);
const matches = computed(() =>
  rows.value.filter(
    (r) =>
      (!group.value || r.category === group.value) &&
      normalizeText([r.name, r.address, r.category].join(' ')).includes(normalizeText(query.value))
  )
);
watch([query, group], () => (selected.value = null));
let version = 0;
async function load() {
  const current = ++version;
  error.value = '';
  loading.value = true;
  rows.value = [];
  selected.value = null;
  try {
    const { rows: data } = await getData('/api/public-partners');
    if (version === current)
      rows.value = sortPartners(
        data.filter((r) => r.phone?.trim()),
        priority.value
      );
  } catch {
    if (version === current) error.value = 'Không tải được danh bạ. Kiểm tra kết nối rồi thử lại.';
  } finally {
    if (version === current) loading.value = false;
  }
}
function open(value = '') {
  kind.value = value;
  group.value = '';
  query.value = '';
  dialog.value.showModal();
  load();
}
defineExpose({ open });
</script>
<template>
  <Teleport to="body"
    ><UiDialog
      ref="dialog"
      class="support-book"
      aria-labelledby="support-title"
      @close="selected = null"
    >
      <template #close
        ><UiButton
          type="button"
          data-tone="neutral"
          title="Đóng"
          aria-label="Đóng"
          class="dialog-close"
          @click="dialog.close()"
          ><X :size="18" aria-hidden="true" /></UiButton
      ></template>
      <h2 id="support-title">Tra cứu cơ sở</h2>
      <p v-if="priority.length">
        Ưu tiên theo sự cố <strong class="data-value">{{ kind }}</strong> · {{ priority.join(' · ') }}
      </p>
      <p>Địa chỉ để tra cứu. Hãy xác nhận nơi tiếp nhận trước khi đến.</p>
      <div class="book-filters">
        <UiSearchInput v-model="query" aria-label="Tìm cơ sở" placeholder="Tìm tên hoặc địa chỉ" />
        <select v-model="group" aria-label="Nhóm hỗ trợ">
          <option value="">Tất cả nhóm</option>
          <option v-for="g in groups" :key="g">{{ g }}</option>
        </select>
      </div>
      <p role="status">
        {{
          loading
            ? 'Đang tải danh bạ…'
            : error ||
              (matches.length ? matches.length + ' cơ sở' : 'Không tìm thấy cơ sở có số liên hệ.')
        }}
      </p>
      <UiButton v-if="error" data-tone="secondary" type="button" @click="load"
        ><RefreshCw :size="18" aria-hidden="true" />Thử lại</UiButton
      >
      <PagedGrid
        :key="JSON.stringify([group, query])"
        :items="matches"
        :size="6"
        label="Danh bạ hỗ trợ"
        v-slot="{ rows: page }"
      >
        <div v-for="r in page" :key="r.id" class="support-place">
          <h3>
            <component
              :is="r.category === 'Y tế' ? Hospital : Building2"
              :size="20"
              aria-hidden="true"
            />{{ r.name }}
          </h3>
          <p>{{ r.address || 'Chưa có địa chỉ công khai' }}</p>
          <p v-if="r.approximate">Vị trí gần đúng. Hãy gọi xác nhận trước khi đến.</p>
          <div class="place-links">
            <a v-if="r.phone" data-tone="navigate" :href="'tel:' + r.phone"
              ><Phone />Gọi {{ r.phone }}</a
            >
            <template v-if="r.address || r.point">
              <UiButton
                type="button"
                data-tone="secondary"
                :aria-expanded="selected === r.id"
                @click="selected = selected === r.id ? null : r.id"
                ><MapPin />{{ selected === r.id ? 'Ẩn bản đồ' : 'Xem bản đồ' }}</UiButton
              >
              <a
                v-if="!r.approximate"
                data-tone="navigate"
                :href="'https://www.google.com/maps/dir/?api=1&destination=' + destination(r)"
                target="_blank"
                rel="noopener noreferrer"
                ><Route />Chỉ đường</a
              >
            </template>
          </div>
          <template v-if="selected === r.id">
            <small v-if="r.point">Ghim do đơn vị công khai.</small
            ><small v-else>Google Maps tìm theo địa chỉ, vị trí có thể sai lệch.</small>
            <iframe
              :title="'Bản đồ ' + r.name"
              loading="lazy"
              referrerpolicy="no-referrer"
              :src="streetEmbed(r.point?.join(',') || r.address)"
            />
          </template></div
      ></PagedGrid> </UiDialog
  ></Teleport>
</template>
<style scoped>
dialog.support-book {
  box-sizing: border-box;
  margin: auto;
  max-height: 90dvh;
  width: min(920px, 95vw);
  overflow: auto;
  padding: 20px;
  color: var(--ink);
  line-height: 1.55;
}
.support-book h2 {
  font-size: 20px;
  margin: 0 44px 16px 0;
}
.book-filters,
.support-book :deep(.grid-items) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.book-filters select {
  min-width: 0;
  min-height: 44px;
  font-size: 16px;
}
.support-place {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.support-place h3 {
  font-size: 18px;
  display: flex;
  gap: 8px;
  align-items: flex-start;
  margin: 0;
}
.support-place p {
  margin: 0;
  color: var(--muted);
}
.support-place svg {
  flex: none;
  color: currentColor;
}
.place-links {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: auto;
}
.place-links :is(button, a) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 14px;
  padding: 8px 12px;
  min-height: 44px;
  text-decoration: none;
  margin: 0;
  box-sizing: border-box;
}
.place-links svg {
  width: 18px;
  height: 18px;
}
.support-place iframe {
  width: 100%;
  height: 260px;
  border: 0;
  border-radius: 8px;
}
@media (max-width: 768px) {
  dialog.support-book,
  .support-place {
    padding: 12px;
  }
  .book-filters,
  .support-book :deep(.grid-items) {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
