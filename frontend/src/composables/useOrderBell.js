import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useWindowEvent } from './useWindowEvent.js';
import { display } from './useDisplay.js';
import { getData } from '../services/api.js';
import { signal } from '../services/audio.js';

const target = ref(null);
export function useOrderTarget(props, openReport) {
  watch(
    () => [target.value, display.page, display.workspaceTab, props.order],
    async () => {
      const item = target.value;
      if (!item || item.orderId !== props.order.id) return;
      if (
        openReport
          ? display.page !== 'orders'
          : display.page !== 'workspaces' || display.workspaceTab !== 'jobs'
      )
        return;
      const row = props.order.recipients.find((r) => r.areaId === item.areaId);
      if (!row || (item.kind === 'completed' && !row.report)) return;
      target.value = null;
      await nextTick();
      const card = document.querySelector('[data-order-id="' + item.orderId + '"]');
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: 'center' });
      if (item.kind === 'completed') openReport?.(row);
    },
    { immediate: true, flush: 'post' }
  );
}

export function useOrderBell() {
  const events = ref([]),
    failed = ref(false);
  const storageKey = 'hb-orders-seen-' + (display.staff?.id || display.group);
  const seen = ref(new Set());
  try {
    seen.value = new Set(JSON.parse(sessionStorage.getItem(storageKey) || '[]'));
  } catch {}
  const key = (item) => item.id + '-' + item.kind;
  const unread = (item) => !seen.value.has(key(item));
  const count = computed(() => events.value.filter(unread).length);
  let timer,
    scheduled,
    version = 0,
    initialized = false;
  async function refresh() {
    if (document.hidden) return;
    const current = ++version;
    try {
      const result = await getData('/api/dieu-hanh/lenh?bell=1');
      if (current !== version) return;
      const previous = new Set(events.value.map(key));
      events.value = result.data;
      failed.value = false;
      if (initialized && events.value.some((item) => unread(item) && !previous.has(key(item)))) signal();
      initialized = true;
    } catch {
      if (current === version) failed.value = true;
    }
  }
  function schedule() {
    clearTimeout(scheduled);
    scheduled = setTimeout(refresh, 150);
  }
  useWindowEvent('orderchange', schedule);
  useWindowEvent('online', schedule);
  useWindowEvent('focus', schedule);
  onMounted(() => {
    refresh();
    timer = setInterval(refresh, 30000);
  });
  onUnmounted(() => {
    version++;
    clearInterval(timer);
    clearTimeout(scheduled);
  });
  async function open(item) {
    try {
      if (display.command) {
        const { orders, loadOrders } = await import('./useDispatch.js');
        await loadOrders();
        orders.clearFilters();
      } else {
        const { refreshOrders } = await import('./useWorkspace.js');
        await refreshOrders();
      }
    } catch {
      failed.value = true;
      return false;
    }
    seen.value.add(key(item));
    try {
      sessionStorage.setItem(storageKey, JSON.stringify([...seen.value].slice(-500)));
    } catch {}
    target.value = item;
    location.hash = display.command ? 'page/orders' : 'page/jobs';
    return true;
  }
  return { events, failed, unread, count, open, refresh };
}
