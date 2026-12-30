<script setup>
import { ref, computed, watch } from 'vue';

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
const expanded = ref(false),
  index = ref(-1),
  query = ref('');
const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const matches = computed(() => {
  const words = normalize(query.value.trim()).split(/\s+/);
  return choices.value.filter((a) => {
    const haystack = normalize([a.name, a.code].join(' '));
    return words.every((w) => haystack.includes(w));
  });
});
const nameOf = () => choices.value.find((a) => a.id === selected.value)?.name || '';
watch(
  [selected, choices],
  () => {
    if (!expanded.value) query.value = nameOf();
  },
  { immediate: true }
);
function input(text) {
  expanded.value = true;
  index.value = -1;
  query.value = text;
  if (text !== nameOf()) selected.value = '';
}
function close() {
  expanded.value = false;
  index.value = -1;
  query.value = nameOf();
}
function choose(id) {
  selected.value = id;
  expanded.value = false;
  index.value = -1;
  query.value = choices.value.find((a) => a.id === id)?.name || '';
}
function move(event) {
  if (event.key === 'Escape' && expanded.value) {
    event.stopPropagation();
    event.preventDefault();
    close();
    return;
  }
  if (event.key === 'Enter' && expanded.value) {
    event.preventDefault();
    if (matches.value[index.value]) choose(matches.value[index.value].id);
    return;
  }
  if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  expanded.value = true;
  index.value = Math.max(
    0,
    Math.min(matches.value.length - 1, index.value + (event.key === 'ArrowDown' ? 1 : -1))
  );
  requestAnimationFrame(() =>
    document.getElementById(props.id + '-opt-' + index.value)?.scrollIntoView({ block: 'nearest' })
  );
}
</script>
<template>
  <div
    class="area-choice inline-area"
    @focusout="!$event.currentTarget.contains($event.relatedTarget) && close()"
  >
    <label :for="id + '-query'">{{ label }}</label>
    <select hidden :id="id" v-model="selected" :name="name" :disabled="disabled">
      <option value="">{{ empty }}</option>
      <option v-for="a in choices" :key="a.id" :value="a.id">{{ a.name }}</option>
    </select>
    <UiSearchInput
      :id="id + '-query'"
      :model-value="query"
      :disabled="disabled"
      :required="required"
      :pattern="required && !selected ? '(?!)' : undefined"
      role="combobox"
      aria-autocomplete="list"
      :aria-expanded="expanded"
      :aria-controls="id + '-options'"
      :aria-activedescendant="index >= 0 ? id + '-opt-' + index : undefined"
      :placeholder="empty + ' · Tìm tên hoặc mã tổ'"
      @focus="
        expanded = true;
        $event.target.select();
      "
      @click="expanded = true"
      @update:model-value="input"
      @keydown="move"
    />
    <div v-if="expanded" class="area-options" role="listbox" :id="id + '-options'" :aria-label="label">
      <p v-if="!matches.length" role="status">Không tìm thấy tổ phù hợp.</p>
      <button
        type="button"
        v-for="(a, i) in matches"
        :id="id + '-opt-' + i"
        :key="a.id"
        role="option"
        :aria-selected="selected === a.id"
        :data-tone="index === i || selected === a.id ? 'primary' : 'secondary'"
        @pointerdown.prevent
        @click="choose(a.id)"
      >
        {{ a.name }} <small>{{ a.code }}</small>
      </button>
    </div>
  </div>
</template>
