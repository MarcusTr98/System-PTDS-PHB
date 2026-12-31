<script setup>
import { Monitor, Smartphone, ChevronDown, LogOut, CheckCircle2 } from 'lucide-vue-next';
import UiButton from './UiButton.vue';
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
      rows.value = [...result.rows].sort((a, b) => Number(b.current) - Number(a.current));
      message.value = '';
    }
  } catch (e) {
    if (id === version) message.value = e.message;
  }
}
function startedAt(device) {
  return device.started
    ? new Date(Number(device.started)).toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      })
    : '';
}
async function revoke(device) {
  if (
    busy.value ||
    !(await ask([
      'Thu hồi phiên trên ',
      describe(device),
      device.started ? ' đăng nhập lúc ' : '',
      startedAt(device),
      '?',
    ]))
  )
    return;
  busy.value = true;
  try {
    await api('devices', { device: device.id });
    await load();
  } catch (e) {
    await ask(e.message, true);
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <UiDropdown id="devices" @toggle="$event.target.open && load()">
    <summary>
      <Monitor :size="18" aria-hidden="true" />Thiết bị đăng nhập<ChevronDown
        class="arrow"
        :size="18"
        aria-hidden="true"
      />
    </summary>
    <div id="device-list">
      <div v-if="message" role="status">
        {{ message }}
        <UiButton v-if="message !== 'Đang tải…'" type="button" data-tone="secondary" @click="load"
          >Thử lại</UiButton
        >
      </div>
      <p v-else-if="!rows.length">Không có phiên đăng nhập.</p>
      <article v-else v-for="device in rows" :key="device.id || device.started">
        <div class="device-title">
          <component
            :is="/Android|iPhone|iPad/.test(device.agent) ? Smartphone : Monitor"
            :size="20"
            aria-hidden="true"
          />
          <b :title="device.agent">{{ describe(device) }}</b>
          <span v-if="device.current" class="current"
            ><CheckCircle2 :size="16" aria-hidden="true" />Thiết bị này</span
          >
        </div>
        <small v-if="device.started">Đăng nhập lúc {{ startedAt(device) }}</small>
        <UiButton
          v-if="!device.current && device.id"
          type="button"
          data-tone="danger"
          :busy="busy"
          @click="revoke(device)"
          ><LogOut :size="18" aria-hidden="true" />Thu hồi phiên</UiButton
        >
      </article>
    </div></UiDropdown
  >
</template>
<style scoped>
#devices summary,
.device-title,
.current,
#device-list button {
  display: flex;
  align-items: center;
  gap: 8px;
}
#devices summary {
  min-height: 44px;
  list-style: none;
}
summary::-webkit-details-marker {
  display: none;
}
.arrow {
  margin-left: auto;
}
#devices[open] .arrow {
  transform: rotate(180deg);
}
#device-list {
  display: grid;
  gap: 12px;
  margin: 8px 0 16px;
}
#device-list article {
  display: grid;
  gap: 8px;
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: white;
  overflow-wrap: anywhere;
}
.device-title {
  flex-wrap: wrap;
  color: var(--ink);
  font-size: 16px;
}
.current {
  padding: 4px 8px;
  font-size: 13px;
  font-weight: 600;
  gap: 6px;
  color: #006861;
  background: #eff8f8;
  border-radius: 8px;
}
#device-list small {
  color: var(--muted);
  font-size: 14px;
  line-height: 1.5;
}
#device-list button {
  justify-self: start;
}
@media (max-width: 768px) {
  #device-list article {
    padding: 12px;
  }
}
</style>
