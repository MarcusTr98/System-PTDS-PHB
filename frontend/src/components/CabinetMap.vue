<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue';
const props = defineProps({ cabinet: { type: Object, required: true } });
const host = ref(null);
let generation = 0;
async function draw() {
  const token = ++generation;
  host.value.replaceChildren();
  if (!props.cabinet) return;
  const { cabinetMap } = await import('../../features/field.js');
  if (token === generation) cabinetMap(host.value, props.cabinet);
}
onMounted(draw);
watch(() => props.cabinet, draw);
onUnmounted(() => generation++);
</script>
<template><div ref="host"></div></template>
