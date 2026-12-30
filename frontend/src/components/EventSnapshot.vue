<script setup>
import { computed } from 'vue';
import { HeartPulse, House, UsersRound, ShieldCheck } from 'lucide-vue-next';
import { summary } from '../services/report-data.js';
const props = defineProps({ report: { type: Object, required: true } });
const figures = computed(() => summary(props.report));
const stages = computed(() => {
  const tasks = props.report.tasks || [];
  const done = tasks.filter((t) => t.reported_at).length;
  const active = tasks.filter((t) => !t.reported_at && t.acknowledged_at).length;
  return {
    total: tasks.length,
    done,
    active,
    waiting: tasks.length - done - active,
    percent: tasks.length ? Math.round((done * 100) / tasks.length) : 0,
  };
});
</script>
<template>
  <div class="event-snapshot">
    <div class="event-progress">
      <div
        class="task-ring"
        :class="{ empty: !stages.total }"
        :style="{ '--ratio': stages.percent + '%' }"
      >
        <b>{{ stages.total ? stages.percent + '%' : '—' }}</b>
      </div>
      <div>
        <h3>Tiến độ nhiệm vụ</h3>
        <p v-if="stages.total">
          <strong class="data-value">{{ stages.done }} / {{ stages.total }}</strong> đã báo cáo
        </p>
        <p v-else>Chưa giao nhiệm vụ</p>
        <small>{{ stages.active }} đang thực hiện · {{ stages.waiting }} chưa nhận</small>
      </div>
    </div>
    <div
      class="event-stat"
      v-for="[i, icon] in [
        [3, HeartPulse],
        [2, UsersRound],
        [0, ShieldCheck],
        [4, House],
      ]"
      :key="i"
    >
      <component :is="icon" :size="20" aria-hidden="true" /><strong class="data-value">{{
        figures[i][1].toLocaleString('vi-VN')
      }}</strong
      ><span>{{ figures[i][0] }}</span>
    </div>
  </div>
  <p class="report-note">
    Đơn vị người · Số liệu theo tin khai báo có thể trùng người. Số đang trú ẩn tính theo lượt đến trừ
    lượt đi.
  </p>
</template>
