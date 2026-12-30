<script setup>
import ReportDocument from './ReportDocument.vue';
import { computed, ref, onMounted, nextTick } from 'vue';
import { getData, postRescue } from '../services/api.js';
import { summary } from '../services/report-data.js';
import { ask } from '../services/ui.js';
const emit = defineEmits(['editNotes']);
const props = defineProps({
  report: { type: Object, required: true },
  drafts: { type: Map, required: true },
});
const { incident, sites, revision } = props.report;
const charts = [
  ['Tình trạng theo tin khai báo', summary(props.report).slice(0, 4)],
  [
    'Đang trú ẩn theo điểm',
    sites.map((s) => [s.name, s.arrivals - s.departures]).sort((a, b) => b[1] - a[1]),
  ],
].map(([title, rows]) => ({ title, rows, max: Math.max(1, ...rows.map((r) => r[1])) }));
const versions = ref([]),
  busy = ref(true),
  message = ref(''),
  input = ref(null);
const content = ref(props.drafts.get(incident.id) || '');
const draft = computed({
  get: () => content.value,
  set: (v) => {
    content.value = v;
    props.drafts.set(incident.id, v);
  },
});
onMounted(async () => {
  try {
    versions.value = (await getData('/api/kho?id=' + incident.id)).data;
  } catch (e) {
    message.value = e.message;
  } finally {
    busy.value = false;
  }
});
async function save() {
  if (busy.value || !input.value.reportValidity()) return;
  busy.value = true;
  const submitted = content.value;
  try {
    versions.value = (
      await postRescue('/api/kho', { incident: incident.id, content: submitted, revision })
    ).data;
    if (props.drafts.get(incident.id) === submitted) props.drafts.delete(incident.id);
    message.value = 'Đã lưu vào kho.';
  } catch (e) {
    message.value = e.message;
  } finally {
    busy.value = false;
  }
}
async function restore(text) {
  if (content.value && !(await ask('Thay nội dung đang soạn?'))) return;
  draft.value = text;
  emit('editNotes');
  await nextTick();
  if (input.value) input.value.closest('details').open = true;
  input.value?.focus();
}
function total(rows, key) {
  return rows?.reduce((n, r) => n + r[key], 0) ?? '—';
}
</script>
<template>
  <div id="report-archive">
    <ReportDocument
      v-if="report.districts?.length"
      :report="report"
      :drafts="drafts"
      @saved="versions = $event"
    />
    <div class="report-frame people-summary">
      <h3 class="summary-heading">Tổng hợp theo người</h3>
      <div class="report-charts">
        <div class="chart-block" v-for="chart in charts" :key="chart.title">
          <h4>{{ chart.title }}</h4>
          <div class="field-chart">
            <template v-for="([label, n], i) in chart.rows" :key="i"
              ><span>{{ label }}</span
              ><progress
                :aria-label="label"
                :max="chart.max"
                :value="n"
                :class="{ 'pending-bar': label === 'Còn cần hỗ trợ' }"
              ></progress
              ><b>{{ n }}</b></template
            >
          </div>
          <p v-if="!chart.rows.length">Chưa có điểm sơ tán.</p>
        </div>
      </div>
    </div>
    <details class="event-notes">
      <summary>Ghi chú sự kiện · {{ incident.name }}</summary>
      <label for="report-body">Nội dung báo cáo *</label>
      <textarea
        ref="input"
        id="report-body"
        aria-describedby="report-length"
        v-model="draft"
        required
        maxlength="10000"
        rows="5"
        placeholder="Nhận xét, diễn biến và kiến nghị"
        aria-label="Nội dung báo cáo"
      ></textarea
      ><small class="field-count" id="report-length">{{ draft.length }} / 10000 ký tự</small>
      <button data-tone="primary" class="secondary" :disabled="busy" @click="save">
        Lưu phiên bản báo cáo
      </button>
      <p role="status">{{ message }}</p>
    </details>
    <div class="report-frame report-history">
      <h3 class="archive-heading">Kho phiên bản · {{ versions.length }}</h3>
      <p v-if="!versions.length">
        {{ busy ? 'Đang tải kho…' : 'Chưa có phiên bản đã lưu.' }}
      </p>
      <div class="saved-reports">
        <details v-for="version in versions" :key="version.id || version.created_at">
          <summary>
            {{ version.snapshot.incident.name }} ·
            {{ new Date(version.created_at).toLocaleString('vi-VN') }} · {{ version.author }}
          </summary>
          <ReportDocument
            v-if="version.snapshot.form"
            :report="version.snapshot"
            :saved="version.content"
          />
          <p>{{ version.content }}</p>
          <template v-if="!version.snapshot.form">
            <p>
              An toàn {{ version.snapshot.totals.an_toan }} · Còn cần hỗ trợ
              {{ version.snapshot.totals.can_ho_tro }} · Đã hỗ trợ {{ version.snapshot.totals.done }}
            </p>
            <p>
              {{
                version.snapshot.sites
                  .map((s) => s.name + ' ' + (s.arrivals - s.departures) + ' người')
                  .join(' · ')
              }}
            </p>
            <p>
              Tin người dân · {{ total(version.snapshot.areas, 'tickets') }} · Thiếu tọa độ
              {{ total(version.snapshot.areas, 'noLocation') }}
            </p>
            <p>Tin ghi hộ {{ total(version.snapshot.reports, 'count') }}</p>
            <button data-tone="edit" class="secondary" @click="restore(version.content)">
              Soạn từ bản này
            </button></template
          >
        </details>
      </div>
    </div>
  </div>
</template>
