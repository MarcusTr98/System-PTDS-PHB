<script setup>
import PartnerMap from '../components/PartnerMap.vue';
import { getData } from '../services/api.js';
import PublicPartners from '../components/PublicPartners.vue';
import HelpSuggestion from '../components/HelpSuggestion.vue';
import { Hospital, ChevronRight } from 'lucide-vue-next';
const supportBook = ref();
import { fieldPhoto } from '../services/fieldPhoto.js';
import { Camera, Trash2 } from 'lucide-vue-next';
const reading = ref(false),
  photoError = ref('');
async function attachPhoto(e) {
  const file = e.target.files[0];
  if (!file) return;
  reading.value = true;
  photoError.value = '';
  try {
    draft.photo = await fieldPhoto(file);
  } catch {
    photoError.value = 'Không đọc được ảnh. Chọn ảnh khác dưới 12 MB.';
  } finally {
    reading.value = false;
    e.target.value = '';
  }
}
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
const medicalSites = ref([]),
  medicalError = ref(false);
watch(
  () => display.page,
  async (page, _, cleanup) => {
    let current = true;
    cleanup(() => {
      current = false;
    });
    medicalSites.value = [];
    medicalError.value = false;
    if (page !== 'public') return;
    try {
      const { rows } = await getData('/api/public-partners');
      if (current)
        medicalSites.value = rows
          .filter((r) => r.category === 'Y tế' && r.point)
          .map((r) => ({ ...r, details: { address: r.address, approximate: r.approximate } }));
    } catch {
      if (current) medicalError.value = true;
    }
  },
  { immediate: true }
);

import { RadioTower, Map, MapPin, Building2, PhoneCall } from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';

