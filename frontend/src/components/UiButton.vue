<script setup>
defineProps({ busy: Boolean, disabled: Boolean });
</script>
<template>
  <button class="select-none" :aria-busy="busy || undefined" :disabled="busy || disabled">
    <slot />
  </button>
</template>
