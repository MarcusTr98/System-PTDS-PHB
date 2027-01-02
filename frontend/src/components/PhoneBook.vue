<script setup>
import { ref, computed, watch } from 'vue';
import { X, RefreshCw, Phone } from 'lucide-vue-next';
import { display } from '../composables/useDisplay.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import {
  facility,
  person,
  priorities,
  filterContacts,
  rankContacts,
  phoneNumber,
} from '../services/phoneBook.js';
import { getData } from '../services/api.js';
import { focusPoint } from '../services/fieldTools.js';
import UiDialog from './UiDialog.vue';
import UiButton from './UiButton.vue';
import UiSearchInput from './UiSearchInput.vue';
import PagedGrid from './PagedGrid.vue';
import ContactActions from './ContactActions.vue';
const dialog = ref(),
  ticket = ref(null),
  query = ref(''),
  group = ref(''),
  rows = ref([]),
  error = ref(''),
  loading = ref(false);
const suggestion = ref('');
const context = computed(() =>
  ticket.value ? { ...ticket.value, suggestionKind: suggestion.value } : null
);
const priority = computed(() => priorities(context.value));
const lines = computed(() => {
  const first = priority.value[0];
  const rescue = ['115', 'Cấp cứu'],
    fire = ['114', 'PCCC'],
    general = ['112', 'Sự cố'];
  return first === 'Y tế'
    ? [rescue, fire, general]
    : first === 'PCCC và CNCH'
      ? [fire, rescue, general]
      : [general, rescue, fire];
});
const groups = computed(() => [...new Set(rows.value.map((r) => r.category))]);
const ranked = computed(() => rankContacts(rows.value, context.value));
const matches = computed(() => filterContacts(ranked.value, query.value, group.value));
let version = 0;
function clear() {
  version++;
  suggestion.value = '';
  rows.value = [];
  ticket.value = null;
  query.value = '';
  group.value = '';
  error.value = '';
}
watch(
  () => [display.group, display.page],
  () => {
    dialog.value?.close();
    clear();
  }
);
async function load() {
  const id = ++version;
  error.value = '';
  loading.value = true;
  const results = await Promise.allSettled([
    getData(display.group === 'public' ? '/api/public-partners' : '/api/partners'),
    ...(display.command ? [getData('/api/phone-book')] : []),
  ]);
  if (id !== version) return;
  const contacts = [];
  for (const [index, res] of results.entries()) {
    if (res.status === 'fulfilled') contacts.push(...res.value.rows.map(index ? person : facility));
    else error.value = 'Chưa tải đủ danh bạ. Kiểm tra kết nối rồi thử lại.';
  }
  if (phoneNumber(display.dutyPhone))
    contacts.unshift({
      id: 'duty',
      name: 'Trực ban phường',
      category: 'Trực ban',
      phone: phoneNumber(display.dutyPhone),
    });
  rows.value = contacts.filter((r) => r.phone);
  loading.value = false;
}
useWindowEvent('open-phone-book', ({ detail }) => {
  clear();
  ticket.value = display.command ? detail : null;
  dialog.value.showModal();
  load();
});
function locate(r) {
  dialog.value.close();
  location.hash = 'page/map';
  focusPoint(r.point, (r.areaId ? r.address : r.name) + (r.approximate ? ' · Vị trí gần đúng' : ''));
}
</script>
<template>
  <Teleport to="body"
    ><UiDialog
      ref="dialog"
      class="call-book"
      aria-labelledby="call-heading"
      @keydown.esc.prevent.stop="dialog.close()"
      @close="clear"
    >
      <template #close
        ><UiButton
          class="dialog-close"
          type="button"
          data-tone="neutral"
          title="Đóng"
          aria-label="Đóng danh bạ"
          @click="dialog.close()"
          ><X :size="18" aria-hidden="true" /></UiButton
      ></template>
      <h2 id="call-heading">{{ ticket ? 'Gợi ý liên hệ' : 'Danh bạ' }}</h2>
      <template v-if="ticket">
        <p>
          Tin <strong class="data-value">{{ ticket.id.slice(0, 8) }}</strong> ·
          {{ ticket.verification?.kind || ticket.case_kind || 'Chưa rõ' }}
          {{ ticket.area ? ' · TDP ' + ticket.area : '' }}
        </p>
        <label
          >Gợi ý theo sự cố
          <select
            v-model="suggestion"
            @change="
              group = '';
              query = '';
            "
          >
            <option value="">Theo tin tiếp nhận</option>
            <option>Cháy nổ</option>
            <option>Ngập lụt</option>
            <option>Có người bị thương</option>
            <option>Cây đổ</option>
          </select></label
        >
        <p v-if="priority.length">Ưu tiên {{ priority.join(' · ') }}</p>
        <p v-if="ticket.point_role === 'scene'">
          Khoảng cách đường thẳng từ hiện trường. Cần xác nhận khả năng hỗ trợ.
        </p>
        <p v-else>Chưa có tọa độ hiện trường để xếp theo khoảng cách.</p>
        <div class="urgent-lines">
          <a v-for="[n, label] in lines" :key="n" :href="'tel:' + n" data-tone="danger"
            ><Phone :size="18" aria-hidden="true" /> {{ n }} · {{ label }}</a
          >
        </div>
        <small>Chỉ gọi khi có tình huống khẩn cấp thật.</small>
      </template>
      <div class="call-search">
        <UiSearchInput
          autofocus
          aria-label="Tìm liên hệ"
          v-model="query"
          placeholder="Tên, địa chỉ, tổ hoặc số điện thoại"
        />
        <select v-model="group" aria-label="Lọc nhóm liên hệ">
          <option value="">Tất cả nhóm</option>
          <option v-for="g in groups" :key="g">{{ g }}</option>
        </select>
      </div>
      <p v-if="error" role="alert">
        {{ error }}
        <UiButton data-tone="secondary" type="button" @click="load"
          ><RefreshCw :size="18" aria-hidden="true" />Thử lại</UiButton
        >
      </p>
      <p role="status">
        {{
          loading
            ? 'Đang tải danh bạ…'
            : matches.length
              ? matches.length + ' liên hệ'
              : 'Không có liên hệ phù hợp.'
        }}
      </p>
      <PagedGrid
        :key="JSON.stringify([group, query, suggestion])"
        :items="matches"
        :size="6"
        label="Phân trang liên hệ"
        v-slot="{ rows: page }"
      >
        <article v-for="r in page" :key="r.id">
          <div class="contact-info">
            <small
              >{{ r.category }}{{ r.local ? ' · Phụ trách tổ của tin' : ''
              }}{{ r.paused ? ' · Tạm ngừng' : '' }}</small
            >
            <h3>
              <strong class="data-value">{{ r.name }}</strong>
            </h3>
            <div>{{ r.address }}</div>
            <small v-if="r.approximate">Vị trí gần đúng. Gọi xác nhận trước khi đến.</small>
            <small v-if="r.km != null"
              >Cách hiện trường khoảng
              {{ r.km.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) }} km</small
            >
          </div>
          <ContactActions :row="r" locate @locate="locate(r)" />
        </article>
      </PagedGrid> </UiDialog
  ></Teleport>
