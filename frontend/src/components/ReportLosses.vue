<script setup>
import { computed, ref, watch } from 'vue';
import { indicators } from '../services/report-annex.js';
import UiField from './UiField.vue';
import UiDropdown from './UiDropdown.vue';
const props = defineProps({ groups: Array });
const model = defineModel();
const id = ref('');
watch(
  () => props.groups.map((g) => g.id),
  (ids) => {
    if (!ids.includes(id.value)) id.value = '';
  }
);
const row = computed(() => model.value[id.value]);
function select() {
  if (id.value) model.value[id.value] ??= { source: '', verified: false, recovery: '' };
}
</script>
<template>
  <UiDropdown>
    <summary>Thiệt hại và khắc phục theo tổ</summary>
    <label
      >Tổ cần cập nhật<select v-model="id" @change="select">
        <option value="">Chọn tổ dân phố</option>
        <option v-for="g in groups" :key="g.id" :value="g.id">
          {{ g.name }} {{ model[g.id]?.verified ? '· Đã xác minh' : '' }}
        </option>
      </select></label
    >
    <div v-if="row" :key="id" class="stack-form">
      <p>Để trống khi chưa rõ. Nhập 0 nếu đã xác nhận không có thiệt hại.</p>
      <div class="damage-fields">
        <label v-for="(label, k) in indicators" :key="k"
          >{{ label
          }}<input
            type="number"
            min="0"
            step="1"
            :max="k === 'assetMillions' ? 1000000000 : 1000000"
            inputmode="numeric"
            :value="row[k]"
            @input="
              row.verified = false;
              row[k] = $event.target.value === '' ? undefined : $event.target.valueAsNumber;
            "
        /></label>
      </div>
      <UiField
        :id="'source-' + id"
        label="Nguồn đối chiếu"
        :limit="150"
        v-model="row.source"
        @input="row.verified = false"
      />
      <label
        ><input type="checkbox" :disabled="!row.source.trim()" v-model="row.verified" /> BCH đã xác minh
        các số liệu của tổ</label
      >
      <UiField
        :id="'recovery-' + id"
        label="Kết quả khắc phục và việc còn lại"
        :limit="500"
        multiline
        v-model="row.recovery"
      />
    </div>
  </UiDropdown>
</template>
<style scoped>
.damage-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: 12px;
}
.damage-fields input,
select {
  width: 100%;
  min-height: 44px;
  font-size: 16px;
}
</style>
