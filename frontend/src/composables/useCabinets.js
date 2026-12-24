import { useTemplateRef, ref, shallowRef, computed, nextTick, onUnmounted } from 'vue';
import { getData, postRescue } from '../services/api.js';
import { ask } from '../services/ui.js';
import { useWindowEvent } from './useWindowEvent.js';
export function useCabinets() {
  const stockPanel = useTemplateRef('stock-panel');
  const command = ref(false),
    staff = ref(false),
    rows = shallowRef([]),
    selected = ref(null),
    history = shallowRef([]),
    more = ref(false);
  const message = ref(''),
    item = ref('Áo phao'),
    action = ref('Kiểm kê'),
    count = ref(''),
    note = ref(''),
    busy = ref(false);
  const current = computed(() => rows.value.find((r) => r.id === selected.value));
  const balance = computed(() =>
    item.value === 'Áo phao' ? current.value?.life_jackets : current.value?.buoys
  );
  let pending,
    version = 0,
    fromMap = false;
  function reset() {
    if (balance.value == null) action.value = 'Kiểm kê';
    count.value = '';
    pending = null;
  }
  async function logs(append = false) {
    const token = ++version;
    more.value = false;
    if (!append) history.value = [];
    const cursor = history.value.at(-1)?.id;
    try {
      const { data } = await getData(
        '/api/tu-cuu-ho?id=' + selected.value + (cursor ? '&before=' + cursor : '')
      );
      if (token !== version) return;
      history.value = [...history.value, ...data];
      more.value = data.length === 50;
    } catch (error) {
      if (token === version) message.value = error.message;
    }
  }
  function select(id, scroll) {
    if (!command.value || !rows.value.some((row) => row.id === id)) return;
    selected.value = id;
    note.value = '';
    message.value = '';
    reset();
    void logs();
    if (scroll) nextTick(() => stockPanel.value.scrollIntoView({ block: 'start' }));
  }
  useWindowEvent('directoryready', ({ detail }) => {
    command.value = document.body.dataset.group === 'command';
    staff.value = document.body.dataset.group === 'staff';
    if (!command.value && !staff.value) return;
    rows.value = detail.cabinets;
    if (!command.value) return;
    if (!rows.value.length) {
      version++;
      history.value = [];
      more.value = false;
      selected.value = null;
      return;
    }
    if (!current.value) selected.value = rows.value[0].id;
    if (document.body.dataset.page === 'cabinets') select(selected.value, false);
  });
  useWindowEvent('opencabinet', ({ detail }) => {
    if (!command.value) return;
    selected.value = detail;
    if (document.body.dataset.page === 'cabinets') select(detail, true);
    else fromMap = true;
  });
  useWindowEvent('pagechanged', ({ detail }) => {
    if (detail === 'cabinets') {
      select(selected.value, fromMap);
      fromMap = false;
    }
  });
  onUnmounted(() => version++);
  async function refresh() {
    return (await import('../services/directory.js')).refresh();
  }
  async function save() {
    if (busy.value || !current.value) return;
    const payload = {
      id: selected.value,
      item: item.value,
      action: action.value,
      count: Number(count.value),
      note: note.value.trim(),
      expected: balance.value,
    };
    if (payload.action === 'Xuất' && payload.count > payload.expected) {
      message.value = 'Số lượng vượt tồn kho.';
      return;
    }
    if (
      !(await ask(
        current.value.name +
          ' · ' +
          payload.action +
          ' ' +
          payload.count +
          ' ' +
          payload.item.toLowerCase() +
          '?'
      ))
    )
      return;
    if (selected.value !== payload.id) return;
    const signature = JSON.stringify(payload);
    if (pending?.signature !== signature) pending = { signature, id: crypto.randomUUID() };
    busy.value = true;
    try {
      const response = await postRescue('/api/tu-cuu-ho', { ...payload, requestId: pending.id });
      await refresh();
      if (selected.value === payload.id) message.value = response.message;
    } catch (error) {
      if (selected.value === payload.id) message.value = error.message;
    } finally {
      busy.value = false;
    }
  }
  return {
    command,
    staff,
    rows,
    selected,
    current,
    message,
    item,
    action,
    count,
    note,
    busy,
    balance,
    history,
    more,
    reset,
    logs,
    refresh,
    select,
    save,
  };
}
