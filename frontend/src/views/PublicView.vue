<script setup>
import CitizenReceipts from '../components/CitizenReceipts.vue';

import { areaOptions, display } from '../composables/useDisplay.js';
import HarborScene from '../components/HarborScene.vue';
import {
  RadioTower,
  ArrowRight,
  MapPin,
  Megaphone,
  MapPinned,
  Building2,
  PhoneCall,
  Phone,
  ChevronRight,
} from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';

import UiDropdown from '../components/UiDropdown.vue';
import WeatherPress from '../components/WeatherPress.vue';
import PublicNotices from '../components/PublicNotices.vue';
import { useCitizen } from '../composables/useCitizen.js';
import { usePublicDirectory } from '../composables/usePublicDirectory.js';
import PublicSite from '../components/PublicSite.vue';
const {
  draft,
  feedback,
  visible,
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
  open,
  step,
  choose,
  locate,
  send,
} = useCitizen();
const { show, areaRows, areaStatus, siteRows, siteStatus, loadAreas, loadSites } =
  usePublicDirectory(check);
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
        <h1>Phòng thủ dân sự {{ display.unit || 'Hồng Bàng' }}</h1>
      </div>
      <p>
        Thông tin và hướng dẫn dành cho người dân trên địa bàn {{ display.unit || 'phường Hồng Bàng' }}.
      </p>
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
        phường · {{ duty }}</a
      >
    </nav>
    <Teleport defer to="#staff-intake" :disabled="display.group !== 'staff'"
      ><a
        class="citizen-status-cta"
        href="#citizen-status-form"
        id="citizen-status-open"
        @click.prevent="open"
      >
        <RadioTower aria-hidden="true" :size="25" /><strong>Báo tình trạng của tôi</strong
        ><span id="citizen-intake-state">{{ intake }}</span
        ><ArrowRight aria-hidden="true" :size="21" />
      </a>
      <section
        class="citizen-status-panel"
        ref="panel"
        id="citizen-status-panel"
        aria-labelledby="citizen-status-title"
        :hidden="!visible"
      >
        <h2 id="citizen-status-title">
          {{
            display.group === 'staff' ? 'Báo tình trạng người dân' : 'Bạn và gia đình có an toàn không?'
          }}
        </h2>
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
            <UiButton id="citizen-locate" @click="locate" type="button" class="secondary">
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
              Đính kèm vị trí của tôi
            </UiButton>
            <UiButton type="button" class="secondary" :hidden="!attached" @click="detach"
              >Bỏ tọa độ đính kèm</UiButton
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
        <p id="citizen-status-result" role="status" aria-live="polite">{{ result }}</p>
        <p class="public-data-note">
          Ban chỉ huy và cán bộ phụ trách sẽ nhận tin cùng vị trí bạn đính kèm. Không ghi số giấy tờ cá
          nhân.
        </p>
      </section> </Teleport
    ><CitizenReceipts v-if="display.group === 'public'" />
    <nav class="public-quick-actions" aria-label="Tra cứu nhanh">
      <a href="#public-sites" id="quick-sites" @click.prevent="show('public-sites')"
        ><span aria-hidden="true"><MapPin :size="20" /></span><strong>Tìm điểm sơ tán</strong
        ><small>Xem danh sách địa điểm</small></a
      >
      <a href="#public-notices" id="quick-alerts" @click.prevent="show('public-notices')"
        ><span aria-hidden="true"><Megaphone :size="20" /></span><strong>Xem thông báo</strong
        ><small>Cập nhật từ địa phương</small></a
      >
    </nav>
    <div class="portal-section-title"><h2>Thông tin địa phương</h2></div>
    <div class="public-cards">
      <article>
        <Building2 :size="19" aria-hidden="true" />
        <h2>Địa bàn dân phố</h2>
        <p>Tìm tên tổ dân phố trong danh sách địa bàn.</p>
        <UiButton
          type="button"
          id="public-areas-open"
          @click.prevent="show('public-areas')"
          class="secondary"
          >Xem danh sách<ChevronRight :size="15" aria-hidden="true"
        /></UiButton>
      </article>
      <article>
        <Megaphone :size="19" aria-hidden="true" />
        <h2>Thông báo công khai</h2>
        <p>Xem thông tin đã công bố bên dưới.</p>
        <a href="#public-notices" id="public-notices-link" @click.prevent="show('public-notices')"
          >Xem thông báo</a
        >
      </article>
      <article>
        <MapPinned :size="19" aria-hidden="true" />
        <h2>Thông tin sơ tán</h2>
        <p>Tra cứu địa chỉ và đường đến điểm sơ tán.</p>
        <UiButton
          type="button"
          id="public-sites-open"
          @click.prevent="show('public-sites')"
          class="secondary"
          >Xem điểm sơ tán<ChevronRight :size="15" aria-hidden="true"
        /></UiButton>
      </article>
      <article>
        <Phone :size="19" aria-hidden="true" />
        <h2>Liên hệ hỗ trợ</h2>
        <p>Khi cần hỗ trợ khẩn cấp, hãy liên hệ lực lượng chức năng tại địa phương.</p>
      </article>
    </div>
    <UiDropdown
      ref="public-areas"
      id="public-areas"
      @toggle="$event.target.open && loadAreas()"
      class="public-directory"
    >
      <summary>Danh sách tổ dân phố</summary>
      <ol id="public-area-list">
        <li v-if="areaStatus">{{ areaStatus }}</li>
        <li v-for="row in areaRows" v-else :key="row.code">{{ row.name }}</li>
      </ol>
    </UiDropdown>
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
    <section>
      <h2>Thông báo công khai</h2>
      <PublicNotices ref="public-notices" /><WeatherPress />
    </section>
    <a class="public-login" href="#page/login">Đăng nhập cán bộ</a>
  </section>
</template>
