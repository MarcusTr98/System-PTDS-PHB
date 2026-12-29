<script setup>
import { ref } from 'vue';
const element = ref(null);
function showModal() {
  element.value.returnValue = '';
  element.value.showModal();
}
defineExpose({ showModal, close: () => element.value.close() });
</script>
<template>
  <dialog ref="element">
    <slot name="close" />
    <slot />
    <button
      data-tone="neutral"
      v-if="!$slots.close"
      type="button"
      class="dialog-close"
      aria-label="Đóng hộp thoại"
      @click="element.close('no')"
    >
      ×
    </button>
  </dialog>
</template>
