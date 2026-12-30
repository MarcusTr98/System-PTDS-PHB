<script setup>
import { onMounted, ref, shallowRef } from 'vue';
import { DocxEditor } from '@docx-editor.dev/vue';
import '@docx-editor.dev/vue/styles.css';
import { word } from '../services/office.js';
const props = defineProps({ report: Object });
const emit = defineEmits(['close']);
const dialog = ref(),
  editor = shallowRef(null),
  source = shallowRef(word(props.report)),
  error = ref(''),
  busy = ref(false);
onMounted(() => dialog.value.showModal());
function close() {
  if (!busy.value && window.confirm('Đóng bản Word? Thay đổi chưa tải về sẽ mất.')) dialog.value.close();
}
async function load(e) {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (!/\.docx$/i.test(file.name) || file.size > 10485760) {
    error.value = 'Chọn tệp DOCX tối đa 10 MB.';
    return;
  }
  if (!window.confirm('Thay bản đang mở? Hãy tải bản cần giữ trước khi đổi tệp.')) return;
  try {
    const buffer = await file.arrayBuffer();
    editor.value = null;
    error.value = '';
    source.value = buffer;
  } catch {
    error.value = 'Không đọc được tệp.';
  }
}
async function save() {
  busy.value = true;
  try {
    const bytes = await editor.value.save();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(
      new Blob([bytes], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      })
    );
    a.download = 'PTDS-ban-chinh-sua.docx';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } catch {
    error.value = 'Chưa thể lưu DOCX. Hãy thử lại.';
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <dialog
    ref="dialog"
    class="word-copy"
    aria-label="Chỉnh sửa bản sao Word"
    @cancel.prevent="close"
    @close="emit('close')"
  >
    <header>
      <strong>Bản sao Word</strong
      ><label>Mở DOCX <input type="file" accept=".docx" :disabled="busy" @change="load" /></label>
      <button type="button" data-tone="export" :disabled="!editor || busy" @click="save">
        Tải bản sửa
      </button>
      <button type="button" data-tone="neutral" @click="close">Đóng</button>
    </header>
    <small
      >Chỉ mở tệp tin cậy. Thay đổi chỉ nằm trong bản tải về, không cập nhật số liệu hay kho báo
      cáo.</small
    >
    <p v-if="error" role="alert">{{ error }}</p>
    <div class="word-surface">
      <DocxEditor
        :document="source"
        :fonts="[]"
        @ready="editor = $event"
        @error="error = 'Không thể mở tài liệu này.'"
      />
    </div>
  </dialog>
</template>
<style scoped>
dialog.word-copy[open] {
  width: 98vw;
  max-width: 98vw;
  height: 96dvh;
  max-height: 96dvh;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--line);
  border-radius: 12px;
  margin: auto;
}
header {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
header label {
  display: flex;
  align-items: center;
  gap: 8px;
}
header input {
  max-width: 200px;
}
.word-surface {
  min-height: 0;
  flex: 1;
  overflow: auto;
}
</style>
