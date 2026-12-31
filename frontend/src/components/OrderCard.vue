<script setup>
import TicketHistory from './TicketHistory.vue';
import ProgressLog from './ProgressLog.vue';
import { useOrderTarget } from '../composables/useOrderBell.js';
import { CheckCheck, Send, Eye, X, FileText, Clock3, CircleCheck, Trash2 } from 'lucide-vue-next';
import UiSearchInput from './UiSearchInput.vue';
import PagedGrid from './PagedGrid.vue';
import { ref, reactive, computed } from 'vue';
import { postRescue, el } from '../services/api.js';
import { ask } from '../services/ui.js';
import { loadOrders } from '../composables/useDispatch.js';
import UiButton from './UiButton.vue';
const props = defineProps({ order: { type: Object, required: true } });
function quickReport() {
  sessionStorage.setItem('report-event', props.order.incidentId);
  location.hash = 'page/reports';
}
const filter = ref('all');
const query = ref('');
const clean = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const time = (value) =>
  new Date(value).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
const reportDialog = ref();
const area = ref();
const selected = computed(() => props.order.recipients.find((r) => r.areaId === area.value));
function showReport(row) {
  area.value = row.areaId;
  reportDialog.value.showModal();
}
const total = computed(() => props.order.recipients.length);
const issued = computed(() => ['da_phat', 'da_dong'].includes(props.order.status));
const errorMessage = ref('');
const stage = (r) => (r.report ? 'done' : r.acknowledgedAt ? 'ack' : 'waiting');
const recipients = computed(() =>
  props.order.recipients.filter(
    (r) =>
      (filter.value === 'all' || filter.value === stage(r)) &&
      clean(r.areaName).includes(clean(query.value.trim()))
  )
);
const count = (key) => props.order.recipients.filter((r) => stage(r) === key).length;
const labels = { nhap: 'Bản nháp', da_duyet: 'Đã duyệt', da_phat: 'Đã phát', da_dong: 'Đã đóng' };

const approver = ['admin', 'truongban', 'chihuypho'].includes(document.body.dataset.operator);
const busy = ref(false),
  drafts = reactive({});
