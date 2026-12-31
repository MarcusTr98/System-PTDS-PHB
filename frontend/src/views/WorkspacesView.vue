<script setup>
import MfaSettings from '../components/MfaSettings.vue';

import DeviceSessions from '../components/DeviceSessions.vue';

import PushSettings from '../components/PushSettings.vue';

import TriageList from '../components/TriageList.vue';
import { display } from '../composables/useDisplay.js';
import NotificationInbox from '../components/NotificationInbox.vue';
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';
import UiDropdown from '../components/UiDropdown.vue';
import { useWorkspace } from '../composables/useWorkspace.js';
import {
  Map,
  House,
  UserRoundPlus,
  ClipboardList,
  Bell,
  UserRound,
  UsersRound,
  ChartNoAxesCombined,
  ArrowUpRight,
  Siren,
  Settings2,
  ChevronDown,
  RadioTower,
} from 'lucide-vue-next';
import { computed, defineAsyncComponent } from 'vue';
const LocalOrder = defineAsyncComponent(() => import('../components/LocalOrder.vue'));
const { profile, situation, summary, links, orders, passwordStatus, saving, changePassword } =
  useWorkspace();
const needsAction = (order) => order.status === 'da_phat' && !order.recipients[0]?.report;
const pendingOrders = computed(() => orders.value?.data.filter(needsAction) ?? []);
const orderedTasks = computed(() => [
  ...pendingOrders.value,
  ...(orders.value?.data.filter((order) => !needsAction(order)) ?? []),
]);
</script>
<template>
  <div class="work-hub" data-view="workspaces" :hidden="display.page !== 'workspaces'">
    <div class="work-heading">
      <div class="page-heading">
        <h1>{{ { profile: 'Cá nhân', jobs: 'Công việc', inbox: 'Hộp tin' }[display.workspaceTab] }}</h1>
      </div>
      <nav class="personal-tabs" aria-label="Tài khoản và công việc">
        <a
          v-for="[key, path, label, icon] in [
            ['jobs', 'jobs', 'Công việc', ClipboardList],
            ['inbox', 'notifications', 'Hộp tin', Bell],
            ['profile', 'profile', 'Cá nhân', UserRound],
          ]"
          :key="key"
          :href="'#page/' + path"
          :aria-current="display.workspaceTab === key ? 'page' : undefined"
          ><component :is="icon" :size="18" aria-hidden="true" />{{ label }}</a
        >
      </nav>
    </div>
    <section :hidden="display.workspaceTab !== 'profile'" class="profile-card" data-work="profile">
      <div class="profile-avatar" id="profile-avatar">{{ display.initials }}</div>
      <div>
        <h2 id="profile-name">{{ display.staff?.name || profile?.user.name }}</h2>
        <span id="profile-role" v-if="profile?.role">{{ profile?.role }}</span>
      </div>
      <dl id="profile-fields">
        <div v-for="[label, value] in profile?.fields" :key="label">
          <dt>{{ label }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
      <h3 class="security-title">Bảo mật và thiết bị</h3>
      <DeviceSessions />
      <MfaSettings v-if="display.group === 'staff'" :enabled="display.mfa" staff /><UiDropdown
        ref="password-settings"
        id="password-settings"
        :hidden="!profile?.active"
        ><summary>Đổi mật khẩu</summary>
        <form ref="password-form" id="password-form" @submit.prevent="changePassword" class="stack-form">
          <UiInput
            type="text"
            autocomplete="username"
            id="password-login"
            :value="profile?.user.login"
            hidden
          />
          <label
            >Mật khẩu hiện tại<UiInput
              type="password"
              name="current"
              autocomplete="current-password"
              required
          /></label>
          <label
            >Mật khẩu mới · 12–128 ký tự, có chữ và số<UiInput
              type="password"
              name="next"
              autocomplete="new-password"
              minlength="12"
              maxlength="128"
              required
          /></label>
          <label
            >Nhập lại mật khẩu mới<UiInput
              type="password"
              name="repeat"
              autocomplete="new-password"
              required
          /></label>
          <UiButton data-tone="primary" :disabled="saving">Lưu mật khẩu</UiButton>
          <p id="password-status" role="status">{{ passwordStatus }}</p>
        </form>
      </UiDropdown>
    </section>
    <section id="staff-orders" :hidden="!profile?.local || display.workspaceTab !== 'jobs'">
      <div class="orders-heading">
        <h2>Lệnh gửi đến tổ</h2>
        <span v-if="pendingOrders.length"
          ><strong class="data-value">{{ pendingOrders.length }}</strong> lệnh cần xử lý</span
        >
      </div>
      <p v-if="profile?.local" class="order-summary" aria-live="polite">{{ summary }}</p>
      <div id="staff-order-list">
        <template v-if="orders && !orders.data.length"
          >Không có lệnh gửi đến tổ trong sự kiện này.</template
        ><LocalOrder
          v-for="order in orderedTasks"
          :key="order.id"
          :order="order"
          :incident-id="orders.incidentId"
        />
      </div>
    </section>
    <section
      :class="{ 'local-jobs': profile?.local }"
      data-work="jobs"
      :hidden="display.workspaceTab !== 'jobs'"
    >
      <div v-if="!profile?.local" id="workspace-summary" aria-live="polite">
        <div>
          <span class="event-label"><RadioTower :size="18" aria-hidden="true" />Sự kiện hiện tại</span>
          <h2 id="role-workspace-title">
            {{ situation ? situation.name || 'Chưa mở sự kiện' : 'Đang tải sự kiện…' }}
          </h2>
        </div>
        <a
          v-if="situation?.name"
          class="support-count"
          :href="display.command ? '#page/rescue' : '#page/notifications'"
        >
          <strong class="data-value">{{ situation.count }}</strong><span
            >Tin cần hỗ trợ<small>Trong phạm vi phụ trách</small></span
          ><ArrowUpRight :size="18" aria-hidden="true"
        /></a>
      </div>
      <h2 class="tools-title">{{ profile?.local ? 'Công cụ hỗ trợ' : 'Truy cập nhanh' }}</h2>
      <div class="job-links">
        <div id="staff-intake" v-if="display.group === 'staff'">
          <a href="#page/map/report" class="citizen-status-cta" data-tone="navigate"
            ><UserRoundPlus :size="18" aria-hidden="true" /> Báo hộ người dân</a
          >
        </div>
        <div id="role-workspace-links" class="role-links">
          <a v-for="[path, label] in links" :key="path" :href="'#page/' + path"
            ><component
              :is="{ map: Map, staff: UsersRound, reports: ChartNoAxesCombined }[path] || House"
              :size="18"
              aria-hidden="true" /><span>{{ label }}</span
            ><ArrowUpRight v-if="!profile?.local" :size="16" aria-hidden="true"
          /></a>
        </div>
      </div>
    </section>
    <section data-work="inbox" :hidden="display.workspaceTab !== 'inbox'">
      <div class="inbox-heading">
        <h2>Thông báo hoạt động</h2>
        <a v-if="display.command" href="#page/rescue"
          ><Siren :size="18" aria-hidden="true" />Tiếp nhận cầu cứu<ArrowUpRight
            :size="16"
            aria-hidden="true"
        /></a>
      </div>
      <template v-if="display.group === 'staff'"
        ><h3>Tin cần hỗ trợ tại địa bàn</h3>
        <TriageList
      /></template>
      <NotificationInbox />
    </section>
    <section class="work-settings" :hidden="display.workspaceTab !== 'inbox'">
      <UiDropdown
        ><summary>
          <Settings2 :size="18" aria-hidden="true" />Cài đặt thông báo<ChevronDown
            :size="18"
            aria-hidden="true"
          />
        </summary>
        <PushSettings v-if="display.group && display.group !== 'public'" />
      </UiDropdown>
    </section>
  </div>
</template>

<style scoped>
.local-jobs .job-links,
.local-jobs #role-workspace-links,
.orders-heading {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 0;
}
.local-jobs #staff-intake {
  margin: 0;
}
.local-jobs #staff-intake a,
.local-jobs #role-workspace-links a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  padding: 8px 12px;
  margin: 0;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
}
.orders-heading {
  justify-content: space-between;
  margin-bottom: 16px;
}
#staff-orders .order-summary {
  margin: 0 0 16px;
  color: var(--muted);
  line-height: 1.5;
}
.orders-heading h2 {
  margin: 0;
}
#staff-order-list {
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr);
}
@media (max-width: 768px) {
  .local-jobs #role-workspace-links {
    display: contents;
  }
  .local-jobs .job-links > div:first-child,
  .local-jobs #role-workspace-links a {
    flex: 1 1 145px;
  }
  .local-jobs #staff-intake a {
    width: 100%;
  }
}

