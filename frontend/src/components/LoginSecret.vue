<script setup>
import { display } from '../composables/useDisplay.js';
import { computed, ref, watch, onMounted, onUnmounted } from 'vue';
import { Eye, EyeOff } from 'lucide-vue-next';
import { useWindowEvent } from '../composables/useWindowEvent.js';
const props = defineProps({ pin: Boolean });
const visible = ref(false);
const field = ref(null);
const label = props.pin ? 'PIN hoặc mã kích hoạt' : 'Mật khẩu';
const id = props.pin ? 'login-pin' : 'login-password';
const action = computed(() => (visible.value ? 'Ẩn ' : 'Hiện ') + (props.pin ? 'mã PIN' : 'mật khẩu'));
function mask() {
  visible.value = false;
}
let panel;
onMounted(() => {
  panel = field.value.closest('details');
  panel?.addEventListener('toggle', mask);
});
onUnmounted(() => panel?.removeEventListener('toggle', mask));
useWindowEvent('hashchange', mask);
useWindowEvent('pagehide', mask);
useWindowEvent('blur', mask);
useWindowEvent('submit', (e) => {
  if (e.target === field.value?.form) mask();
});
useWindowEvent('reset', (e) => {
  if (e.target === field.value?.form) mask();
});
watch(
  visible,
  () => {
    if (props.pin) field.value?.dispatchEvent(new Event('pin-visibility'));
  },
  { flush: 'post' }
);
</script>
<template>
  <div class="secret-control">
    <label :for="id">{{ label }}</label>
    <div class="secret-row" :class="{ 'pin-row': pin }">
      <input
        ref="field"
        :id="id"
        :type="visible ? 'text' : 'password'"
        :name="pin ? 'pin' : 'password'"
        :inputmode="pin ? 'numeric' : undefined"
        :pattern="pin ? (display.demoPin ? '[0-9]{5,6}' : '[0-9]{6}') : undefined"
        :maxlength="pin ? 6 : undefined"
        :placeholder="pin ? undefined : 'Nhập mật khẩu'"
        autocomplete="current-password"
        autocapitalize="none"
        spellcheck="false"
        required
      />
      <button
        type="button"
        class="reveal-secret"
        :aria-controls="id"
        :aria-label="action"
        :title="action"
        @click="visible = !visible"
      >
        <component :is="visible ? EyeOff : Eye" :size="19" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
<style scoped>
.secret-control {
  min-width: 0;
  display: grid;
  gap: 6px;
}
.secret-row {
  position: relative;
  min-width: 0;
}
.pin-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 44px;
  gap: 6px;
  align-items: center;
}
.secret-row:not(.pin-row) input {
  padding-inline-end: 48px;
}
.login-panel form .secret-row button.reveal-secret {
  display: grid;
  place-items: center;
  width: 44px;
  min-width: 0;
  height: 44px;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--deep);
  box-shadow: none;
}
.login-panel form .secret-row button.reveal-secret:hover {
  background: var(--paper);
  color: var(--teal);
}
.secret-row:not(.pin-row) .reveal-secret {
  position: absolute;
  right: 2px;
  top: 50%;
  transform: translateY(-50%);
}
</style>
