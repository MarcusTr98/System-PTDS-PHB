<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { ask } from '../services/ui.js';
import { postRescue, getData } from '../services/api.js';

import { display } from '../composables/useDisplay.js';
import { changePin } from '../services/pin.js';
import { stopSound, toggleSound } from '../services/audio.js';
const registered = ref(false),
  pushState = ref(''),
  enabled = ref(false),
  busy = ref(false);
async function checkPush() {
  if (!window.isSecureContext) return 'Cần HTTPS hoặc localhost để nhận thông báo nền.';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))
    return 'Trình duyệt chưa hỗ trợ thông báo nền.';
  if (Notification.permission === 'denied')
    return 'Trình duyệt đã chặn thông báo. Hãy mở quyền trong cài đặt trang.';
  if (Notification.permission !== 'granted') return 'Chưa cấp quyền thông báo nền trên máy này.';
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return 'Chưa bật thông báo nền trên máy này.';
  const { data } = await postRescue('/api/push', { endpoint: sub.endpoint, check: true });
  registered.value = !!data.registered;
  return data.registered
    ? 'Máy này đã đăng ký nhận thông báo cho tài khoản hiện tại.'
    : 'Chưa đăng ký cho tài khoản hiện tại. Bấm Bật thông báo nền.';
}
async function inspect() {
  try {
    registered.value = false;
    pushState.value = await checkPush();
  } catch {
    pushState.value = 'Chưa kiểm tra được đăng ký. Kiểm tra kết nối rồi thử lại.';
  }
}

onMounted(inspect);
onUnmounted(stopSound);
async function enable() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window))
    throw Error('Thiết bị chưa hỗ trợ thông báo nền.');
  if ((await Notification.requestPermission()) !== 'granted') throw Error('Chưa cấp quyền thông báo.');
  const reg = await navigator.serviceWorker.getRegistration();
  if (!reg?.active) throw Error('Chưa có dịch vụ nền. Tải lại trang qua HTTPS.');
  const { data: key } = await getData('/api/push');
  const sub =
    (await reg.pushManager.getSubscription()) ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
  await postRescue('/api/push', sub.toJSON());
  await inspect();
  await ask('Đã đăng ký thông báo nền.', true);
}
async function disable() {
  const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
  if (sub) {
    await postRescue('/api/push', { endpoint: sub.endpoint, remove: true });
    await sub.unsubscribe();
  }
  await inspect();
  await ask('Đã tắt thông báo nền.', true);
}
async function run(fn) {
  if (busy.value) return;
  busy.value = true;
  try {
    await fn();
  } catch (e) {
    await ask(e.message, true);
  } finally {
    busy.value = false;
  }
}
async function audio() {
  enabled.value = await toggleSound();
}
</script>
<template>
  <div class="map-tool-actions">
    <button v-if="display.group === 'staff'" class="secondary" :disabled="busy" @click="run(changePin)">
      Đổi PIN
    </button>
    <button class="secondary" :disabled="busy" @click="run(audio)">
      {{ enabled ? 'Tắt âm báo và rung' : 'Bật âm báo và rung' }}
    </button>
    <button data-tone="secondary" class="secondary" :disabled="busy" @click="run(inspect)">
      Kiểm tra thông báo
    </button>
    <button
      v-if="!registered"
      data-tone="primary"
      class="secondary"
      :disabled="busy"
      @click="run(enable)"
    >
      Bật thông báo nền
    </button>
    <button v-else data-tone="secondary" class="secondary" :disabled="busy" @click="run(disable)">
      Tắt thông báo nền
    </button>
  </div>
  <p id="push-state" role="status">{{ pushState }}</p>
</template>
