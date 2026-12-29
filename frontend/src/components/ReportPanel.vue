<script setup>
import ReportArchive from './ReportArchive.vue';
const drafts = new Map();

import UiSkeleton from './UiSkeleton.vue';
const loading = ref(false);
import { computed, ref, shallowRef, onMounted, onUnmounted } from 'vue';
import { display } from '../composables/useDisplay.js';
import { ask } from '../services/ui.js';
import { summary, sections, caution } from '../services/report-data.js';
import { incidents, report, complete, download } from '../services/reports.js';
import UiButton from './UiButton.vue';
import UiDropdown from './UiDropdown.vue';
import ReportTable from './ReportTable.vue';
const from = ref(''),
  until = ref('');
const inPeriod = computed(() =>
  items.value.filter((item) => {
    const day = new Date(item.starts_at).toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    return (!from.value || day >= from.value) && (!until.value || day <= until.value);
  })
);
function changePeriod() {
  if (!inPeriod.value.some((item) => item.id === selected.value))
    selected.value = inPeriod.value[0]?.id ?? '';
  if (selected.value) void load();
  else {
    generation++;
    data.value = null;
    loading.value = false;
    status.value = 'Không có sự kiện trong khoảng đã chọn.';
  }
}
const items = shallowRef([]),
  selected = ref(''),
  status = ref(''),
  data = shallowRef(null);
const search = ref(''),
  filter = ref('Tất cả'),
  busy = ref(new Set());
