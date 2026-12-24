<script setup>
import { cabinetMap } from '../services/fieldTools.js';

import { ref, watch, onMounted } from 'vue';
const props = defineProps({ cabinet: { type: Object, required: true } });
const host = ref(null);
function draw() {
  host.value.replaceChildren();
  if (!props.cabinet) return;

  cabinetMap(host.value, props.cabinet);
}
onMounted(draw);
watch(() => props.cabinet, draw);
</script>
<template><div ref="host"></div></template>
