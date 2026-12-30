<script setup>
import { openTicket } from '../composables/useTriage.js';
import UiButton from './UiButton.vue';
import { ref, watch } from 'vue';
import { snapshotData as data, timestamp, selectMetric, useHours } from '../composables/useDashboard.js';
const { hours, range } = useHours();
const current = ref(0),
  chart = ref(null);
watch(
  () => hours.value.map((h) => h.text).join('|'),
  () => {
    current.value = hours.value.length - 1;
    if (chart.value) chart.value.scrollLeft = chart.value.scrollWidth;
  },
  { flush: 'post' }
);
function focus(code) {
  sessionStorage.setItem('focus-site', code);
}
</script>
<template>
  <div class="dash-heading">
    <h2>Tình hình sự kiện</h2>
    <span id="dash-time">{{ timestamp }}</span>
  </div>
  <div id="dash-cards">
    <a
      v-for="[title, total, key] in data?.metrics"
      :key="key"
      :href="key === 'sites' ? '#page/areas/sites' : '#page/map'"
      :class="'dash-' + key"
      @click="selectMetric(key)"
      >{{ title }} ↗<strong>{{ data.incident ? total.toLocaleString('vi-VN') : '—' }}</strong></a
    >
  </div>
  <small class="muted"
    >Ba chỉ số hỗ trợ và an toàn tính theo tin khai báo. Số đang trú ẩn tính riêng theo lượt đến và
    đi.</small
  >
  <div id="capacity-alerts" role="status">
    <template v-if="data?.incident"
      ><a
        v-for="site in data.warnings"
        :key="site.code"
        href="#page/areas/sites"
        :class="site.occupied >= site.capacity ? 'at-limit' : 'near-limit'"
        @click="focus(site.code)"
        >{{ site.name }} ·
        {{
          site.occupied > site.capacity
            ? 'Vượt sức chứa'
            : site.occupied === site.capacity
              ? 'Hết chỗ'
              : 'Gần đầy'
        }}
        · {{ site.occupied }}/{{ site.capacity }} người ↗</a
      ><small>{{
        data.unknown
          ? data.unknown + ' điểm cần xác nhận sức chứa.'
          : 'Cảnh báo khi số người đạt 90% sức chứa.'
      }}</small></template
    >
  </div>
  <section id="unclaimed" :hidden="!data?.waiting.length">
    <a href="#page/rescue">{{ data?.waiting.length }} tin chưa tiếp nhận →</a>
    <div v-for="r in data?.waiting.slice(0, 3)" :key="r.id">
      <div class="waiting-info">
        <strong>{{ r.area || 'Chưa rõ tổ' }}</strong> <span v-if="r.urgent">Khẩn cấp</span>
      </div>
      <span>{{ r.people_count }} người</span>
      <time :datetime="r.created_at">{{ new Date(r.created_at).toLocaleTimeString('vi-VN') }}</time>
      <UiButton type="button" data-tone="navigate" @click="openTicket(r.id)">{{
        r.area ? 'Xử lý tin' : 'Gán tổ'
      }}</UiButton>
    </div>
  </section>
  <section class="hour-panel">
    <div class="panel-heading">
      <h2>Diễn biến theo giờ</h2>
      <select id="hour-range" v-model.number="range" aria-label="Khoảng thời gian">
        <option value="6">6 giờ qua</option>
        <option value="12">12 giờ qua</option>
        <option value="24">24 giờ qua</option>
      </select>
    </div>
    <div class="hour-key"><span>Cần hỗ trợ</span><span>Báo an toàn</span><span>Đã hỗ trợ</span></div>
    <div id="hour-chart" ref="chart">
      <template v-if="!hours.length">Mở sự kiện để theo dõi diễn biến.</template
      ><button
        v-for="(bin, index) in hours"
        :key="index"
        type="button"
        :title="bin.text"
        :aria-label="bin.text"
        :class="{ current: index === current }"
        @click="current = index"
        @focus="current = index"
        @mouseenter="current = index"
      >
        <span v-for="(height, k) in bin.heights" :key="k" :style="{ height }"></span
        ><small>{{ bin.label }}</small>
      </button>
    </div>
    <p id="hour-detail">{{ hours[current]?.text }}</p>
    <small
      >Đơn vị người · Giờ Việt Nam. Hai cột đầu theo giờ gửi và trạng thái cập nhật gần nhất, gồm cả tin
      đã xử lý. Cột cuối theo giờ hoàn thành.</small
    >
  </section>
</template>
