<script setup>
import { display, areaOptions } from '../composables/useDisplay.js';
import { ListFilter, RotateCcw } from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';

import { defineAsyncComponent } from 'vue';
import { orders } from '../composables/useDispatch.js';
const OrderCard = defineAsyncComponent(() => import('../components/OrderCard.vue'));
const { rows, visible, ready, filters, filtered, clearFilters } = orders;
import { useOrderForm } from '../composables/useOrderForm.js';
import UiDropdown from '../components/UiDropdown.vue';
const { draft, feedback, areas, selected, groups, all, toggle, reset, submit, busy } = useOrderForm();
</script>
<template>
  <div data-view="orders" :hidden="display.page !== 'orders'">
    <div class="page-heading">
      <p class="eyebrow">NGHIỆP VỤ</p>
      <h1>Lệnh điều hành</h1>
    </div>
    <section>
      <h2>Soạn lệnh</h2>
      <form id="order-form" @submit.prevent="submit" @reset="reset" class="stack-form">
        <label
          >Tiêu đề
          <input
            class="min-w-[0]"
            id="order-title"
            v-model="draft['order-title']"
            maxlength="200"
            required
        /></label>
        <label
          >Nội dung
          <textarea
            id="order-summary"
            v-model="draft['order-summary']"
            maxlength="2000"
            required
          ></textarea>
        </label>
        <select hidden id="order-areas" multiple>
          <option
            v-for="area in areas"
            :key="area.id"
            :value="area.id"
            :selected="selected.has(area.id)"
          >
            {{ area.name }}
          </option>
        </select>
        <div id="clusters">
          <strong>Tổ nhận lệnh · {{ selected.size }}/{{ areas.length }}</strong>
          <UiDropdown v-for="group in groups" :key="group.label">
            <summary>{{ group.label }} ({{ group.rows.length }})</summary>
            <label
              ><input
                type="checkbox"
                :checked="group.rows.every((a) => selected.has(a.id))"
                :indeterminate="
                  group.rows.some((a) => selected.has(a.id)) &&
                  group.rows.some((a) => !selected.has(a.id))
                "
                @change="toggle(group.rows, $event.target.checked)"
              />Cả cụm</label
            >
            <div>
              <label v-for="area in group.rows" :key="area.id"
                ><input v-model="selected" type="checkbox" :value="area.id" /><span class="data-value">{{
                  area.name
                }}</span></label
              >
            </div>
          </UiDropdown>
        </div>
        <div class="form-buttons">
          <UiButton
            data-tone="secondary"
            type="button"
            id="select-all-areas"
            class="secondary"
            :aria-pressed="all"
            @click="toggle(areas, !all)"
            >{{ all ? 'Bỏ chọn tất cả' : 'Chọn tất cả tổ' }}</UiButton
          >
          <UiButton data-tone="primary" type="submit" :busy="busy">Lưu lệnh nháp</UiButton>
        </div>
      </form>
      <p id="order-status" role="status">{{ feedback }}</p>
    </section>
    <section>
      <h2>Theo dõi lệnh</h2>
      <div class="filter-heading">
        <span><ListFilter :size="16" aria-hidden="true" /> Bộ lọc</span>
        <UiButton
          data-tone="secondary"
          v-if="filtered"
          type="button"
          class="text-button"
          @click="clearFilters"
          ><RotateCcw :size="14" aria-hidden="true" />Đặt lại bộ lọc</UiButton
        >
      </div>
      <div class="filter-bar">
        <label
          >Trạng thái
          <select id="order-filter-status" v-model="filters.status">
            <option value="">Tất cả</option>
            <option value="nhap">Bản nháp</option>
            <option value="da_duyet">Đã duyệt</option>
            <option value="da_phat">Đã phát</option>
            <option value="da_dong">Đã đóng</option>
          </select></label
        >
        <label
          >Địa bàn
          <select id="order-filter-area" v-model="filters.area">
            <option value="">Tất cả</option>
            <option v-for="item in areaOptions" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select></label
        >
        <label
          >Ngày tạo <input class="min-w-[0]" id="order-filter-date" v-model="filters.date" type="date"
        /></label>
      </div>
      <p id="order-filter-count" class="muted tabular-nums" role="status">
        <template v-if="ready">{{ visible.length }} / {{ rows.length }} lệnh</template>
      </p>
      <div id="order-list">
        <p class="empty-state" v-if="ready && !visible.length">Chưa có lệnh phù hợp.</p>
        <OrderCard v-for="item in visible" :key="item.id" :order="item" />
      </div>
    </section>
  </div>
</template>
