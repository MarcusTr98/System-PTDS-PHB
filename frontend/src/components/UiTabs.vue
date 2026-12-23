<script setup>
defineProps({ label: { type: String, required: true } });
</script>
<template>
  <div role="navigation" :aria-label="label"><slot /></div>
</template>
