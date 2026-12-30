<script setup>
import PagedGrid from './PagedGrid.vue';
import { ref, computed } from 'vue';
import { prepare, headers } from '../services/contest-report.js';
import { display } from '../composables/useDisplay.js';
import { postRescue } from '../services/api.js';
import ReportTable from './ReportTable.vue';
const props = defineProps({
  report: { type: Object, required: true },
  saved: { type: String, default: null },
  drafts: { type: Map, default: null },
});
const emit = defineEmits(['saved']);
const data = props.report,
  key = 'form:' + data.incident.id;
const draft = props.drafts?.get(key) ?? {
  ids: data.districts.map((d) => d.id),
  author: display.staff?.name ?? '',
  changes: {},
  notes: '',
};
const state = ref(props.saved === null ? draft : { ...data.form, notes: props.saved });
if (props.drafts) props.drafts.set(key, state.value);
const selected = computed(() => state.value.ids.filter((id) => data.districts.some((d) => d.id === id)));
const form = computed(() => ({
  ids: selected.value,
  changes: Object.fromEntries(
    Object.entries(state.value.changes).filter(([id]) => selected.value.includes(id))
  ),
  author: state.value.author.trim(),
}));
const doc = computed(() => prepare(data, form.value, state.value.notes.trim() || 'Chưa có nhận xét'));
const stages = computed(() => {
  const counts = [0, 0, 0, 0];
  for (const g of doc.value.groups) {
    const tasks = g.tasks;
    counts[
      !tasks.length
        ? 3
        : tasks.every((t) => t.reported_at)
          ? 0
          : tasks.some((t) => t.acknowledged_at || t.reported_at)
            ? 1
            : 2
    ]++;
  }
  return ['Đã báo cáo đủ', 'Đang thực hiện', 'Chưa tiếp nhận', 'Chưa giao'].map((label, i) => ({
    label,
    n: counts[i],
  }));
});
const open = ref(false),
  busy = ref(false),
  message = ref('');
