<script setup>
import { ref, onMounted, useAttrs } from 'vue';
const attrs = useAttrs();
const element = ref(null);
onMounted(() => {
  const input = element.value;
  // Vue sets the live property. Preserve native form.reset() for prefilled fields.
  if (input.type !== 'file' && attrs.value != null) input.defaultValue = String(attrs.value);
  if (input.checked) input.defaultChecked = true;
});
</script>
<template><input ref="element" class="min-w-[0]" /></template>
