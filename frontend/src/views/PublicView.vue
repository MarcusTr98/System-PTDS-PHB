<script setup>
import { ref, computed, watch } from 'vue';
import PageNumbers from '../components/PageNumbers.vue';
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

import { areaOptions, display } from '../composables/useDisplay.js';
import HarborScene from '../components/HarborScene.vue';
import { RadioTower, ArrowRight, MapPin, Building2, PhoneCall } from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';

import UiDropdown from '../components/UiDropdown.vue';
import WeatherPress from '../components/WeatherPress.vue';
import PublicNotices from '../components/PublicNotices.vue';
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
  step,
  choose,
  locate,
  send,
} = useCitizen();
const { show, areaRows, areaStatus, siteRows, siteStatus, loadSites } = usePublicDirectory(check);
</script>
<template>
  <section id="public-home" class="public-home" data-view="public" :hidden="display.page !== 'public'">
    <header class="portal-heading">
      <HarborScene />
      <div class="public-brand">
        <div class="portal-label">Cổng thông tin người dân</div>
        <img
          :src="display.logo || '/icon-192.png'"
          width="68"
          height="68"
          :alt="display.logo ? display.unit || 'Logo đơn vị' : 'Quốc huy Việt Nam'"
        />
        <h1>Hệ thống phòng thủ dân sự phường Hồng Bàng</h1>
      </div>
    </header>
    <p id="exercise-note" :hidden="!exercise">
      Diễn tập · Chỉ dùng dữ liệu mẫu. Không gọi thử các số khẩn cấp.
    </p>
    <div class="call-hint">
      <PhoneCall :size="17" aria-hidden="true" /> Gọi khẩn cấp <small>Chạm vào số để gọi</small>
    </div>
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
      <span id="duty-example" :hidden="!exercise || !!duty">Trực ban phường · 09076400xx (số mẫu)</span>
      <a id="duty-call" :hidden="!duty" :href="duty ? 'tel:' + duty : undefined"
        ><svg aria-hidden="true" width="18" height="18"><use href="#call-icon" /></svg>Gọi trực ban
        phường · <strong class="data-value">{{ duty }}</strong></a
      >
    </nav>
    <a class="citizen-status-cta" href="#page/map/report" @click.prevent="open" id="citizen-status-open">
      <RadioTower aria-hidden="true" :size="25" /><strong>Báo tình trạng</strong
      ><span id="citizen-intake-state">{{ intake }}</span
      ><ArrowRight aria-hidden="true" :size="21" />
    </a>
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
          <div class="people-row">
            <label for="citizen-people">Số người</label>
            <div class="people-controls">
              <UiButton
                type="button"
                id="people-less"
                aria-label="Giảm một người"
                :disabled="!(people > 1)"
                @click="step(-1)"
                >−</UiButton
              >
              <input
                class="min-w-[0]"
                id="citizen-people"
                v-model="people"
                type="number"
                min="1"
                max="1000"
                required
                inputmode="numeric"
              />
              <UiButton
                type="button"
                id="people-more"
                :disabled="people >= 1000"
                @click="step(1)"
                aria-label="Thêm một người"
                >+</UiButton
              >
            </div>
          </div>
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
          <label
            >Tổ dân phố (nếu biết)
            <select id="citizen-area" v-model="draft['citizen-area']">
              <option value="">Chưa rõ tổ</option>
              <option
                v-for="item in areaOptions"
                :key="item.id"
                :value="item.id"
                :selected="display.staffArea === item.id"
              >
                {{ item.name }}
              </option>
            </select>
          </label>
          <label
            >Địa chỉ hoặc mốc gần bạn
            <input
              class="min-w-[0]"
              id="citizen-landmark"
              v-model="draft['citizen-landmark']"
              maxlength="200"
              placeholder="Ví dụ: Cổng chợ, số nhà, tên đường"
            />
          </label>
          <template v-if="condition === 'can_ho_tro'">
            <label
              >Số gọi lại (khuyến khích)
              <input
                id="citizen-callback"
                type="tel"
                autocomplete="tel"
                maxlength="16"
                v-model.trim="draft.callback"
                pattern="(?:0|\+84)[1-9][0-9]{8,9}"
                title="Nhập số liền nhau, bắt đầu bằng 0 hoặc +84"
              />
              <small>Chỉ Ban Chỉ huy xử lý tin được xem số này.</small>
            </label>
            <label v-if="!attached && !draft.callback && !draft['citizen-landmark'].trim()">
              <input type="checkbox" required v-model="draft.unknownLocation" />
              Tôi không thể cung cấp vị trí, mốc hoặc số gọi lại. Vẫn gửi để báo nguy dù lực lượng có thể
              không tìm được tôi.
            </label>
          </template>
          <UiDropdown ref="extra" id="citizen-extra">
            <summary>Thêm lời nhắn (nếu cần)</summary>
            <textarea
              aria-label="Lời nhắn"
              id="citizen-details"
              v-model="draft['citizen-details']"
              maxlength="1000"
              placeholder="Bạn cần hỗ trợ gì?"
            ></textarea>
          </UiDropdown>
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
    <nav class="public-quick-actions" aria-label="Tra cứu nhanh">
      <a href="#public-sites" id="quick-sites" @click.prevent="show('public-sites')"
        ><span aria-hidden="true"><MapPin :size="20" /></span><strong>Tìm điểm sơ tán</strong
        ><small>Xem danh sách địa điểm</small></a
      >
      <a href="#public-areas" id="quick-areas" @click.prevent="directory"
        ><span aria-hidden="true"><Building2 :size="20" /></span><strong>Tổ dân phố</strong
        ><small>Tra cứu địa bàn</small></a
      >
    </nav>
    <section class="portal-news">
      <h2>Thông báo của phường</h2>
      <PublicNotices />
    </section>
    <details class="press-archive">
      <summary>Xem tin báo chí về thời tiết</summary>
      <WeatherPress />
    </details>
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
      <input
        type="search"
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
    <UiDropdown
      ref="public-sites"
      id="public-sites"
      @toggle="$event.target.open && loadSites()"
      class="public-directory"
    >
      <summary>Danh mục điểm sơ tán</summary>
      <p class="public-data-note">Xác nhận điểm đang tiếp nhận trước khi di chuyển.</p>
      <ul id="public-site-list" class="list">
        <li v-if="siteStatus">{{ siteStatus }}</li>
        <PublicSite v-for="site in siteRows" v-else :key="site.code" :site="site" />
      </ul>
    </UiDropdown>
  </section>
</template>
