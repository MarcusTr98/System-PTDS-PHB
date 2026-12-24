<script setup>
import { computed } from 'vue';
import { snapshotData as data } from '../composables/useDashboard.js';
const props = defineProps({ sites: Boolean });
const items = computed(() => data.value?.[props.sites ? 'sites' : 'areas'] || []);
const empty = computed(() =>
  props.sites
    ? data.value?.incident
      ? 'Chưa có điểm sơ tán.'
      : 'Chưa có sự kiện để tính lượt đến và đi.'
    : data.value?.incident
      ? 'Chưa có tin cần hỗ trợ.'
      : 'Mở sự kiện để theo dõi tin mới.'
);
</script>
<template>
  <div>
    <template v-if="!items.length">{{ empty }}</template>
    <div v-for="([name, count, capacity], index) in items" :key="index">
      <span>{{ name }}</span><b>{{ count }}{{ capacity ? ' / ' + capacity : ' người' }}</b
      ><progress
        v-if="capacity || !sites"
        :max="capacity || Math.max(1, items[0][1])"
        :value="count"
        :aria-label="name"
      ></progress>
    </div>
  </div>
</template>
