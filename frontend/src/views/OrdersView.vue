<script setup>
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';
import { defineAsyncComponent } from 'vue';
import { orders } from '../composables/useDispatch.js';
const OrderCard = defineAsyncComponent(() => import('../components/OrderCard.vue'));
const { rows, visible, ready, sync } = orders;
</script>
<template>
  <div data-view="orders" hidden>
    <div class="page-heading">
      <p class="eyebrow">NGHIỆP VỤ</p>
      <h1>Lệnh điều hành</h1>
    </div>
    <section>
      <h2>Soạn lệnh</h2>
      <form id="order-form" class="stack-form">
        <label>Tiêu đề <UiInput id="order-title" maxlength="200" required /></label>
        <label>Nội dung <textarea id="order-summary" maxlength="2000" required></textarea></label>
        <select hidden id="order-areas" multiple></select>
        <div id="clusters"></div>
        <UiButton type="button" id="select-all-areas" class="secondary">Chọn tất cả tổ</UiButton>
        <UiButton type="submit">Lưu lệnh nháp</UiButton>
      </form>
      <p id="order-status" role="status"></p>
    </section>
    <section>
      <h2>Theo dõi lệnh</h2>
      <div class="filter-bar">
        <label
          >Trạng thái
          <select id="order-filter-status" @change="sync">
            <option value="">Tất cả</option>
            <option value="nhap">Bản nháp</option>
            <option value="da_duyet">Đã duyệt</option>
            <option value="da_phat">Đã phát</option>
            <option value="da_dong">Đã đóng</option>
          </select></label
        >
        <label
          >Địa bàn
          <select id="order-filter-area" @change="sync">
            <option value="">Tất cả</option>
          </select></label
        >
        <label>Ngày tạo <UiInput id="order-filter-date" @change="sync" type="date" /></label>
      </div>
      <p id="order-filter-count" class="muted" role="status">
        <template v-if="ready">{{ visible.length }} / {{ rows.length }} lệnh</template>
      </p>
      <div id="order-list">
        <template v-if="ready && !visible.length">Chưa có lệnh phù hợp.</template
        ><OrderCard v-for="item in visible" :key="item.id" :order="item" />
      </div>
    </section>
  </div>
</template>
