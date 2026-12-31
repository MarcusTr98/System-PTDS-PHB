<script setup>
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import { computed, ref, watch } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
const issued = defineModel('issued'),
  expires = defineModel('expires');
const props = defineProps({ expiryOnly: Boolean });
const target = ref(props.expiryOnly ? 'expires' : 'issued');
import { useWindowEvent } from '../composables/useWindowEvent.js';
const sheet = ref(null);
useWindowEvent('pagechanged', ({ detail }) => {
  if (detail !== (props.expiryOnly ? 'emergency' : 'warnings') && sheet.value?.open) sheet.value.close();
});
function extend(hours) {
  const now = Date.now();
  const start = issued.value ? new Date(issued.value).getTime() : now;
  const end = new Date(Math.max(now, start) + hours * 3600000);
  expires.value = day(end) + 'T' + end.toTimeString().slice(0, 5);
}
function openSheet(key) {
  target.value = key;
  const date = key === 'issued' ? issued.value : expires.value;
  month.value = date ? new Date(date) : new Date();
  if (mobile.value) sheet.value.showModal();
}

const active = computed(() => (target.value === 'issued' ? issued : expires));
const pad = (n) => String(n).padStart(2, '0');
function day(d) {
  return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
const month = ref(new Date());
function shift(n) {
  month.value = new Date(month.value.getFullYear(), month.value.getMonth() + n, 1);
}
const dates = computed(() => {
  const y = month.value.getFullYear(),
    m = month.value.getMonth();
  return Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1));
});
watch(
  () => active.value.value,
  (v) => {
    if (v) month.value = new Date(v);
  }
);
function pick(d) {
  const field = active.value;
  field.value =
    day(d) +
    'T' +
    (field.value?.slice(11, 16) ||
      (target.value === 'issued' ? new Date().toTimeString().slice(0, 5) : '23:59'));
  if (mobile.value) sheet.value?.close();
}
</script>
<template>
  <div class="notice-calendar">
    <div class="notice-times">
      <label v-if="!expiryOnly"
        >Giờ phát bản tin<input
          v-model="issued"
          type="datetime-local"
          @focus="target = 'issued'"
          @click.prevent="openSheet('issued')"
      /></label>
      <label
        >Hiệu lực đến<input
          v-model="expires"
          type="datetime-local"
          @focus="target = 'expires'"
          @click.prevent="openSheet('expires')"
      /></label>
    </div>
    <small v-if="expiryOnly">Giờ theo thiết bị. Cảnh báo tự ẩn khi hết hạn.</small
    ><small v-else
      >Giờ theo thiết bị. Giờ phát chỉ ghi trên tin. Tin được đăng ngay khi xác nhận công bố.</small
    >
    <template v-if="mobile">
      <div class="date-choices">
        <button
          v-for="[key, title, date] in expiryOnly
            ? [['expires', 'Hết hạn', expires]]
            : [
                ['issued', 'Ngày phát', issued],
                ['expires', 'Hết hạn', expires],
              ]"
          :key="key"
          type="button"
          data-tone="secondary"
          @click="openSheet(key)"
        >
          {{ title }} ·
          {{
            date
              ? new Date(date).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
              : 'Mở lịch'
          }}
        </button>
      </div>
      <small v-if="!expiryOnly">Hết hạn tính từ hiện tại hoặc giờ phát nếu muộn hơn</small>
      <div class="expiry-presets">
        <button
          v-for="h in [1, 3, 6, 24]"
          :key="h"
          data-tone="secondary"
          type="button"
          @click="extend(h)"
        >
          +{{ h }} giờ
        </button>
      </div></template
    >
    <component
      :is="mobile ? 'dialog' : 'div'"
      ref="sheet"
      :class="mobile ? 'date-sheet' : ''"
      aria-label="Lịch bản tin"
    >
      <div class="calendar-face">
        <div v-if="mobile" class="month-nav">
          <strong>Chọn ngày</strong
          ><button type="button" data-tone="neutral" @click="sheet.close()">Đóng</button>
        </div>
        <div v-if="!expiryOnly" class="calendar-target">
          <button
            v-for="[key, label] in [
              ['issued', 'Chọn ngày phát'],
              ['expires', 'Chọn ngày hết hạn'],
            ]"
            :key="key"
            type="button"
            :data-tone="target === key ? 'primary' : 'secondary'"
            :aria-pressed="target === key"
            @click="target = key"
          >
            {{ label }}
          </button>
        </div>
        <div class="month-nav">
          <button type="button" aria-label="Tháng trước" data-tone="neutral" @click="shift(-1)">
            <ChevronLeft :size="18" /></button
          ><strong aria-live="polite"
            >Tháng {{ month.getMonth() + 1 }} / {{ month.getFullYear() }}</strong
          ><button type="button" aria-label="Tháng sau" data-tone="neutral" @click="shift(1)">
            <ChevronRight :size="18" />
          </button>
        </div>
        <div class="month-days">
          <small v-for="s in ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']" :key="s">{{ s }}</small>
          <button
            v-for="d in dates"
            :key="day(d)"
            type="button"
            :style="d.getDate() === 1 ? { gridColumnStart: ((d.getDay() + 6) % 7) + 1 } : {}"
            :aria-label="d.toLocaleDateString('vi-VN')"
            :aria-current="day(d) === day(new Date()) ? 'date' : undefined"
            :aria-pressed="active.value?.startsWith(day(d))"
            :data-tone="active.value?.startsWith(day(d)) ? 'primary' : 'neutral'"
            @click="pick(d)"
          >
            {{ d.getDate() }}
          </button>
        </div>
      </div></component
    >
  </div>
</template>
