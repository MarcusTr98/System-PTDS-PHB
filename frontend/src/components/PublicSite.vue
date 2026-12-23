<script setup>
import { onMounted, ref } from 'vue';
const props = defineProps({ site: { type: Object, required: true } });
const item = ref(null);
onMounted(() =>
  window.dispatchEvent(new CustomEvent('siteinfo', { detail: { item: item.value, site: props.site } }))
);
</script>
<template>
  <li ref="item">{{ site.name }}{{ site.address ? ' · ' + site.address : '' }}</li>
</template>
