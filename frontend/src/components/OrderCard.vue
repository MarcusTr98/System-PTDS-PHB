<script setup>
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
const stage = (r) => (r.report ? 'done' : r.acknowledgedAt ? 'ack' : 'waiting');
const recipients = computed(() =>
  props.order.recipients.filter((r) => filter.value === 'all' || filter.value === stage(r))
);
const count = (key) => props.order.recipients.filter((r) => stage(r) === key).length;
const labels = { nhap: 'Bản nháp', da_duyet: 'Đã duyệt', da_phat: 'Đã phát', da_dong: 'Đã đóng' };

const approver = ['admin', 'truongban', 'chihuypho'].includes(document.body.dataset.operator);
const busy = ref(false),
  drafts = reactive({});
async function act(action, areaId) {
  if (action === 'huy_nhap' && !(await ask(['Hủy bản nháp ', props.order.title, '?']))) return;
  busy.value = true;
  try {
    await postRescue('/api/dieu-hanh/lenh/' + props.order.id, {
      action,
      areaId,
      report: action === 'bao_cao' ? (drafts[areaId] ?? '') : undefined,
    });
    el('order-status').textContent = 'Đã cập nhật lệnh.';
    await loadOrders();
  } catch (error) {
    el('order-status').textContent = error.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <article class="rescue-card order-card">
    <strong>{{ order.title }} · {{ labels[order.status] || order.status }}</strong>
    <p>{{ order.summary }}</p>
    <template v-if="order.status === 'nhap'">
      <UiButton
        data-tone="primary"
        v-if="order.independent && approver"
        :disabled="busy"
        type="button"
        @click="act('duyet')"
        >Duyệt lệnh</UiButton
      >
      <template v-else>Chờ chỉ huy khác duyệt lệnh. </template>
      <UiButton
        data-tone="danger"
        type="button"
        class="secondary"
        :disabled="busy"
        @click="act('huy_nhap')"
        >Hủy bản nháp</UiButton
      >
    </template>
    <UiButton
      data-tone="primary"
      v-if="order.status === 'da_duyet' && approver"
      type="button"
      :disabled="busy"
      @click="act('phat')"
      >Phát lệnh</UiButton
    >
    <div
      v-if="['da_phat', 'da_dong'].includes(order.status) && order.recipients.length"
      class="order-progress"
    >
      <strong
        >{{ count('done') }} / {{ order.recipients.length }} tổ đã báo cáo ·
        {{ Math.round((100 * count('done')) / order.recipients.length) }}%</strong
      >
      <progress
        aria-label="Tổ đã báo cáo"
        :max="order.recipients.length"
        :value="count('done')"
      ></progress>
      <UiButton type="button" v-if="order.incidentId" data-tone="navigate" @click="quickReport"
        >Xem báo cáo sơ bộ sự kiện</UiButton
      >
      <div class="choice-bar">
        <button
          data-tone="secondary"
          v-for="(name, key) in {
            all: 'Tất cả',
            waiting: 'Chưa tiếp nhận',
            ack: 'Đã xác nhận',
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
      <p v-if="!recipients.length">Không có tổ ở trạng thái này.</p>
    </div>
    <PagedGrid :items="recipients" :size="9" label="Tổ nhận lệnh" v-slot="{ rows }">
      <div v-for="r in rows" :key="r.areaId" class="recipient">
        <p>
          <strong class="data-value">{{ r.areaName }}</strong> ·
          {{ r.report ? 'Đã báo cáo' : r.acknowledgedAt ? 'Đã xác nhận' : 'Chưa xác nhận' }}
          <template v-if="r.ackBy">
            · {{ r.proxyAck ? 'Xác nhận hộ' : 'Tổ xác nhận' }} (<strong class="data-value">{{
              r.ackBy
            }}</strong
            >)</template
          >
          <template v-if="r.reportBy">
            · {{ r.proxyReport ? 'Báo cáo hộ' : 'Tổ báo cáo' }} (<strong class="data-value">{{
              r.reportBy
            }}</strong
            >)</template
          >
          <template v-if="r.report"> · {{ r.report }}</template>
        </p>
        <template v-if="r.result"
          ><p>
            <strong class="data-value">{{ r.result.location }}</strong> · Hỗ trợ {{ r.result.people }} ·
            Sơ tán {{ r.result.evacuated }}
          </p>
          <img v-if="r.result.photo" :src="r.result.photo" alt="Ảnh kết quả" style="max-width: 100%"
        /></template>
        <template v-if="order.status === 'da_phat'">
          <UiButton
            data-tone="primary"
            v-if="!r.acknowledgedAt"
            type="button"
            :disabled="busy"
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
            /><UiButton data-tone="primary" :disabled="busy" @click="act('bao_cao', r.areaId)"
              >Ghi báo cáo hộ tổ</UiButton
            ></template
          >
        </template>
      </div></PagedGrid
    >
    <UiButton
      v-if="order.status === 'da_phat' && order.recipients.every((r) => r.report)"
      type="button"
      :disabled="busy"
      @click="act('dong')"
      >Đóng lệnh</UiButton
    >
  </article>
</template>
