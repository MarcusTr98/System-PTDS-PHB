<script setup>
import { LoaderCircle } from 'lucide-vue-next';
defineProps({ busy: Boolean, disabled: Boolean });
</script>
<template>
  <button class="select-none" :aria-busy="busy || undefined" :disabled="busy || disabled">
    <LoaderCircle v-if="busy" class="busy-indicator" :size="16" aria-hidden="true" /><slot />
  </button>
</template>
