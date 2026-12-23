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
  <dialog ref="element"><slot /></dialog>
</template>
