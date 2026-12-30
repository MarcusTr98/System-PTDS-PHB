<script setup>
import EventSnapshot from './EventSnapshot.vue';
import UiSearchInput from '../components/UiSearchInput.vue';
import ReportArchive from './ReportArchive.vue';
const drafts = new Map();

import UiSkeleton from './UiSkeleton.vue';
const loading = ref(false);
import { computed, ref, shallowRef, onMounted, onUnmounted } from 'vue';
import { openTicket } from '../composables/useTriage.js';
import { summary, sections, caution } from '../services/report-data.js';
import { incidents, report, download } from '../services/reports.js';
import UiButton from './UiButton.vue';
import UiDropdown from './UiDropdown.vue';
import ReportTable from './ReportTable.vue';
const from = ref(''),
  until = ref('');
const eventQuery = ref('');
const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
function period(days) {
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
  until.value = days ? today : '';
  from.value = days
    ? new Date(Date.parse(today) - (days - 1) * 86400000).toISOString().slice(0, 10)
    : '';
  changePeriod();
}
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
  filter = ref('Tất cả');
const groups = computed(() => sections(data.value).filter((group) => group[2].length));
const citizens = computed(() => {
  const term = normalize(search.value.trim());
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
        (filter.value === 'Tất cả' || row[0] === filter.value) && normalize(row.join(' ')).includes(term)
    );
});
let generation = 0,
  lastIncident = '';
const matchingEvents = computed(() =>
  inPeriod.value.filter((item) => normalize(item.name).includes(normalize(eventQuery.value.trim())))
);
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
    if (lastIncident !== selected.value) {
      search.value = '';
      filter.value = 'Tất cả';
    }
    lastIncident = selected.value;
    data.value = response.data;
    const { incident, updatedAt } = data.value;
    status.value = incident.name + ' · Cập nhật ' + new Date(updatedAt).toLocaleString('vi-VN');
  } catch (error) {
    if (current === generation) status.value = error.message || 'Chưa tải được báo cáo.';
  } finally {
    if (current === generation) loading.value = false;
  }
}
function onReportChange() {
  if (document.body.dataset.page !== 'reports') return;
  if (data.value) status.value = 'Có dữ liệu mới. Chọn Cập nhật báo cáo để tải lại sau khi xem xong.';
  else if (!loading.value) void refresh();
}
function enter() {
  if (document.body.dataset.page === 'reports') void refresh();
}
onMounted(() => {
  window.addEventListener('pagechanged', enter);
  window.addEventListener('reportschanged', onReportChange);
  enter();
});
onUnmounted(() => {
  generation++;
  window.removeEventListener('pagechanged', enter);
  window.removeEventListener('reportschanged', onReportChange);
});
</script>
<template>
  <section>
    <details>
      <summary>Lọc theo ngày bắt đầu sự kiện</summary>
      <div class="map-tool-actions">
        <UiButton
          type="button"
          data-tone="secondary"
          v-for="[days, title] in [
            [1, 'Hôm nay'],
            [7, '7 ngày'],
            [30, '30 ngày'],
            [0, 'Bỏ lọc ngày'],
          ]"
          :key="days"
          @click="period(days)"
          >{{ title }}</UiButton
        >
      </div>
      <label>Từ ngày<input v-model="from" type="date" @change="changePeriod" /></label
      ><label>Đến ngày<input v-model="until" type="date" @change="changePeriod" /></label>
    </details>
    <UiSearchInput
      v-if="items.length > 1"
      v-model="eventQuery"
      aria-label="Tìm sự kiện"
      placeholder="Tìm tên sự kiện"
    />
    <p role="status" v-if="eventQuery">{{ matchingEvents.length }} sự kiện phù hợp</p>
    <div class="event-tools">
      <label class="search-label"
        >Sự kiện
        <select id="report-incident" v-model="selected" @change="load">
          <option
            v-if="selected && !matchingEvents.some((e) => e.id === selected)"
            :value="selected"
            disabled
          >
            Đang xem · {{ inPeriod.find((e) => e.id === selected)?.name }}
          </option>
          <option v-for="item in matchingEvents" :key="item.id" :value="item.id">
            {{ item.mode === 'dien_tap' ? 'Diễn tập · ' : '' }}{{ item.name }} ·
            {{ new Date(item.starts_at).toLocaleString('vi-VN') }} ·
            {{ item.status === 'dang_dien_ra' ? 'Đang mở' : 'Đã kết thúc' }}
          </option>
        </select></label
      >
      <div class="map-tool-actions">
        <UiButton data-tone="secondary" id="refresh-report" type="button" @click="refresh"
          >Cập nhật báo cáo</UiButton
        >
        <UiButton
          data-tone="export"
          id="export-report"
          type="button"
          class="secondary"
          :disabled="!data"
          @click="download(data).catch((error) => (status = error.message))"
          >Dữ liệu gốc CSV</UiButton
        >
      </div>
    </div>
    <p id="report-status" role="status" class="muted">{{ status }}</p>
    <UiSkeleton v-if="loading && !data" />
    <div id="report-content">
      <template v-if="data">
        <EventSnapshot :report="data" /><ReportArchive
          :key="data.incident.id"
          :report="data"
          :drafts="drafts"
        />
        <h3>Đối soát theo sự kiện</h3>
        <p class="report-note">{{ caution }}</p>
        <UiDropdown v-for="[title, headers, rows] in groups" :key="title" open>
          <summary>{{ title }} · {{ rows.length }}</summary>
          <div class="report-scroll"><ReportTable :headers="headers" :rows="rows" /></div
        ></UiDropdown>

        <h3>Tình hình theo tin người dân gửi</h3>

        <ReportTable :headers="['Theo tin khai báo', 'Số người']" :rows="summary(data)" />
        <UiSearchInput
          v-model="search"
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
                data-tone="navigate"
                v-if="row[0] === 'Cần hỗ trợ' && data.incident.status === 'dang_dien_ra'"
                @click="openTicket(row[6])"
                >Xem tin</UiButton
              ></template
            > </ReportTable
          ><template v-else>Không có tin phù hợp.</template>
        </div>
      </template>
    </div>
  </section>
</template>
