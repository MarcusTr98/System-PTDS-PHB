<script setup>
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';
import UiDropdown from '../components/UiDropdown.vue';
import { useWorkspace } from '../composables/useWorkspace.js';
import { defineAsyncComponent } from 'vue';
const LocalOrder = defineAsyncComponent(() => import('../components/LocalOrder.vue'));
const { profile, summary, links, orders, passwordStatus, saving, changePassword } = useWorkspace();
</script>
<template>
  <div data-view="workspaces" hidden>
    <div class="page-heading">
      <p class="eyebrow">PHÒNG THỦ DÂN SỰ</p>
      <h1>Hồ sơ và công việc</h1>
    </div>
    <section class="profile-card">
      <div class="profile-avatar" id="profile-avatar"></div>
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
      <UiDropdown id="devices"
        ><summary>Thiết bị đăng nhập</summary>
        <div id="device-list"></div
      ></UiDropdown>
      <UiDropdown id="mfa-panel"
        ><summary>Xác thực hai bước</summary>
        <form id="mfa-form" class="stack-form">
          <p id="mfa-description"></p>
          <label
            ><span id="mfa-credential"></span
            ><UiInput type="password" name="current" autocomplete="current-password" required
          /></label>
          <div id="mfa-setup" hidden>
            <p>Quét mã bằng ứng dụng Authenticator hoặc nhập khóa bên dưới. Giữ kín mã này.</p>
            <img id="mfa-qr" alt="Mã QR để thêm tài khoản vào Authenticator" />
            <code id="mfa-secret"></code>
          </div>
          <label id="mfa-code" hidden
            >Mã xác thực<UiInput
              name="code"
              inputmode="numeric"
              pattern="[0-9]{6}"
              maxlength="6"
              autocomplete="one-time-code"
          /></label>
          <UiButton id="mfa-save"></UiButton>
          <p id="mfa-feedback" role="status"></p>
        </form>
      </UiDropdown>
      <UiDropdown id="password-settings" :hidden="!profile?.active"
        ><summary>Đổi mật khẩu</summary>
        <form id="password-form" @submit.prevent="changePassword" class="stack-form">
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
      <div id="notifications"></div>
    </section>
    <section>
      <h2>Công bố thông báo</h2>
      <form id="public-notice-form" class="stack-form">
        <label>Tiêu đề <UiInput id="notice-title" required maxlength="200" /></label>
        <label>Nội dung <textarea id="notice-body" required maxlength="3000"></textarea></label>
        <UiButton type="submit">Công bố</UiButton>
      </form>
      <p id="notice-status" role="status"></p>
    </section>
  </div>
</template>
