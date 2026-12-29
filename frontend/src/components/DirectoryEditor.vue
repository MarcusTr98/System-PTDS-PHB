<script setup>
import { display } from '../composables/useDisplay.js';
import { catalogPages } from '../services/catalogPages.js';
import UiDialog from './UiDialog.vue';
import UiInput from './UiInput.vue';
import UiButton from './UiButton.vue';
import CatalogFields from './CatalogFields.vue';
</script>
<template>
  <div :hidden="!display.command || !catalogPages[display.page]">
    <UiDialog id="admin-directory" aria-labelledby="catalog-title">
      <h2 id="catalog-title">{{ catalogPages[display.page]?.label }}</h2>
      <div class="catalog-selects">
        <label hidden
          >Danh mục<select id="edit-table">
            <option value="sites">Điểm sơ tán</option>
            <option value="staff" hidden>Cán bộ</option>
            <option value="areas">Tổ dân phố</option>
            <option value="map_features">Ghim và đường</option>
            <option value="public_notices">Thông báo công khai</option>
            <option value="cabinets">Tủ cứu hộ</option>
          </select></label
        >
        <label>Bản ghi<select id="edit-record"></select></label>
      </div>
      <div class="data-exchange">
        <UiButton data-tone="primary" id="new-record" type="button">Thêm mới</UiButton>
        <UiButton data-tone="danger" id="delete-record" type="button" class="secondary">Xóa</UiButton>
        <UiButton data-tone="export" id="export-records" type="button" class="secondary"
          >Xuất CSV điểm trú ẩn</UiButton
        >
        <UiButton data-tone="secondary" id="import-records" type="button" class="secondary"
          >Nhập CSV điểm trú ẩn</UiButton
        >
        <UiInput type="file" id="catalog-file" accept=".csv" hidden />
      </div>
      <small>Dùng tệp xuất làm mẫu. Giữ ID khi cập nhật và bỏ ID khi thêm mới.</small>
      <form class="stack-form" id="edit-catalog"><CatalogFields /></form>
      <p id="edit-status" role="status"></p>
    </UiDialog>
  </div>
</template>
