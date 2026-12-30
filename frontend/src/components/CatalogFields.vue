<script setup>
import CatalogPin from './CatalogPin.vue';
import UiAreaSelect from './UiAreaSelect.vue';
import { computed, shallowRef, ref } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import UiButton from './UiButton.vue';
import UiInput from './UiInput.vue';

const record = shallowRef(null);
const phone = ref('');
const role = ref('');
const active = ref(false);
const area = ref('');
let version = 0;
useWindowEvent('catalog-edit', ({ detail }) => {
  const { item, adding, catalog, table } = detail;
  if (!item) {
    record.value = null;
    return;
  }
  const data = { ...item, ...item.assumptions };
  if (table === 'map_features') data.geometry = adding ? '' : JSON.stringify(item.geometry);
  phone.value = item.login_phone || '';
  role.value = item.role || 'TO_TRUONG';
  active.value = !!item.active;
  area.value = item.area || '';
  clearCommandArea();
  record.value = {
    version: ++version,
    data,
    table,
    adding,
    catalog,
    locked: !!item.id && !['admin', 'truongban', 'chihuypho'].includes(document.body.dataset.operator),
  };
});
const local = computed(() => active.value && ['TO_TRUONG', 'THUONG_TRUC_DAN_SU'].includes(role.value));
const command = computed(() => ['CHI_HUY_TRUONG', 'CHI_HUY_PHO', 'IT_CO_SO'].includes(role.value));
function clearCommandArea() {
  if (command.value) area.value = '';
}
const fields = computed(() => {
  if (!record.value) return [];
  const { table, data, adding, locked, catalog } = record.value;
  const list = [];
  const add = (name, label, type = 'text', attrs = {}) => list.push({ name, label, type, attrs });
  if ('code' in data) add('code', 'Mã', 'text', { readonly: !adding, required: adding });
  add('name', table === 'public_notices' ? 'Tiêu đề' : table === 'staff' ? 'Họ và tên' : 'Tên', 'text', {
    required: true,
  });
  if (table === 'public_notices') add('body', 'Nội dung công khai', 'textarea', { required: true });
  if (table === 'map_features') {
    add('geometry', 'Hình học GeoJSON nâng cao', 'textarea', { required: true });
    add('symbol', 'Biểu tượng', 'text', { required: true });
    add('published', 'Công khai', 'checkbox');
  }
  if ('latitude' in data)
    for (const [key, label, max] of [
      ['latitude', 'Vĩ độ', 90],
      ['longitude', 'Kinh độ', 180],
    ])
      add(key, label, 'number', {
        step: 'any',
        min: -max,
        max,
        readonly: locked,
        title: locked ? 'Chỉ IT và lãnh đạo BCH được đổi tọa độ đã lưu.' : undefined,
      });
  if (table === 'cabinets') {
    add('route', 'Sông / tuyến đường');
    add('buoys', 'Số phao', 'number');
    add('life_jackets', 'Số áo phao', 'number');
    add('note', 'Lưu ý khi có thiên tai', 'textarea');
  }
  if (table === 'sites') {
    add('address', 'Địa chỉ');
    list.push({
      name: 'manager_id',
      label: 'Cán bộ quản lý điểm',
      options: catalog.staff.filter((p) => p.active || p.id === data.manager_id),
    });
    add('manager', 'Liên hệ dự phòng');
    add('approach', 'Lối tiếp cận công khai');
    add('photo', 'Liên kết ảnh thực tế (HTTPS)', 'url');
    add('capacity', 'Sức chứa đã xác nhận', 'number');
    add('facility', 'Cơ sở vật chất', 'textarea');
    for (const [key, label] of Object.entries({
      low: 'Sức chứa tối đa từ',
      high: 'Đến',
      upperLow: 'Tầng 2 trở lên từ',
      upperHigh: 'Đến',
    }))
      add(key, label + ' (ước tính, người)', 'number');
    add('note', 'Ghi chú điều hành', 'textarea');
  }
  return list;
});
</script>
<template>
  <template v-if="record"
    ><CatalogPin
      v-if="!record.locked && ['areas', 'sites', 'cabinets'].includes(record.table)"
      :key="record.version"
    />
    <label
      v-for="field in fields"
      :class="{ 'raw-geometry': field.name === 'geometry' }"
      :key="record.version + field.name"
      >{{ field.label }}
      <select v-if="field.name === 'symbol'" name="symbol" :value="record.data.symbol || 'pin'">
        <option
          v-for="(label, key) in {
            pin: 'Ghim vị trí',
            flag: 'Lá cờ',
            person: 'Hình người',
            flood: 'Ngập úng',
            slide: 'Sạt lở',
            tree: 'Cây dễ gãy đổ',
          }"
          :value="key"
          :key="key"
        >
          {{ label }}
        </option>
      </select>
      <select v-else-if="field.options" :name="field.name" :value="record.data.manager_id || ''">
        <option value="">Dùng thông tin liên hệ bên dưới</option>
        <option v-for="p in field.options" :key="p.id" :value="p.id">
          {{ p.name }} · {{ p.login_phone || p.role }}
        </option>
      </select>
      <textarea
        v-else-if="field.type === 'textarea'"
        :name="field.name"
        :value="record.data[field.name] ?? ''"
        v-bind="field.attrs"
      ></textarea>
      <UiInput
        v-else-if="field.type === 'checkbox'"
        :name="field.name"
        type="checkbox"
        :checked="!!record.data[field.name]"
      />
      <UiInput
        v-else
        :type="field.type"
        :name="field.name"
        :value="record.data[field.name] ?? ''"
        v-bind="field.attrs"
      />
    </label>
    <template v-if="record.table === 'staff'">
      <label
        >Số điện thoại đăng nhập<input
          type="tel"
          name="login_phone"
          v-model="phone"
          pattern="0[0-9]{9}"
          maxlength="10"
          placeholder="10 số, bắt đầu bằng 0"
          :readonly="!!record.data.login_phone"
          :required="local && !record.data.login_phone"
      /></label>

      <label
        >Chức danh<select v-model="role" name="role" required @change="clearCommandArea">
          <option v-for="row in record.catalog.roles" :key="row.code" :value="row.id || row.code">
            {{ row.name }}
          </option>
        </select></label
      >
      <label class="employment-state"
        ><input v-model="active" type="checkbox" name="active" />Đang công tác</label
      >
      <UiAreaSelect
        id="catalog-assigned-area"
        name="area"
        label="Tổ phụ trách"
        empty="Toàn phường"
        v-model="area"
        :options="record.catalog.areas"
        :required="local"
        :disabled="command"
      />
    </template>
    <UiButton :data-action="record.adding ? 'create' : 'save'">{{
      record.adding ? 'Tạo bản ghi' : 'Lưu thay đổi'
    }}</UiButton>
  </template>
</template>
