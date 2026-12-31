<script setup>
import TicketHistory from '../components/TicketHistory.vue';
import StandingOffice from '../components/StandingOffice.vue';
import { ClipboardList, RefreshCw, MapPin, Route, Pentagon, Radius, Undo2, X } from 'lucide-vue-next';
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import UiSearchInput from '../components/UiSearchInput.vue';
import PagedGrid from '../components/PagedGrid.vue';
import RecordActions from '../components/RecordActions.vue';
import CitizenReceipts from '../components/CitizenReceipts.vue';
import { LocateFixed, RadioTower, Download } from 'lucide-vue-next';
import MapReporting from '../components/MapReporting.vue';
import { computed, watch, ref, nextTick } from 'vue';
const samePoint = ref('');
const activeHistory = ref(),
  activeId = ref('');
useWindowEvent('marker-history', async ({ detail }) => {
  if (!display.command) return;
  activeId.value = detail;
  await nextTick();
  activeHistory.value?.open();
});
const locationItems = computed(() => {
  const items = display.situationItems || [];
  return samePoint.value ? items.filter((i) => i.pointKey === samePoint.value) : items;
});
watch(
  () => [display.page, display.filter, display.query],
  () => {
    samePoint.value = '';
  }
);
const layersOpen = ref(false),
  layerSheet = ref(null);
function openLayers() {
  layerSheet.value.showModal();
  layersOpen.value = true;
}
watch(
  () => display.page,
  () => layerSheet.value?.close()
);
useWindowEvent('resize', () => {
  if (innerWidth > 800) layerSheet.value?.close();
});
const help = ref(null);
watch(
  () => display.mapVisible,
  (visible, _, cleanup) => {
    if (!visible) return;
    const positions = () => import('../maps/map-location.js').then((m) => m.refreshSharedLocations());
    void positions();
    window.addEventListener('positionschanged', positions);
    const timer = setInterval(() => {
      if (document.hidden) return;
      void positions();
      void import('../maps/map-editor.js').then((m) => m.loadMapFeatures());
    }, 30000);
    cleanup(() => {
      clearInterval(timer);
      window.removeEventListener('positionschanged', positions);
    });
  }
);

import { situationList, openTicket } from '../composables/useTriage.js';

import SiteForm from '../components/SiteForm.vue';
import { display } from '../composables/useDisplay.js';
import { locationConflict } from '../services/api.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { shallowRef } from 'vue';
const addresses = shallowRef(null),
  sites = shallowRef([]);
useWindowEvent('directoryready', ({ detail }) => {
  sites.value = detail.sites;
  addresses.value = detail.sites.map((site) => ({
    code: site.code,
    label: [site.name, site.address, locationConflict(site) ? 'Cần xác minh địa chỉ' : '']
      .filter(Boolean)
      .join(' · '),
  }));
});
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';

