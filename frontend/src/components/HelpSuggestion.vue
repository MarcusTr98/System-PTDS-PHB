<script setup>
import { computed } from 'vue';
import { Phone, Hospital } from 'lucide-vue-next';
import UiButton from './UiButton.vue';
const props = defineProps({ kind: String, exercise: Boolean });
defineEmits(['directory']);
const urgent = computed(() =>
  props.kind === 'Cháy nổ' ? ['114', 'Chữa cháy, cứu nạn'] : ['112', 'Sự cố, thiên tai']
);
</script>
<template>
  <div class="help-suggestion">
    <small>{{
      exercise
        ? 'Chỉ gọi khi có tình huống khẩn cấp thật.'
        : 'Nếu nguy cấp, hãy gọi ngay. Gửi tin không thay thế cuộc gọi khẩn cấp.'
    }}</small>
    <div>
      <a
        v-for="[number, label] in [urgent, ['115', 'Cấp cứu']]"
        :key="number"
        :href="'tel:' + number"
        data-tone="danger"
        ><Phone :size="18" aria-hidden="true" /> {{ number }} · {{ label }}</a
      >
      <UiButton type="button" data-tone="secondary" @click="$emit('directory', kind)"
        ><Hospital :size="18" aria-hidden="true" />Tra cứu đơn vị hỗ trợ</UiButton
      >
    </div>
  </div>
</template>
<style scoped>
.help-suggestion {
  grid-column: 1/-1;
  width: 100%;
  min-width: 0;
}
.help-suggestion > div {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}
.help-suggestion div :is(a, button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  gap: 6px;
  text-decoration: none;
  font-size: 14px;
  padding: 8px 12px;
  margin: 0;
  box-sizing: border-box;
}
</style>