.work-hub .work-heading {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  grid-column: 1/-1;
}
.work-heading .page-heading,
.work-heading h1,
.work-heading .personal-tabs,
.inbox-heading h2 {
  margin: 0;
}
.work-heading .page-heading {
  padding-right: 56px;
  min-height: 44px;
  display: flex;
  align-items: center;
}
.work-heading .personal-tabs {
  padding: 4px;
  background: white;
  border: 1px solid var(--line);
  border-radius: 12px;
  gap: 4px;
}
.personal-tabs a,
.inbox-heading a,
.work-settings summary,
.event-label {
  display: flex;
  align-items: center;
  gap: 6px;
}
.inbox-heading,
.work-hub #workspace-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.inbox-heading a,
.work-settings summary {
  min-height: 44px;
  font-weight: 600;
  color: var(--data-color);
}
.work-hub .work-settings {
  padding: 8px 16px;
}
.work-settings summary {
  list-style: none;
  cursor: pointer;
}
.work-settings summary::-webkit-details-marker {
  display: none;
}
.work-settings summary svg:last-child {
  margin-left: auto;
}
.work-settings details[open] summary svg:last-child {
  transform: rotate(180deg);
}
.work-hub #workspace-summary {
  padding-bottom: 20px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 20px;
}
#workspace-summary > div {
  flex: 1 1 280px;
  min-width: 0;
}
.event-label {
  color: var(--primary);
  font-weight: 600;
  font-size: 14px;
}
#workspace-summary h2 {
  margin: 8px 0 0;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.support-count {
  display: flex;
  gap: 12px;
  align-items: center;
  padding: 12px 16px;
  background: #eff8f8;
  border-radius: 12px;
  color: var(--ink);
  font-weight: 600;
}
.support-count strong.data-value {
  font-size: 28px;
}
.support-count small {
  display: block;
  font-weight: 400;
  color: var(--muted);
}
.tools-title {
  font-size: 18px;
  margin: 0 0 12px;
}
section:not(.local-jobs) #role-workspace-links {
  margin-top: 12px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr));
}
section:not(.local-jobs) #role-workspace-links a {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 12px;
  min-height: 64px;
  background: #f8fafc;
  color: var(--data-color);
  font-size: 15px;
}
#role-workspace-links svg {
  flex: none;
}
#role-workspace-links svg:last-child {
  margin-left: auto;
}
#role-workspace-links a:hover {
  border-color: var(--primary);
  text-decoration: underline;
}
@media (max-width: 768px) {
  .work-heading .personal-tabs {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
  }
  .work-heading .personal-tabs a {
    justify-content: center;
    font-size: 14px;
    padding: 4px;
    flex-direction: column;
    gap: 4px;
  }
  .work-hub .support-count {
    width: 100%;
  }
  .support-count svg {
    margin-left: auto;
  }
  section:not(.local-jobs) #role-workspace-links {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
  section:not(.local-jobs) #role-workspace-links a {
    flex-direction: column;
    align-items: start;
    padding: 12px;
  }
  section:not(.local-jobs) #role-workspace-links svg:last-child {
    display: none;
  }
}
</style>
