<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
const now = ref(new Date());
const mobile = matchMedia('(max-width:700px)');
const compact = ref(mobile.matches);
const options = {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
};
const short = new Intl.DateTimeFormat('vi-VN', options);
const full = new Intl.DateTimeFormat('vi-VN', { ...options, weekday: 'long', year: 'numeric' });
function resize() {
  compact.value = mobile.matches;
}
let timer;
onMounted(() => {
  mobile.addEventListener('change', resize);
  timer = setInterval(() => {
    now.value = new Date();
  }, 15000);
});
onUnmounted(() => {
  mobile.removeEventListener('change', resize);
  clearInterval(timer);
});
</script>
<template>
  <time data-vue-clock id="local-clock" :datetime="now.toISOString()" :title="full.format(now)">{{
    (compact ? short : full).format(now)
  }}</time>
</template>
