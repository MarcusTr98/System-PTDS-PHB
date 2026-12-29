<script setup>
import { display } from '../composables/useDisplay.js';
import { Pencil, Trash2, Plus, FileSpreadsheet } from 'lucide-vue-next';
const props = defineProps({ record: Object });
function open(action) {
  if (action === 'add' && display.page === 'map') {
    document.getElementById('draw-point').click();
    return;
  }
  window.dispatchEvent(new CustomEvent('openrecord', { detail: { action, record: props.record } }));
}
</script>
<template>
  <div class="record-actions" v-if="display.command">
    <template v-if="record">
      <button
        data-tone="edit"
        type="button"
        class="secondary"
        @click="open('edit')"
        :aria-label="'Sửa ' + (record.name || record.title)"
      >
        <Pencil :size="16" /> Sửa
      </button>
      <button
        data-tone="danger"
        type="button"
        data-action="delete"
        @click="open('delete')"
        :aria-label="'Xóa ' + (record.name || record.title)"
      >
        <Trash2 :size="16" /> Xóa
      </button>
    </template>
    <template v-else>
      <button data-tone="primary" type="button" class="add-record" @click="open('add')">
        <Plus :size="17" /> Thêm mới
      </button>
      <button
        data-tone="navigate"
        type="button"
        class="secondary browse-records"
        @click="open('browse')"
      >
        <FileSpreadsheet :size="17" /> Danh sách và CSV
      </button>
    </template>
  </div>
</template>
