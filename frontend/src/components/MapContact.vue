<script setup>
import { onMounted, onUpdated, ref } from 'vue';
import ContactActions from './ContactActions.vue';
import { getData } from '../services/api.js';
import { person } from '../services/phoneBook.js';
import { display } from '../composables/useDisplay.js';
const props = defineProps({ title: String, row: Object, areaId: String });
const emit = defineEmits(['resize']);
onUpdated(() => emit('resize'));
const leaders = ref([]),
  status = ref('Đang tìm tổ trưởng…');
onMounted(async () => {
  if (!props.areaId || !display.command) return;
  try {
    const { rows } = await getData('/api/phone-book?areaId=' + encodeURIComponent(props.areaId));
    leaders.value = rows
      .filter((r) => r.area_id === props.areaId && r.role === 'TO_TRUONG')
      .map(person)
      .filter((r) => r.phone);
    status.value = 'Chưa có số tổ trưởng của tổ này.';
  } catch {
    status.value = 'Chưa tải được số tổ trưởng. Đóng và mở lại ghim để thử lại.';
  }
});
</script>
<template>
  <div class="pin-contact">
    <strong class="data-value">{{ row?.name || title }}</strong>
    <template v-if="row"
      ><div v-if="row.address">{{ row.address }}</div>
      <small v-if="row.approximate">Vị trí gần đúng</small
      ><small v-if="row.paused">Tạm ngừng</small></template
    >
    <template v-if="areaId && display.command">
      <div v-if="!leaders.length" role="status">{{ status }}</div>
      <div v-for="leader in leaders" :key="leader.id">
        Tổ trưởng · <strong class="data-value">{{ leader.name }}</strong><ContactActions :row="leader" />
      </div>
    </template>
    <ContactActions v-else-if="row" :row="row" />
  </div>
</template>
<style scoped>
.pin-contact {
  line-height: 1.5;
  font-size: 14px;
  max-width: min(260px, 55vw);
  overflow-wrap: anywhere;
}
</style>
