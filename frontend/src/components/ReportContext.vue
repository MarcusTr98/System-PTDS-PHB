<script setup>
import { Phone } from 'lucide-vue-next';
import { display } from '../composables/useDisplay.js';
import { openPhoneBook } from '../services/phoneBook.js';
import { computed, ref, onUnmounted } from 'vue';
const props = defineProps({
  showWait: { type: Boolean, default: true },
  row: { type: Object, required: true },
});
const now = ref(Date.now());
const timer = props.showWait && setInterval(() => (now.value = Date.now()), 30000);
onUnmounted(() => clearInterval(timer));
const wait = computed(() => {
  const minutes = Math.max(
    0,
    Math.floor((now.value - Date.parse(props.row.updated_at || props.row.created_at)) / 60000)
  );
  if (minutes < 60) return minutes + ' phút';
  const hours = Math.floor(minutes / 60);
  return hours < 24
    ? hours + ' giờ ' + (minutes % 60) + ' phút'
    : Math.floor(hours / 24) + ' ngày ' + (hours % 24) + ' giờ';
});
</script>
<template>
  <div class="report-context">
    <button v-if="display.command" type="button" data-tone="navigate" @click="openPhoneBook(row)">
      <Phone :size="18" aria-hidden="true" /> Gợi ý liên hệ
    </button>
    <strong v-if="row.case_kind" class="data-value">{{ row.case_kind }}</strong>
    <span v-if="row.point_role">{{
      row.point_role === 'scene' ? 'Nơi xảy ra sự cố' : 'Vị trí người báo'
    }}</span>
    <span v-if="!row.accepted_at"
      >Chưa xác minh
      <template v-if="showWait"
        >· Chờ <strong class="data-value">{{ wait }}</strong></template
      ></span
    >
    <strong v-if="row.latitude == null && !row.landmark">Chưa xác định được vị trí</strong>
    <strong v-if="row.people_count >= 100">Cần đối chiếu số người</strong>
    <a v-if="row.callback_phone" data-tone="navigate" :href="'tel:' + row.callback_phone"
      >Gọi lại {{ row.callback_phone }}</a
    >
  </div>
</template>
