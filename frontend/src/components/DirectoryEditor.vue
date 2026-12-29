<script setup>
import { display } from '../composables/useDisplay.js';
import { catalogPages } from '../services/catalogPages.js';
import UiDropdown from './UiDropdown.vue';
import UiInput from './UiInput.vue';
import UiButton from './UiButton.vue';
import CatalogFields from './CatalogFields.vue';
</script>
<template>
  <div :hidden="!display.command || !catalogPages[display.page]">
    <UiDropdown id="admin-directory" class="csv-panel" hidden>
      <summary>Quản lý dữ liệu · {{ catalogPages[display.page]?.label }}</summary>
      <div class="catalog-selects">
        <label hidden
          >Danh mục<select id="edit-table">
            <option value="sites">Điểm sơ tán</option>
            <option value="staff" hidden>Cán bộ</option>
            <option value="areas">Tổ dân phố</option>
            <option value="map_features">Ghim và đường</option>
            <option value="public_notices">Thông báo công khai</option>
            <option value="teams">Đội hỗ trợ</option>
            <option value="cabinets">Tủ cứu hộ</option>
          </select></label
        >
        <label>Bản ghi<select id="edit-record"></select></label>
      </div>
      <div class="data-exchange">
        <UiButton id="new-record" type="button">Thêm mới</UiButton>
        <UiButton id="delete-record" type="button" class="secondary">Xóa</UiButton>
        <UiButton id="export-records" type="button" class="secondary">Xuất CSV điểm trú ẩn</UiButton>
        <UiButton id="import-records" type="button" class="secondary">Nhập CSV điểm trú ẩn</UiButton>
        <UiInput type="file" id="catalog-file" accept=".csv" hidden />
      </div>
      <small>Dùng tệp xuất làm mẫu. Giữ ID khi cập nhật và bỏ ID khi thêm mới.</small>
      <form class="stack-form" id="edit-catalog"><CatalogFields /></form>
      <p id="edit-status" role="status"></p>
    </UiDropdown>
  </div>
</template>
