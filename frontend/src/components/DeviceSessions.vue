<script setup>
import { ref } from 'vue';
import { api } from '../services/admin.js';
import { ask } from '../services/ui.js';
import UiDropdown from './UiDropdown.vue';
const rows = ref([]),
  message = ref(''),
  busy = ref(false);
let version = 0;
function describe(device) {
  const agent = device.agent || '';
  const browser = /Edg/.test(agent)
    ? 'Edge'
    : /Firefox|FxiOS/.test(agent)
      ? 'Firefox'
      : /Chrome|CriOS/.test(agent)
        ? 'Chrome'
        : /Safari/.test(agent)
          ? 'Safari'
          : 'Trình duyệt khác';
  const platform = ['Android', 'iPhone', 'iPad', 'Windows', 'Macintosh', 'Linux'].find((name) =>
    agent.includes(name)
  );
  return [browser, platform].filter(Boolean).join(' · ');
}
async function load() {
  const id = ++version;
  message.value = 'Đang tải…';
  try {
    const result = await api('devices');
    if (id === version) {
      rows.value = result.rows;
      message.value = '';
    }
  } catch (e) {
    if (id === version) message.value = e.message;
  }
}
async function revoke(device) {
  if (busy.value || !(await ask('Đăng xuất thiết bị này?'))) return;
  busy.value = true;
  try {
    await api('devices', { device });
    await load();
  } catch (e) {
    await ask(e.message, true);
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <UiDropdown id="devices" @toggle="$event.target.open && load()"
    ><summary>Thiết bị đăng nhập</summary>
    <div id="device-list">
      <template v-if="message">{{ message }}</template><template v-else
        ><article v-for="device in rows" :key="device.id || device.started">
          {{ device.current ? 'Thiết bị này' : 'Phiên khác'
          }}<small :title="device.agent">{{ describe(device) }}</small
          ><template v-if="device.started"
            >Đăng nhập {{ new Date(Number(device.started)).toLocaleString('vi-VN') }}</template
          ><button
            data-tone="danger"
            v-if="!device.current && device.id"
            type="button"
            :disabled="busy"
            @click="revoke(device.id)"
          >
            Thu hồi phiên
          </button>
        </article></template
      >
    </div></UiDropdown
  >
</template>
