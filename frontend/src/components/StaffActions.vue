<script setup>
import { computed, ref } from 'vue';
import UiButton from './UiButton.vue';
const props = defineProps({ person: { type: Object, required: true } });
const pending = ref('');
const actions = computed(() => {
  const p = props.person;
  const list = [['edit', 'Sửa']];
  if (p.access_group !== 'command') {
    if (p.active && p.enabled && p.user_id)
      list.push(['pin', p.has_pin ? 'Cấp lại mã' : 'Cấp mã kích hoạt']);
    if (p.user_id) list.push(['lock', p.enabled ? 'Khóa' : 'Mở khóa']);
    list.push(['delete', 'Xóa']);
  }
  return list;
});
async function act(op) {
  pending.value = op;
  try {
    const { personAction } = await import('../services/catalog.js');
    await personAction(props.person, op);
  } finally {
    pending.value = '';
  }
}
</script>
<template>
  <UiButton
    v-for="[op, label] in actions"
    :key="op"
    class="secondary"
    :data-tone="
      op === 'delete' || (op === 'lock' && person.enabled)
        ? 'danger'
        : op === 'edit'
          ? 'edit'
          : 'secondary'
    "
    :data-op="op"
    :disabled="pending === op"
    @click="act(op)"
    >{{ label }}</UiButton
  >
</template>
