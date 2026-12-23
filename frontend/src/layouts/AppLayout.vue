<script setup>
import ConfirmDialog from '../components/ConfirmDialog.vue';
import { ChevronRight } from 'lucide-vue-next';
import PublicView from '../views/PublicView.vue';
import LoginView from '../views/LoginView.vue';
import WorkspacesView from '../views/WorkspacesView.vue';
import OverviewView from '../views/OverviewView.vue';
import MapView from '../views/MapView.vue';
import ReportsView from '../views/ReportsView.vue';
import RescueView from '../views/RescueView.vue';
import OrdersView from '../views/OrdersView.vue';
import SitesView from '../views/SitesView.vue';
import AreasView from '../views/AreasView.vue';
import CabinetsView from '../views/CabinetsView.vue';
import SystemView from '../views/SystemView.vue';
import StaffView from '../views/StaffView.vue';
import UiButton from '../components/UiButton.vue';
import UiDropdown from '../components/UiDropdown.vue';
import UiBadge from '../components/UiBadge.vue';
import UiToast from '../components/UiToast.vue';
import UiTabs from '../components/UiTabs.vue';
import LocalClock from '../components/LocalClock.vue';
</script>
<template>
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
    id="menu-toggle"
    class="menu-toggle"
    type="button"
    aria-label="Mở menu"
    aria-expanded="false"
  >
    <ChevronRight aria-hidden="true" />
  </UiButton>
  <div class="app-layout">
    <aside class="sidebar" id="sidebar" aria-label="Điều hướng chính">
      <a
        class="identity"
        href="#page/overview"
        aria-label="Hệ Thống Phòng Thủ Dân Sự - Hồng Bàng, Hải Phòng, Việt Nam"
      >
        <img class="brand-mark" src="/icon-192.png" width="48" height="48" alt="Quốc huy Việt Nam" />
        <span
          ><strong>Hệ Thống<br />Phòng Thủ Dân Sự</strong
          ><small id="unit-name">Hồng Bàng, Hải Phòng,<br />Việt Nam</small></span
        >
      </a>
      <div class="nav-caption">DANH MỤC CHỨC NĂNG</div>
      <nav class="side-nav">
        <a href="#page/overview" data-nav="overview"
          ><svg><use href="#i-grid" /></svg>Tổng quan</a
        >
        <a href="#page/rescue" data-nav="rescue"
          ><svg><use href="#i-pulse" /></svg>Tiếp nhận cầu cứu</a
        >
        <a href="#page/orders" data-nav="orders"
          ><svg><use href="#i-file" /></svg>Lệnh điều hành</a
        >
        <a href="#page/map" data-nav="map"
          ><svg><use href="#i-map" /></svg>Bản đồ chung</a
        >
        <UiDropdown class="area-menu" data-nav="areas" hidden>
          <summary>
            <svg><use href="#i-map" /></svg>Địa bàn và cứu hộ
          </summary>
          <UiTabs label="Địa bàn và cứu hộ">
            <a data-section="areas" href="#page/areas">Tổ dân phố</a>
            <a data-section="sites" href="#page/areas/sites">Điểm sơ tán</a>
            <a data-section="cabinets" href="#page/areas/cabinets">Tủ cứu hộ tại cầu</a>
          </UiTabs>
        </UiDropdown>
        <a href="#page/reports" data-nav="reports"
          ><svg><use href="#i-file" /></svg>Báo cáo sơ bộ</a
        >
        <a href="#page/staff" data-nav="staff"
          ><svg><use href="#i-users" /></svg>Cán bộ</a
        >
        <a href="#page/system" data-nav="system" hidden
          ><svg><use href="#i-file" /></svg>Nhật ký và sao lưu</a
        >
        <a href="#page/login" data-nav="login"
          ><svg><use href="#i-users" /></svg>Đăng nhập</a
        >
        <a href="#page/public" data-nav="public"
          ><svg><use href="#i-building" /></svg>Cổng thông tin</a
        >
      </nav>
      <div class="side-footer">
        <span class="status-dot"></span>
        <div><strong>Không gian điều hành</strong><small>Phường Hồng Bàng · Hải Phòng</small></div>
      </div>
    </aside>
    <UiButton id="drawer-scrim" class="drawer-scrim" aria-label="Đóng menu" hidden></UiButton>
    <div class="workspace">
      <header class="topbar">
        <div class="header-title">
          <b id="greeting"></b><LocalClock /><strong id="current-page">Tổng quan</strong>
        </div>
        <div id="weather"><b>Hải Phòng · Đang cập nhật…</b><small>Open-Meteo</small></div>
        <div class="top-actions">
          <UiDropdown id="account-menu" hidden>
            <summary aria-label="Menu tài khoản">
              <UiBadge id="account-avatar" /><span id="account-name"></span
              ><span aria-hidden="true">⌄</span>
            </summary>
            <div class="account-options">
              <a id="profile-link" href="#page/workspaces" hidden><b></b><span></span></a>
              <a
                id="top-notifications"
                href="#page/notifications"
                class="icon-button"
                aria-label="Thông báo"
                ><svg><use href="#i-bell" /></svg>Thông báo</a
              >
              <UiButton id="staff-logout" type="button" class="secondary" hidden>Đăng xuất</UiButton>
            </div>
          </UiDropdown>
          <a class="header-login" href="#page/login">Đăng nhập</a>
        </div>
      </header>
      <main>
        <div class="connection-strip">
          <span id="connection-status" role="status"></span
          ><UiButton id="sync-pending" class="text-button" type="button">Gửi tin chờ</UiButton>
        </div>
        <UiDropdown id="pending-panel" class="pending-panel" hidden>
          <summary id="pending-summary">Tin chờ gửi</summary>
          <div id="pending-list"></div>
        </UiDropdown>
        <p id="status" class="load-status" role="status" aria-live="polite">Đang tải dữ liệu…</p>
        <div id="live-state" role="status"></div>
        <UiButton type="button" class="secondary" id="refresh-pending" hidden
          >Có thay đổi · Cập nhật sau khi lưu</UiButton
        >
        <UiToast id="page-load-status" class="load-status" hidden />
        <PublicView />
        <LoginView />
        <WorkspacesView />
        <OverviewView />
        <MapView />
        <ReportsView />
        <RescueView />
        <OrdersView />
        <SitesView />
        <AreasView />
        <CabinetsView />
        <SystemView />
        <StaffView />
      </main>
      <footer class="site-footer">
        <div><strong>Hệ thống đang phát triển</strong></div>
        <small
          ><span id="copyright"></span
          ><span
            ><b>Marcus Trần</b> · <a href="tel:0907640098">0907.640.098</a> ·
            <a id="developer-email" href="mailto:marcus.tran2202@gmail.com"
              >marcus.tran2202@gmail.com</a
            ></span
          ></small
        >
      </footer>
    </div>
  </div>
  <nav class="mobile-nav" aria-label="Điều hướng nhanh">
    <a href="#page/overview" data-nav="overview"
      ><svg><use href="#i-grid" /></svg>Tổng quan</a
    >
    <a href="#page/rescue" data-nav="rescue"
      ><svg><use href="#i-pulse" /></svg>Cầu cứu</a
    >
    <a href="#page/orders" data-nav="orders"
      ><svg><use href="#i-file" /></svg>Lệnh</a
    >
    <a href="#page/map" data-nav="map"
      ><svg><use href="#i-map" /></svg>Bản đồ</a
    >
    <UiButton id="mobile-more" type="button" aria-label="Mở thêm mục"
      ><svg><use href="#i-more" /></svg>Thêm</UiButton
    >
  </nav>
  <ConfirmDialog />
</template>
