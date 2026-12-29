<script setup>
import PagedGrid from './PagedGrid.vue';
import { ref, reactive } from 'vue';
import { postRescue, el } from '../services/api.js';
import { ask } from '../services/ui.js';
import { loadOrders } from '../composables/useDispatch.js';
import UiButton from './UiButton.vue';
const props = defineProps({ order: { type: Object, required: true } });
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
      <UiButton v-if="order.independent && approver" :disabled="busy" type="button" @click="act('duyet')"
        >Duyệt lệnh</UiButton
      >
      <template v-else>Chờ chỉ huy khác duyệt lệnh. </template>
      <UiButton type="button" class="secondary" :disabled="busy" @click="act('huy_nhap')"
        >Hủy bản nháp</UiButton
      >
    </template>
    <UiButton
      v-if="order.status === 'da_duyet' && approver"
      type="button"
      :disabled="busy"
      @click="act('phat')"
      >Phát lệnh</UiButton
    >
    <PagedGrid :items="order.recipients" :size="9" label="Tổ nhận lệnh" v-slot="{ rows }">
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
            v-if="!r.acknowledgedAt"
            type="button"
            :disabled="busy"
            @click="act('xac_nhan', r.areaId)"
            >Ghi nhận hộ tổ</UiButton
          >
          <template v-else-if="!r.report"
            ><input
              v-model="drafts[r.areaId]"
              required
              maxlength="2000"
              placeholder="Nội dung báo cáo"
            /><UiButton :disabled="busy" @click="act('bao_cao', r.areaId)"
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
