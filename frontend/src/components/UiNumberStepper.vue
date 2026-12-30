<script setup>
import { ref, nextTick } from 'vue';
const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  min: { type: Number, default: 1 },
  max: { type: Number, default: 1000 },
  name: String,
  prefix: String,
});
const count = defineModel();
const input = ref(null);
async function step(delta) {
  count.value = Math.max(props.min, Math.min(props.max, Math.trunc(Number(count.value) || 0) + delta));
  await nextTick();
  input.value.dispatchEvent(new Event('input', { bubbles: true }));
}
</script>
<template>
  <div class="ui-stepper people-row">
    <label :for="id"
      ><slot>{{ label }}</slot></label
    >
    <div class="people-controls">
      <button
        type="button"
        data-tone="secondary"
        :id="prefix && prefix + '-less'"
        :aria-label="'Giảm ' + label"
        :disabled="count <= min"
        @click="step(-1)"
      >
        −
      </button>
      <input
        ref="input"
        :id="id"
        :name="name"
        v-model="count"
        type="number"
        :min="min"
        :max="max"
        required
        inputmode="numeric"
      />
      <button
        type="button"
        data-tone="secondary"
        :id="prefix && prefix + '-more'"
        :aria-label="'Tăng ' + label"
        :disabled="count >= max"
        @click="step(1)"
      >
        +
      </button>
    </div>
  </div>
</template>
