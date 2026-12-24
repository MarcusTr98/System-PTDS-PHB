<script setup>
import MfaSettings from '../components/MfaSettings.vue';

import DeviceSessions from '../components/DeviceSessions.vue';

import PushSettings from '../components/PushSettings.vue';

import CitizenReceipts from '../components/CitizenReceipts.vue';

import TriageList from '../components/TriageList.vue';
import { display } from '../composables/useDisplay.js';
import NotificationInbox from '../components/NotificationInbox.vue';
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';
import UiDropdown from '../components/UiDropdown.vue';
import { useWorkspace } from '../composables/useWorkspace.js';
import { defineAsyncComponent, ref } from 'vue';
const LocalOrder = defineAsyncComponent(() => import('../components/LocalOrder.vue'));
const { profile, summary, links, orders, passwordStatus, saving, changePassword } = useWorkspace();
import { useNotices } from '../composables/useNotices.js';
import { publishNotice } from '../services/notices.js';
const { reload } = useNotices();
const publishing = ref(false),
  noticeStatus = ref('');
async function publish(event) {
  if (publishing.value) return;
  const form = event.currentTarget;
  publishing.value = true;
  try {
    const response = await publishNotice(
      form.querySelector('#notice-title').value,
      form.querySelector('#notice-body').value
    );
    noticeStatus.value = response.message;
    form.reset();
    await reload();
  } catch (error) {
    noticeStatus.value = error.message || 'Chưa công bố được.';
  } finally {
    publishing.value = false;
  }
}
</script>
<template>
  <div data-view="workspaces" :hidden="display.page !== 'workspaces'">
    <div class="page-heading">
      <p class="eyebrow">PHÒNG THỦ DÂN SỰ</p>
      <h1>Hồ sơ và công việc</h1>
    </div>
    <section class="profile-card">
      <div class="profile-avatar" id="profile-avatar">{{ display.initials }}</div>
      <div>
        <h2 id="profile-name">{{ profile?.user.name }}</h2>
        <span id="profile-role">{{ profile?.role }}</span>
      </div>
      <dl id="profile-fields">
        <div v-for="[label, value] in profile?.fields" :key="label">
          <dt>{{ label }}</dt>
          <dd>{{ value }}</dd>
        </div>
      </dl>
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
          <UiButton :disabled="saving">Lưu mật khẩu</UiButton>
          <p id="password-status" role="status">{{ passwordStatus }}</p>
        </form>
      </UiDropdown>
    </section>
    <section>
      <h2 id="role-workspace-title">Công việc của tôi</h2>
      <div id="workspace-summary" class="workspace-summary" aria-live="polite">{{ summary }}</div>
      <div id="staff-intake"></div>
      <div id="role-workspace-links" class="role-links">
        <a v-for="[path, label] in links" :key="path" :href="'#page/' + path">{{ label }}</a>
      </div>
    </section>
    <section id="staff-orders" :hidden="!profile?.local">
      <h2>Lệnh gửi đến tổ</h2>
      <div id="staff-order-list">
        <template v-if="orders && !orders.data.length"
          >Không có lệnh gửi đến tổ trong sự kiện này.</template
        ><LocalOrder
          v-for="order in orders?.data"
          :key="order.id"
          :order="order"
          :incident-id="orders.incidentId"
        />
      </div>
    </section>
    <section>
      <h2>Hộp thông báo</h2>
      <h3>Tin cần hỗ trợ tại địa bàn</h3>
      <CitizenReceipts v-if="display.group === 'staff'" /><TriageList /><PushSettings
        v-if="display.group && display.group !== 'public'"
      /><NotificationInbox />
    </section>
    <section>
      <h2>Công bố thông báo</h2>
      <form id="public-notice-form" @submit.prevent="publish" class="stack-form">
        <label>Tiêu đề <UiInput id="notice-title" required maxlength="200" /></label>
        <label>Nội dung <textarea id="notice-body" required maxlength="3000"></textarea></label>
        <UiButton type="submit" :busy="publishing">Công bố</UiButton>
      </form>
      <p id="notice-status" role="status">{{ noticeStatus }}</p>
    </section>
  </div>
</template>
