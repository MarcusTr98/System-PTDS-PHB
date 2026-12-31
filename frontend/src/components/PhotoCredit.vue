<script setup>
import { computed } from 'vue';
import { ArrowUpRight, CreativeCommons } from 'lucide-vue-next';
const props = defineProps({ caption: String });
const credit = computed(() =>
  props.caption?.match(
    /^(.+?)\s*Ảnh:\s*(.+?) · (https:\/\/commons\.wikimedia\.org\/\?curid=\d+) · (https:\/\/creativecommons\.org\/(?:licenses|publicdomain)\/([\w-]+)\/([\d.]+)\/)$/u
  )
);
</script>
<template>
  <span v-if="credit" class="credit">
    <a :href="credit[3]" target="_blank" rel="noopener noreferrer" :title="credit[1]"
      >Ảnh: {{ credit[2] }} · Wikimedia Commons<ArrowUpRight :size="16" aria-hidden="true"
    /></a>
    <a
      :href="credit[4]"
      target="_blank"
      rel="noopener noreferrer"
      :title="'Giấy phép ' + credit[5] + ' ' + credit[6]"
      :aria-label="'Giấy phép ' + credit[5] + ' ' + credit[6]"
      ><CreativeCommons :size="18" aria-hidden="true"
    /></a>
  </span>
  <span v-else>{{ caption }}</span>
</template>
<style scoped>
.credit {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 13px;
  line-height: 1.5;
}
.credit a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  color: var(--data-color);
  text-underline-offset: 3px;
}
.credit a:last-child {
  min-width: 44px;
  justify-content: center;
}
</style>
