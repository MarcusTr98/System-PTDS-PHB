<script setup>
import { useNotices } from '../composables/useNotices.js';
const { notices, status } = useNotices();
</script>
<template>
  <div id="public-notices" aria-live="polite">
    <template v-if="status">{{ status }}</template>
    <article v-for="item in notices" v-else :key="item.id" class="notice-card">
      <h3>{{ item.title }}</h3>
      <small>{{ new Date(item.published_at).toLocaleString('vi-VN') }}</small>
      <p style="white-space: pre-wrap; overflow-wrap: anywhere">{{ item.body }}</p>
    </article>
  </div>
</template>
