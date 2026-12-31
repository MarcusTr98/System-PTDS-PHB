<script setup>
import PhotoCredit from './PhotoCredit.vue';
import { computed, ref, shallowRef, watch, nextTick } from 'vue';
import { Flame, Bell, Newspaper, X } from 'lucide-vue-next';
import { articles } from '../services/press.js';
import { normalizeText, portalSearch } from '../services/portal.js';
import { display } from '../composables/useDisplay.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { apiRequest } from '../services/api.js';
import PortalStory from './PortalStory.vue';
import PublicNotices from './PublicNotices.vue';
import PageNumbers from './PageNumbers.vue';
import UiDialog from './UiDialog.vue';
import UiButton from './UiButton.vue';

const press = articles.map(([date, tag, title, url, image]) => ({
  id: url,
  category: ['Ngập úng', 'Mưa bão', 'Triều cường', 'Đô thị'].includes(tag) ? 'Thiên tai' : 'Thời tiết',
  date,
  tag,
  title,
  url,
  image,
  summary:
    url === articles[0][3]
      ? 'Báo Hải Phòng thông tin về đợt không khí lạnh ảnh hưởng đến thành phố, tình hình rét trên đất liền và gió mạnh trên biển.'
      : '',
}));
const local = shallowRef([]),
  failed = ref(false),
  page = ref(1),
  category = ref('Tất cả');
const dialog = ref(null),
  selected = ref(null),
  detail = ref(null),
  readError = ref('');