function adjust(group, field, value) {
  const changes = state.value.changes;
  changes[group.id] ??= { ...group.original };
  changes[group.id][field] = value;
}
async function save() {
  busy.value = true;
  message.value = '';
  try {
    const response = await postRescue('/api/kho', {
      incident: data.incident.id,
      revision: data.revision,
      content: state.value.notes.trim() || 'Chưa có nhận xét',
      form: form.value,
    });
    emit('saved', response.data);
    message.value = 'Đã chốt và lưu phiên bản vào kho.';
  } catch (e) {
    message.value = e.message;
  } finally {
    busy.value = false;
  }
}
async function download(format) {
  const { word, excel } = await import('../services/office.js');
  const blob = new Blob([format === 'docx' ? word(doc.value) : excel(doc.value)]);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download =
    'PTDS-' + data.incident.id.slice(0, 8) + '-' + selected.value.length + '-TDP.' + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
function print() {
  window.print();
}
</script>
<template>
  <form
    v-if="saved === null"
    class="report-compose"
    @submit.prevent="
      message = '';
      open = true;
    "
  >
    <h3>Lập báo cáo · {{ selected.length }} tổ</h3>
    <button v-if="selected.length" type="submit" class="mobile-only" data-tone="navigate">
      Xem trước
    </button>
    <div class="stage-chart" v-if="selected.length" aria-label="Tiến độ theo tổ">
      <div v-for="row in stages" :key="row.label">
        <span>{{ row.label }}</span><progress
          :aria-label="row.label"
          :value="row.n"
          :max="selected.length"
        ></progress
        ><strong class="data-value">{{ row.n }}</strong>
      </div>
    </div>
    <details>
      <summary>Chọn phạm vi báo cáo</summary>
      <div class="scope-actions">
        <button
          data-tone="secondary"
          type="button"
          class="secondary"
          @click="state.ids = data.districts.map((d) => d.id)"
        >
          Toàn phường
        </button>
        <button data-tone="secondary" type="button" class="secondary" @click="state.ids = []">
          Bỏ chọn
        </button>
      </div>
      <div class="scope-grid">
        <label v-for="d in data.districts" :key="d.id"
          ><input type="checkbox" v-model="state.ids" :value="d.id" /> {{ d.name }}</label
        >
      </div>
    </details>
    <template v-if="selected.length">
      <div class="report-totals">
        <div v-for="(n, i) in doc.total.slice(1)" :key="i">
          <strong>{{ n }}</strong>{{ headers[i + 1] }}
        </div>
      </div>
      <progress
        :value="doc.total[2]"
        :max="doc.total[1] || 1"
        aria-label="Tiến độ hoàn thành"
      ></progress>
      <details>
        <summary>Kiểm tra và điều chỉnh số liệu từng tổ</summary>
        <PagedGrid :items="doc.groups" :size="6" label="Điều chỉnh số liệu" v-slot="{ rows }"
          ><details v-for="g in rows" :key="g.id">
            <summary>
              <strong class="data-value">{{ g.name }}</strong> · {{ g.values[2] }}/{{
                g.values[1]
              }}
              nhiệm vụ · {{ g.values[4] }} lượt hỗ trợ
            </summary>
            <p v-if="!g.tasks.length">Chưa giao nhiệm vụ.</p>
            <p v-for="t in g.tasks" :key="t.id">
              {{ t.title }} · {{ t.report || (t.acknowledged_at ? 'Đã nhận' : 'Chờ nhận') }} ·
              {{ t.result?.location }} · {{ t.result?.people ?? '—' }} hỗ trợ ·
              {{ t.result?.evacuated ?? '—' }} sơ tán
            </p>
            <label v-for="(field, i) in ['people', 'evacuated']" :key="field"
              >{{ headers[i + 4] }} (gốc {{ g.original[field] }})<input
                type="number"
                min="0"
                max="100000000"
                required
                :value="g.values[i + 4]"
                @input="adjust(g, field, $event.target.valueAsNumber)"
            /></label>
            <button
              data-tone="secondary"
              type="button"
              class="secondary"
              @click="delete state.changes[g.id]"
            >
              Dùng số liệu gốc
            </button>
          </details></PagedGrid
        >
      </details>
      <label>Người lập<input v-model.trim="state.author" required maxlength="100" /></label>
      <label
        >Tình hình, thiệt hại và kiến nghị<textarea rows="3" v-model="state.notes" maxlength="10000" />
      </label>
      <button data-tone="navigate">
        Xem trước {{ selected.length === 1 ? 'báo cáo chi tiết' : 'báo cáo tổng hợp' }}
      </button>
    </template>
    <p v-else>Chọn ít nhất một tổ dân phố.</p>
  </form>
  <button data-tone="navigate" v-else type="button" class="secondary" @click="open = true">
    Xem và tải bản đã chốt
  </button>
  <Teleport to="body"
    ><div
      v-if="open"
      class="report-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Xem trước báo cáo"
      @keydown.esc="open = false"
    >
      <div class="report-actions">
        <button data-tone="neutral" type="button" @click="open = false">Đóng</button>
        <button data-tone="primary" v-if="saved === null" type="button" :disabled="busy" @click="save">
          Chốt và lưu
        </button>
        <button data-tone="export" type="button" @click="download('docx')">Word</button
        ><button data-tone="export" type="button" @click="download('xlsx')">Excel thống kê</button>
        <button data-tone="export" type="button" @click="print">In / Lưu PDF</button
        ><span role="status">{{ message }}</span>
      </div>
      <article class="paper">
        <header class="paper-head">
          <div>
            <strong>{{ doc.intro[0] }}</strong>
            <p>{{ doc.intro[3] }}</p>
          </div>
          <div>
            <strong>{{ doc.intro[1] }}</strong><b>{{ doc.intro[2] }}</b>
            <p>{{ doc.intro[4] }}</p>
          </div>
        </header>
        <strong v-for="line in doc.intro.slice(5)" :key="line">{{ line }}</strong>
        <ReportTable :headers="headers" :rows="[...doc.rows, doc.total]" />
        <p v-for="(line, i) in doc.lines" :key="i">{{ line }}</p>
      </article>
    </div></Teleport
  >
</template>
<style>
.report-compose {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.report-compose label {
  display: block;
  margin: 8px 0;
}
.report-compose progress {
  width: 100%;
  accent-color: #12655f;
}
.report-totals {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(105px, 1fr));
  gap: 8px;
}
.report-totals div {
  background: #eaf5f2;
  border-radius: 10px;
  padding: 12px;
  color: #12504d;
  font-size: 14px;
}
.report-totals strong {
  display: block;
  font-size: 23px;
}
.report-overlay {
  position: fixed;
  inset: 0;
  background: #dfe6e8;
  overflow: auto;
  z-index: 100000;
  padding-bottom: 3rem;
}
.report-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  position: sticky;
  top: 0;
  left: 0;
  background: white;
  padding: 12px;
  margin-bottom: 16px;
}
.paper {
  margin: auto;
  background: white;
  width: 210mm;
  min-height: 297mm;
  box-sizing: border-box;
  padding: 20mm;
  color: black;
  font:
    13pt/1.4 'Times New Roman',
    serif;
  overflow-wrap: anywhere;
}
.paper {
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}
.paper strong {
  display: block;
  text-align: center;
  margin-bottom: 12px;
}
.paper table {
  width: 100%;
  border-collapse: collapse;
}
.paper tr {
  break-inside: avoid;
}
.paper th,
.paper td {
  border: 1px solid #555;
  padding: 5px;
  text-align: center;
  color: black;
  background: white;
}
.paper td:first-child {
  text-align: left;
}
.paper tr:last-child {
  font-weight: bold;
}
.paper p {
  margin: 10px 0;
  line-height: 1.45;
  color: black;
  white-space: pre-wrap;
}
.paper p:last-child {
  text-align: right;
  font-weight: bold;
  break-after: avoid;
}
@media screen and (max-width: 800px) {
  .paper {
    width: 100%;
    min-height: 0;
    padding: 14px;
    font-size: 15px;
  }
  .paper td,
  .paper th {
    font-size: 12px;
    padding: 3px;
    word-break: normal;
    overflow-wrap: normal;
  }
  .paper td:first-child {
    overflow-wrap: anywhere;
  }
  .report-actions button {
    font-size: 14px;
    padding: 8px;
  }
}
@media print {
  @page {
    size: A4;
    margin: 20mm;
  }
  body:has(.report-overlay) > *:not(.report-overlay) {
    display: none !important;
  }
  html:has(.report-overlay),
  body:has(.report-overlay),
  .report-overlay,
  .paper {
    display: block !important;
    position: static !important;
    overflow: visible !important;
    height: auto !important;
    min-height: 0 !important;
    width: auto !important;
    margin: 0 !important;
    padding: 0 !important;
    background: white !important;
  }
  .paper strong {
    font-size: 14pt;
    line-height: 1.25;
    color: black;
  }
  .paper table {
    font:
      11pt/1.18 'Times New Roman',
      serif;
  }
  .paper th,
  .paper td {
    padding: 3pt !important;
    line-height: 1.18 !important;
  }
  .paper p {
    font:
      12pt/1.3 'Times New Roman',
      serif;
  }
  .paper p:nth-last-child(4) {
    font-weight: bold;
    break-after: avoid;
  }
  .paper p:nth-last-child(2) {
    break-after: avoid;
  }
  .report-actions {
    display: none !important;
  }
}
</style>
