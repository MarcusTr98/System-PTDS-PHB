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
import { Map, House, UserRoundPlus } from 'lucide-vue-next';
import { computed, defineAsyncComponent } from 'vue';
const LocalOrder = defineAsyncComponent(() => import('../components/LocalOrder.vue'));
const { profile, summary, links, orders, passwordStatus, saving, changePassword } = useWorkspace();
const needsAction = (order) => order.status === 'da_phat' && !order.recipients[0]?.report;
const pendingOrders = computed(() => orders.value?.data.filter(needsAction) ?? []);
const orderedTasks = computed(() => [
  ...pendingOrders.value,
  ...(orders.value?.data.filter((order) => !needsAction(order)) ?? []),
]);
</script>
<template>
  <div data-view="workspaces" :hidden="display.page !== 'workspaces'">
    <div class="page-heading">
      <p class="eyebrow">PHÒNG THỦ DÂN SỰ</p>
      <h1>{{ { profile: 'Cá nhân', jobs: 'Công việc', inbox: 'Hộp tin' }[display.workspaceTab] }}</h1>
    </div>
    <nav class="personal-tabs" aria-label="Tài khoản và công việc">
      <a
        v-for="[key, path, label] in [
          ['jobs', 'jobs', 'Công việc'],
          ['inbox', 'notifications', 'Hộp tin'],
          ['profile', 'profile', 'Cá nhân'],
        ]"
        :key="key"
        :href="'#page/' + path"
        :aria-current="display.workspaceTab === key ? 'page' : undefined"
        >{{ label }}</a
      >
    </nav>
    <section :hidden="display.workspaceTab !== 'profile'" class="profile-card" data-work="profile">
      <div class="profile-avatar" id="profile-avatar">{{ display.initials }}</div>
      <div>
        <h2 id="profile-name">{{ display.staff?.name || profile?.user.name }}</h2>
        <span id="profile-role" v-if="profile?.role !== profile?.user.name">{{ profile?.role }}</span>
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
      <h2 id="role-workspace-title">{{ profile?.local ? 'Công cụ hỗ trợ' : 'Công việc của tôi' }}</h2>
      <div v-if="!profile?.local" id="workspace-summary" class="workspace-summary" aria-live="polite">
        {{ summary }}
      </div>
      <div class="job-links">
        <div id="staff-intake" v-if="display.group === 'staff'">
          <a href="#page/map/report" class="citizen-status-cta" data-tone="navigate"
            ><UserRoundPlus :size="18" aria-hidden="true" /> Báo hộ người dân</a
          >
        </div>
        <div id="role-workspace-links" class="role-links">
          <a v-for="[path, label] in links" :key="path" :href="'#page/' + path"
            ><component
              v-if="profile?.local"
              :is="path === 'map' ? Map : House"
              :size="18"
              aria-hidden="true"
            />{{ label }}</a
          >
        </div>
      </div>
    </section>
    <section data-work="inbox" :hidden="display.workspaceTab !== 'inbox'">
      <h2>Hộp thông báo</h2>
      <template v-if="display.group === 'staff'"
        ><h3>Tin cần hỗ trợ tại địa bàn</h3>
        <TriageList /></template
      ><a v-else href="#page/rescue">Tiếp nhận cầu cứu ↗</a>
      <div class="notification-settings">
        <strong class="mobile-only">Thiết lập thông báo</strong
        ><PushSettings v-if="display.group && display.group !== 'public'" />
      </div>
      <NotificationInbox />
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
</style>
