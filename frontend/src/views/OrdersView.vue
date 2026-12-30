<script setup>
import UiDatePicker from '../components/UiDatePicker.vue';
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import UiField from '../components/UiField.vue';
import UiAreaSelect from '../components/UiAreaSelect.vue';
import { display } from '../composables/useDisplay.js';
import { ListFilter, RotateCcw } from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';

import UiSearchInput from '../components/UiSearchInput.vue';
import { computed, ref, defineAsyncComponent } from 'vue';
import { orders } from '../composables/useDispatch.js';
const OrderCard = defineAsyncComponent(() => import('../components/OrderCard.vue'));
const { rows, visible, ready, filters, filtered, clearFilters } = orders;
import { useOrderForm } from '../composables/useOrderForm.js';
import UiDropdown from '../components/UiDropdown.vue';
const { draft, feedback, areas, selected, groups, all, toggle, reset, submit, busy } = useOrderForm();
const query = ref(''),
  onlySelected = ref(false);
const reviewing = computed(() => mobile.value && onlySelected.value);
const clean = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');
const results = computed(() =>
  areas.value.filter(
    (a) =>
      (!reviewing.value || selected.value.has(a.id)) &&
      clean(a.name + ' ' + a.code).includes(clean(query.value.trim()))
  )
);
</script>
<template>
  <div data-view="orders" :hidden="display.page !== 'orders'">
    <div class="page-heading">
      <p class="eyebrow">NGHIỆP VỤ</p>
      <h1>Lệnh điều hành</h1>
    </div>
    <section>
      <h2>Soạn lệnh</h2>
      <form
        id="order-form"
        @submit.prevent="submit"
        @reset="
          reset();
          query = '';
          onlySelected = false;
        "
        class="stack-form"
      >
        <div class="order-copy">
          <UiField
            label="Tiêu đề"
            id="order-title"
            v-model="draft['order-title']"
            :limit="200"
            placeholder="Nhập tiêu đề lệnh"
            required
          />
          <UiField
            label="Nội dung"
            id="order-summary"
            v-model="draft['order-summary']"
            placeholder="Nhập nhiệm vụ, thời hạn và yêu cầu báo cáo"
            :limit="2000"
            multiline
            required
          />
        </div>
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
          <div class="recipient-heading">
            <strong>Tổ nhận lệnh · {{ selected.size }}/{{ areas.length }}</strong
            ><UiButton
              v-if="mobile"
              data-tone="secondary"
              type="button"
              :aria-pressed="onlySelected"
              @click="
                onlySelected = !onlySelected;
                query = '';
              "
              >{{ onlySelected ? 'Xem tất cả' : 'Xem đã chọn' }}</UiButton
            >
          </div>
          <UiSearchInput
            aria-label="Tìm tổ nhận lệnh"
            placeholder="Tìm theo tên hoặc mã tổ"
            v-model="query"
            @keydown.enter.prevent
          />
          <div class="recipient-scroll">
            <div v-if="query.trim() || reviewing" class="recipient-results">
              <p role="status">{{ results.length }} tổ phù hợp</p>
              <label v-for="area in results" :key="area.id"
                ><input v-model="selected" type="checkbox" :value="area.id" />{{ area.name }}</label
              >
            </div>
            <UiDropdown v-show="!query.trim() && !reviewing" v-for="group in groups" :key="group.label">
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
                  ><input v-model="selected" type="checkbox" :value="area.id" /><span
                    class="data-value"
                    >{{ area.name }}</span
                  ></label
                >
              </div>
            </UiDropdown>
          </div>
          <UiButton
            data-tone="secondary"
            type="button"
            id="select-all-areas"
            v-show="!query.trim() && !reviewing"
            class="secondary"
            :aria-pressed="all"
            @click="toggle(areas, !all)"
            >{{ all ? 'Bỏ chọn tất cả' : 'Chọn tất cả tổ' }}</UiButton
          >
        </div>
        <div class="form-buttons">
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
        <UiAreaSelect id="order-filter-area" v-model="filters.area" label="Địa bàn" empty="Tất cả" />
        <UiDatePicker label="Ngày tạo" class="min-w-[0]" id="order-filter-date" v-model="filters.date" />
      </div>
      <p id="order-filter-count" class="muted tabular-nums" role="status">
        <template v-if="ready">{{ visible.length }} / {{ rows.length }} lệnh</template>
      </p>
      <div id="order-list">
        <p class="empty-state" v-if="ready && !visible.length">
          {{ filtered ? 'Không có lệnh phù hợp với bộ lọc.' : 'Chưa có lệnh điều hành.' }}
        </p>
        <OrderCard v-for="item in visible" :key="item.id" :order="item" />
      </div>
    </section>
  </div>
</template>
