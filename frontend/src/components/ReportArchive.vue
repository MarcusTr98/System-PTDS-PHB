<script setup>
import ReportDocument from './ReportDocument.vue';
import { computed, ref, onMounted } from 'vue';
import { getData, postRescue } from '../services/api.js';
import { summary } from '../services/report-data.js';
import { ask } from '../services/ui.js';
const props = defineProps({
  report: { type: Object, required: true },
  drafts: { type: Map, required: true },
});
const { incident, sites, revision } = props.report;
const series = [...summary(props.report), ...sites.map((s) => [s.name, s.arrivals - s.departures])];
const max = Math.max(1, ...series.map((pair) => pair[1]));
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
  if (!content.value || (await ask('Thay nội dung đang soạn?'))) draft.value = text;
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
    <h3>Tổng hợp theo người</h3>
    <div class="field-chart">
      <template v-for="([label, count], i) in series" :key="i"
        ><span>{{ label }}</span
        ><progress :aria-label="label" :max="max" :value="count"></progress><b>{{ count }}</b></template
      >
    </div>
    <details>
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
    <h3>Kho phiên bản · {{ versions.length }}</h3>
    <div>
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
</template>
