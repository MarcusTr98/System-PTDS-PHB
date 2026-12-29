<script setup>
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
    <nav v-if="pages > 1" class="grid-pages" :aria-label="label">
      <button type="button" class="secondary" :disabled="page === 1" @click="turn(-1)">Trước</button>
      <span role="status">Trang {{ page }} / {{ pages }} · {{ items.length }} tổ</span>
      <button type="button" class="secondary" :disabled="page === pages" @click="turn(1)">Sau</button>
    </nav>
    <div class="grid-items"><slot :rows="items.slice((page - 1) * size, page * size)" /></div>
  </div>
</template>
