<script setup>
import { computed, ref } from 'vue';
import { teams, loadRescues, rescueLabels } from '../composables/useDispatch.js';
import { postRescue, el } from '../services/api.js';
import { ask } from '../services/ui.js';
import UiBadge from './UiBadge.vue';
import UiButton from './UiButton.vue';
const props = defineProps({ report: { type: Object, required: true } });
const priorities = { khan_cap: 'Khẩn cấp', cao: 'Ưu tiên cao', thuong: 'Thường', thap: 'Ưu tiên thấp' };
const actions = {
  moi_nhan: ['xac_minh', 'Xác minh'],
  dang_xac_minh: ['phan_cong', 'Phân công'],
  da_phan_cong: ['ket_thuc', 'Kết thúc'],
};
const action = computed(() => actions[props.report.status]);
const team = ref(null),
  outcome = ref(null),
  busy = ref(false);
async function update() {
  busy.value = true;
  try {
    if (outcome.value && !outcome.value.value.trim()) {
      outcome.value.focus();
      throw Error('Nhập kết quả hỗ trợ trước khi kết thúc.');
    }
    await postRescue('/api/dieu-hanh/cau-cuu/' + props.report.id, {
      action: action.value[0],
      teamId: team.value?.value,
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
    <p>
      {{ report.notes }} · {{ report.people_count }} người{{
        report.team_name ? ' · ' + report.team_name : ''
      }}{{ report.landmark ? ' · ' + report.landmark : ''
      }}{{ report.outcome ? ' · Kết quả: ' + report.outcome : '' }}
    </p>
    <template v-if="action">
      <textarea
        v-if="action[0] === 'ket_thuc'"
        ref="outcome"
        :data-ticket="report.id"
        required
        maxlength="500"
        placeholder="Kết quả hỗ trợ (bắt buộc)"
        aria-label="Kết quả hỗ trợ"
      ></textarea>
      <select v-if="action[0] === 'phan_cong'" ref="team" aria-label="Đội hỗ trợ">
        <option v-for="item in teams" :key="item.id" :value="item.id">{{ item.name }}</option>
      </select>
      <UiButton :busy="busy" @click="update">{{ action[1] }}</UiButton>
    </template>
  </article>
</template>
