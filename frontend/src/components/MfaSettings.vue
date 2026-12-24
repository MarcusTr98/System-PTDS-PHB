<script setup>
import { ref, computed, nextTick } from 'vue';
import UiButton from './UiButton.vue';
import UiDropdown from './UiDropdown.vue';
import UiInput from './UiInput.vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { api } from '../services/admin.js';
const props = defineProps({ enabled: Boolean, staff: Boolean });
const form = ref(null),
  panel = ref(null),
  setup = ref(null),
  busy = ref(false),
  message = ref('');
const needsCode = computed(() => props.enabled || !!setup.value);
let generation = 0;
function reset(event) {
  if (event.target.open) return;
  generation++;
  form.value.reset();
  setup.value = null;
  message.value = '';
}
useWindowEvent('pagechanged', (e) => {
  if (props.staff && e.detail !== 'workspaces') panel.value.$el.open = false;
});
async function submit() {
  if (busy.value) return;
  const token = ++generation;
  busy.value = true;
  message.value = '';
  const action = props.enabled ? 'disable' : setup.value ? 'confirm' : 'start';
  try {
    const result = await api('mfa', { action, ...Object.fromEntries(new FormData(form.value)) });
    if (action !== 'start') {
      location.replace('/#page/login');
      location.reload();
      return;
    }
    if (token !== generation) return;
    setup.value = result;
    await nextTick();
    form.value.elements.code.focus();
  } catch (e) {
    if (token === generation) message.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <UiDropdown id="mfa-panel" ref="panel" :open="!staff" @toggle="reset"
    ><summary>Xác thực hai bước</summary>
    <form id="mfa-form" ref="form" @submit.prevent="submit" class="stack-form">
      <p id="mfa-description">
        {{
          enabled
            ? 'Đã bật. Cần mã hiện tại để tắt.'
            : 'Thêm mã từ ứng dụng Authenticator khi đăng nhập. Bạn sẽ cần đăng nhập lại sau khi xác nhận.'
        }}
      </p>
      <label
        ><span id="mfa-credential">{{ staff ? 'PIN hiện tại' : 'Mật khẩu hiện tại' }}</span
        ><UiInput type="password" name="current" autocomplete="current-password" required
      /></label>
      <div id="mfa-setup" :hidden="!setup">
        <p>Quét mã bằng ứng dụng Authenticator hoặc nhập khóa bên dưới. Giữ kín mã này.</p>
        <img id="mfa-qr" :src="setup?.qr" alt="Mã QR để thêm tài khoản vào Authenticator" />
        <code id="mfa-secret">{{ setup?.secret }}</code>
      </div>
      <label id="mfa-code" :hidden="!needsCode"
        >Mã xác thực<UiInput
          name="code"
          :required="needsCode"
          inputmode="numeric"
          pattern="[0-9]{6}"
          maxlength="6"
          autocomplete="one-time-code"
      /></label>
      <UiButton id="mfa-save" :busy="busy">{{
        enabled ? 'Tắt xác thực hai bước' : setup ? 'Xác nhận và bật' : 'Tạo mã QR'
      }}</UiButton>
      <p id="mfa-feedback" role="status">{{ message }}</p>
    </form>
  </UiDropdown>
</template>
