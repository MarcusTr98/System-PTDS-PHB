<script setup>
defineProps({ caption: { type: String, default: '' } });
</script>
<template>
  <table class="tabular-nums">
    <caption v-if="caption">
      {{
        caption
      }}
    </caption>
    <slot />
  </table>
</template>