import UiDropdown from '../components/UiDropdown.vue';
import PortalNews from '../components/PortalNews.vue';
import { useCitizen } from '../composables/useCitizen.js';
import { usePublicDirectory } from '../composables/usePublicDirectory.js';
import PublicSite from '../components/PublicSite.vue';
const {
  draft,
  needs,
  receipt,
  retry,
  feedback,
  visible,
  open,
  attached,
  pointRole,
  confirmed,
  qrId,
  chooseMap,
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
    <p id="exercise-note" :hidden="!exercise">Chỉ gọi số khẩn cấp khi có sự cố thật.</p>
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
        <span id="duty-example" :hidden="!exercise || !!duty">Trực ban phường · Chưa có số liên hệ</span>
      </nav>
    </div>
    <PortalNews>
      <section id="citizen-services" aria-labelledby="services-title">
        <h2 id="services-title">Truy cập nhanh</h2>
        <nav aria-label="Truy cập nhanh" class="service-grid">
          <a href="#page/map/report" @click.prevent="open" id="citizen-status-open" data-tone="primary">
            <RadioTower aria-hidden="true" :size="18" />
            <strong>Báo tình trạng</strong>
            <small id="citizen-intake-state">{{ intake }}</small>
            <ChevronRight aria-hidden="true" :size="18" />
          </a>
          <a href="#page/map">
            <Map :size="18" aria-hidden="true" />Xem bản đồ
            <ChevronRight aria-hidden="true" :size="18" />
          </a>
          <a href="#public-sites" id="quick-sites" @click.prevent="show('public-sites')">
            <MapPin :size="18" aria-hidden="true" />Tìm điểm sơ tán
            <ChevronRight aria-hidden="true" :size="18" />
          </a>
          <a href="#support-title" class="support-link" @click.prevent="supportBook.open()">
            <Hospital :size="18" aria-hidden="true" />Tra cứu cơ sở
            <ChevronRight aria-hidden="true" :size="18" />
          </a>
          <a href="#public-areas" id="quick-areas" @click.prevent="directory">
            <Building2 :size="18" aria-hidden="true" />Tra cứu tổ dân phố
            <ChevronRight aria-hidden="true" :size="18" />
          </a>
        </nav>
      </section>
    </PortalNews>
    <section
      v-if="medicalSites.length || medicalError"
      id="public-health"
      aria-labelledby="health-heading"
    >
      <h2 id="health-heading">Bản đồ cơ sở y tế</h2>
      <p v-if="medicalError" role="alert">Chưa tải được ghim y tế. Kiểm tra kết nối và tải lại trang.</p>
      <template v-else>
        <p>Chọn dấu thập đỏ để xem tên và địa chỉ. Hãy xác nhận nơi tiếp nhận trước khi đến.</p>
        <PartnerMap :units="medicalSites" />
      </template>
    </section>
    <PublicPartners ref="supportBook" />
    <Teleport defer to="#map-intake">
      <dialog
        @close="visible = false"
        class="citizen-status-panel entry-modal"
        ref="panel"
        id="citizen-status-panel"
        aria-labelledby="citizen-status-title"
        :hidden="!visible"
      >
        <header>
          <h2 id="citizen-status-title">
            {{ display.group === 'staff' ? 'Báo hộ người dân' : 'Bạn và gia đình có an toàn không?' }}
          </h2>
          <button data-tone="neutral" type="button" class="secondary" @click="visible = false">
            Đóng
          </button>
        </header>
        <p class="qr-context" v-if="qrId" role="status">
          <strong class="data-value" v-if="qrId === incident">{{ intake }}</strong>
          <span v-else-if="incident">Mã QR thuộc sự kiện khác. Hãy quét lại mã đang trình chiếu.</span>
          <span v-else>{{ intake }}</span>
        </p>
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
          <fieldset v-if="condition === 'can_ho_tro'" class="quick-report">
            <legend>Sự cố cần hỗ trợ</legend>
            <label v-for="kind in ['Cháy nổ', 'Ngập lụt', 'Khác', '']" :key="kind">
              <input type="radio" name="incident-kind" v-model="draft.caseKind" :value="kind" />
              {{ kind || 'Chưa rõ' }}
            </label>
          </fieldset>
          <HelpSuggestion
            v-if="condition === 'can_ho_tro'"
            :kind="draft.caseKind"
            :exercise="exercise"
            @directory="supportBook.open($event)"
          />
          <div v-if="!condition" class="case-actions">
            <UiButton type="button" data-tone="secondary" @click="chooseMap('fire')"
              ><MapPin :size="18" aria-hidden="true" />Báo cháy nổ</UiButton
            >
            <UiButton type="button" data-tone="secondary" @click="chooseMap('flood')"
              ><MapPin :size="18" aria-hidden="true" />Báo ngập lụt</UiButton
            >
          </div>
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
              Gắn vị trí của tôi
            </UiButton>
            <UiButton
              data-tone="neutral"
              type="button"
              class="secondary"
              :hidden="!attached"
              @click="detach"
              >Bỏ vị trí</UiButton
            >
            <UiButton
              v-if="condition === 'can_ho_tro'"
              type="button"
              data-tone="navigate"
              @click="chooseMap('scene')"
              ><MapPin :size="18" aria-hidden="true" />Ghim nơi xảy ra sự cố</UiButton
            >
            <p v-if="attached">
              Vị trí sẽ gửi ·
              <strong class="data-value">{{
                pointRole === 'scene' ? 'Nơi xảy ra sự cố' : 'Vị trí người báo'
              }}</strong>
            </p>
            <p id="citizen-location-status" role="status">{{ feedback }}</p>
            <label v-if="qrId && attached" class="qr-point-check">
              <input
                id="qr-confirm-point"
                type="checkbox"
                v-model="confirmed"
                required
                aria-describedby="citizen-location-status"
              />
              Tôi đã kiểm tra vị trí sẽ gửi
            </label>
          </div>
          <fieldset v-if="condition === 'can_ho_tro'" class="quick-report">
            <legend>Cần giúp gì? (chọn nhiều nếu cần)</legend>
            <label
              v-for="need in ['Bị mắc kẹt', 'Có người bị thương', 'Cần sơ tán', 'Cần nước uống']"
              :key="need"
            >
              <input type="checkbox" v-model="needs" :value="need" />{{ need }}
            </label>
          </fieldset>
          <UiAreaSelect
            id="citizen-area"
            v-model="draft['citizen-area']"
            label="Tổ dân phố (nếu biết)"
            empty="Chưa rõ tổ"
          />
          <UiField
            id="citizen-landmark"
            label="Địa chỉ hoặc mốc (nếu cần)"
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
          <div v-if="condition === 'can_ho_tro'">
            <label
              ><Camera :size="18" aria-hidden="true" />Ảnh hiện trường (chỉ BCH xem)<input
                type="file"
                accept="image/*"
                :disabled="reading || sending"
                @change="attachPhoto"
            /></label>
            <p v-if="photoError" role="alert">{{ photoError }}</p>
            <template v-if="draft.photo"
              ><img width="112" :src="draft.photo" alt="Ảnh hiện trường đính kèm" /><UiButton
                type="button"
                data-tone="danger"
                @click="draft.photo = ''"
                ><Trash2 :size="18" aria-hidden="true" />Bỏ ảnh</UiButton
              ></template
            >
          </div>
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
            :disabled="sending || reading || (!!qrId && qrId !== incident)"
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
          <HelpSuggestion
            v-if="receipt.help && !condition"
            :kind="receipt.kind"
            :exercise="exercise"
            @directory="supportBook.open($event)"
          />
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

<style scoped>
.qr-context {
  margin: 0 0 12px;
  font-size: 14px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.send-receipt .data-value {
  overflow-wrap: anywhere;
}

#citizen-status-form .quick-report,
.citizen-place {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  min-width: 0;
  border: 0;
  padding: 0;
  margin: 0;
}
.quick-report legend {
  font-weight: 600;
  margin-bottom: 8px;
}
#citizen-status-form .quick-report label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  cursor: pointer;
  padding: 8px;
  border: 1px solid #d4e5ee;
  border-radius: 8px;
  font-size: 15px;
  line-height: 1.5;
}
.quick-report input {
  width: 20px;
  height: 20px;
  flex: none;
  margin: 0;
  accent-color: #00766e;
}
#citizen-status-form .quick-report label:has(:checked) {
  background: #eff8f8;
  border-color: #00766e;
  color: #006861;
  font-weight: 600;
}
.quick-report label:focus-within {
  outline: 2px solid #0968ad;
}
.citizen-place > :is(p, label) {
  grid-column: 1/-1;
  margin: 0;
}
.citizen-place > p:empty {
  display: none;
}
#citizen-status-form .citizen-place button {
  width: 100%;
  min-width: 0;
  margin: 0;
  white-space: normal;
  height: auto;
  padding: 8px;
  gap: 6px;
}
#citizen-locate:only-of-type,
.citizen-place:has(button[hidden]:last-of-type) #citizen-locate {
  grid-column: 1/-1;
}
@media (min-width: 769px) {
  #citizen-status-form .quick-report {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
