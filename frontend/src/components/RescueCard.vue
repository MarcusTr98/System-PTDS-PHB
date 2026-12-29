<script setup>
import IncidentContact from './IncidentContact.vue';
import { computed, ref } from 'vue';
import { loadRescues, rescueLabels } from '../composables/useDispatch.js';
import { postRescue, el } from '../services/api.js';
import { ask } from '../services/ui.js';
import UiBadge from './UiBadge.vue';
import UiButton from './UiButton.vue';
const props = defineProps({ report: { type: Object, required: true } });
const priorities = { khan_cap: 'Khẩn cấp', cao: 'Ưu tiên cao', thuong: 'Thường', thap: 'Ưu tiên thấp' };
const actions = {
  moi_nhan: ['xac_minh', 'Tiếp nhận'],
  dang_xac_minh: ['hoan_tat', 'Kết thúc'],
  da_phan_cong: ['ket_thuc', 'Kết thúc'],
};
const action = computed(() => actions[props.report.status]);
const outcome = ref(null),
  busy = ref(false);
function setOutcome(text) {
  outcome.value.value = text;
  outcome.value.dispatchEvent(new Event('input', { bubbles: true }));
}
async function update() {
  busy.value = true;
  try {
    if (outcome.value && !outcome.value.value.trim()) {
      outcome.value.focus();
      throw Error('Nhập kết quả hỗ trợ trước khi kết thúc.');
    }
    await postRescue('/api/dieu-hanh/cau-cuu/' + props.report.id, {
      action: action.value[0],
      outcome: outcome.value?.value,
    });
    el('situation-refresh').click();
    el('rescue-status').textContent = 'Đã cập nhật tin.';
    await loadRescues();
  } catch (error) {
    await ask(error.message, true);
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <article :id="'ticket-' + report.id" class="rescue-card">
    <UiBadge class="ticket-priority" :data-level="report.priority">{{
      priorities[report.priority] || 'Chưa phân loại'
    }}</UiBadge>
    <strong
      >{{ rescueLabels[report.status] || report.status }} · {{ report.area_name || 'Chưa xác định tổ'
      }}{{ report.citizen_report_id ? ' · Tin dân gửi' : '' }}</strong
    >
    <small class="muted tabular-nums">{{ new Date(report.received_at).toLocaleString('vi-VN') }}</small>
    <details open>
      <summary>Chi tiết</summary>
      <p>
        {{ report.notes }} · {{ report.people_count }} người{{
          report.landmark ? ' · ' + report.landmark : ''
        }}{{ report.outcome ? ' · Kết quả: ' + report.outcome : '' }}
      </p>
    </details>
    <IncidentContact
      :area="report.area_name"
      :lat="report.latitude"
      :lng="report.longitude"
      :label="report.landmark"
    />
    <template v-if="action">
      <div class="choice-bar" v-if="action[0] !== 'xac_minh'">
        <button
          v-for="text in ['Đã hỗ trợ tại chỗ', 'Đã sơ tán an toàn', 'Đã đưa đến điểm an toàn']"
          :key="text"
          class="secondary"
          type="button"
          @click="setOutcome(text)"
        >
          {{ text }}
        </button>
      </div>
      <textarea
        v-if="action[0] !== 'xac_minh'"
        ref="outcome"
        :data-ticket="report.id"
        required
        maxlength="500"
        placeholder="Kết quả hỗ trợ (bắt buộc)"
        aria-label="Kết quả hỗ trợ"
      ></textarea>

      <UiButton :busy="busy" @click="update">{{ action[1] }}</UiButton>
    </template>
  </article>
</template>
