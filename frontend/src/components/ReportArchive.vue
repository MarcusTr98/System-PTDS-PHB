<script setup>
import { PencilLine } from 'lucide-vue-next';
import PagedGrid from './PagedGrid.vue';
const composer = ref(null);
const types = { quick: 'Báo cáo nhanh', update: 'Cập nhật tình hình', final: 'Tổng hợp sau khắc phục' };
async function reuse(version) {
  if (
    !(await ask(
      'Thay bản nháp bằng nội dung đã lưu? Số liệu nhiệm vụ sẽ lấy theo sự kiện hiện tại. Kiểm tra lại các đoạn đã sửa, thiệt hại và phụ lục trước khi chốt.'
    ))
  )
    return;
  emit('editNotes');
  await nextTick();
  composer.value.loadCopy(version);
}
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
      ref="composer"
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
      <h3 class="archive-heading">Kho báo cáo ({{ versions.length }})</h3>
      <p v-if="!versions.length">
        {{ busy ? 'Đang tải kho…' : message || 'Chưa có phiên bản đã lưu.' }}
      </p>
      <PagedGrid
        v-else
        class="saved-reports"
        :items="versions"
        :size="6"
        label="Kho báo cáo"
        v-slot="{ rows }"
      >
        <article v-for="version in rows" :key="version.id" class="version-row">
          <div class="version-info">
            <strong>{{
              version.snapshot.form
                ? types[version.snapshot.form.stage] || 'Báo cáo tổng hợp'
                : 'Ghi chú sự kiện'
            }}</strong>
            <span>{{ version.snapshot.incident.name }}</span>
            <small
              >{{
                new Date(version.created_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
              }}
              · {{ version.snapshot.form?.author || version.author
              }}<template v-if="version.snapshot.form">
                · {{ version.snapshot.form.ids.length }} tổ</template
              ></small
            >
          </div>
          <div class="version-actions" v-if="version.snapshot.form">
            <ReportDocument :report="version.snapshot" :saved="version.content" />
            <button
              v-if="report.districts?.length"
              type="button"
              data-tone="edit"
              @click="reuse(version)"
            >
              <PencilLine :size="18" aria-hidden="true" />Soạn từ bản này
            </button>
          </div>
          <details class="version-details">
            <summary>Xem nội dung lưu</summary>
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
        </article>
      </PagedGrid>
    </div>
  </div>
</template>

<style>
#report-archive .saved-reports .grid-items {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0;
}
#report-archive .version-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 16px;
  padding: 16px 0;
  border: 0;
  border-bottom: 1px solid #d4e5ee;
  border-radius: 0;
  box-shadow: none;
}
.version-info {
  display: grid;
  gap: 4px;
  flex: 1 1 300px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.version-info strong {
  font-size: 17px;
  color: var(--data-color);
}
.version-info small {
  color: var(--muted);
  font-size: 14px;
}
.version-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
#report-archive .version-details {
  flex-basis: 100%;
  padding: 0;
  margin: 0;
  border: 0;
}
.version-details summary {
  display: list-item;
  min-height: 44px;
  line-height: 44px;
  font-size: 14px;
}
.version-details p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
