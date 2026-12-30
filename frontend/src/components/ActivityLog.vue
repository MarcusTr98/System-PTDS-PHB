<script setup>
import UiSearchInput from './UiSearchInput.vue';
import UiSkeleton from './UiSkeleton.vue';
const loading = ref(false);
import { ref, shallowRef, onMounted, onUnmounted } from 'vue';
import { getData } from '../services/api.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import UiButton from './UiButton.vue';
const actions = {
  visit: 'Xem trang',
  login: 'Đăng nhập',
  create: 'Thêm mới',
  update: 'Cập nhật',
  delete: 'Xóa',
  import: 'Nhập CSV',
  export: 'Xuất CSV',
  other: 'Nghiệp vụ khác',
};
const subjects = {
  '/api/admin/phone': 'Cán bộ tổ',
  '/api/admin/login': 'Ban chỉ huy',
  '/api/admin/users': 'Tài khoản',
  '/api/admin/password': 'Mật khẩu',
  '/api/admin/pin': 'PIN cán bộ',
  '/api/admin/my-pin': 'PIN cá nhân',
  '/api/tu-cuu-ho': 'Kho vật tư',
  '/api/admin/catalog': 'Danh mục',
  '/api/cong-dan/trang-thai': 'Tình trạng người dân',
  '/api/nguy-co': 'Tin nguy cơ',
  '/api/nhan-tin': 'Tiếp nhận tin',
};
const filters = {
  business: 'Nghiệp vụ và đăng nhập',
  '': 'Tất cả thao tác',
  ...actions,
  login: 'Đăng nhập / đăng xuất',
  error: 'Không thành công',
};
const query = ref(''),
  kind = ref('business'),
  status = ref(''),
  more = ref(false),
  rows = shallowRef([]),
  logs = ref(null);
let seq = 0,
  params;
function label(r) {
  return r.route === '/api/admin/logout'
    ? 'Đăng xuất'
    : r.route === '/api/admin/backup'
      ? 'Sao lưu hệ thống'
      : actions[r.kind];
}
async function load(next = false) {
  const current = ++seq;
  loading.value = true;
  if (!next) {
    rows.value = [];
    params = new URLSearchParams({ q: query.value.trim(), kind: kind.value });
  } else params.set('before', rows.value.at(-1).id);
  more.value = false;
  status.value = 'Đang tải…';
  try {
    const result = await getData('/api/nhat-ky?' + params);
    if (seq !== current) return;
    rows.value = [...rows.value, ...result.data];
    more.value = result.more;
    status.value = rows.value.length ? rows.value.length + ' thao tác' : 'Không tìm thấy thao tác.';
  } catch (e) {
    if (current === seq) status.value = e.message;
  } finally {
    if (current === seq) loading.value = false;
  }
}
function enter() {
  if (document.body.dataset.page !== 'system') return;
  if (logs.value.open) void load();
  else logs.value.open = true;
}
onMounted(enter);
onUnmounted(() => seq++);
useWindowEvent('pagechanged', enter);
useWindowEvent('activitychanged', () => {
  if (logs.value.open && document.body.dataset.page === 'system' && !params?.has('before')) void load();
});
defineExpose({ load });
</script>
<template>
  <details id="activity-log" ref="logs" class="csv-panel" @toggle="logs.open && load()">
    <summary>Nhật ký thao tác</summary>
    <form @submit.prevent="load()">
      <UiSearchInput
        v-model="query"
        maxlength="80"
        placeholder="Tài khoản, mã hoặc thao tác"
        aria-label="Tìm nhật ký"
      /><select v-model="kind" aria-label="Loại thao tác" @change="load()">
        <option v-for="(text, key) in filters" :key="key" :value="key">{{ text }}</option></select
      ><UiButton data-tone="navigate">Tra cứu</UiButton>
    </form>
    <p role="status">{{ status }}</p>
    <UiSkeleton v-if="loading && !rows.length" />
    <div class="audit-head">
      <span
        v-for="heading in ['Thời gian', 'Người thực hiện', 'Thao tác', 'Chi tiết', 'Kết quả']"
        :key="heading"
        >{{ heading }}</span
      >
    </div>
    <div class="audit-list">
      <article v-for="row in rows" :key="row.id" :class="{ failed: row.status >= 400 }">
        <time :datetime="row.at"
          >{{ new Date(row.at).toLocaleTimeString('vi-VN') }} ·
          {{ new Date(row.at).toLocaleDateString('vi-VN') }}</time
        >
        <span class="actor">{{ row.actor }}</span><span class="operation">{{ label(row) }}</span
        ><span class="subject">{{ row.target || subjects[row.route] || '—' }}</span
        ><span class="outcome">{{ row.status >= 400 ? 'Lỗi ' + row.status : 'Thành công' }}</span>
      </article>
    </div>
    <UiButton data-tone="navigate" type="button" :hidden="!more" @click="load(true)">Xem thêm</UiButton>
  </details>
</template>
