<script setup>
import { ChevronDown } from 'lucide-vue-next';
import { ref, computed, watch } from 'vue';
import PageNumbers from './PageNumbers.vue';
import { useNotices } from '../composables/useNotices.js';
const { notices, status } = useNotices();
const page = ref(1),
  pages = computed(() => Math.ceil(notices.value.length / 3));
watch(pages, (n) => (page.value = Math.max(1, Math.min(n, page.value))));
</script>
<template>
  <div id="public-notices" aria-live="polite">
    <template v-if="status">{{ status }}</template>
    <details
      v-for="(item, index) in notices.slice((page - 1) * 3, page * 3)"
      :open="index === 0"
      v-else
      :key="item.id"
      class="notice-card"
    >
      <summary>
        <span>{{ item.title }}</span><ChevronDown :size="18" aria-hidden="true" />
        <small>
          {{
            new Date(item.published_at).toLocaleString('vi-VN', {
              timeZone: 'Asia/Ho_Chi_Minh',
              dateStyle: 'short',
              timeStyle: 'short',
            })
          }}</small
        >
      </summary>
      <p style="white-space: pre-wrap; overflow-wrap: anywhere">{{ item.body }}</p>
    </details>
    <PageNumbers label="Thông báo của phường" :page="page" :pages="pages" @move="page = $event" />
  </div>
</template>
<style scoped>
.notice-card summary {
  display: grid;
  gap: 4px 8px;
  grid-template-columns: 1fr auto;
  align-items: center;
  cursor: pointer;
  color: var(--data-color);
  font-weight: 600;
  line-height: 1.5;
  min-height: 44px;
}
summary::-webkit-details-marker {
  display: none;
}
.notice-card small {
  grid-column: 1/-1;
  font-weight: 400;
  font-size: 13px;
}
details[open] svg {
  transform: rotate(180deg);
}
.notice-card p {
  margin: 8px 0 0;
  line-height: 1.55;
}
</style>
