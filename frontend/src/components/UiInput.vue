<script setup>
import { addReveal } from '../services/form-controls.js';
defineOptions({ inheritAttrs: false });
import { ref, onMounted, useAttrs } from 'vue';
const attrs = useAttrs();
const element = ref(null);
onMounted(() => {
  const input = element.value;
  if (input.type === 'password') addReveal(input, input.parentElement);
  // Vue sets the live property. Preserve native form.reset() for prefilled fields.
  if (input.type !== 'file' && attrs.value != null) input.defaultValue = String(attrs.value);
  if (input.checked) input.defaultChecked = true;
});
</script>
<template>
  <span v-if="attrs.type === 'password'"><input ref="element" class="min-w-[0]" v-bind="attrs" /></span>
  <input v-else ref="element" class="min-w-[0]" v-bind="attrs" />
</template>
