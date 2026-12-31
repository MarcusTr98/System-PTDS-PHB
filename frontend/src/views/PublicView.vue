<script setup>
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import UiField from '../components/UiField.vue';
import UiAreaSelect from '../components/UiAreaSelect.vue';
import UiNumberStepper from '../components/UiNumberStepper.vue';
import UiSearchInput from '../components/UiSearchInput.vue';
import { ref, computed, watch } from 'vue';
import PageNumbers from '../components/PageNumbers.vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { locationConflict } from '../services/api.js';
const origin = ref(null);
useWindowEvent('routeorigin', (e) => (origin.value = e.detail));
const orderedSites = computed(() => {
  if (!mobile.value || !origin.value) return siteRows.value;
  const point = L.latLng(origin.value);
  const distance = (s) =>
    s.latitude == null || s.longitude == null || locationConflict(s)
      ? Infinity
      : point.distanceTo([s.latitude, s.longitude]);
  return [...siteRows.value].sort((a, b) => distance(a) - distance(b));
});
const query = ref(''),
  page = ref(1);
const clean = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const matches = computed(() =>
  areaRows.value.filter((r) => clean(r.name + ' ' + r.code).includes(clean(query.value.trim())))
);
watch(query, () => (page.value = 1));
function directory() {
  query.value = '';
  page.value = 1;
  show('public-areas');
}

import CitizenReceipts from '../components/CitizenReceipts.vue';

import { display } from '../composables/useDisplay.js';

import { RadioTower, Map, MapPin, Building2, PhoneCall } from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';

import UiDropdown from '../components/UiDropdown.vue';
import PortalNews from '../components/PortalNews.vue';
import { useCitizen } from '../composables/useCitizen.js';
import { usePublicDirectory } from '../composables/usePublicDirectory.js';
import PublicSite from '../components/PublicSite.vue';
const {
  draft,
  receipt,
  retry,
  feedback,
  visible,
  open,
  attached,
  detach,
  intake,
  incident,
  result,
  sending,
  duty,
  exercise,
  condition,
  people,
  check,

  choose,
  locate,
  send,
} = useCitizen();
const { show, areaRows, areaStatus, siteRows, siteStatus, siteFailed, loadSites } =
  usePublicDirectory(check);
