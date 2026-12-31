<script setup>
import { useOrderBell } from '../composables/useOrderBell.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { Bell, BellRing, X } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { display } from '../composables/useDisplay.js';
import { pending, fresh, overdue, mark, openTicket, viewReport } from '../composables/useTriage.js';
import { onUnmounted } from 'vue';
const { events, failed, unread: isNew, count, open, refresh } = useOrderBell();
const names = { sent: 'Lệnh mới', received: 'Đã nhận lệnh', completed: 'Đã báo cáo hoàn thành' };
const tab = ref('help'),
  trigger = ref();
function position() {
  if (!trigger.value || !dialog.value) return;
  const rect = trigger.value.getBoundingClientRect();
  dialog.value.style.top = rect.bottom + 8 + 'px';
  dialog.value.style.right = Math.max(12, Math.min(innerWidth - rect.right, innerWidth - 432)) + 'px';
}
useWindowEvent('resize', position);
useWindowEvent('hashchange', () => dialog.value?.hidePopover());
function prepare(event) {
  if (event.newState !== 'open') return;
  tab.value =
    urgent.value || overdue.value.length || fresh.value.length || waitingDirection.value || !count.value
      ? 'help'
      : 'orders';
  position();
  dialog.value.scrollTop = 0;
  refresh();
}
const clock = ref(Date.now());
const timer = setInterval(() => (clock.value = Date.now()), 30000);
onUnmounted(() => clearInterval(timer));
const dialog = ref(null);
const unread = computed(() => new Set(fresh.value.map((r) => r.id)));
const urgent = computed(() => pending.value.filter((r) => r.urgent).length);
const needsDirection = (r) => r.briefing && !r.directive && !r.own_briefing;
const waitingDirection = computed(() => pending.value.filter(needsDirection).length);
const badge = computed(
  () =>
    urgent.value || overdue.value.length || fresh.value.length || waitingDirection.value || count.value
);
const label = computed(() =>
  urgent.value
    ? 'Khẩn cấp'
    : overdue.value.length
      ? 'Quá hạn'
      : fresh.value.length
        ? 'Tin mới'
        : waitingDirection.value
          ? 'Chỉ đạo'
          : 'Lệnh'
);
const summary = computed(
  () =>
    `Thông báo · ${count.value} tin lệnh mới · ${urgent.value} khẩn cấp · ${overdue.value.length} quá hạn · ${fresh.value.length} chưa đọc · ${waitingDirection.value} chờ chỉ đạo`
);
const rows = computed(() =>
  [...pending.value].sort(
    (a, b) =>
      Number(!!b.urgent) - Number(!!a.urgent) ||
      Number(!!b.overdue) - Number(!!a.overdue) ||
      Number(!!needsDirection(b)) - Number(!!needsDirection(a)) ||
      Number(unread.value.has(b.id)) - Number(unread.value.has(a.id)) ||
      Date.parse(a.created_at) - Date.parse(b.created_at)
  )
);
async function selectOrder(item) {
  if (await open(item)) dialog.value?.hidePopover();
}
function read(row) {
  dialog.value.hidePopover();
  if (!display.command) return viewReport(row);
  if (unread.value.has(row.id)) void mark(row);
  openTicket(row.id);
}
</script>
<template>
  <button
    ref="trigger"
    class="alert-bell"
    type="button"
    :data-tone="badge ? 'danger' : 'neutral'"
    :title="summary"
    aria-controls="bell-panel"
    aria-haspopup="dialog"
    :aria-label="summary"
    popovertarget="bell-panel"
  >
    <component :is="badge ? BellRing : Bell" :size="20" aria-hidden="true" />
    <template v-if="badge">
      <b aria-hidden="true">{{ label }}</b>
      <i
        v-if="count && (urgent || overdue.length || fresh.length)"
        class="order-dot"
        aria-hidden="true"
      ></i>
      <span aria-hidden="true">{{ badge > 99 ? '99+' : badge }}</span>
    </template>
  </button>
  <div
    id="bell-panel"
    popover="auto"
    @beforetoggle="prepare"
    ref="dialog"
    class="intake-inbox"
    role="dialog"
    aria-labelledby="inbox-title"
  >
    <div class="bell-head">
      <h2 id="inbox-title">Thông báo</h2>
      <button
        type="button"
        aria-label="Đóng"
        title="Đóng thông báo"
        data-tone="neutral"
        @click="
          dialog.hidePopover();
          trigger.focus();
        "
      >
        <X :size="18" aria-hidden="true" />
      </button>
    </div>
    <nav aria-label="Nhóm thông báo">
      <button type="button" data-tone="secondary" :aria-pressed="tab === 'help'" @click="tab = 'help'">
        Cầu cứu ({{ rows.length }})
      </button>
      <button
        type="button"
        data-tone="secondary"
        :aria-pressed="tab === 'orders'"
        @click="tab = 'orders'"
      >
        Lệnh ({{ count }} mới)
      </button>
    </nav>
    <template v-if="tab === 'help'">
      <p aria-live="polite">
        {{ urgent }} khẩn cấp · {{ overdue.length }} quá hạn · {{ fresh.length }} chưa đọc ·
        {{ rows.length }} chưa hoàn tất
      </p>
      <p v-if="!rows.length">Không có tin cầu cứu đang chờ xử lý.</p>
      <button v-for="r in rows" :key="r.id" type="button" data-tone="secondary" @click="read(r)">
        <span
          ><b v-if="needsDirection(r)">Chờ chỉ đạo · </b><b v-if="r.urgent">Khẩn cấp · </b
          ><b v-if="r.overdue">Quá hạn · </b>{{ r.area || 'Chưa rõ tổ' }} ·
          {{ r.people_count }} người</span
        >
        <small
          >{{ new Date(r.created_at).toLocaleString('vi-VN') }} ·
          {{ unread.has(r.id) ? 'Chưa đọc' : 'Đã đọc' }} ·
          {{ r.accepted_at ? 'Đã tiếp nhận' : 'Chờ nhận'
          }}<span class="mobile-only">
            ·
            {{
              r.accepted_at
                ? ''
                : 'Chờ ' +
                  Math.max(0, Math.floor((clock - Date.parse(r.created_at)) / 60000)) +
                  ' phút · '
            }}Mở tin →</span
          ></small
        >
      </button>
    </template>
    <template v-else>
      <p v-if="failed" role="status">
        Chưa cập nhật được lệnh.
        <button data-tone="secondary" type="button" @click="refresh">Thử lại</button>
      </p>
      <p v-else-if="!events.length">Chưa có thông báo lệnh trong sự kiện này.</p>
      <button
        v-for="item in events"
        :key="item.id + item.kind"
        type="button"
        data-tone="secondary"
        class="order-event"
        @click="selectOrder(item)"
      >
        <span
          ><b v-if="isNew(item)">Mới · </b>{{ names[item.kind] }} ·
          <strong class="data-value">{{ item.area }}</strong></span
        >
        <span>{{ item.title }}</span><small>{{ new Date(item.time).toLocaleString('vi-VN') }}</small>
      </button>
    </template>
  </div>
</template>

<style scoped>
.order-dot {
  position: absolute;
  left: -2px;
  bottom: -2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #0968ad;
  border: 2px solid white;
}
</style>