const groups = computed(() => sections(data.value).filter((group) => group[2].length));
const citizens = computed(() => {
  const term = search.value.trim().toLowerCase();
  return data.value.citizens
    .map((r) => [
      r.completed_at ? 'Đã hoàn thành' : r.status === 'an_toan' ? 'An toàn' : 'Cần hỗ trợ',
      r.people_count,
      r.area,
      r.landmark,
      r.details,
      r.latitude == null ? '' : r.latitude + ', ' + r.longitude,
      r.id,
    ])
    .filter(
      (row) =>
        (filter.value === 'Tất cả' || row[0] === filter.value) &&
        row.join(' ').toLowerCase().includes(term)
    );
});
let generation = 0;
async function refresh() {
  const current = ++generation;
  loading.value = true;
  try {
    const response = await incidents();
    if (current !== generation) return;
    items.value = response.data;
    if (!inPeriod.value.some((item) => item.id === selected.value))
      selected.value = inPeriod.value[0]?.id ?? '';
    if (!selected.value) {
      data.value = null;
      status.value = 'Chưa có sự kiện để tổng hợp.';
      return;
    }
    await load();
  } catch {
    if (current === generation) status.value = 'Chưa tải được danh sách sự kiện.';
  } finally {
    if (current === generation) loading.value = false;
  }
}
async function load() {
  const current = ++generation;
  loading.value = true;
  data.value = null;
  status.value = 'Đang tổng hợp…';
  try {
    const response = await report(selected.value);
    if (current !== generation) return;
    search.value = '';
    filter.value = 'Tất cả';
    data.value = response.data;
    const { incident, updatedAt } = data.value;
    if (document.body.dataset.page === 'reports') {
      display.mapVisible = incident.status === 'dang_dien_ra';
    }
    status.value = incident.name + ' · Cập nhật ' + new Date(updatedAt).toLocaleString('vi-VN');
  } catch (error) {
    if (current === generation) status.value = error.message || 'Chưa tải được báo cáo.';
  } finally {
    if (current === generation) loading.value = false;
  }
}
async function finish(row) {
  const id = row[6],
    incident = data.value.incident.id;
  if (
    !(await ask('Đã hỗ trợ xong toàn bộ ' + row[1] + ' người trong tin này?')) ||
    incident !== selected.value
  )
    return;
  busy.value.add(id);
  try {
    await complete(id, incident);
    if (incident === selected.value) await load();
  } catch (error) {
    status.value = error.message;
  } finally {
    busy.value.delete(id);
  }
}
function publish() {
  location.hash = 'page/workspaces';
  window.addEventListener(
    'pagechanged',
    () =>
      requestAnimationFrame(() => {
        document.getElementById('notice-title').focus();
        document.getElementById('public-notice-form').scrollIntoView({ block: 'center' });
      }),
    { once: true }
  );
}
function enter() {
  if (document.body.dataset.page === 'reports') void refresh();
}
onMounted(() => {
  window.addEventListener('pagechanged', enter);
  window.addEventListener('reportschanged', enter);
  enter();
});
onUnmounted(() => {
  generation++;
  window.removeEventListener('pagechanged', enter);
  window.removeEventListener('reportschanged', enter);
});
</script>
<template>
  <section>
    <details>
      <summary>Lọc theo ngày bắt đầu sự kiện</summary>
      <label>Từ ngày<input v-model="from" type="date" @change="changePeriod" /></label
      ><label>Đến ngày<input v-model="until" type="date" @change="changePeriod" /></label>
    </details>
    <label class="search-label"
      >Sự kiện
      <select id="report-incident" v-model="selected" @change="load">
        <option v-for="item in inPeriod" :key="item.id" :value="item.id">
          {{ item.mode === 'dien_tap' ? 'Diễn tập · ' : '' }}{{ item.name }} ·
          {{ new Date(item.starts_at).toLocaleString('vi-VN') }} ·
          {{ item.status === 'dang_dien_ra' ? 'Đang mở' : 'Đã kết thúc' }}
        </option>
      </select></label
    >
    <p id="report-status" role="status" class="muted">{{ status }}</p>
    <UiSkeleton v-if="loading && !data" />
    <div class="map-tool-actions">
      <UiButton id="refresh-report" type="button" @click="refresh">Cập nhật báo cáo</UiButton>
      <UiButton
        id="export-report"
        type="button"
        class="secondary"
        :disabled="!data"
        @click="download(data).catch((error) => (status = error.message))"
        >Xuất báo cáo CSV</UiButton
      >
    </div>
    <div id="report-content">
      <template v-if="data">
        <ReportArchive :key="data.incident.id" :report="data" :drafts="drafts" />
        <h3>Đối soát theo sự kiện</h3>
        <p class="report-note">{{ caution }}</p>
        <UiDropdown v-for="[title, headers, rows] in groups" :key="title" open>
          <summary>{{ title }} · {{ rows.length }}</summary>
          <div class="report-scroll"><ReportTable :headers="headers" :rows="rows" /></div
        ></UiDropdown>

        <h3>Tình hình theo tin người dân gửi</h3>
        <UiButton @click="publish">Soạn thông báo cho người dân</UiButton>
        <ReportTable :headers="['Theo tin khai báo', 'Số người']" :rows="summary(data)" />
        <input
          v-model="search"
          type="search"
          aria-label="Tìm mã tin, tổ, mốc vị trí, nội dung"
          placeholder="Tìm mã tin, tổ, mốc vị trí, nội dung"
        />
        <select v-model="filter" aria-label="Lọc tình trạng">
          <option v-for="label in ['Tất cả', 'An toàn', 'Cần hỗ trợ', 'Đã hoàn thành']" :key="label">
            {{ label }}
          </option>
        </select>
        <div class="overflow-x-auto">
          <ReportTable
            v-if="citizens.length"
            :headers="['Trạng thái', 'Người', 'Tổ', 'Mốc', 'Thông tin', 'Tọa độ', 'Mã tin', 'Cập nhật']"
            :rows="citizens"
          >
            <template #action="{ row }"
              ><UiButton
                v-if="row[0] === 'Cần hỗ trợ' && data.incident.status === 'dang_dien_ra'"
                :disabled="busy.has(row[6])"
                @click="finish(row)"
                >Hoàn thành</UiButton
              ></template
            > </ReportTable
          ><template v-else>Không có tin phù hợp.</template>
        </div>
      </template>
    </div>
  </section>
</template>