</template>
<style scoped>
.call-book {
  margin: auto;
  width: min(94vw, 920px);
  max-height: 92dvh;
  overflow: auto;
  box-sizing: border-box;
  padding: 16px;
  line-height: 1.5;
  color: var(--ink);
}
.call-book h2 {
  margin: 4px 48px 16px 0;
  font-size: 20px;
}
dialog.call-book article h3,
dialog.call-book article h3 strong.data-value {
  margin: 2px 0;
  font: 700 16px/1.4 system-ui;
  letter-spacing: normal;
  color: var(--ink);
}
.contact-info {
  min-width: 0;
  font: 400 14px/1.5 system-ui;
  color: var(--muted);
}
.contact-info small {
  display: block;
  font-size: 13px;
  color: var(--data-color);
  font-weight: 600;
}
.call-book p[role='status'] {
  margin: 12px 0 8px;
  font-size: 14px;
}
.call-book :deep(.grid-items) {
  gap: 0;
  grid-template-columns: minmax(0, 1fr);
  display: grid;
}
.call-book article :deep(.dial-actions) {
  margin: 0;
  justify-content: flex-end;
  max-width: 340px;
}
.call-book article:last-child {
  border-bottom: 1px solid var(--line);
}
.call-book article {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 12px 0;
  border: 0;
  border-top: 1px solid var(--line);
  border-radius: 0;
  min-width: 0;
  overflow-wrap: anywhere;
}
.call-search {
  display: grid;
  gap: 12px;
}
.call-search {
  margin-top: 12px;
  grid-template-columns: 2fr 1fr;
}
.call-book select {
  min-width: 0;
  min-height: 44px;
  font-size: 16px;
}
.urgent-lines {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.urgent-lines a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding: 0 10px;
  background: var(--danger);
  color: white;
  gap: 6px;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
}
@media (max-width: 768px) {
  .call-book article :deep(.dial-actions) {
    justify-content: flex-start;
    max-width: 100%;
  }
  .call-search,
  .call-book article,
  .call-book :deep(.grid-items) {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
