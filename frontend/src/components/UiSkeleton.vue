<script setup>
defineProps({ lines: { type: Number, default: 3 } });
</script>
<template>
  <div class="skeleton" aria-hidden="true">
    <span v-for="line in lines" :key="line"></span>
  </div>
</template>
<style scoped>
.skeleton {
  display: grid;
  gap: 0.75rem;
  padding-block: 1rem;
}
.skeleton span {
  height: 0.875rem;
  background: var(--line);
  border-radius: 0.375rem;
}
.skeleton span:last-child {
  width: 65%;
}
</style>
