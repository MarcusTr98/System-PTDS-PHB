<script setup>
import { officeAddress, officeFeature, officeDirections } from '../services/officeLocation.js';
import EmergencyEditor from '../components/EmergencyEditor.vue';
import AlertList from '../components/AlertList.vue';
import PortalArticles from '../components/PortalArticles.vue';
import AlertBell from '../components/AlertBell.vue';
import { logout } from '../services/admin.js';
import { useApplication } from '../composables/useApplication.js';
useApplication();
import { computed, defineAsyncComponent } from 'vue';
const PartnersView = defineAsyncComponent(() => import('../views/PartnersView.vue'));
import PortalTools from '../components/PortalTools.vue';
import { portalSearch, goToSection } from '../services/portal.js';
const citizen = computed(() => !display.group || display.group === 'public');

import { useTriage, fresh } from '../composables/useTriage.js';
useTriage();
import ShelterCheckIn from '../components/ShelterCheckIn.vue';
import { display } from '../composables/useDisplay.js';
import {
  Route,
  PhoneCall,
  LogOut,
  UserRound,
  Layers3,
  ChevronDown,
  Bell,
  LayoutDashboard,
  Siren,
  ClipboardList,
  Map,
  ChartNoAxesCombined,
  UsersRound,
  Settings,
  LogIn,
  Landmark,
  RadioTower,
  Newspaper,
  X,
  Ellipsis,
} from 'lucide-vue-next';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import { ChevronRight } from 'lucide-vue-next';
import PublicView from '../views/PublicView.vue';
import LoginView from '../views/LoginView.vue';
import WarningsView from '../views/WarningsView.vue';
import WorkspacesView from '../views/WorkspacesView.vue';
import OverviewView from '../views/OverviewView.vue';
import PhoneBook from '../components/PhoneBook.vue';
import MapView from '../views/MapView.vue';
import ReportsView from '../views/ReportsView.vue';
import RescueView from '../views/RescueView.vue';
import OrdersView from '../views/OrdersView.vue';
import SitesView from '../views/SitesView.vue';
import AreasView from '../views/AreasView.vue';
import CabinetsView from '../views/CabinetsView.vue';
import SystemView from '../views/SystemView.vue';
import DirectoryEditor from '../components/DirectoryEditor.vue';
import StaffView from '../views/StaffView.vue';
import UiButton from '../components/UiButton.vue';
import UiDropdown from '../components/UiDropdown.vue';
import UiBadge from '../components/UiBadge.vue';
import UiToast from '../components/UiToast.vue';
import UiTabs from '../components/UiTabs.vue';
import LocalClock from '../components/LocalClock.vue';
const portalTitle = ['Hệ thống thông tin', 'Ban Chỉ huy phòng thủ dân sự'];
const unitName = computed(() => display.unit || 'Phường Hồng Bàng');
const year = new Date().getFullYear();
function scrollHome() {
  portalSearch.value = '';
  if (display.page === 'public') window.scrollTo({ top: 0 });
}
function navigation(key, mobile = false) {
  const active = display.parent === key;
  return {
    hidden: !display.pages?.includes(key) || (mobile && display.command),
    class: { active },
    'aria-current': active ? 'page' : undefined,
    onClick: key === 'public' ? scrollHome : key === 'areas' ? undefined : display.closeDrawer,
  };
}
</script>
<template>
  <ShelterCheckIn />
  <svg xmlns="http://www.w3.org/2000/svg" class="sprite" aria-hidden="true">
    <symbol id="i-grid" viewBox="0 0 24 24">
      <rect x="3" y="3" width="8" height="8" rx="2" />
      <rect x="14" y="3" width="7" height="8" rx="2" />
      <rect x="3" y="14" width="8" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </symbol>
    <symbol id="i-pulse" viewBox="0 0 24 24"><path d="M3 12h4l3-8 4 16 3-8h4" /></symbol>
    <symbol id="i-file" viewBox="0 0 24 24"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7" /></symbol>
    <symbol id="i-pin" viewBox="0 0 24 24">
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z" />
      <circle cx="12" cy="10" r="2.5" />
    </symbol>
    <symbol id="i-users" viewBox="0 0 24 24">
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5v1" />
    </symbol>
    <symbol id="i-bell" viewBox="0 0 24 24">
      <path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 20h4" />
    </symbol>
    <symbol id="i-map" viewBox="0 0 24 24">
      <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15" />
    </symbol>
    <symbol id="i-refresh" viewBox="0 0 24 24"><path d="M20 8a8 8 0 1 0 1 6M20 3v5h-5" /></symbol>
    <symbol id="i-more" viewBox="0 0 24 24">
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </symbol>
    <symbol id="i-building" viewBox="0 0 24 24">
      <path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6M9 9h6" />
    </symbol>
  </svg>
  <UiButton
    v-if="!citizen"
    id="menu-toggle"
    class="menu-toggle"
    type="button"
    :aria-label="display.expanded ? 'Thu gọn menu' : 'Mở menu'"
    :title="display.expanded ? 'Thu gọn menu' : 'Mở menu'"
    :aria-expanded="!!display.expanded"
    aria-controls="sidebar"
    @click="display.toggleMenu?.()"
  >
    <X v-if="display.drawer" :size="20" aria-hidden="true" /><ChevronRight v-else aria-hidden="true" />
  </UiButton>
  <div class="app-layout" :class="{ portal: citizen }">
    <aside v-if="!citizen" class="sidebar" id="sidebar" aria-label="Điều hướng chính">
      <a class="identity" :href="'#page/' + display.home" @click="display.closeDrawer?.()">
        <img class="brand-mark" :src="display.logo || '/icon-192.png'" width="48" height="48" alt="" />
        <span
          ><strong>Hệ thống <span>phòng thủ dân sự</span></strong
          ><small>{{ unitName }}</small></span
        >
      </a>
      <div v-if="!display.command" class="nav-caption">ĐIỀU HƯỚNG</div>
      <nav class="side-nav" :class="{ 'command-nav': display.command }">
        <a href="#page/overview" data-nav="overview" v-bind="navigation('overview')"
          ><LayoutDashboard aria-hidden="true" />Tổng quan</a
        >
        <small v-if="display.command" class="nav-group">Trực ban</small>
        <a href="#page/rescue" data-nav="rescue" v-bind="navigation('rescue')"
          ><Siren aria-hidden="true" />Tiếp nhận cầu cứu</a
        >
        <a href="#page/map" data-nav="map" v-bind="navigation('map')"
          ><Map aria-hidden="true" />Bản đồ chung</a
        >
        <small v-if="display.command" class="nav-group">Điều hành</small>
        <a href="#page/orders" data-nav="orders" v-bind="navigation('orders', false)"
          ><ClipboardList aria-hidden="true" />Lệnh điều hành</a
        >
        <a href="#page/articles" data-nav="articles" v-bind="navigation('articles')"
          ><Newspaper aria-hidden="true" />Thông tin và tuyên truyền</a
        >
        <a href="#page/reports" data-nav="reports" v-bind="navigation('reports')"
          ><ChartNoAxesCombined aria-hidden="true" />Báo cáo</a
        >
        <small v-if="display.command" class="nav-group">Địa bàn và lực lượng</small>
        <UiDropdown
          class="area-menu"
          :open="display.directory"
          data-nav="areas"
          v-bind="navigation('areas')"
        >
          <summary><Layers3 aria-hidden="true" />Địa bàn và cứu hộ</summary>
          <UiTabs label="Địa bàn và cứu hộ">
            <a
              data-section="areas"
              :aria-current="display.page === 'areas' ? 'page' : undefined"
              @click="display.closeDrawer?.()"
              href="#page/areas"
              >Tổ dân phố</a
            >
            <a
              data-section="sites"
              :aria-current="display.page === 'sites' ? 'page' : undefined"
              @click="display.closeDrawer?.()"
              href="#page/areas/sites"
              >Điểm sơ tán</a
            >
            <a
              data-section="cabinets"
              :aria-current="display.page === 'cabinets' ? 'page' : undefined"
              @click="display.closeDrawer?.()"
              href="#page/areas/cabinets"
              >Tủ cứu hộ tại cầu</a
            >
            <a
              data-section="partners"
              :aria-current="display.page === 'partners' ? 'page' : undefined"
              @click="display.closeDrawer?.()"
              href="#page/areas/partners"
              >Cơ quan, đơn vị và cơ sở</a
            >
          </UiTabs>
        </UiDropdown>
        <a href="#page/staff" data-nav="staff" v-bind="navigation('staff')"
          ><UsersRound aria-hidden="true" />Cán bộ</a
        >
        <a href="#page/public" data-nav="public" v-bind="navigation('public')"
          ><Landmark aria-hidden="true" />Cổng thông tin</a
        >
      </nav>
      <div class="side-footer">
        <span class="status-dot"></span>
        <div>
          <strong>{{
            { public: 'Cổng thông tin', command: 'Ban chỉ huy', staff: 'Cán bộ tác nghiệp' }[
              display.group
            ]
          }}</strong>
        </div>
      </div>
    </aside>
    <UiButton
      v-if="!citizen"
      id="drawer-scrim"
      class="drawer-scrim"
      aria-label="Đóng menu"
      :hidden="!display.drawer"
      @click="display.closeDrawer?.()"
    ></UiButton>
    <div class="workspace">
      <PortalTools v-if="citizen" />
      <header v-if="citizen" class="civic-banner">
        <div class="public-brand">
          <img
            :src="display.logo || '/icon-192.png'"
            width="92"
            height="92"
            :alt="display.logo ? display.unit || 'Logo đơn vị' : 'Quốc huy Việt Nam'"
          />
          <div>
            <p>{{ portalTitle[0] }}<br />{{ portalTitle[1] }}</p>
            <component
              :is="display.page === 'public' ? 'h1' : 'div'"
              id="unit-name"
              class="unit-title"
              >{{ unitName }}</component
            >
          </div>
        </div>
      </header>
      <header class="topbar">
        <nav v-if="citizen" class="portal-nav" aria-label="Điều hướng chính">
          <a href="#page/public" v-bind="navigation('public')"
            ><Landmark aria-hidden="true" />Trang chủ</a
          >
          <a
            class="section-link"
            href="#page/public"
            @click.prevent="goToSection(portalSearch.trim() ? 'news-index' : 'top-news')"
            >Tin tức</a
          >
          <a class="section-link" href="#page/public" @click.prevent="goToSection('ward-notices')"
            >Thông báo</a
          >
          <a href="#page/map" v-bind="navigation('map')"><Map aria-hidden="true" />Bản đồ</a>
          <a class="mobile-section" href="#page/public" @click.prevent="goToSection('public-sites')"
            >Điểm sơ tán</a
          >
          <a
            class="report-link"
            :class="{ 'mobile-section': display.page !== 'public' }"
            href="#page/map/report"
            ><RadioTower aria-hidden="true" />Báo tình trạng</a
          >
        </nav>
        <div v-else class="header-title">
          <b id="greeting"
            ><template v-if="display.staff"
              >Xin chào, Đồng chí
              <strong class="data-value">{{
                display.staff.personalName || display.staff.name
              }}</strong></template
            ><template v-else>Xin chào bạn</template></b
          ><LocalClock /><span class="page-path"
            ><ChevronRight :size="15" aria-hidden="true" /><strong id="current-page">{{
              display.title
            }}</strong></span
          >
        </div>
        <div id="weather"><b>Hải Phòng · Đang cập nhật…</b><small>Open-Meteo</small></div>
        <div class="top-actions">
          <AlertBell v-if="display.command || display.group === 'staff'" />
          <UiDropdown id="account-menu" :class="{ 'new-alerts': fresh.length }" :hidden="!display.staff">
            <summary :aria-label="'Menu tài khoản · ' + fresh.length + ' tin chưa đọc'">
              <UiBadge id="account-avatar">{{ display.initials }}</UiBadge><span id="account-name">{{
                display.staff?.personalName || display.staff?.name
              }}</span
              ><ChevronDown :size="15" aria-hidden="true" />
            </summary>
            <div class="account-options">
              <a class="account-tool" href="#page/jobs"><ClipboardList :size="18" />Công việc</a>
              <a class="account-tool" href="#page/notifications"><Bell :size="18" />Hộp tin</a>
              <a class="account-tool" href="#page/profile"><UserRound :size="18" />Cá nhân</a>
              <a class="account-tool" href="#page/system" data-nav="system" v-bind="navigation('system')"
                ><Settings :size="18" />Quản trị hệ thống</a
              >
              <button
                id="staff-logout"
                class="account-tool"
                data-tone="neutral"
                type="button"
                @click="logout"
              >
                <LogOut :size="18" aria-hidden="true" />Đăng xuất
              </button>
            </div>
          </UiDropdown>
          <a class="header-login" href="#page/login"><LogIn :size="16" aria-hidden="true" />Đăng nhập</a>
        </div>
      </header>
      <main>
        <AlertList v-if="citizen" />
        <p v-if="display.readOnly" role="status">
          Bản xem trước chỉ đọc · Dữ liệu công khai từ Neon. Không thể đăng nhập hoặc gửi tin tại đây.
        </p>
        <div class="live-strip">
          <div class="connection-strip">
            <span id="connection-status" role="status"></span
            ><UiButton id="sync-pending" class="text-button" type="button">Gửi tin chờ</UiButton>
          </div>
          <UiDropdown id="pending-panel" class="pending-panel" hidden>
            <summary id="pending-summary">Tin chờ gửi</summary>
            <div id="pending-list"></div>
          </UiDropdown>
          <p
            id="status"
            :hidden="display.live === 'true' && display.status?.startsWith('Cập nhật lúc ')"
            class="load-status"
            role="status"
            aria-live="polite"
          >
            {{ display.status }}
          </p>
          <div id="live-state" :data-live="display.live" role="status">{{ display.liveMessage }}</div>
        </div>
        <UiButton
          type="button"
          class="secondary"
          id="refresh-pending"
          :hidden="display.pendingHidden !== false"
          @click="display.retryUpdates?.()"
          >Có thay đổi · Cập nhật sau khi lưu</UiButton
        >
        <UiToast id="page-load-status" class="load-status" :hidden="!display.pageStatus">{{
          display.pageStatus
        }}</UiToast>
        <PublicView />
        <LoginView />
        <WorkspacesView />
        <div :hidden="display.parent !== 'articles'">
          <div class="page-heading">
            <h1>Thông tin và tuyên truyền</h1>
            <a href="/?guest=1#page/public" target="_blank" rel="noopener">Xem cổng thông tin ↗</a>
          </div>
          <UiTabs label="Thông tin và tuyên truyền" class="publication-tabs">
            <a
              v-for="[key, label, icon] in [
                ['articles', 'Tin bài', Newspaper],
                ['warnings', 'Thông báo', Bell],
                ['emergency', 'Cảnh báo khẩn cấp', Siren],
              ]"
              :key="key"
              :href="'#page/' + key"
              :aria-current="display.page === key ? 'page' : undefined"
              :data-tone="display.page === key ? 'primary' : 'neutral'"
              ><component :is="icon" :size="18" aria-hidden="true" />{{ label }}</a
            >
          </UiTabs>
          <div v-if="display.command" data-view="articles" :hidden="display.page !== 'articles'">
            <PortalArticles />
          </div>
          <WarningsView /><EmergencyEditor v-if="display.command" />
        </div>
        <OverviewView />
        <PhoneBook />
        <MapView />
        <ReportsView />
        <RescueView />
        <OrdersView />
        <SitesView />
        <AreasView />
        <PartnersView v-if="display.page === 'partners'" />
        <CabinetsView />
        <SystemView />
        <StaffView /><DirectoryEditor />
      </main>
      <footer class="site-footer" :class="{ 'management-footer': !citizen }">
        <template v-if="citizen">
          <div class="footer-brand">
            <img :src="display.logo || '/icon-192.png'" width="56" height="56" alt="" />
            <div>
              <strong>{{ portalTitle[0] }}<br />{{ portalTitle[1] }}</strong
              ><span>{{ unitName }}</span>
            </div>
          </div>
          <address>
            <strong>{{ officeFeature.name }}</strong>{{ officeAddress }}
            <a
              class="office-directions"
              data-tone="navigate"
              :href="officeDirections"
              target="_blank"
              rel="noopener noreferrer"
              ><Route :size="18" aria-hidden="true" />Chỉ đường trên Google Maps</a
            >
          </address>
          <nav aria-label="Liên kết cuối trang">
            <strong>Liên kết nhanh</strong>
            <a href="#page/public" @click="scrollHome">Trang chủ</a>
            <a href="#page/map">Bản đồ</a>
            <a href="#page/login">Đăng nhập</a>
          </nav>
          <div class="portal-contact">
            <strong>Trực ban phường</strong
            ><a v-if="display.dutyPhone" :href="'tel:' + display.dutyPhone"
              ><PhoneCall :size="18" aria-hidden="true" /><b>{{ display.dutyPhone }}</b></a
            >
            <a href="#page/map/report">Báo tình trạng</a>
          </div></template
        >
        <template v-else>
          <address>
            <strong>{{ officeFeature.name }}</strong><a
              :href="officeDirections"
              target="_blank"
              rel="noopener noreferrer"
              ><Route :size="18" aria-hidden="true" />{{ officeAddress }}</a
            >
          </address>
          <div class="management-links">
            <a v-if="display.dutyPhone" :href="'tel:' + display.dutyPhone"
              ><PhoneCall :size="18" aria-hidden="true" />Trực ban {{ display.dutyPhone }}</a
            >
            <a href="/?guest=1#page/public" target="_blank" rel="noopener"
              ><Landmark :size="18" aria-hidden="true" />Cổng thông tin</a
            >
          </div>
        </template>
        <small id="copyright"
          >© {{ year }} · {{ citizen ? portalTitle.join(' ') : 'Hệ thống phòng thủ dân sự' }}
          {{ unitName }}</small
        >
      </footer>
    </div>
  </div>
  <nav v-if="!citizen" class="mobile-nav" aria-label="Điều hướng nhanh">
    <a href="#page/overview" data-nav="overview" v-bind="navigation('overview')"
      ><LayoutDashboard aria-hidden="true" />Tổng quan</a
    >
    <a href="#page/rescue" data-nav="rescue" v-bind="navigation('rescue')"
      ><Siren aria-hidden="true" />Cầu cứu</a
    >
    <a href="#page/orders" data-nav="orders" v-bind="navigation('orders', true)"
      ><ClipboardList aria-hidden="true" />Lệnh</a
    >
    <a
      v-if="display.group === 'staff'"
      href="#page/jobs"
      :aria-current="
        display.page === 'workspaces' && display.workspaceTab === 'jobs' ? 'page' : undefined
      "
      ><ClipboardList />Công việc</a
    >
    <a href="#page/map" data-nav="map" v-bind="navigation('map')"><Map aria-hidden="true" />Bản đồ</a>
    <a
      v-if="display.group === 'staff'"
      href="#page/notifications"
      :aria-current="
        display.page === 'workspaces' && display.workspaceTab === 'inbox' ? 'page' : undefined
      "
      ><Bell />Hộp tin</a
    >

    <UiButton
      data-tone="neutral"
      id="mobile-more"
      @click="display.openDrawer?.()"
      type="button"
      aria-label="Mở thêm mục"
      aria-controls="sidebar"
      :aria-expanded="!!display.drawer"
      ><Ellipsis :size="20" aria-hidden="true" />Thêm</UiButton
    >
  </nav>
  <ConfirmDialog />
