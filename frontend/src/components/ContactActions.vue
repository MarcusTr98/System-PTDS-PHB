<script setup>
import { ref } from 'vue';
import { Phone, Copy, Route, MapPin } from 'lucide-vue-next';
defineProps({ row: { type: Object, required: true }, locate: Boolean });
defineEmits(['locate']);
const message = ref('');
async function copy(number) {
  try {
    await navigator.clipboard.writeText(number);
    message.value = 'Đã sao chép số.';
  } catch {
    message.value = 'Chọn số trên màn hình để sao chép.';
  }
}
</script>
<template>
  <div class="dial-actions">
    <template v-for="number in [...new Set([row.phone, row.publicPhone].filter(Boolean))]" :key="number">
      <a data-tone="navigate" :href="'tel:' + number"
        ><Phone aria-hidden="true" />Gọi {{ row.internal && number === row.phone ? 'nội bộ ' : ''
        }}<strong class="data-value">{{ number }}</strong></a
      >
      <button
        type="button"
        data-tone="secondary"
        :aria-label="'Sao chép số ' + number"
        title="Sao chép số"
        @click="copy(number)"
      >
        <Copy aria-hidden="true" />
      </button>
    </template>
    <button
      v-if="locate && row.point"
      type="button"
      data-tone="secondary"
      :aria-label="row.areaId ? 'Xem vị trí tổ' : 'Xem vị trí'"
      :title="row.areaId ? 'Xem vị trí tổ' : 'Xem vị trí'"
      @click="$emit('locate')"
    >
      <MapPin aria-hidden="true" />
    </button>
    <a
      v-if="!row.areaId && !row.approximate && (row.point || row.address) && !row.person"
      data-tone="secondary"
      title="Chỉ đường"
      aria-label="Chỉ đường"
      :href="
        'https://www.google.com/maps/dir/?api=1&destination=' +
        encodeURIComponent(row.point?.join(',') || row.address)
      "
      target="_blank"
      rel="noopener noreferrer"
      ><Route aria-hidden="true"
    /></a>
    <small v-if="message" role="status">{{ message }}</small>
  </div>
</template>
<style scoped>
.dial-actions a strong.data-value {
  color: inherit;
  font-size: inherit;
  overflow-wrap: anywhere;
}
.dial-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.dial-actions :is(a, button) {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  min-width: 44px;
  box-sizing: border-box;
  padding: 8px;
  border-radius: 8px;
  font: 600 14px/1.4 system-ui;
  text-decoration: none;
  white-space: normal;
  overflow-wrap: anywhere;
  max-width: 100%;
}
.dial-actions [data-tone='secondary'] {
  background: #eff8f8;
  color: #006861;
  border: 1px solid var(--line);
  padding: 0;
  width: 44px;
}
.dial-actions svg {
  width: 18px;
  height: 18px;
  flex: none;
}
.dial-actions a[data-tone='navigate'] {
  --data-color: #fff;
  background: #0968ad;
  color: white;
}
</style>
