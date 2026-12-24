<script setup>
import { display } from '../composables/useDisplay.js';
import HarborScene from '../components/HarborScene.vue';
import { ShieldCheck } from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';
import LoginSecret from '../components/LoginSecret.vue';
import UiInput from '../components/UiInput.vue';
import UiDropdown from '../components/UiDropdown.vue';
import { nextTick, reactive, ref } from 'vue';
import OtpField from '../components/OtpField.vue';
import { ask } from '../../core/ui.js';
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
    const { authenticate } = await import('../../features/login-ui.js');
    const staff = form.id === 'phone-login';
    if (!(await authenticate(staff ? 'phone' : 'login', form, requestOtp))) return;
    form.reset();
    history.replaceState(null, '', '/#page/' + (staff ? 'workspaces' : 'overview'));
    location.reload();
  } catch (error) {
    message.value = '';
    await ask(error.message || 'Kiểm tra lại thông tin đăng nhập.', true, 'Không thể đăng nhập');
    const field = form.elements.otp || form.elements.pin || form.elements.password;
    field.focus();
    field.select();
  } finally {
    pending.value = false;
  }
}
</script>
<template>
  <section class="login-panel" data-view="login" :hidden="display.page !== 'login'">
    <div class="login-brand">
      <HarborScene /> <ShieldCheck class="login-shield" aria-hidden="true" /><span id="login-unit"
        >Hồng Bàng · Hải Phòng</span
      >
    </div>
    <h1>Đăng nhập cán bộ</h1>
    <p class="muted">Phòng thủ dân sự · Cổng điều hành</p>
    <form @submit.prevent="submit" id="phone-login" class="stack-form">
      <label>Số điện thoại cán bộ<UiInput name="phone" type="tel" autocomplete="tel" required /></label>
      <LoginSecret pin />
      <OtpField v-if="challenges.has('phone-login')" />
      <UiButton type="submit" :busy="pending">Đăng nhập</UiButton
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
        <LoginSecret />
        <OtpField v-if="challenges.has('login-ui')" />
        <UiButton :busy="pending" type="submit">Đăng nhập</UiButton>
      </form>
    </UiDropdown>
    <p id="login-ui-status" role="status" class="muted">{{ message }}</p>
    <a href="#page/public">Về cổng thông tin</a>
  </section>
</template>
