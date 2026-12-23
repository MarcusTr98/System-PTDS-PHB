<script setup>
defineProps({ urgent: Boolean });
</script>
<template>
  <p :role="urgent ? 'alert' : 'status'" :aria-live="urgent ? 'assertive' : 'polite'"><slot /></p>
</template>
