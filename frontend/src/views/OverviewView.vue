<script setup>
import { display, refreshDirectory } from '../composables/useDisplay.js';
import DutyQueue from '../components/DutyQueue.vue';
import HarborScene from '../components/HarborScene.vue';
import { shallowRef } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
const counts = shallowRef({});
useWindowEvent('directoryready', ({ detail }) => {
  counts.value = detail.counts;
});
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';
import UiDropdown from '../components/UiDropdown.vue';
import { updated, breakdown } from '../composables/useDispatch.js';
import { useIncident, metrics } from '../composables/useIncident.js';
const { incident, busy, message, change } = useIncident();
</script>
<template>
  <div data-view="overview" :hidden="display.page !== 'overview'">
    <section class="hero">
      <HarborScene />
      <div class="hero-copy">
        <p class="hero-kicker">
          <span></span> Hệ Thống Phòng Thủ Dân Sự - Hồng Bàng, Hải Phòng, Việt Nam
        </p>
        <h1>Tổng quan địa bàn</h1>
      </div>
      <svg
        class="hero-art"
        viewBox="0 0 520 220"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="linefade">
            <stop stop-color="#76c9b5" stop-opacity="0" />
            <stop offset="1" stop-color="#a0dfca" stop-opacity=".65" />
          </linearGradient>
        </defs>
        <g id="contours" fill="none" stroke="url(#linefade)" stroke-width="1.2">
          <path v-for="d in display.contours" :key="d" :d="d" />
        </g>
        <circle cx="392" cy="89" r="4" fill="#efc77c" />
        <circle cx="392" cy="89" r="10" fill="none" stroke="#efc77c" opacity=".65" />
      </svg>
      <UiButton
        id="refresh"
        :disabled="display.loading"
        @click="refreshDirectory"
        aria-label="Cập nhật"
        title="Cập nhật"
        class="hero-button"
        type="button"
        ><svg><use href="#i-refresh" /></svg>Cập nhật</UiButton
      >
    </section>
    <DutyQueue :incident="incident" />
    <div class="dash-heading">
      <h2>Tình hình sự kiện</h2>
      <span id="dash-time"></span>
    </div>
    <div id="dash-cards"></div>
    <small class="muted"
      >Ba chỉ số hỗ trợ và an toàn tính theo tin khai báo. Số đang trú ẩn tính riêng theo lượt đến và
      đi.</small
    >
    <div id="capacity-alerts" role="status"></div>
    <section id="unclaimed" hidden></section>
    <section class="hour-panel">
      <div class="panel-heading">
        <h2>Diễn biến theo giờ</h2>
        <select id="hour-range" aria-label="Khoảng thời gian">
          <option value="6">6 giờ qua</option>
          <option value="12">12 giờ qua</option>
          <option value="24">24 giờ qua</option>
        </select>
      </div>
      <div class="hour-key"><span>Cần hỗ trợ</span><span>Báo an toàn</span><span>Đã hỗ trợ</span></div>
      <div id="hour-chart"></div>
      <p id="hour-detail"></p>
      <small
        >Đơn vị người · Giờ Việt Nam. Hai cột đầu theo giờ gửi và trạng thái cập nhật gần nhất, gồm cả
        tin đã xử lý. Cột cuối theo giờ hoàn thành.</small
      >
    </section>
    <section class="incident-panel">
      <div>
        <p class="eyebrow">SỰ KIỆN HIỆN TẠI</p>
        <h2 id="incident-name">{{ incident?.name ?? 'Chưa mở sự kiện' }}</h2>
      </div>
      <form
        id="incident-form"
        :hidden="!!incident"
        @submit.prevent="change('hien-tai', $event.currentTarget)"
        class="inline-form"
      >
        <label
          >Tên sự kiện
          <UiInput
            id="incident-title"
            maxlength="200"
            required
            placeholder="Ví dụ: Mưa lớn trên địa bàn"
        /></label>
        <label
          >Loại sự kiện <UiInput id="incident-type" maxlength="80" required placeholder="Ví dụ: Mưa lớn"
        /></label>
        <UiButton type="submit" :disabled="busy">Mở sự kiện</UiButton>
      </form>
      <UiDropdown id="compound" :hidden="!incident"
        ><summary>+ Thêm thiên tai đồng thời</summary>
        <form
          id="compound-form"
          @submit.prevent="change('bo-sung', $event.currentTarget)"
          class="inline-form"
        >
          <label
            >Loại thiên tai bổ sung<UiInput
              id="extra-type"
              required
              maxlength="60"
              placeholder="Ví dụ: Sạt lở"
          /></label>
          <UiButton :disabled="busy">Thêm vào đợt này</UiButton>
        </form>
        <small>Dùng chung tin cầu cứu, lượt sơ tán và báo cáo của đợt hiện tại.</small></UiDropdown
      >
      <UiButton
        id="close-incident"
        class="secondary"
        type="button"
        :hidden="!incident"
        :disabled="busy"
        @click="change('ket-thuc')"
        >Kết thúc sự kiện</UiButton
      >
      <p id="incident-message" role="status">{{ message }}</p>
    </section>
    <div class="dash-grid">
      <section>
        <div class="panel-heading">
          <h2>Địa bàn cần hỗ trợ</h2>
          <a href="#page/reports">Chi tiết →</a>
        </div>
        <div id="dash-areas"></div>
      </section>
      <section>
        <div class="panel-heading">
          <h2>Người tại điểm sơ tán</h2>
          <a href="#page/areas/sites">Ghi lượt →</a>
        </div>
        <div id="dash-sites"></div>
      </section>
    </div>
    <UiDropdown class="csv-panel"
      ><summary>Thông tin trực ban và danh mục</summary>
      <p>
        Tin cầu cứu mở <b id="metric-sos">{{ metrics.sos }}</b> · Lệnh đang phát
        <b id="metric-orders">{{ metrics.orders }}</b> · Đang trú ẩn
        <b id="metric-people">{{ metrics.people }}</b>
        <span v-if="metrics.response_seconds != null">
          · Trung bình tiếp nhận {{ metrics.response_seconds }} giây</span
        >
        <span v-if="metrics.handling_seconds != null">
          · Trung bình xử lý {{ metrics.handling_seconds }} giây</span
        >
      </p>
      <span id="summary-updated">{{ updated }}</span>
      <div id="rescue-summary" class="summary-bars">
        <template v-if="updated"
          ><div v-for="item in breakdown" :key="item.label" class="summary-item">
            <span>{{ item.label }} · {{ item.count }}</span>
            <div class="summary-track">
              <div class="summary-fill" :style="{ width: item.width }"></div>
            </div></div
        ></template>
      </div>
      <p>
        <b id="count-areas" class="tabular-nums">{{ counts.areas }}</b> tổ dân phố ·
        <b id="count-sites" class="tabular-nums">{{ counts.sites }}</b> điểm sơ tán ·
        <b id="count-cabinets" class="tabular-nums">{{ counts.cabinets }}</b> tủ cứu hộ
      </p>
    </UiDropdown>
  </div>
</template>
