<script setup>
import { computed } from 'vue';
const props = defineProps({ page: Number, pages: Number, label: String });
defineEmits(['move']);
const numbers = computed(() => {
  const start = Math.max(1, Math.min(props.page - 1, props.pages - 2));
  return Array.from({ length: Math.min(props.pages, 3) }, (_, i) => start + i);
});
</script>
<template>
  <nav v-if="pages > 1" class="number-pages" :aria-label="label">
    <button
      type="button"
      aria-label="Trang trước"
      :disabled="page <= 1"
      @click="$emit('move', page - 1)"
    >
      «
    </button>
    <button
      v-for="n in numbers"
      type="button"
      :key="n"
      :aria-label="'Trang ' + n + ' trên ' + pages"
      :aria-current="page === n ? 'page' : undefined"
      @click="$emit('move', n)"
    >
      {{ n }}
    </button>
    <button
      type="button"
      aria-label="Trang sau"
      :disabled="page >= pages"
      @click="$emit('move', page + 1)"
    >
      »
    </button>
  </nav>
</template>
