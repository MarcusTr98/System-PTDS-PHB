<script setup>
import { ref } from 'vue';
import { Search, X } from 'lucide-vue-next';
defineOptions({ inheritAttrs: false });
const value = defineModel({ default: '' });
const input = ref(null);
function clear() {
  value.value = '';
  input.value.focus();
}
</script>
<template>
  <span class="ui-search"
    ><Search class="search-glass" :size="18" aria-hidden="true" />
    <input
      ref="input"
      v-bind="$attrs"
      type="search"
      autocomplete="off"
      enterkeyhint="search"
      v-model="value"
    />
    <button v-if="value" type="button" data-tone="neutral" aria-label="Xóa từ khóa" @click="clear">
      <X :size="18" aria-hidden="true" />
    </button>
  </span>
</template>