async function act(action, areaId) {
  if (action === 'huy_nhap' && !(await ask(['Hủy bản nháp ', props.order.title, '?']))) return;
  if (busy.value) return;
  errorMessage.value = '';
  busy.value = true;
  try {
    await postRescue('/api/dieu-hanh/lenh/' + props.order.id, {
      incidentId: props.order.incidentId,
      action,
      areaId,
      report: action === 'bao_cao' ? (drafts[areaId] ?? '') : undefined,
    });
    el('order-status').textContent = 'Đã cập nhật lệnh.';
    await loadOrders();
  } catch (error) {
    errorMessage.value = error.message;
  } finally {
    busy.value = false;
  }
}
useOrderTarget(props, showReport);
</script>
<template>
  <article tabindex="-1" :data-order-id="order.id" class="rescue-card order-card">
    <div class="order-head">
      <span class="tag">{{ labels[order.status] || order.status }}</span>
      <span v-if="order.published_at">Phát lúc {{ time(order.published_at) }}</span>
      <span v-else-if="order.created_at">Tạo lúc {{ time(order.created_at) }}</span>
      <span
        ><strong class="data-value">{{ total }}</strong> tổ nhận lệnh</span
      >
    </div>
    <h3>{{ order.title }}</h3>
    <TicketHistory v-if="order.source_report_id" :id="order.source_report_id" />
    <p v-if="order.source_report_id">
      Tin nguồn · <strong class="data-value">{{ order.source_report_id.slice(0, 8) }}</strong>
    </p>
    <p class="instructions">{{ order.summary }}</p>
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <template v-if="order.status === 'nhap'">
      <UiButton
        data-tone="primary"
        v-if="order.independent && approver"
        :busy="busy"
        type="button"
        @click="act('duyet')"
        ><CheckCheck :size="18" aria-hidden="true" />Duyệt lệnh</UiButton
      >
      <template v-else>Chờ chỉ huy khác duyệt lệnh. </template>
      <UiButton data-tone="danger" type="button" class="secondary" :busy="busy" @click="act('huy_nhap')"
        ><Trash2 :size="18" aria-hidden="true" />Hủy bản nháp</UiButton
      >
    </template>
    <UiButton
      data-tone="primary"
      v-if="order.status === 'da_duyet' && approver"
      type="button"
      :busy="busy"
      @click="act('phat')"
      ><Send :size="18" aria-hidden="true" />Phát lệnh</UiButton
    >
    <div v-if="issued && total" class="order-progress">
      <div class="meters">
        <div
          v-for="[name, value] in [
            ['Đã nhận lệnh', total - count('waiting')],
            ['Đã báo cáo', count('done')],
          ]"
          :key="name"
        >
          <div class="meter-label">
            <strong>{{ name }}</strong><strong class="data-value"
              >{{ value }}/{{ total }} tổ · {{ Math.round((value * 100) / total) }}%</strong
            >
          </div>
          <progress :aria-label="name" :max="total" :value="value"></progress>
        </div>
      </div>
      <UiButton type="button" v-if="order.incidentId" data-tone="navigate" @click="quickReport"
        ><FileText :size="18" aria-hidden="true" />Xem báo cáo sơ bộ sự kiện</UiButton
      >
      <UiSearchInput v-model="query" aria-label="Tìm tổ trong lệnh" placeholder="Tìm theo tên tổ" />
      <div class="choice-bar">
        <button
          data-tone="secondary"
          v-for="(name, key) in {
            all: 'Tất cả',
            waiting: 'Chưa tiếp nhận',
            ack: 'Đang thực hiện',
            done: 'Đã báo cáo',
          }"
          :key="key"
          type="button"
          class="secondary"
          :aria-pressed="filter === key"
          @click="filter = key"
        >
          {{ name }} ({{ key === 'all' ? order.recipients.length : count(key) }})
        </button>
      </div>
      <p v-if="!recipients.length">Không có tổ phù hợp với bộ lọc.</p>
    </div>
    <PagedGrid :items="recipients" :size="6" label="Tổ nhận lệnh" v-slot="{ rows }">
      <div v-for="r in rows" :key="r.areaId" class="recipient">
        <ProgressLog :row="r" :order="order" />
        <strong class="data-value">{{ r.areaName }}</strong>
        <template v-if="issued">
          <span class="tag" :class="stage(r)"
            ><component
              :is="r.report ? CircleCheck : r.acknowledgedAt ? CheckCheck : Clock3"
              :size="18"
              aria-hidden="true"
            />
            {{ r.report ? 'Đã báo cáo' : r.acknowledgedAt ? 'Đang thực hiện' : 'Chờ nhận lệnh' }}
          </span>
          <p v-if="r.acknowledgedAt">
            {{ r.proxyAck ? 'Xác nhận hộ' : 'Đã nhận' }} · {{ time(r.acknowledgedAt) }}
            <strong v-if="r.ackBy" class="data-value">{{ r.ackBy }}</strong>
          </p>
          <p v-if="r.report">
            {{ r.proxyReport ? 'Báo cáo hộ' : 'Tổ báo cáo' }}
            <strong v-if="r.reportBy" class="data-value">{{ r.reportBy }}</strong>
          </p>
          <UiButton v-if="r.report" type="button" data-tone="navigate" @click="showReport(r)"
            ><Eye :size="18" aria-hidden="true" />Xem báo cáo</UiButton
          >
        </template>
        <template v-if="order.status === 'da_phat'">
          <UiButton
            data-tone="primary"
            v-if="!r.acknowledgedAt"
            type="button"
            :busy="busy"
            @click="act('xac_nhan', r.areaId)"
            >Ghi nhận hộ tổ</UiButton
          >
          <template v-else-if="!r.report"
            ><select
              aria-label="Gợi ý báo cáo"
              @change="
                drafts[r.areaId] = $event.target.value;
                $event.target.selectedIndex = 0;
              "
            >
              <option value="" disabled selected>Chọn mẫu hoặc nhập tay</option>
              <option>Đã kiểm tra địa bàn.</option>
              <option>Đã thông báo đến người dân.</option>
              <option>Đã hoàn thành sơ tán.</option></select
            ><input
              v-model="drafts[r.areaId]"
              required
              maxlength="2000"
              aria-label="Nội dung báo cáo"
              placeholder="Nội dung báo cáo"
            /><UiButton data-tone="primary" :busy="busy" @click="act('bao_cao', r.areaId)"
              >Ghi báo cáo hộ tổ</UiButton
            ></template
          >
        </template>
      </div></PagedGrid
    >
    <UiButton
      v-if="order.status === 'da_phat' && order.recipients.every((r) => r.report)"
      type="button"
      :busy="busy"
      data-tone="primary"
      @click="act('dong')"
      >Đóng lệnh</UiButton
    >
    <dialog ref="reportDialog" class="area-report" aria-label="Báo cáo hoàn thành nhiệm vụ">
      <div class="order-head">
        <h3>Báo cáo hoàn thành</h3>
        <UiButton
          type="button"
          data-tone="neutral"
          aria-label="Đóng báo cáo"
          title="Đóng báo cáo"
          @click="reportDialog.close()"
          ><X :size="18" aria-hidden="true"
        /></UiButton>
      </div>
      <template v-if="selected">
        <div class="report-intro">
          <strong class="data-value">{{ selected.areaName }}</strong>
          <p>{{ order.title }}</p>
        </div>
        <dl>
          <div>
            <dt>{{ selected.proxyReport ? 'Báo cáo hộ' : 'Người báo cáo' }}</dt>
            <dd>
              <strong class="data-value">{{ selected.reportBy || 'Chưa có thông tin' }}</strong>
            </dd>
          </div>
          <div v-if="selected.acknowledgedAt">
            <dt>Nhận lệnh</dt>
            <dd>{{ time(selected.acknowledgedAt) }}</dd>
          </div>
          <div v-if="selected.reportedAt">
            <dt>Hoàn thành</dt>
            <dd>{{ time(selected.reportedAt) }}</dd>
          </div>
          <div v-if="selected.result?.location">
            <dt>Vị trí</dt>
            <dd>
              <strong class="data-value">{{ selected.result.location }}</strong>
            </dd>
          </div>
        </dl>
        <h4>Kết quả thực hiện</h4>
        <p class="instructions">{{ selected.report }}</p>
        <template v-if="selected.result">
          <div class="report-totals">
            <p>
              Hỗ trợ <strong class="data-value">{{ selected.result.people }}</strong> lượt
            </p>
            <p>
              Sơ tán <strong class="data-value">{{ selected.result.evacuated }}</strong> lượt
            </p>
          </div>
          <img
            v-if="selected.result.photo"
            :src="selected.result.photo"
            alt="Ảnh hiện trường kèm báo cáo"
          />
        </template>
      </template>
    </dialog>
  </article>
