<script setup>
import PageNumbers from './PageNumbers.vue';
import { ref, computed, watch } from 'vue';
const props = defineProps({
  items: { type: Array, required: true },
  size: { type: Number, required: true },
  label: String,
});
const page = ref(1),
  grid = ref(null);
const pages = computed(() => Math.ceil(props.items.length / props.size));
watch(
  () => props.items.map((item) => item.areaId ?? item.id).join(','),
  () => {
    page.value = 1;
  }
);
function turn(delta) {
  const invalid = grid.value.querySelector('details input:invalid');
  if (invalid) {
    invalid.closest('details').open = true;
    invalid.reportValidity();
    return;
  }
  page.value += delta;
  if (grid.value.getBoundingClientRect().top < 80) grid.value.scrollIntoView({ block: 'start' });
}
</script>
<template>
  <div ref="grid" class="paged-grid">
    <PageNumbers :label="label" :page="page" :pages="pages" @move="turn($event - page)" />
    <div class="grid-items"><slot :rows="items.slice((page - 1) * size, page * size)" /></div>
  </div>
</template>
