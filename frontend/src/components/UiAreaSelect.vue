<script setup>
import { ref, computed, nextTick } from 'vue';
import { Search } from 'lucide-vue-next';
import { areaOptions } from '../composables/useDisplay.js';
import UiSearchInput from './UiSearchInput.vue';
const props = defineProps({
  id: { type: String, required: true },
  name: String,
  required: Boolean,
  disabled: Boolean,
  options: Array,
  label: { type: String, default: 'Tổ dân phố' },
  empty: { type: String, default: 'Tất cả' },
});
const choices = computed(() => props.options ?? areaOptions.value);
const selected = defineModel();
const dialog = ref(null),
  query = ref('');
const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const matches = computed(() => {
  const words = normalize(query.value.trim()).split(/\s+/);
  return choices.value.filter((a) => {
    const haystack = normalize([a.name, a.code].join(' '));
    return words.every((w) => haystack.includes(w));
  });
});
async function open() {
  query.value = '';
  await nextTick();
  dialog.value.showModal();
  dialog.value.querySelector('input').focus();
}
function choose(id) {
  selected.value = id;
  dialog.value.close();
}
</script>
<template>
  <div class="area-choice">
    <label :for="id">{{ label }}</label>
    <div class="area-select-row">
      <select :id="id" v-model="selected" :name="name" :disabled="disabled" :required="required">
        <option value="">{{ empty }}</option>
        <option v-for="a in choices" :key="a.id" :value="a.id">{{ a.name }}</option>
      </select>
      <button
        type="button"
        data-tone="secondary"
        :disabled="disabled"
        aria-label="Tìm tổ dân phố"
        aria-haspopup="dialog"
        @click="open"
      >
        <Search :size="18" aria-hidden="true" />
      </button>
    </div>
    <dialog
      ref="dialog"
      @close="query = ''"
      class="entry-modal area-picker"
      :aria-labelledby="id + '-title'"
      @keydown.esc.stop
    >
      <header>
        <h2 :id="id + '-title'">Chọn tổ dân phố</h2>
        <button type="button" data-tone="neutral" @click="dialog.close()">Đóng</button>
      </header>
      <UiSearchInput
        v-model="query"
        aria-label="Tìm tên hoặc mã tổ"
        placeholder="Tìm tên hoặc mã tổ"
        @keydown.enter.prevent
      />
      <p role="status">
        {{ matches.length ? matches.length + ' tổ dân phố' : 'Không tìm thấy tổ phù hợp.' }}
      </p>
      <div class="area-options">
        <button
          v-for="a in matches"
          :key="a.id"
          type="button"
          :data-tone="selected === a.id ? 'primary' : 'secondary'"
          :aria-pressed="selected === a.id"
          @click="choose(a.id)"
        >
          {{ a.name }} <small v-if="a.code">{{ a.code }}</small>
        </button>
      </div>
    </dialog>
  </div>
</template>