</template>

<style scoped>
#sidebar.sidebar {
  padding: 12px 8px 16px;
}
#sidebar .side-footer {
  align-items: center;
  gap: 8px;
  padding: 12px 8px 0;
}
#sidebar .side-footer .status-dot {
  margin: 0;
}
#sidebar .side-nav {
  display: flex;
  flex-direction: column;
  gap: 4px;
  overflow-y: auto;
  min-height: 0;
  overscroll-behavior: contain;
  padding-block: 0 8px;
}
#sidebar .side-nav > * {
  flex-shrink: 0;
}
#sidebar .command-nav .nav-group {
  font-size: 13px;
  letter-spacing: 0.04em;
  font-weight: 650;
  margin: 8px 8px 4px;
  color: var(--muted);
  opacity: 1;
}
#sidebar .side-nav > a {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 10px 8px;
  border-radius: 8px;
}
#sidebar .side-nav > a[aria-current] {
  background: #0968ad;
  color: white;
}
#sidebar .side-nav > a:not([aria-current]):hover {
  background: #eff8f8;
  color: #006861;
}
#sidebar .side-nav > a:last-child {
  margin-top: 12px;
}
</style>

<style scoped>
.publication-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}
.publication-tabs a {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 8px;
  padding: 8px 12px;
  min-height: 44px;
  font-weight: 600;
  text-decoration: none;
  font-size: 15px;
  background: #f1f5f9;
  color: #415e72;
}
.publication-tabs a[aria-current] {
  background: #00766e;
  color: white;
}
.publication-tabs a:hover {
  filter: brightness(0.92);
}
@media (max-width: 768px) {
  .publication-tabs a {
    flex: auto;
  }
}
#sidebar .identity {
  padding: 4px 4px 16px;
  flex: none;
  align-items: center;
  margin-bottom: 12px;
  gap: 8px;
  border-bottom: 1px solid var(--line);
  text-decoration: none;
}
#sidebar .identity > span {
  min-width: 0;
  overflow-wrap: anywhere;
}
#sidebar .identity strong span {
  display: block;
  text-wrap: balance;
}
#sidebar .identity strong {
  font-size: 16px;
  line-height: 1.35;
  color: var(--ink);
}
#sidebar .identity small {
  display: block;
  margin-top: 4px;
  color: var(--muted);
}
#sidebar .side-nav > a,
#sidebar .side-nav summary {
  font-size: 15px;
  line-height: 1.4;
  text-wrap: balance;
}
#sidebar .side-nav svg {
  flex: none;
  width: 18px;
  height: 18px;
  stroke-width: 2;
}
@media (min-width: 801px) and (max-width: 1100px) {
  #sidebar .identity strong,
  #sidebar .side-nav > a,
  #sidebar .side-nav summary {
    font-size: 14px;
  }
  #sidebar .identity .brand-mark {
    width: 40px;
    height: 40px;
  }
}
@media (max-width: 768px) {
  #sidebar.sidebar {
    padding: calc(12px + env(safe-area-inset-top)) 12px calc(16px + env(safe-area-inset-bottom));
  }
  #sidebar .identity {
    gap: 12px;
    padding: 4px 4px 16px;
  }
  #sidebar .side-nav > a,
  #sidebar .side-nav summary {
    min-height: 48px;
    padding: 12px;
    gap: 12px;
  }
  #sidebar .side-nav svg {
    width: 20px;
    height: 20px;
  }
  #sidebar .identity small {
    font-size: 14px;
  }
  body .mobile-nav {
    padding: 8px 8px max(8px, env(safe-area-inset-bottom));
    gap: 4px;
  }
  body .mobile-nav :is(a, button) {
    min-height: 52px;
    border-radius: 8px;
    gap: 4px;
    padding: 4px 0;
    font-size: 13px;
    line-height: 1.3;
  }
  body .mobile-nav svg.lucide {
    width: 20px;
    height: 20px;
    stroke-width: 2;
  }
  body .mobile-nav a[aria-current='page'] {
    background: var(--primary);
    color: white;
  }
}
#sidebar .brand-mark {
  flex: none;
  object-fit: contain;
}
.workspace .management-footer {
  background: white;
  display: flex;
  flex-wrap: wrap;
  gap: 12px 24px;
  justify-content: space-between;
  align-items: center;
  padding: 20px 24px;
  text-align: left;
  border-top: 1px solid var(--line);
  font-size: 14px;
}
.management-footer address {
  font-style: normal;
}
.management-footer .management-links {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  text-align: left;
}
.management-footer a {
  display: flex;
  align-items: center;
  min-height: 44px;
  gap: 6px;
  color: var(--data-color);
  font-weight: 600;
}
.management-footer svg {
  flex: none;
}
.management-footer small {
  width: 100%;
  text-align: left;
  padding-top: 12px;
}
@media (max-width: 800px) {
  .workspace .management-footer {
    padding: 16px 16px calc(96px + env(safe-area-inset-bottom));
  }
}
</style>
