<script setup>
import { ref, computed, nextTick } from 'vue';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { useWindowEvent } from '../composables/useWindowEvent.js';
defineOptions({ inheritAttrs: false });
const value = defineModel({ default: '' });
const emit = defineEmits(['change']);
const props = defineProps({ label: { type: String, required: true } });
const panel = ref(null),
  month = ref(new Date());
const day = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
const days = computed(() => {
  const m = month.value.getMonth(),
    y = month.value.getFullYear();
  return Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1));
});
function shift(n) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + n, 1);
}
function show() {
  month.value = value.value ? new Date(value.value + 'T12:00') : new Date();
  panel.value.showModal();
}
async function choose(date) {
  value.value = date;
  panel.value.close();
  await nextTick();
  emit('change');
}
useWindowEvent('pagechanged', () => panel.value?.close());
</script>
<template>
  <div class="date-field">
    <span>{{ props.label }}</span>
    <button
      type="button"
      data-tone="neutral"
      v-bind="$attrs"
      aria-haspopup="dialog"
      :aria-label="label + ' ' + (value || 'Chọn ngày')"
      @click="show"
    >
      <CalendarDays :size="18" />{{ value ? value.split('-').reverse().join('/') : 'Chọn ngày' }}
    </button>
  </div>
  <Teleport to="body"
    ><dialog ref="panel" class="large-date" :aria-label="label" @keydown.esc.stop>
      <div class="month-nav">
        <strong>{{ label }}</strong><button type="button" data-tone="neutral" @click="panel.close()">
          Đóng
        </button>
      </div>
      <div class="month-nav">
        <button type="button" data-tone="secondary" aria-label="Tháng trước" @click="shift(-1)">
          <ChevronLeft :size="18" /></button
        ><strong aria-live="polite">Tháng {{ month.getMonth() + 1 }} / {{ month.getFullYear() }}</strong
        ><button type="button" data-tone="secondary" aria-label="Tháng sau" @click="shift(1)">
          <ChevronRight :size="18" />
        </button>
      </div>
      <div class="month-days">
        <small v-for="s in ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']" :key="s">{{ s }}</small>
        <button
          v-for="d in days"
          :key="day(d)"
          type="button"
          :style="d.getDate() === 1 ? { gridColumnStart: ((d.getDay() + 6) % 7) + 1 } : {}"
          :aria-label="d.toLocaleDateString('vi-VN')"
          :aria-current="day(d) === day(new Date()) ? 'date' : undefined"
          :aria-pressed="value === day(d)"
          :data-tone="value === day(d) ? 'primary' : 'neutral'"
          @click="choose(day(d))"
        >
          {{ d.getDate() }}
        </button>
      </div>
      <div class="month-nav">
        <button type="button" data-tone="neutral" @click="choose('')">Bỏ ngày</button
        ><button type="button" data-tone="secondary" @click="choose(day(new Date()))">Hôm nay</button>
      </div>
    </dialog></Teleport
  >
</template>
