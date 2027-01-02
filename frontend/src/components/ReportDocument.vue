<script setup>
import ReportLosses from './ReportLosses.vue';
import ReportImages from './ReportImages.vue';
import { X, PencilLine, Eye, Archive, FilePenLine, FileDown, Sheet, Printer } from 'lucide-vue-next';
import PagedGrid from './PagedGrid.vue';
import { ref, computed, nextTick, watch } from 'vue';
import { prepare, headers, taskFigures } from '../services/contest-report.js';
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
const state = ref({
  losses: {},
  appendix: [],
  stage: 'update',
  recipient: 'UBND phường Hồng Bàng',
  damage: '',
  recovery: '',
  ...(props.saved === null ? draft : { ...data.form, notes: props.saved }),
});
if (props.drafts) props.drafts.set(key, state.value);
const districtIds = new Set(data.districts.map((d) => d.id));
const selected = computed(() => state.value.ids.filter((id) => districtIds.has(id)));
const selection = computed(() => new Set(selected.value));
const figures = computed(() => taskFigures(data, selected.value, state.value.changes));
const form = computed(() => ({
  ids: selected.value,
  changes: Object.fromEntries(
    Object.entries(state.value.changes).filter(([id]) => selection.value.has(id))
  ),
  author: state.value.author.trim(),
  losses: Object.fromEntries(
    Object.entries(state.value.losses).filter(([id]) => selection.value.has(id))
  ),
  appendix: state.value.appendix,
  stage: state.value.stage,
  recipient: state.value.recipient,
  autoNotes: !state.value.notes?.trim(),
  execution: state.value.execution,
  evacuation: selected.value.length === data.districts.length ? state.value.evacuation : undefined,
  logistics: state.value.logistics,
  damage: state.value.damage,
  recovery: state.value.recovery,
}));
const doc = computed(() => prepare(data, form.value, state.value.notes?.trim(), figures.value));
const stages = computed(() => {
  const counts = [0, 0, 0, 0];
  for (const g of figures.value.groups) {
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
import { shallowRef } from 'vue';
import UiButton from './UiButton.vue';
const wordCopy = shallowRef(null);
async function openWord() {
  busy.value = true;
  try {
    wordCopy.value = (await import('./WordCopy.vue')).default;
  } catch {
    message.value = 'Không tải được trình soạn Word. Kiểm tra mạng và thử lại.';
  } finally {
    busy.value = false;
  }
}
const editing = ref(false);
const editableSections = {
  notes: ['Diễn biến, nguyên nhân và nhận xét', 10000],
  execution: ['Kết quả theo tổ', 4000],
  evacuation: ['Đối chiếu sơ tán', 4000],
  logistics: ['Điều phối và hậu cần', 4000],
  damage: ['Thống kê và đánh giá thiệt hại', 4000],
  recovery: ['Ứng phó, khắc phục và kiến nghị', 4000],
};
const draftBox = ref(null);
const showTools = ref(false);
const closeControl = ref(null);
function fieldValue(block) {
  const text = state.value[block.field];
  return text?.length ? text : block.text;
}
function resetField(key) {
  state.value[key] = '';
}

const fields = computed(() => doc.value.blocks.filter((b) => b.field));
const currentField = ref('notes');
const current = computed(
  () => fields.value.find((b) => b.field === currentField.value) ?? fields.value[0]
);
async function loadCopy(version) {
  const copy = JSON.parse(JSON.stringify(version.snapshot.form));
  state.value = {
    losses: {},
    appendix: [],
    stage: 'update',
    recipient: '',
    damage: '',
    recovery: '',
    ...copy,
    changes: {},
    notes: copy.autoNotes ? '' : version.content,
  };
  props.drafts.set(key, state.value);
  currentField.value = 'notes';
  await nextTick();
  draftBox.value?.scrollIntoView({ block: 'center' });
  draftBox.value?.querySelector('textarea')?.focus();
}
defineExpose({ loadCopy });
const open = ref(false),
  busy = ref(false),
  message = ref('');
let previousFocus;
watch(open, async (visible) => {
  showTools.value = false;
  if (visible) {
    previousFocus = document.activeElement;
    await nextTick();
    closeControl.value?.focus({ preventScroll: true });
  } else {
    editing.value = false;
    await nextTick();
    previousFocus?.focus({ preventScroll: true });
  }
});
watch(selected, () => {
  if (!fields.value.some((b) => b.field === currentField.value)) currentField.value = 'notes';
});
function editNumber(input, group, column) {
  if (!input.validity.valid) {
    input.value = group.values[column + 2];
    message.value = 'Số lượt phải là số nguyên từ 0 đến 100.000.000. Đã giữ số cũ.';
    return;
  }
  message.value = '';
  adjust(group, column === 2 ? 'people' : 'evacuated', input.valueAsNumber);
}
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
      content: doc.value.blocks.find((b) => b.field === 'notes').text,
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
const exporting = ref('');
async function download(format) {
  if (busy.value) return;
  busy.value = true;
  exporting.value = format;
  message.value = '';
  try {
    const { word, excel } = await import('../services/office.js');
    const isWord = format === 'docx';
    const blob = new Blob([isWord ? word(doc.value) : excel(doc.value)], {
      type:
        'application/vnd.openxmlformats-officedocument.' +
        (isWord ? 'wordprocessingml.document' : 'spreadsheetml.sheet'),
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download =
      'PTDS-' + data.incident.id.slice(0, 8) + '-' + selected.value.length + '-TDP.' + format;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  } catch {
    message.value =
      'Không tạo được tệp. Kiểm tra kết nối và thử tải lại. Nội dung báo cáo vẫn được giữ.';
  } finally {
    busy.value = false;
    exporting.value = '';
  }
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
    <h3>Lập báo cáo</h3>
    <p class="muted">
      Sự kiện đang chọn · <strong class="data-value">{{ data.incident.name }}</strong>
    </p>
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
      <summary>1. Chọn tổ dân phố · {{ selected.length }}/{{ data.districts.length }} tổ</summary>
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
      <h4>2. Kiểm tra số liệu từ các tổ</h4>
      <p class="muted">Chỉ cộng lượt từ nhiệm vụ đã báo cáo. Mở từng tổ bên dưới nếu cần điều chỉnh.</p>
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
      <section class="finish-report" ref="draftBox">
        <h4>3. Hoàn thiện nội dung báo cáo</h4>
        <div class="report-meta">
          <label
            >Loại báo cáo<select v-model="state.stage">
              <option value="quick">Báo cáo nhanh</option>
              <option value="update">Cập nhật tình hình</option>
              <option value="final">Tổng hợp sau khắc phục</option>
            </select></label
          >
          <label>Người lập<input v-model="state.author" required maxlength="100" /></label>
          <label>Kính gửi<input v-model="state.recipient" maxlength="300" /></label>
        </div>
        <small v-if="state.stage === 'final'"
          >Chỉ chốt bản tổng hợp khi đã kết thúc khắc phục và đối chiếu số liệu.</small
        >
        <div class="report-edit-head">
          <label
            >Đoạn cần sửa<select v-model="currentField">
              <option v-for="b in fields" :key="b.field" :value="b.field">
                {{ editableSections[b.field][0] }}
              </option>
            </select></label
          >
          <button
            type="button"
            data-tone="secondary"
            :disabled="!state[current.field]"
            @click="resetField(current.field)"
          >
            Dùng lời văn tự động
          </button>
        </div>
        <textarea
          :key="current.field"
          :aria-label="editableSections[current.field][0]"
          rows="3"
          :maxlength="editableSections[current.field][1]"
          :value="fieldValue(current)"
          @input="state[current.field] = $event.target.value"
        />
        <small
          >Đoạn trống dùng lời văn tự động theo số liệu. Đoạn đã sửa giữ nguyên khi số liệu thay
          đổi.</small
        >
        <div class="report-extras">
          <ReportLosses :groups="doc.groups" v-model="state.losses" /><ReportImages
            :sites="data.sites"
            v-model="state.appendix"
          />
        </div>
        <button type="submit" data-tone="navigate">
          <Eye :size="18" aria-hidden="true" /> Xem trước
          {{ selected.length === 1 ? 'báo cáo chi tiết' : 'báo cáo tổng hợp' }}
        </button>
      </section>
    </template>
    <p v-else>Chọn ít nhất một tổ dân phố.</p>
  </form>
  <button data-tone="navigate" v-else type="button" class="secondary" @click="open = true">
    <Eye :size="18" aria-hidden="true" /> Xem và tải
  </button>
  <Teleport to="body"
    ><div
      v-if="open"
      class="report-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Xem trước báo cáo"
      @keydown.esc="!wordCopy && (open = false)"
    >
      <div class="report-actions" :class="{ expanded: showTools }">
        <div class="export-context">
          <strong class="data-value">{{ data.incident.name }}</strong> · {{ selected.length }}/{{
            data.districts.length
          }}
          tổ · {{ saved === null ? 'Bản xem trước' : 'Bản đã chốt' }}
        </div>
        <div role="group" aria-label="Bản báo cáo">
          <button ref="closeControl" data-tone="neutral" type="button" @click="open = false">
            <X aria-hidden="true" />Đóng
          </button>
          <button
            v-if="saved === null"
            type="button"
            data-tone="edit"
            :aria-pressed="editing"
            @click="editing = !editing"
          >
            <component :is="editing ? Eye : PencilLine" aria-hidden="true" />{{
              editing ? 'Xem bản in' : 'Sửa báo cáo'
            }}
          </button>
          <button
            data-tone="primary"
            v-if="saved === null"
            type="button"
            :disabled="busy || !form.author"
            @click="save"
          >
            <Archive aria-hidden="true" />Chốt và lưu vào kho
          </button>
        </div>
        <button
          type="button"
          data-tone="export"
          class="report-tools-toggle"
          :aria-expanded="showTools"
          @click="showTools = !showTools"
        >
          <FileDown aria-hidden="true" />{{ showTools ? 'Thu gọn' : 'Xuất tệp' }}
        </button>
        <div role="group" aria-label="Bản sao và tệp xuất" class="report-files">
          <button
            data-tone="edit"
            type="button"
            :disabled="busy"
            @click="openWord"
            title="Bản sao độc lập, không cập nhật kho"
          >
            <FilePenLine aria-hidden="true" />Sửa bản sao Word
          </button>
          <UiButton
            data-tone="export"
            type="button"
            :busy="exporting === 'docx'"
            :disabled="busy"
            @click="download('docx')"
          >
            <FileDown aria-hidden="true" />Tải Word
          </UiButton>
          <UiButton
            data-tone="export"
            type="button"
            :busy="exporting === 'xlsx'"
            :disabled="busy"
            @click="download('xlsx')"
          >
            <Sheet aria-hidden="true" />Tải Excel
          </UiButton>
          <button data-tone="export" type="button" @click="print">
            <Printer aria-hidden="true" />In hoặc lưu PDF
          </button>
        </div>
        <span role="status">{{ message }}</span>
      </div>
      <component v-if="wordCopy" :is="wordCopy" :report="doc" @close="wordCopy = null" />
      <article class="paper">
        <header class="paper-head">
          <div>
            <strong>{{ doc.intro[0] }}</strong>
            <p>{{ doc.intro[3] }}</p>
          </div>
          <div>
            <strong>{{ doc.intro[1] }}</strong><b>{{ doc.intro[2] }}</b>
            <p>
              <i>{{ doc.intro[4] }}</i>
            </p>
          </div>
        </header>
        <div class="paper-title">
          <strong>{{ doc.intro[5] }}</strong><strong>{{ doc.intro[6] }}</strong>
          <p>{{ doc.intro[7] }}</p>
          <label v-if="editing" class="document-input"
            >Kính gửi<input v-model="state.recipient" maxlength="300"
          /></label>
          <p :class="{ 'print-copy': editing }">{{ doc.intro[8] }}</p>
          <p>{{ doc.intro[9] }}</p>
        </div>
        <template v-for="(block, i) in doc.blocks" :key="i">
          <p v-if="block.title" class="section-label">{{ block.title }}</p>
          <ReportTable v-else-if="block.headers" :headers="block.headers" :rows="block.rows">
            <template #cell="{ index, column, value }">
              <template v-if="editing && block.groups?.[index] && column >= 2">
                <input
                  class="document-input report-amount"
                  :aria-label="block.headers[column] + ' ' + block.groups[index].name"
                  type="number"
                  required
                  min="0"
                  max="100000000"
                  :value="value"
                  @change="editNumber($event.target, block.groups[index], column)"
                  @keydown.enter.prevent="$event.target.blur()"
                />
                <span class="print-copy">{{ value }}</span>
              </template>
              <template v-else>{{ value ?? '—' }}</template>
            </template></ReportTable
          >
          <template v-else>
            <textarea
              v-if="editing && block.field"
              class="document-input"
              :aria-label="editableSections[block.field][0]"
              :value="fieldValue(block)"
              @input="state[block.field] = $event.target.value"
              :maxlength="editableSections[block.field][1]"
              rows="5"
            ></textarea>
            <button
              v-if="editing && block.field && state[block.field]"
              type="button"
              class="document-input"
              data-tone="secondary"
              @click="resetField(block.field)"
            >
              Dùng lời văn tự động
            </button>
            <p :class="{ 'print-copy': editing && block.field }">{{ block.text }}</p>
          </template>
        </template>
        <footer class="endorsement">
          <div>
            <b>NGƯỜI LẬP BÁO CÁO</b><br /><br /><br /><input
              v-if="editing"
              class="document-input"
              aria-label="Người lập"
              maxlength="100"
              v-model="state.author"
            /><span :class="{ 'print-copy': editing }">{{ doc.author }}</span>
          </div>
          <div>
            <b>TM. BAN CHỈ HUY<br />TRƯỞNG BAN</b><br /><br /><br />
          </div>
        </footer>
        <p>Nơi nhận: Như trên, lưu VT.</p>
        <p
          v-for="(line, i) in doc.appendix"
          :key="'annex' + i"
          :class="{ 'section-label': line.startsWith('Phụ lục ·') }"
        >
          {{ line }}
        </p>
        <figure
          v-for="(image, i) in doc.images"
          :key="'img' + i"
          style="break-inside: avoid; margin: 16px 0"
        >
          <img :src="image.src" style="width: 100%" :alt="image.label" />
          <figcaption>{{ image.label }}</figcaption>
        </figure>
      </article>
    </div></Teleport
  >
</template>
<style>
.finish-report {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.report-meta,
.report-extras,
.report-edit-head {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.report-extras {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.report-edit-head {
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
}
body main .finish-report label,
.finish-report h4 {
  margin: 0;
}
.finish-report :is(input, select, textarea),
.paper textarea {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  font-size: 16px;
}
.finish-report > button {
  justify-self: start;
}
@container (max-width:640px) {
  .report-meta,
  .report-edit-head,
  .report-extras {
    grid-template-columns: minmax(0, 1fr);
  }
}
.paper td {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.paper .document-input {
  max-width: 100%;
}
.report-actions {
  z-index: 2;
}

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
.export-context {
  flex-basis: 100%;
  overflow-wrap: anywhere;
  font-size: 14px;
  line-height: 1.5;
  color: #153b54;
  background: white;
  border-radius: 8px;
  padding: 4px 8px;
  box-sizing: border-box;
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
.paper-head strong {
  white-space: pre-line;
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
.endorsement {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  break-inside: avoid;
}
.endorsement div {
  text-align: center;
}
.paper .section-label {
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
  .paper :is(td, th) {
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
    margin: 20mm 20mm 20mm 30mm;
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
  .paper .endorsement,
  .paper tr {
    break-inside: avoid;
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
      13pt/1.3 'Times New Roman',
      serif;
  }
  .paper .section-label {
    font-weight: bold;
    break-after: avoid;
  }
  .paper > p:last-of-type {
    break-after: avoid;
  }
  .report-actions {
    display: none !important;
  }
}
.report-overlay article.paper :is(strong, b, p, td, th, footer, div, i, textarea, input) {
  font-family: 'Times New Roman', serif !important;
  color: black !important;
  letter-spacing: normal !important;
  font-size: 13pt !important;
  line-height: 1.35;
}
.report-overlay article.paper .paper-head strong {
  font-size: 12pt !important;
}
.report-overlay article.paper .paper-title strong:first-child {
  font-size: 14pt !important;
}
.paper-title {
  text-align: center;
}
@media screen {
  .print-copy {
    display: none;
  }
}
@media print {
  .document-input {
    display: none;
  }
}
.report-actions [role='group'] {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.report-actions [role='group'] + [role='group'] {
  margin-inline-start: auto;
}
.report-actions button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding-inline: 12px;
}
.report-actions svg {
  width: 18px;
  height: 18px;
  flex: none;
}
@media screen and (max-width: 768px) {
  .report-actions {
    position: static;
    padding: 8px;
  }
  .report-actions [role='group'] {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .report-actions button {
    padding: 6px;
  }
}
.report-actions .report-tools-toggle {
  display: none;
}
@media screen and (max-width: 768px) {
  .report-actions .report-tools-toggle {
    display: inline-flex;
    flex: 1;
  }
  .report-actions:not(.expanded) .report-files {
    display: none;
  }

  .report-actions [aria-label='Bản báo cáo'] button:nth-child(3) {
    grid-column: 1/-1;
  }
  .report-actions .export-context {
    font-size: 13px;
    padding: 0;
  }
  .report-actions [role='status']:empty {
    display: none;
  }
  .paper .report-grid {
    table-layout: fixed;
  }
  .paper .report-grid :is(th, td) {
    overflow-wrap: anywhere;
    font-size: 11pt !important;
  }
  .paper .report-grid :is(th, td):first-child {
    width: 28%;
  }
}
.paper input.report-amount {
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 4px;
  text-align: right;
}
.paper td:nth-child(2) {
  text-align: left;
}
.paper textarea.document-input {
  min-height: 110px;
  resize: vertical;
}
</style>
