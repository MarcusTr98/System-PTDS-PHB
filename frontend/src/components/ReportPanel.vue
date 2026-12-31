<script setup>
import TicketHistory from './TicketHistory.vue';
import UiDatePicker from '../components/UiDatePicker.vue';
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import PagedGrid from './PagedGrid.vue';
import EventSnapshot from './EventSnapshot.vue';
import UiSearchInput from '../components/UiSearchInput.vue';
import ReportArchive from './ReportArchive.vue';
const drafts = new Map();
const tab = ref('summary');
const tabs = [
  ['summary', 'Tổng quan'],
  ['write', 'Lập báo cáo'],
  ['review', 'Đối soát'],
  ['archive', 'Kho báo cáo'],
];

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
const areaFilter = ref('');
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
      r.latitude == null ? '' : Number(r.latitude).toFixed(5) + ', ' + Number(r.longitude).toFixed(5),
      r.id,
    ])
    .filter(
      (row) =>
        (!areaFilter.value || (row[2] || 'Chưa rõ tổ') === areaFilter.value) &&
        (filter.value === 'Tất cả' || row[0] === filter.value) &&
        normalize(row.join(' ')).includes(term)
    )
    .sort((a, b) => Number(a[0] === 'Đã hoàn thành') - Number(b[0] === 'Đã hoàn thành'));
});
let generation = 0,
  lastIncident = '';
const matchingEvents = computed(() =>
  inPeriod.value.filter((item) => normalize(item.name).includes(normalize(eventQuery.value.trim())))
);
async function refresh(requested) {
  const current = ++generation;
  loading.value = true;
  try {
    const response = await incidents();
    if (current !== generation) return;
    items.value = response.data;
    if (typeof requested === 'string' && requested && !items.value.some((r) => r.id === requested)) {
      data.value = null;
      status.value = 'Không tìm thấy sự kiện của lệnh này.';
      return;
    }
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
      areaFilter.value = '';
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
  if (document.body.dataset.page !== 'reports') return;
  const id = sessionStorage.getItem('report-event');
  if (id) {
    sessionStorage.removeItem('report-event');
    from.value = until.value = eventQuery.value = '';
    selected.value = id;
    tab.value = 'summary';
  }
  void refresh(id);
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
  <section class="report-workspace">
    <div class="report-frame">
      <h2>Chọn sự kiện và thời gian</h2>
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
        <UiDatePicker label="Từ ngày" v-model="from" @change="changePeriod" /><UiDatePicker
          label="Đến ngày"
          v-model="until"
          @change="changePeriod"
        />
      </details>
      <div class="event-tools">
        <div v-if="items.length > 1">
          <UiSearchInput v-model="eventQuery" aria-label="Tìm sự kiện" placeholder="Tìm tên sự kiện" />
          <p role="status" v-if="eventQuery">{{ matchingEvents.length }} sự kiện phù hợp</p>
        </div>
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
    </div>
    <nav v-if="mobile && data" class="report-switch" aria-label="Mục báo cáo">
      <UiButton
        v-for="[key, label] in tabs"
        :key="key"
        type="button"
        :aria-pressed="tab === key"
        :data-tone="tab === key ? 'primary' : 'secondary'"
        @click="tab = key"
        >{{ label }}</UiButton
      >
    </nav>
    <div id="report-content" :data-report-tab="mobile ? tab : undefined">
      <template v-if="data">
        <EventSnapshot :report="data" /><ReportArchive
          :key="data.incident.id"
          :report="data"
          :drafts="drafts"
          @edit-notes="tab = 'write'"
        />
        <div class="review-content">
          <div class="report-frame">
            <h3>Đối soát theo sự kiện</h3>
            <p class="report-note">{{ caution }}</p>
            <UiDropdown v-for="[title, headers, rows] in groups" :key="title" open>
              <summary>{{ title }} · {{ rows.length }}</summary>
              <div class="report-scroll"><ReportTable :headers="headers" :rows="rows" /></div
            ></UiDropdown>
          </div>
          <div class="report-frame">
            <h3>Tình hình theo tin người dân gửi</h3>

            <ReportTable :headers="['Theo tin khai báo', 'Số người']" :rows="summary(data)" />
            <div class="citizen-filters">
              <UiSearchInput
                v-model="search"
                aria-label="Tìm mã tin, tổ, mốc vị trí, nội dung"
                placeholder="Tìm mã tin, tổ, mốc vị trí, nội dung"
              />
              <select aria-label="Lọc theo tổ" v-model="areaFilter">
                <option value="">Tất cả tổ</option>
                <option
                  v-for="area in [...new Set(data.citizens.map((r) => r.area || 'Chưa rõ tổ'))].sort(
                    (a, b) => a.localeCompare(b, 'vi')
                  )"
                  :key="area"
                >
                  {{ area }}
                </option></select
              ><select v-model="filter" aria-label="Lọc tình trạng">
                <option
                  v-for="label in ['Tất cả', 'An toàn', 'Cần hỗ trợ', 'Đã hoàn thành']"
                  :key="label"
                >
                  {{ label }}
                </option>
              </select>
            </div>
            <p role="status">{{ citizens.length }} tin phù hợp</p>
            <PagedGrid
              v-if="citizens.length"
              :items="citizens"
              class="citizen-grid"
              :size="4"
              :key="JSON.stringify([filter, search, areaFilter])"
              label="Tin người dân"
              v-slot="{ rows }"
            >
              <article class="citizen-report" v-for="row in rows" :key="row[6]">
                <div>
                  <strong :class="{ 'needs-help': row[0] === 'Cần hỗ trợ' }">{{ row[0] }}</strong> ·
                  <strong class="data-value">{{ row[1] }} người</strong>
                  <p>
                    {{ row[2] || 'Chưa rõ tổ' }}{{ row[3] && row[3] !== row[2] ? ' · ' + row[3] : '' }}
                  </p>
                  <p v-if="row[4]">{{ row[4] }}</p>
                  <details>
                    <summary>Mã tin và tọa độ</summary>
                    <p>{{ row[6] }}</p>
                    <TicketHistory :id="row[6]" />
                    <p>{{ row[5] || 'Chưa có tọa độ' }}</p>
                  </details>
                </div>
                <UiButton
                  type="button"
                  data-tone="navigate"
                  v-if="row[0] === 'Cần hỗ trợ' && data.incident.status === 'dang_dien_ra'"
                  @click="openTicket(row[6])"
                  >Xem tin</UiButton
                >
              </article></PagedGrid
            >
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