const photo = (row) => '/api/bai-viet?image=' + row.id + '&v=' + row.revision;
const feed = computed(() => [...local.value, ...press]);
const keyword = computed(() => normalizeText(portalSearch.value));
const featured = computed(() => local.value.find((item) => item.featured));
const regular = computed(() => feed.value.filter((item) => !item.featured));
const latest = computed(() => regular.value.slice(0, 4));
const filters = computed(() => ['Tất cả', ...new Set(feed.value.map((item) => item.category))]);
const browsing = computed(() => keyword.value || category.value !== 'Tất cả');
const remaining = computed(() => (browsing.value ? feed.value : regular.value.slice(4)));
const filtered = computed(() =>
  remaining.value.filter(
    (item) =>
      (category.value === 'Tất cả' || item.category === category.value) &&
      normalizeText(item.title + ' ' + item.tag + ' ' + item.date).includes(keyword.value)
  )
);
watch(keyword, () => {
  category.value = 'Tất cả';
  page.value = 1;
});
watch(category, () => (page.value = 1));
watch(filtered, (rows) => (page.value = Math.max(1, Math.min(page.value, Math.ceil(rows.length / 4)))));
async function choose(name) {
  category.value = name;
  await nextTick();
  document.getElementById('news-index')?.scrollIntoView({ block: 'start' });
}
let generation = 0;
async function load() {
  if (display.page !== 'public') return;
  const token = ++generation;
  try {
    const { data } = await apiRequest('/api/bai-viet?index=1');
    if (token !== generation) return;
    local.value = data.map((row) => ({
      ...row,
      image: photo(row),
      tag: row.category,
      date: new Date(row.published_at).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
    }));
    failed.value = false;
    if (selected.value) {
      const latest = local.value.find((item) => item.id === selected.value.id);
      if (!latest) dialog.value?.close();
      else if (latest.revision !== selected.value.revision) void read(latest);
    }
  } catch {
    if (token === generation) failed.value = true;
  }
}
watch(() => display.page, load, { immediate: true });
useWindowEvent('articleschanged', load);
useWindowEvent('online', load);
async function read(item) {
  const opening = !selected.value;
  selected.value = item;
  detail.value = null;
  readError.value = '';
  await nextTick();
  if (opening) dialog.value?.showModal();
  try {
    const { data } = await apiRequest('/api/bai-viet?id=' + item.id);
    if (selected.value?.id === item.id && selected.value.revision === item.revision) detail.value = data;
  } catch (e) {
    if (selected.value?.id === item.id)
      readError.value =
        e.status === 404 ? 'Bài viết đã được gỡ.' : 'Chưa tải được bài viết. Vui lòng thử lại.';
  }
}
</script>
<template>
  <div class="portal-content">
    <div id="news-search"></div>
    <div v-if="failed" role="status">
      Chưa tải được tin phường.
      <UiButton data-tone="secondary" type="button" @click="load">Thử lại</UiButton>
    </div>
    <div
      v-show="!browsing"
      tabindex="-1"
      id="top-news"
      class="news-grid news-highlights grid grid-cols-12"
    >
      <section v-if="featured" class="feature col-span-7">
        <h2>Tin nổi bật</h2>
        <PortalStory :item="featured" lead @read="read" />
      </section>
      <section class="latest" :class="featured ? 'col-span-5' : 'latest-only'">
        <h2>Tin mới nhất</h2>
        <PortalStory v-for="item in latest" :item="item" :key="item.id" @read="read" />
      </section>
      <small class="source-note"
        >Tin báo chí lưu trữ từ Báo Hải Phòng ·
        <a href="https://nchmf.gov.vn/" target="_blank" rel="noopener">Xem dự báo hiện tại ↗</a></small
      >
    </div>
    <slot v-if="!keyword" />
    <div class="news-grid grid grid-cols-12">
      <section class="weather-press col-span-8" id="news-index" tabindex="-1">
        <h2>
          <Newspaper :size="18" aria-hidden="true" />{{
            keyword ? 'Kết quả tìm kiếm' : 'Tin theo chuyên mục'
          }}
        </h2>
        <div class="news-filters" role="group" aria-label="Lọc theo chuyên mục">
          <button
            v-for="name in filters"
            type="button"
            :key="name"
            :aria-pressed="category === name"
            :data-tone="category === name ? 'primary' : 'neutral'"
            @click="choose(name)"
          >
            {{ name }}
          </button>
        </div>
        <p v-if="keyword" role="status">{{ filtered.length }} kết quả cho “{{ portalSearch.trim() }}”</p>
        <p v-else-if="!filtered.length">Chưa có bài viết trong chuyên mục này.</p>
        <PortalStory
          v-for="item in filtered.slice((page - 1) * 4, page * 4)"
          :item="item"
          :key="item.id"
          @read="read"
        />
        <PageNumbers
          label="Danh sách tin bài"
          :pages="Math.ceil(filtered.length / 4)"
          :page="page"
          @move="page = $event"
        />
      </section>
      <section class="portal-news col-span-4" id="ward-notices" tabindex="-1">
        <h2><Bell :size="18" aria-hidden="true" />Thông báo của phường</h2>
        <PublicNotices />
        <a
          class="fire-guide"
          href="https://www.bocongan.gov.vn/bai-viet/ha-noi-giua-dem-kip-thoi-cuu-04-nguoi-mac-ket-trong-nha-dan-1778032251"
          target="_blank"
          rel="noopener"
        >
          <Flame :size="20" aria-hidden="true" /><span
            >Phòng cháy, chống cháy nổ tại nhà<small>Khuyến cáo của Bộ Công an ↗</small></span
          >
        </a>
      </section>
    </div>
    <slot v-if="keyword" />
    <UiDialog
      v-if="selected"
      ref="dialog"
      class="news-reader entry-modal"
      aria-labelledby="reader-title"
      @close="selected = null"
    >
      <template #close
        ><UiButton
          class="dialog-close"
          type="button"
          title="Đóng bài viết"
          aria-label="Đóng bài viết"
          data-tone="neutral"
          @click="dialog.close()"
          ><X :size="18" aria-hidden="true" /></UiButton
      ></template>
      <h2 id="reader-title">{{ selected.title }}</h2>
      <small>{{ selected.category }} · {{ selected.date }}</small>
      <template v-if="detail">
        <figure>
          <img :src="photo(detail)" :alt="detail.caption?.split('Ảnh:')[0] || detail.title" />
          <figcaption v-if="detail.caption"><PhotoCredit :caption="detail.caption" /></figcaption>
        </figure>
        <p>{{ detail.body }}</p>
      </template>
      <p v-else role="status">{{ readError || 'Đang tải bài viết…' }}</p>
      <UiButton v-if="readError" data-tone="secondary" @click="read(selected)">Thử lại</UiButton>
    </UiDialog>
  </div>
</template>

<style scoped>
.fire-guide {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--civic-blue);
  font-weight: 600;
  margin-top: 16px;
  padding: 16px 0;
  border-top: 1px solid var(--line);
  line-height: 1.5;
}
.fire-guide svg {
  flex: none;
  color: #855500;
}
.fire-guide small {
  display: block;
  color: var(--muted);
  font-weight: 400;
  font-size: 13px;
}
</style>