</template>

<style scoped>
#order-list .order-card {
  display: block;
  padding: 16px;
  margin: 0;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: white;
  min-width: 0;
  overflow-wrap: anywhere;
}
.order-head,
.meter-label,
.tag {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.order-head {
  color: var(--muted);
  font-size: 14px;
  gap: 12px;
}
.tag {
  border-radius: 8px;
  padding: 4px 8px;
  background: #eaf5ff;
  color: #0968ad;
  font-weight: 600;
  font-size: 14px;
}
.tag.waiting {
  background: #fff4d6;
  color: #855500;
}
.tag.done {
  background: #eff8f8;
  color: #006861;
}
.order-card h3,
.order-card h4 {
  font-size: 18px;
  line-height: 1.45;
  margin: 12px 0 8px;
}
.instructions {
  white-space: pre-wrap;
  line-height: 1.55;
  margin: 8px 0 16px;
}
.order-progress {
  display: grid;
  gap: 12px;
  grid-template-columns: minmax(0, 1fr);
  margin: 16px 0;
}
.order-progress > button {
  justify-self: start;
}
.meters {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
  gap: 16px;
  background: #f1f7fa;
  padding: 12px;
  border-radius: 8px;
}
.meter-label,
.area-report .order-head {
  justify-content: space-between;
}
.meters progress {
  height: 12px;
  display: block;
  margin-top: 8px;
}
.meters > div:first-child progress {
  accent-color: #0968ad;
}
.order-card :deep(.grid-items) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
  gap: 12px;
}
.order-card .recipient {
  min-width: 0;
}
.order-card [role='alert'] {
  color: var(--danger);
}
.area-report {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(560px, calc(100vw - 24px));
  max-height: 90dvh;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 16px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.area-report::backdrop {
  background: rgb(10 34 49 / 55%);
}
.area-report img {
  width: 100%;
  border-radius: 8px;
}
@media (max-width: 768px) {
  #order-list .order-card {
    padding: 12px;
  }
  .area-report .order-head h3 {
    flex: 1;
  }
}

#order-list .area-report {
  color: #153b54;
  background: white;
  width: min(600px, calc(100vw - 24px));
  font-size: 15px;
}
#order-list .area-report strong.data-value {
  display: inline;
  font-size: inherit;
  margin: 0;
  line-height: inherit;
}
#order-list .area-report .report-intro strong {
  font-size: 19px;
}
.area-report .order-head {
  border-bottom: 1px solid var(--line);
  padding-bottom: 8px;
  color: #153b54;
}
.report-intro {
  margin-block: 16px;
}
#order-list .area-report p {
  margin: 4px 0;
  line-height: 1.55;
}
.area-report dl {
  display: grid;
  gap: 8px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--line);
}
.area-report dl div {
  display: grid;
  grid-template-columns: minmax(90px, 30%) 1fr;
  gap: 8px;
}
.area-report dt {
  color: var(--muted);
}
.area-report dd {
  margin: 0;
}
.report-totals {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
  gap: 8px;
  margin: 16px 0 0;
}
.report-totals p {
  background: #eff8f8;
  padding: 12px;
  border-radius: 8px;
}
#order-list .area-report .report-totals strong {
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}
.area-report img {
  margin-top: 12px;
}
</style>