import LeafletCanvas from '../components/LeafletCanvas.vue';
import MapLegend from '../components/MapLegend.vue';
function suggestName(event) {
  const title = event.target.form.querySelector('#feature-name');
  if (!title.value || title.value === title.dataset.suggested) {
    title.value = {
      flag: 'Điểm tập kết lực lượng',
      person: 'Vị trí người cần hỗ trợ',
      pin: 'Điểm cần kiểm tra',
      tree: 'Cây có nguy cơ gãy đổ',
      slide: 'Khu vực có nguy cơ sạt lở',
      flood: 'Điểm ngập úng',
    }[event.target.value];
    title.dataset.suggested = title.value;
  }
}
function startReport() {
  window.dispatchEvent(new Event('openintake'));
}
function jumpToSites() {
  const field = document.getElementById('room-filter');
  field.focus({ preventScroll: true });
  field.scrollIntoView({ block: 'center' });
}
</script>
<template>
  <div id="map-intake"></div>
  <div data-view="map" class="page-heading" :hidden="display.page !== 'map'">
    <p class="eyebrow">ĐỊA BÀN</p>
    <h1>Bản đồ chung</h1>
  </div>
  <section
    aria-label="Bản đồ chung"
    class="map-panel shared-map"
    id="shared-map"
    :hidden="!display.mapVisible"
  >
    <div class="guest-map-actions" :hidden="display.page !== 'map' || display.command">
      <div id="guest-locate"></div>
      <button data-tone="primary" class="report-entry" type="button" @click="startReport">
        <RadioTower :size="18" aria-hidden="true" />
        {{ display.group === 'staff' ? 'Báo hộ người dân' : 'Báo tình trạng' }}
      </button>
    </div>
    <div class="quick-jump">
      <UiButton
        data-tone="navigate"
        type="button"
        data-view="sites"
        id="jump-sites"
        @click="jumpToSites"
        :hidden="display.page !== 'sites'"
        >Tìm điểm và xem số chỗ {{ mobile ? '↑' : '↓' }}</UiButton
      >
    </div>
    <div class="map-data layer-panel" :class="{ 'layers-open': layersOpen }">
      <UiButton
        class="layers-toggle"
        data-tone="secondary"
        type="button"
        aria-controls="map-layers"
        :aria-expanded="layersOpen"
        @click="openLayers"
        aria-haspopup="dialog"
        >Lớp bản đồ</UiButton
      >
      <h3>Lớp bản đồ và loại nguy cơ</h3>
      <dialog
        ref="layerSheet"
        class="layer-sheet"
        aria-labelledby="layer-title"
        @close="layersOpen = false"
      >
        <header>
          <h2 id="layer-title">Lớp bản đồ</h2>
          <button type="button" data-tone="neutral" @click="layerSheet.close()">Đóng</button>
        </header>
        <div id="mobile-layers"></div>
      </dialog>
      <Teleport defer to="#mobile-layers" :disabled="!layersOpen"
        ><div id="map-layers" class="layers">
          <label><UiInput type="checkbox" id="layer-areas" checked /> Tổ dân phố</label
          ><label><UiInput type="checkbox" id="layer-sites" checked /> Điểm sơ tán</label
          ><label><UiInput type="checkbox" id="layer-features" checked /> Ghim và đường</label
          ><label
            v-for="[key, label] in [
              ['flood', 'Ngập úng'],
              ['slide', 'Sạt lở'],
              ['fire', 'Cháy nổ'],
              ['tree', 'Cây nguy hiểm'],
            ]"
            :key="key"
            ><input type="checkbox" checked :data-risk="key" />{{ label }}</label
          ><label id="cabinet-layer-label"
            ><UiInput type="checkbox" id="layer-cabinets" checked /> Tủ cứu hộ</label
          >
        </div>
      </Teleport>
    </div>
    <div id="tile-warning" role="status" :hidden="!display.tileWarning">
      <span>{{ display.tileWarning }}</span>

      <UiButton data-tone="secondary" type="button" id="tile-retry" @click="display.retryTiles()"
        >Thử lại</UiButton
      >
      <UiButton
        data-tone="navigate"
        type="button"
        id="tile-directory"
        aria-controls="tile-addresses"
        :aria-expanded="display.addresses"
        @click="display.addresses = !display.addresses"
        class="secondary"
        >Danh sách điểm sơ tán</UiButton
      >
    </div>
    <ul id="tile-addresses" :hidden="!display.addresses">
      <li v-if="addresses?.length === 0">Chưa có điểm sơ tán được công bố.</li>
      <li v-for="entry in addresses" :key="entry.code">{{ entry.label }}</li>
    </ul>
    <div class="map-surface" :class="{ 'field-map': display.command }">
      <LeafletCanvas :active="!!display.mapVisible" />
      <div class="map-actions-block">
        <div id="map-draw-toolbar" class="map-tools" hidden>
          <h3>Vẽ trên bản đồ</h3>
          <div class="map-tool-actions">
            <UiButton type="button" id="draw-point"
              ><MapPin :size="18" aria-hidden="true" />Ghim điểm</UiButton
            >
            <UiButton type="button" id="draw-line"
              ><Route :size="18" aria-hidden="true" />Vẽ đường</UiButton
            >
            <UiButton type="button" id="draw-zone"
              ><Pentagon :size="18" aria-hidden="true" />Khoanh vùng</UiButton
            >
            <UiButton type="button" id="draw-radius"
              ><Radius :size="18" aria-hidden="true" />Bán kính</UiButton
            >
            <div hidden id="radius-presets" class="choice-bar"></div>
            <label id="radius-box" hidden
              >Bán kính (m)
              <UiInput
                id="radius-m"
                type="number"
                value="500"
                min="10"
                max="50000"
                required
                form="map-feature-form"
                disabled
            /></label>
            <UiButton data-tone="neutral" type="button" id="draw-undo" class="secondary"
              ><Undo2 :size="18" aria-hidden="true" />Lùi một điểm</UiButton
            >
            <UiButton data-tone="neutral" type="button" id="draw-cancel" class="secondary"
              ><X :size="18" aria-hidden="true" />Hủy</UiButton
            >
          </div>
          <p id="draw-hint" role="status" class="muted">
            Chọn công cụ rồi bấm trực tiếp trên bản đồ bên dưới.
          </p>
        </div>
      </div>
      <div class="map-tools" id="map-editor" hidden>
        <h3>Thông tin đối tượng</h3>
        <p class="muted">Chọn biểu tượng, đặt điểm trên bản đồ rồi lưu đối tượng.</p>
        <form id="map-feature-form" class="stack-form">
          <label>Tên đối tượng <UiInput id="feature-name" maxlength="200" required /></label>
          <label
            >Biểu tượng ghim
            <select id="feature-symbol" @change="suggestName">
              <option value="pin">Ghim vị trí</option>
              <option value="person">Hình người</option>
              <option value="flood">Ngập úng</option>
              <option value="slide">Sạt lở</option>
              <option value="tree">Cây dễ gãy đổ</option>
              <option value="flag">Lá cờ</option>
            </select></label
          >
          <details class="manual-coords">
            <summary>Nhập tọa độ thủ công</summary>
            <label>Vĩ độ <UiInput id="feature-lat" type="number" step="any" min="-90" max="90" /></label>
            <label
              >Kinh độ <UiInput id="feature-lng" type="number" step="any" min="-180" max="180"
            /></label>
          </details>
          <label><UiInput type="checkbox" id="feature-published" /> Hiển thị công khai</label>
          <UiButton data-tone="primary" type="submit">Lưu đối tượng</UiButton>
        </form>
        <p id="map-editor-status" role="status"></p>
      </div>
      <div id="site-editor-target" :hidden="!display.command || display.page !== 'sites'">
        <SiteForm />
      </div>
    </div>

    <MapLegend />
    <p id="map-note" class="muted">{{ display.mapNote }}</p>
    <StandingOffice v-if="display.group === 'public' && display.page === 'map'" />
    <div class="map-tools" id="position-tools" hidden>
      <details>
        <summary>Đổi vị trí địa điểm cố định</summary>
        <div class="position-row">
          <label>Địa điểm cố định<select id="fixed-place"></select></label>
          <UiButton data-tone="edit" type="button" id="move-place">Chọn lại vị trí</UiButton>
          <UiButton data-tone="neutral" type="button" class="secondary" id="cancel-place" hidden
            >Hủy</UiButton
          >
        </div>
        <p role="status" id="position-status"></p>
      </details>
    </div>
    <div class="map-tools my-position">
      <div class="location-heading">
        <h3>Vị trí của tôi</h3>
        <button
          type="button"
          class="secondary help-location"
          aria-label="Cách bật quyền vị trí trên MacBook và Windows"
          @click="help.showModal()"
        >
          i
        </button>
      </div>
      <div class="location-row">
        <div class="map-tool-actions">
          <Teleport
            defer
            to="#guest-locate"
            :disabled="
              display.group !== 'public' &&
              !(mobile && display.group === 'staff' && display.page === 'map')
            "
            ><UiButton data-tone="navigate" type="button" id="locate-me"
              ><LocateFixed :size="18" aria-hidden="true" /> Định vị tôi</UiButton
            > </Teleport
          ><UiButton data-tone="navigate" type="button" id="open-map-editor" class="secondary"
            >Mở công cụ ghim</UiButton
          >
        </div>

        <details class="share-fold">
          <summary>Chia sẻ vị trí</summary>
          <div class="share-body">
            <label class="search-label"
              >Tên hiển thị khi chia sẻ
              <UiInput id="location-name" maxlength="80" placeholder="Tên bạn muốn hiển thị"
            /></label>
            <div class="map-tool-actions">
              <UiButton type="button" id="share-location" disabled>Chia sẻ vị trí 15 phút</UiButton>
              <UiButton data-tone="neutral" type="button" id="stop-location" class="secondary" disabled
                >Dừng chia sẻ</UiButton
              >
            </div>
          </div>
        </details>
      </div>
      <p id="location-status" role="status" class="muted">
        Vị trí chỉ hiển thị trên máy bạn cho đến khi bạn chọn chia sẻ.
      </p>
      <dialog ref="help" class="entry-modal" aria-labelledby="geo-help">
        <header>
          <h2 id="geo-help">Bật quyền vị trí</h2>
          <button data-tone="neutral" type="button" class="secondary" @click="help.close()">Đóng</button>
        </header>
        <h3>MacBook</h3>
        <ol>
          <li>Mở Cài đặt hệ thống → Quyền riêng tư &amp; Bảo mật → Dịch vụ định vị và bật dịch vụ.</li>
          <li>Safari → Cài đặt → Trang web → Vị trí → Cho phép cho trang này.</li>
        </ol>
        <h3>Windows</h3>
        <p>
          Vào Cài đặt → Quyền riêng tư (hoặc Quyền riêng tư và bảo mật) → Vị trí. Bật dịch vụ vị trí và
          cho phép ứng dụng máy tính truy cập.
        </p>
        <h3>Trình duyệt</h3>
        <ol>
          <li>
            Chrome hoặc Edge → biểu tượng bên trái địa chỉ trang → Cài đặt trang web → Vị trí → Cho phép.
          </li>
          <li>Tải lại trang rồi bấm Định vị tôi. Dùng HTTPS hoặc localhost trên chính thiết bị.</li>
        </ol>
      </dialog>
      <label
        ><UiInput type="checkbox" id="show-shared-location" checked /> Hiển thị vị trí được chia
        sẻ</label
      >
    </div>
    <TicketHistory
      v-if="display.command && activeId"
      :key="activeId"
      ref="activeHistory"
      :id="activeId"
      triggerless
    />
    <MapReporting :sites="sites" v-if="display.group && !display.command && display.page === 'map'" />
    <div id="map-receipts" :hidden="display.page !== 'map'">
      <CitizenReceipts v-if="display.group === 'staff'" />
    </div>
    <section id="situation" :hidden="!display.reloadSituation || display.page !== 'map'">
      <div class="situation-heading">
        <h3>Tình hình người dân · tin đã gửi</h3>
        <span id="situation-time">{{ display.situationTime }}</span>
      </div>
      <div class="situation-controls">
        <select
          id="situation-filter"
          v-model="display.filter"
          @change="display.renderSituation()"
          aria-label="Lọc tình trạng"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="help">Cần hỗ trợ</option>
          <option value="safe">An toàn</option>
          <option value="done">Đã hỗ trợ</option>
        </select>
        <UiSearchInput
          id="situation-query"
          :model-value="display.query"
          @update:model-value="
            display.query = $event;
            display.renderSituation();
          "
          placeholder="Tìm theo tổ, mốc hoặc mã tin"
          aria-label="Tìm tin trên bản đồ"
        />
        <UiButton
          data-tone="secondary"
          type="button"
          class="secondary"
          id="situation-refresh"
          @click="display.reloadSituation()"
          ><RefreshCw :size="18" aria-hidden="true" />Cập nhật tin</UiButton
        >
      </div>
      <p id="situation-count" role="status">{{ display.situationCount }}</p>
      <h3 id="situation-title">{{ display.situationTitle || 'Danh sách tin' }}</h3>
      <UiButton v-if="samePoint" data-tone="neutral" type="button" @click="samePoint = ''"
        >Xem lại tất cả tin</UiButton
      >
      <div ref="situationList" id="situation-list">
        <PagedGrid :items="locationItems" label="Tin người dân" :size="6" v-slot="{ rows }"
          ><div v-for="item in rows" :key="item.id" class="situation-entry">
            <div class="ticket-line">
              <span>{{ item.label }}</span
              ><strong class="data-value">{{ item.people }} người</strong>
              <strong v-if="item.alert" class="late-case">{{ item.alert }}</strong>
            </div>
            <strong class="data-value">{{
              [item.area, item.landmark].filter(Boolean).join(' · ') || 'Chưa rõ địa điểm'
            }}</strong>
            <span v-if="item.description">{{ item.description }}</span>
            <small
              >Mã tin <strong class="data-value">{{ item.id.slice(0, 8) }}</strong></small
            >
            <div class="ticket-actions">
              <UiButton
                type="button"
                data-tone="navigate"
                :disabled="item.disabled"
                @click="item.onclick?.()"
              >
                <MapPin :size="18" aria-hidden="true" />{{
                  item.disabled ? 'Cần định vị' : 'Xem vị trí'
                }}
              </UiButton>
              <TicketHistory v-if="display.command" :id="item.id" />
              <UiButton
                v-if="!samePoint && item.samePoint > 1"
                type="button"
                data-tone="secondary"
                @click="samePoint = item.pointKey"
                ><MapPin aria-hidden="true" :size="18" />Xem {{ item.samePoint }} tin cùng vị
                trí</UiButton
              >
              <UiButton
                v-if="item.needsHelp && display.command"
                data-tone="primary"
                type="button"
                @click="openTicket(item.id)"
              >
                <ClipboardList :size="18" aria-hidden="true" />Xử lý tin
              </UiButton>
            </div>
          </div>
        </PagedGrid>
      </div>
    </section>
    <details class="map-data" :hidden="!['staff', 'command'].includes(display.group)">
      <summary>Dữ liệu địa bàn</summary>
      <div class="data-exchange" id="map-downloads">
        <select id="map-dataset" aria-label="Danh sách tải xuống">
          <option value="sites">Điểm sơ tán</option>
          <option value="cabinets">Tủ cứu hộ</option>
          <option value="areas">Tổ dân phố</option>
          <option value="map_features">Ghim và đường</option>
        </select>
        <UiButton data-tone="export" id="map-download" class="secondary" type="button"
          ><Download :size="17" aria-hidden="true" /> Tải CSV</UiButton
        >
        <UiButton data-tone="navigate" id="manage-data" type="button" hidden
          >Quản lý và nhập dữ liệu</UiButton
        >
        <span role="status" id="map-download-status"></span>
      </div>
    </details>
    <section class="saved-features" :hidden="!display.command || display.page !== 'map'">
      <h3 id="features-heading">Đối tượng bản đồ</h3>
      <RecordActions />
      <div id="map-feature-list" role="region" aria-labelledby="features-heading"></div>
      <nav class="feature-pages number-pages" aria-label="Phân trang đối tượng">
        <button type="button" id="features-prev" class="secondary" aria-label="Trang trước">«</button
        ><strong id="features-page" aria-live="polite"></strong
        ><button type="button" id="features-next" class="secondary" aria-label="Trang sau">»</button>
      </nav>
    </section>
  </section>
</template>
