<script setup>
import { ref, onUnmounted } from 'vue';
const props = defineProps({
  showWait: { type: Boolean, default: true },
  row: { type: Object, required: true },
});
const now = ref(Date.now());
const timer = props.showWait && setInterval(() => (now.value = Date.now()), 30000);
onUnmounted(() => clearInterval(timer));
</script>
<template>
  <div class="report-context">
    <span v-if="!row.accepted_at"
      >Chưa xác minh
      <template v-if="showWait"
        >· Chờ
        <strong class="data-value"
          >{{
            Math.max(0, Math.floor((now - Date.parse(row.updated_at || row.created_at)) / 60000))
          }}
          phút</strong
        ></template
      ></span
    >
    <strong v-if="row.latitude == null && !row.landmark">Chưa xác định được vị trí</strong>
    <strong v-if="row.people_count >= 100">Cần đối chiếu số người</strong>
    <a v-if="row.callback_phone" data-tone="navigate" :href="'tel:' + row.callback_phone"
      >Gọi lại {{ row.callback_phone }}</a
    >
  </div>
</template>
