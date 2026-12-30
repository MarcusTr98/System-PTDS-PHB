<script setup>
import { changePin } from '../services/pin.js';

import { api } from '../services/admin.js';
import MfaSettings from '../components/MfaSettings.vue';
import UiDialog from '../components/UiDialog.vue';
const setup = ref(''),
  dialog = ref(null),
  setupError = ref(''),
  saving = ref(false);
let loginForm;
function reload() {
  location.reload();
}
async function changePassword(event) {
  if (saving.value) return;
  saving.value = true;
  try {
    await api(
      'password',
      {
        current: loginForm.elements.password.value,
        ...Object.fromEntries(new FormData(event.currentTarget)),
      },
      'PATCH'
    );
    loginForm.reset();
    reload();
  } catch (e) {
    setupError.value = e.message;
  } finally {
    saving.value = false;
  }
}

import { display } from '../composables/useDisplay.js';
import HarborScene from '../components/HarborScene.vue';
import { ShieldCheck } from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';
import LoginSecret from '../components/LoginSecret.vue';
import UiInput from '../components/UiInput.vue';
import UiDropdown from '../components/UiDropdown.vue';
import { nextTick, reactive, ref } from 'vue';
import OtpField from '../components/OtpField.vue';
import { inline } from '../services/validation.js';
const message = ref('');
const challenges = reactive(new Set());
async function requestOtp(form) {
  message.value = 'Nhập mã 6 số rồi chọn Đăng nhập.';
  challenges.add(form.id);
  await nextTick();
  form.elements.otp.focus();
}
const pending = ref(false);
async function submit(event) {
  if (pending.value) return;
  const form = event.currentTarget;
  pending.value = true;
  try {
    const staff = form.id === 'phone-login';
    const result = await api(staff ? 'phone' : 'login', Object.fromEntries(new FormData(form)));
    if (result.setup) {
      loginForm = form;
      if (result.setup !== 'password') form.reset();
      setup.value = result.setup;
      await nextTick();
      dialog.value.showModal();
      return;
    }
    if (result.requireOtp) return await requestOtp(form);
    if (result.mustChange) {
      form.reset();

      changePin(null, true);
      return;
    }
    form.reset();
    history.replaceState(null, '', '/#page/' + (staff ? 'workspaces' : 'overview'));
    location.reload();
  } catch (error) {
    message.value = '';

    const field = form.elements.otp || form.elements.pin || form.elements.password;
    inline(field, error.message || 'Kiểm tra lại thông tin đăng nhập.');
    field.focus();
    field.select();
  } finally {
    pending.value = false;
  }
}
</script>
<template>
  <Teleport to="body"
    ><UiDialog v-if="setup" ref="dialog" class="pin-dialog" @close="reload">
      <h2>{{ setup === 'password' ? 'Đổi mật khẩu khởi tạo' : 'Bật xác thực hai bước để tiếp tục' }}</h2>
      <form v-if="setup === 'password'" class="stack-form" @submit.prevent="changePassword">
        <p>Dùng 12–128 ký tự, gồm chữ và số.</p>
        <label
          >Mật khẩu mới<UiInput
            type="password"
            name="next"
            autocomplete="new-password"
            required
            minlength="12"
            maxlength="128"
        /></label>
        <label
          >Nhập lại<UiInput type="password" name="repeat" autocomplete="new-password" required
        /></label>
        <UiButton data-tone="primary" :busy="saving">Lưu và đăng nhập lại</UiButton>
        <p role="status">{{ setupError }}</p>
      </form>
      <MfaSettings v-else /> </UiDialog
  ></Teleport>
  <section class="login-panel" data-view="login" :hidden="display.page !== 'login'">
    <div class="login-brand">
      <HarborScene /> <ShieldCheck class="login-shield" aria-hidden="true" /><span id="login-unit">{{
        display.unit || 'Hồng Bàng · Hải Phòng'
      }}</span>
    </div>
    <h1>Đăng nhập cán bộ địa bàn</h1>
    <p class="muted">Hệ thống phòng thủ dân sự phường Hồng Bàng</p>
    <form @submit.prevent="submit" id="phone-login" class="stack-form">
      <label>Số điện thoại cán bộ<UiInput name="phone" type="tel" autocomplete="tel" required /></label>
      <LoginSecret pin />
      <OtpField v-if="challenges.has('phone-login')" />
      <UiButton data-tone="primary" type="submit" :busy="pending">Đăng nhập</UiButton
      ><small id="pin-help"
        ><template v-if="display.demoPin">Tài khoản hội thi nhận PIN 5 hoặc 6 chữ số.</template
        ><template v-else
          >Dùng mã riêng do quản trị viên cấp trong 15 phút. Sau khi đăng nhập lần đầu, đặt PIN cá nhân
          trong 5 phút.</template
        ></small
      >
    </form>
    <UiDropdown
      ><summary><span class="mobile-only">Đổi vai trò · </span>Đăng nhập Ban chỉ huy</summary>
      <form @submit.prevent="submit" id="login-ui" class="stack-form">
        <label
          >Tên tài khoản
          <UiInput name="username" autocomplete="username" required placeholder="Nhập tên tài khoản"
        /></label>
        <LoginSecret />
        <OtpField v-if="challenges.has('login-ui')" />
        <UiButton data-tone="primary" :busy="pending" type="submit">Đăng nhập</UiButton>
      </form>
    </UiDropdown>
    <p id="login-ui-status" role="status" class="muted">{{ message }}</p>
    <a href="#page/public">Về cổng thông tin</a>
  </section>
</template>
