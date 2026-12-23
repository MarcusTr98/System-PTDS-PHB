<script setup>
defineProps({ label: { type: String, default: undefined } });
</script>
<template>
  <span class="tabular-nums" :aria-label="label"><slot /></span>
</template>
