<script setup>
import { defineAsyncComponent } from 'vue';
const CommandBoard = defineAsyncComponent(() => import('../components/CommandBoard.vue'));
import IncidentQr from '../components/IncidentQr.vue';
import SituationSummary from '../components/SituationSummary.vue';
import SituationBars from '../components/SituationBars.vue';

import { display, refreshDirectory } from '../composables/useDisplay.js';
import { dutyCount } from '../composables/useDispatch.js';
import HarborScene from '../components/HarborScene.vue';
import { shallowRef } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
const counts = shallowRef({});
useWindowEvent('directoryready', ({ detail }) => {
  counts.value = detail.counts;
});
import UiButton from '../components/UiButton.vue';

import UiDropdown from '../components/UiDropdown.vue';
import { updated, breakdown } from '../composables/useDispatch.js';
import { useIncident, metrics } from '../composables/useIncident.js';
const { draft, incident, busy, message, change } = useIncident();
</script>
<template>
  <div data-view="overview" :hidden="display.page !== 'overview'">
    <section class="hero">
      <HarborScene />
      <div class="hero-copy">
        <p class="hero-kicker">
          <span></span>
          Hệ thống phòng thủ dân sự phường Hồng Bàng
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
        data-tone="secondary"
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
    <nav class="dispatch-links" aria-label="Điều hành nhanh">
      <a href="#page/rescue"
        >Trực ban ngoài sự kiện <b>{{ dutyCount ?? '…' }} tin chờ</b></a
      >
      <a href="#page/orders"
        >Lệnh đang phát <b>{{ metrics.orders ?? '—' }}</b></a
      >
      <a href="#page/map">Bản đồ địa bàn ↗</a>
    </nav>
    <SituationSummary />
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
          <input
            class="min-w-[0]"
            id="incident-title"
            v-model="draft['incident-title']"
            maxlength="200"
            required
            placeholder="Ví dụ: Mưa lớn trên địa bàn"
        /></label>
        <label
          >Loại sự kiện
          <input
            class="min-w-[0]"
            id="incident-type"
            v-model="draft['incident-type']"
            maxlength="80"
            required
            placeholder="Ví dụ: Mưa lớn"
        /></label>
        <UiButton data-tone="primary" type="submit" :disabled="busy">Mở sự kiện</UiButton>
      </form>
      <CommandBoard
        v-if="display.command && incident && display.page === 'overview'"
        :key="incident.id"
        :incident="incident.id"
      />
      <IncidentQr
        v-if="incident && display.page === 'overview'"
        :key="incident.id"
        :incident="incident"
      />
      <UiDropdown ref="compound" id="compound" :hidden="!incident"
        ><summary>Bổ sung thiên tai trong cùng sự kiện</summary>
        <form
          id="compound-form"
          @submit.prevent="change('bo-sung', $event.currentTarget)"
          class="inline-form"
        >
          <label
            >Loại thiên tai bổ sung<input
              class="min-w-[0]"
              id="extra-type"
              v-model="draft['extra-type']"
              required
              maxlength="60"
              placeholder="Ví dụ: Sạt lở"
          /></label>
          <UiButton data-tone="primary" :disabled="busy">Thêm vào đợt này</UiButton>
        </form>
        <small>Dùng chung tin cầu cứu, lượt sơ tán và báo cáo của đợt hiện tại.</small></UiDropdown
      >
      <UiButton
        data-tone="danger"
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
        <SituationBars id="dash-areas" />
      </section>
      <section>
        <div class="panel-heading">
          <h2>Người tại điểm sơ tán</h2>
          <a href="#page/areas/sites">Ghi lượt →</a>
        </div>
        <SituationBars id="dash-sites" sites />
      </section>
    </div>
    <UiDropdown class="csv-panel"
      ><summary>Thông tin trực ban và danh mục</summary>
      <p>
        Tin cầu cứu mở <b id="metric-sos">{{ metrics.sos }}</b>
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
