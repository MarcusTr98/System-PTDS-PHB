<script setup>
import { nextTick, ref, watch } from 'vue';
import { X, Save } from 'lucide-vue-next';
import UiButton from './UiButton.vue';
import UiDialog from './UiDialog.vue';
import UiDatePicker from './UiDatePicker.vue';
import UiField from './UiField.vue';
import CatalogPin from './CatalogPin.vue';
import { categories, states } from '../services/partners.js';
import { postRescue } from '../services/api.js';
const emit = defineEmits(['saved']);
const dialog = ref(),
  draft = ref(),
  error = ref(''),
  busy = ref(false);
watch(
  () => [draft.value?.details.latitude, draft.value?.details.longitude, draft.value?.details.published],
  (_, prev) => {
    if (draft.value && prev && dialog.value?.$el.open) draft.value.details.publishPoint = false;
  }
);
async function open(row) {
  error.value = '';
  draft.value = row
    ? {
        id: row.id,
        version: row.version,
        name: row.name,
        category: row.category,
        details: structuredClone(row.details),
      }
    : { name: '', category: '', details: { state: states[0] } };
  await nextTick();
  dialog.value.showModal();
}
defineExpose({ open });
async function save() {
  if (busy.value) return;
  const row = draft.value,
    d = row.details;
  for (const key of ['latitude', 'longitude', 'personnel']) if (d[key] === '') d[key] = null;
  if ((d.latitude == null) !== (d.longitude == null)) {
    error.value = 'Cần nhập đủ cả vĩ độ và kinh độ hoặc bỏ cả hai.';
    return;
  }
  busy.value = true;
  try {
    await postRescue('/api/partners', { action: row.id ? 'edit' : 'add', ...row });
    dialog.value.close();
    emit('saved');
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <UiDialog
    ref="dialog"
    class="partner-dialog"
    aria-labelledby="partner-heading"
    @close="draft = null"
    @cancel="busy && $event.preventDefault()"
  >
    <template #close
      ><UiButton
        class="dialog-close"
        type="button"
        title="Đóng"
        aria-label="Đóng"
        data-tone="neutral"
        :disabled="busy"
        @click="dialog.close()"
        ><X :size="18" aria-hidden="true" /></UiButton
    ></template>
    <h2 id="partner-heading">{{ draft?.id ? 'Sửa' : 'Thêm' }} đơn vị hoặc cơ sở</h2>
    <form v-if="draft" class="unit-fields" autocomplete="off" @submit.prevent="save">
      <UiField id="partner-name" label="Tên đơn vị" required :limit="100" v-model="draft.name" />
      <label
        >Phân loại<select required v-model="draft.category">
          <option value="">Chọn nhóm</option>
          <option v-for="c in categories" :key="c">{{ c }}</option>
        </select></label
      >
      <UiField
        class="wide"
        id="partner-address"
        label="Địa chỉ"
        :limit="250"
        v-model="draft.details.address"
      />
      <UiField
        id="partner-phone"
        label="Số trực ban"
        type="tel"
        pattern="(0|[+]84)[0-9]{9,10}"
        hint="Nhập liền số, bắt đầu bằng 0 hoặc +84."
        v-model="draft.details.phone"
      />
      <UiField id="partner-person" label="Cán bộ đầu mối" :limit="100" v-model="draft.details.contact" />
      <label
        >Trạng thái<select v-model="draft.details.state">
          <option v-for="s in states" :key="s" :value="s">
            {{ s === states[0] ? 'Chọn trạng thái' : s }}
          </option>
        </select></label
      >
      <UiField
        id="partner-count"
        type="number"
        min="0"
        max="100000"
        label="Quân số"
        v-model.number="draft.details.personnel"
      />
      <UiField id="partner-vehicles" label="Phương tiện" :limit="300" v-model="draft.details.vehicles" />
      <UiField
        id="partner-tools"
        label="Trang thiết bị"
        :limit="500"
        v-model="draft.details.equipment"
      />
      <UiField
        class="wide"
        id="partner-role"
        label="Nhiệm vụ phối hợp"
        :limit="500"
        multiline
        v-model="draft.details.duties"
      />
      <UiField
        id="partner-source"
        label="Liên kết nguồn"
        type="url"
        pattern="https?://.+"
        :limit="1000"
        v-model="draft.details.source"
      />
      <label v-if="draft.details.approximate !== undefined">
        <input type="checkbox" v-model="draft.details.approximate" />
        Ghim gần đúng. Bỏ chọn sau khi đã kiểm tra vị trí.
      </label>
      <UiDatePicker label="Ngày xác minh" v-model="draft.details.verified" />
      <fieldset class="wide publication">
        <legend>Cổng thông tin người dân</legend>
        <label
          ><input type="checkbox" v-model="draft.details.published" />Hiện tên, nhóm, địa chỉ và số công
          khai trên cổng</label
        >
        <UiField
          id="partner-public-phone"
          label="Số điện thoại công khai"
          type="tel"
          pattern="(0|[+]84)[0-9]{9,10}|(1800|1900)[0-9]{4,6}"
          hint="Chỉ nhập số được phép công bố. Để trống nếu chưa xác nhận."
          v-model="draft.details.publicPhone"
        />
        <label
          v-if="
            draft.details.published &&
            draft.details.latitude != null &&
            draft.details.longitude != null &&
            draft.details.latitude !== '' &&
            draft.details.longitude !== ''
          "
          ><input v-model="draft.details.publishPoint" type="checkbox" />Cho người dân xem ghim{{
            draft.details.approximate ? ' gần đúng, không chỉ đường' : ' và chỉ đường theo tọa độ này'
          }}</label
        >
      </fieldset>
      <CatalogPin />
      <details class="wide">
        <summary>Tọa độ nâng cao</summary>
        <UiField
          id="partner-lat"
          name="latitude"
          type="number"
          min="-90"
          max="90"
          step="any"
          label="Vĩ độ"
          v-model.number="draft.details.latitude"
        />
        <UiField
          id="partner-lng"
          name="longitude"
          type="number"
          min="-180"
          max="180"
          step="any"
          label="Kinh độ"
          v-model.number="draft.details.longitude"
        />
      </details>
      <p v-if="error" class="wide" role="alert">{{ error }}</p>
      <div class="wide actions">
        <UiButton type="submit" data-tone="primary" :busy="busy"
          ><Save :size="18" aria-hidden="true" />Lưu đơn vị</UiButton
        >
        <UiButton type="button" data-tone="neutral" :disabled="busy" @click="dialog.close()"
          >Hủy</UiButton
        >
      </div>
    </form>
  </UiDialog>
</template>
<style scoped>
.publication {
  min-width: 0;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px;
}
.unit-fields .publication label:has(input) {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
}
.publication input[type='checkbox'] {
  width: 20px;
  height: 20px;
  flex: none;
}

.unit-fields {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.wide {
  grid-column: 1/-1;
}
.unit-fields :is(label, select) {
  display: grid;
  gap: 6px;
  align-content: start;
  min-width: 0;
  width: 100%;
}
@media (max-width: 768px) {
  .unit-fields {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
