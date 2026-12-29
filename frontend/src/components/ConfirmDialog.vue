<script setup>
import { computed, ref, watch } from 'vue';
import { useConfirm } from '../composables/useConfirm.js';
import UiButton from './UiButton.vue';
import UiDialog from './UiDialog.vue';
const dialog = ref(null);
const { current, close } = useConfirm();
const destructive = computed(() => /^Xóa|^Gỡ|^Thu hồi|^Hủy bản/i.test(current.value?.message));
watch(
  current,
  (value) => {
    if (value) dialog.value.showModal();
  },
  { flush: 'post' }
);
</script>
<template>
  <Teleport to="body">
    <UiDialog
      v-if="current"
      ref="dialog"
      class="question-box"
      aria-labelledby="question-title"
      :role="current.title ? 'alertdialog' : undefined"
      :aria-describedby="current.title ? 'question-description' : undefined"
      @close="close($event.target.returnValue === 'yes')"
    >
      <form method="dialog">
        <h2 id="question-title">
          {{ current.title || (current.notice ? 'Thông báo' : 'Xác nhận thao tác') }}
        </h2>
        <p :id="current.title ? 'question-description' : undefined">
          <template v-for="(part, i) in current.parts" :key="i"
            ><strong v-if="i % 2" class="data-value">{{ part }}</strong
            ><template v-else>{{ part }}</template></template
          >
        </p>
        <div>
          <UiButton data-tone="neutral" class="secondary" value="no" :hidden="current.notice"
            >Hủy</UiButton
          >
          <UiButton
            :data-tone="current.notice ? 'neutral' : destructive ? 'danger' : 'primary'"
            value="yes"
            :data-action="destructive ? 'delete' : undefined"
            >{{
              current.message.startsWith('Xóa') ? 'Xác nhận xóa' : current.notice ? 'Đóng' : 'Xác nhận'
            }}</UiButton
          >
        </div>
      </form>
    </UiDialog></Teleport
  >
</template>
