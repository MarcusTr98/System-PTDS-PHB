<script setup>
function close(event) {
  const menu = event.currentTarget;
  if (menu.open) {
    menu.open = false;
    menu.querySelector('summary')?.focus();
  }
}
</script>
<template>
  <details @keydown.esc="close"><slot /></details>
</template>
