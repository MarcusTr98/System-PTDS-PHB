<script setup>
defineOptions({ inheritAttrs: false });
defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  hint: String,
  multiline: Boolean,
  limit: Number,
  required: Boolean,
});
const value = defineModel({ default: '' });
</script>
<template>
  <div class="ui-field">
    <label :for="id">{{ label }}<span v-if="required" aria-hidden="true"> *</span></label>
    <textarea
      v-if="multiline"
      v-bind="$attrs"
      :id="id"
      v-model="value"
      :required="required"
      :maxlength="limit"
      :aria-describedby="hint ? id + '-hint' : undefined"
    ></textarea>
    <input
      v-else
      v-bind="$attrs"
      :id="id"
      v-model="value"
      :required="required"
      :maxlength="limit"
      :aria-describedby="hint ? id + '-hint' : undefined"
    />
    <small v-if="hint" :id="id + '-hint'">{{ hint }}</small>
    <small v-if="multiline && limit" class="field-count">{{ value.length }} / {{ limit }} ký tự</small>
  </div>
</template>