</script>
<template>
  <section id="public-home" class="public-home" data-view="public" :hidden="display.page !== 'public'">
    <p id="exercise-note" :hidden="!exercise">
      Diễn tập · Chỉ dùng dữ liệu mẫu. Không gọi thử các số khẩn cấp.
    </p>
    <div class="emergency-row">
      <div class="call-hint"><PhoneCall :size="17" aria-hidden="true" /> Gọi khẩn cấp</div>
      <nav class="urgent-calls" aria-label="Gọi khẩn cấp">
        <svg class="call-symbol" aria-hidden="true" width="0" height="0">
          <symbol id="call-icon" viewBox="0 0 24 24">
            <path
              d="M5 3h3l2 5-2.5 2.5a16 16 0 0 0 6 6L16 14l5 2v3a2 2 0 0 1-2.2 2A18 18 0 0 1 3 5.2 2 2 0 0 1 5 3Z"
            />
          </symbol>
        </svg>
        <a href="tel:112"
          ><b
            ><svg aria-hidden="true" width="18" height="18"><use href="#call-icon" /></svg>112</b
          >Cứu nạn</a
        >
        <a href="tel:113"
          ><b
            ><svg aria-hidden="true" width="18" height="18"><use href="#call-icon" /></svg>113</b
          >Công an</a
        >
        <a href="tel:114"
          ><b
            ><svg aria-hidden="true" width="18" height="18"><use href="#call-icon" /></svg>114</b
          >Cứu hỏa</a
        >
        <a href="tel:115"
          ><b
            ><svg aria-hidden="true" width="18" height="18"><use href="#call-icon" /></svg>115</b
          >Cấp cứu</a
        >
        <span id="duty-example" :hidden="!exercise || !!duty"
          >Trực ban phường · 09076400xx (số mẫu)</span
        >
      </nav>
    </div>
    <PortalNews>
      <section id="citizen-services" aria-labelledby="services-title">
        <h2 id="services-title">Truy cập nhanh</h2>
        <nav aria-label="Truy cập nhanh" class="service-grid">
          <a href="#page/map/report" @click.prevent="open" id="citizen-status-open" data-tone="primary">
            <RadioTower aria-hidden="true" :size="20" /><strong>Báo tình trạng</strong>
            <small id="citizen-intake-state">{{ intake }}</small>
          </a>
          <a href="#page/map"
            ><Map :size="20" aria-hidden="true" /><strong>Xem bản đồ</strong
            ><small>Định vị và tìm đường</small></a
          >
          <a href="#public-sites" id="quick-sites" @click.prevent="show('public-sites')"
            ><MapPin :size="20" aria-hidden="true" /><strong>Tìm điểm sơ tán</strong
            ><small>Tra cứu địa điểm</small></a
          >
          <a href="#public-areas" id="quick-areas" @click.prevent="directory"
            ><Building2 :size="20" aria-hidden="true" /><strong>Tra cứu tổ dân phố</strong
            ><small>Tìm theo tên hoặc mã</small></a
          >
        </nav>
      </section>
    </PortalNews>
    <Teleport defer to="#map-intake">
      <dialog
        @close="visible = false"
        class="citizen-status-panel entry-modal"
        ref="panel"
        id="citizen-status-panel"
        aria-labelledby="citizen-status-title"
        :hidden="!visible"
      >
        <p v-if="exercise" class="exercise-intake">Diễn tập · Dữ liệu mẫu</p>
        <header>
          <h2 id="citizen-status-title">
            {{ display.group === 'staff' ? 'Báo hộ người dân' : 'Bạn và gia đình có an toàn không?' }}
          </h2>
          <button data-tone="neutral" type="button" class="secondary" @click="visible = false">
            Đóng
          </button>
        </header>
        <form
          ref="citizenForm"
          id="citizen-status-form"
          @submit.prevent="send"
          @change="choose"
          class="stack-form"
        >
          <fieldset class="status-choices" aria-label="Chọn tình trạng">
            <label
              ><input v-model="condition" type="radio" name="condition" value="can_ho_tro" required />
              Cần hỗ trợ</label
            >
            <label
              ><input v-model="condition" type="radio" name="condition" value="an_toan" required /> An
              toàn</label
            >
          </fieldset>
          <label class="urgent-toggle"
            ><input
              class="min-w-[0]"
              type="checkbox"
              id="citizen-urgent"
              v-model="draft['citizen-urgent']"
            />
            Có người đang gặp nguy hiểm đến tính mạng</label
          >
          <UiNumberStepper id="citizen-people" prefix="people" label="Số người" v-model="people" />
          <div class="citizen-place">
            <UiButton
              data-tone="secondary"
              id="citizen-locate"
              @click="locate"
              type="button"
              class="secondary"
            >
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <circle cx="12" cy="12" r="8" />
                <circle cx="12" cy="12" r="3" />
                <path d="M12 0v4m0 16v4M0 12h4m16 0h4" />
              </svg>
              Gắn vị trí
            </UiButton>
            <UiButton
              data-tone="neutral"
              type="button"
              class="secondary"
              :hidden="!attached"
              @click="detach"
              >Bỏ vị trí</UiButton
            >
            <p id="citizen-location-status" role="status">{{ feedback }}</p>
          </div>
          <UiAreaSelect
            id="citizen-area"
            v-model="draft['citizen-area']"
            label="Tổ dân phố (nếu biết)"
            empty="Chưa rõ tổ"
          />
          <UiField
            id="citizen-landmark"
            label="Địa chỉ hoặc mốc gần bạn"
            autocomplete="off"
            v-model="draft['citizen-landmark']"
            :limit="200"
            placeholder="Ví dụ: Cổng chợ, số nhà, tên đường"
          />
          <template v-if="condition === 'can_ho_tro'">
            <UiField
              label="Số gọi lại (khuyến khích)"
              id="citizen-callback"
              type="tel"
              :autocomplete="display.group === 'public' ? 'tel' : 'off'"
              :limit="20"
              v-model="draft.callback"
              hint="Chỉ Ban Chỉ huy xử lý tin được xem số này."
              placeholder="Nhập số bắt đầu bằng 0 hoặc +84"
            />
            <label v-if="!attached && !draft.callback.trim() && !draft['citizen-landmark'].trim()">
              <input type="checkbox" required v-model="draft.unknownLocation" />
              Tôi không thể cung cấp vị trí, mốc hoặc số gọi lại. Vẫn gửi để báo nguy dù lực lượng có thể
              không tìm được tôi.
            </label>
          </template>
          <UiDropdown ref="extra" id="citizen-extra">
            <summary>Thêm lời nhắn (nếu cần)</summary>
            <UiField
              label="Lời nhắn"
              id="citizen-details"
              multiline
              :limit="1000"
              v-model="draft['citizen-details']"
              placeholder="Bạn cần hỗ trợ gì?"
          /></UiDropdown>
          <UiButton
            type="submit"
            id="citizen-submit"
            :data-incident="incident || undefined"
            :busy="sending"
            :disabled="sending"
            >{{
              condition === 'can_ho_tro'
                ? 'Gửi yêu cầu hỗ trợ'
                : condition === 'an_toan'
                  ? 'Báo an toàn'
                  : 'Gửi tình trạng'
            }}</UiButton
          >
        </form>
        <p
          id="citizen-status-result"
          :class="{ 'pending-result': receipt && !receipt.sent }"
          role="status"
          aria-live="polite"
        >
          {{ result }}
        </p>
        <section v-if="receipt" class="send-receipt" aria-live="polite">
          <strong v-if="!receipt.sent" role="alert">Tin chưa được máy chủ xác nhận</strong>
          <p>
            Giữ kín mã tra cứu <strong class="data-value">{{ receipt.code }}</strong>
          </p>
          <template v-if="!receipt.sent">
            <UiButton type="button" data-tone="primary" :busy="sending" @click="retry"
              >Thử gửi lại</UiButton
            >
            <a data-tone="navigate" :href="'tel:' + (duty || '112')">Gọi {{ duty || '112' }}</a>
          </template>
        </section>
        <p class="public-data-note">
          BCH và cán bộ phụ trách nhận tin cùng vị trí nếu có. Không ghi số giấy tờ cá nhân.
        </p>
      </dialog></Teleport
    >
    <Teleport defer to="#map-receipts"><CitizenReceipts v-if="display.group === 'public'" /></Teleport>
    <dialog ref="public-areas" id="public-areas" class="entry-modal" aria-labelledby="area-title">
      <header>
        <h2 id="area-title">Danh sách tổ dân phố</h2>
        <button
          data-tone="neutral"
          type="button"
          class="secondary"
          @click="$event.currentTarget.closest('dialog').close()"
        >
          Đóng
        </button>
      </header>
      <label class="mobile-only" for="guest-area-query">Tìm tổ dân phố</label
      ><UiSearchInput
        id="guest-area-query"
        aria-label="Tìm tổ dân phố"
        v-model="query"
        placeholder="Tìm tên hoặc mã tổ"
      />
      <p v-if="!areaStatus" role="status">{{ matches.length }} tổ dân phố</p>
      <ol id="public-area-list" :start="(page - 1) * 12 + 1">
        <li v-if="areaStatus">{{ areaStatus }}</li>
        <li v-else-if="!matches.length">
          {{ query ? 'Không tìm thấy tổ phù hợp.' : 'Chưa có tổ dân phố.' }}
        </li>
        <li v-for="row in matches.slice((page - 1) * 12, page * 12)" v-else :key="row.code">
          {{ row.name }}
        </li>
      </ol>
      <PageNumbers
        label="Tổ dân phố"
        :pages="Math.ceil(matches.length / 12)"
        :page="page"
        @move="page = $event"
      />
    </dialog>
    <section ref="public-sites" id="public-sites" tabindex="-1" class="public-directory">
      <h2>Danh mục điểm sơ tán</h2>
      <UiButton v-if="siteFailed" type="button" data-tone="secondary" @click="loadSites"
        >Thử lại</UiButton
      >
      <p class="public-data-note">Xác nhận điểm đang tiếp nhận trước khi di chuyển.</p>
      <ul id="public-site-list" class="list">
        <li v-if="siteStatus">{{ siteStatus }}</li>
        <PublicSite v-for="site in orderedSites" v-else :key="site.code" :site="site" />
      </ul>
    </section>
  </section>
</template>
