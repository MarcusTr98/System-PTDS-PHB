<script setup>
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';
import UiDropdown from '../components/UiDropdown.vue';
import { nextTick, reactive, ref } from 'vue';
import OtpField from '../components/OtpField.vue';
const challenges = reactive(new Set());
async function requestOtp(form) {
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
    const { commandLogin, phoneLogin } = await import('../../features/login-ui.js');
    await (form.id === 'phone-login' ? phoneLogin(form, requestOtp) : commandLogin(form, requestOtp));
  } finally {
    pending.value = false;
  }
}
</script>
<template>
  <section class="login-panel" data-view="login" hidden>
    <div class="login-brand">
      <svg aria-hidden="true"><use href="#i-users" /></svg
      ><span id="login-unit">Hồng Bàng · Hải Phòng</span>
    </div>
    <h1>Đăng nhập cán bộ</h1>
    <p class="muted">Phòng thủ dân sự · Cổng điều hành</p>
    <form @submit.prevent="submit" id="phone-login" class="stack-form">
      <label>Số điện thoại cán bộ<UiInput name="phone" type="tel" autocomplete="tel" required /></label>
      <label
        >PIN hoặc mã kích hoạt<UiInput
          type="password"
          name="pin"
          inputmode="numeric"
          pattern="[0-9]{6}"
          maxlength="6"
          required
          autocomplete="current-password"
      /></label>
      <OtpField v-if="challenges.has('phone-login')" />
      <UiButton :busy="pending">Đăng nhập</UiButton
      ><small id="pin-help"
        >Dùng mã riêng do quản trị viên cấp trong 15 phút. Sau khi đăng nhập lần đầu, đặt PIN cá nhân
        trong 5 phút.</small
      >
    </form>
    <UiDropdown
      ><summary>Đăng nhập Ban chỉ huy</summary>
      <form @submit.prevent="submit" id="login-ui" class="stack-form">
        <label
          >Tên tài khoản
          <UiInput name="username" autocomplete="username" required placeholder="Nhập tên tài khoản"
        /></label>
        <label
          >Mật khẩu
          <UiInput
            name="password"
            type="password"
            autocomplete="current-password"
            required
            placeholder="Nhập mật khẩu"
        /></label>
        <OtpField v-if="challenges.has('login-ui')" />
        <UiButton :busy="pending" type="submit">Đăng nhập</UiButton>
      </form>
    </UiDropdown>
    <p id="login-ui-status" role="status" class="muted"></p>
    <a href="#page/public">Về cổng thông tin</a>
  </section>
</template>
