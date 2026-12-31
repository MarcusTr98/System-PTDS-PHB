<script setup>
import UiDatePicker from '../components/UiDatePicker.vue';
import UiField from '../components/UiField.vue';
import UiAreaSelect from '../components/UiAreaSelect.vue';
import UiNumberStepper from '../components/UiNumberStepper.vue';
import DutyQueue from '../components/DutyQueue.vue';
import { incident } from '../composables/useIncident.js';
import HazardReview from '../components/HazardReview.vue';

import { tickets, triagePanel } from '../composables/useTriage.js';

import TriageList from '../components/TriageList.vue';
import { display } from '../composables/useDisplay.js';
import { ListFilter, RotateCcw, LocateFixed, Save, Phone } from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';

import UiDropdown from '../components/UiDropdown.vue';
import { defineAsyncComponent } from 'vue';
import { rescue } from '../composables/useDispatch.js';
const RescueCard = defineAsyncComponent(() => import('../components/RescueCard.vue'));
const { rows, visible, ready, filters, filtered, clearFilters } = rescue;
import { useRescueForm } from '../composables/useRescueForm.js';
const { draft, feedback, busy, locationStatus, locate, submit } = useRescueForm();
</script>
<template>
  <div data-view="rescue" :hidden="display.page !== 'rescue'">
    <div class="page-heading">
      <p class="eyebrow">NGHIỆP VỤ</p>
      <h1>Tiếp nhận cầu cứu</h1>
      <p class="muted">Tiếp nhận tin, xác định vị trí và liên hệ địa bàn.</p>
    </div>
    <DutyQueue :incident="incident" />
    <section>
      <h2>Tin cần hỗ trợ</h2>
      <div id="triage" ref="triagePanel"><TriageList /></div>
    </section>
    <section class="phone-intake">
      <UiDropdown
        ><summary><Phone :size="18" aria-hidden="true" /> Nhập hộ tin nhận qua điện thoại</summary>
        <p class="muted">
          Hỏi địa điểm, số người và nguy cơ trước. Đọc lại thông tin cho người gọi xác nhận.
        </p>
        <form id="rescue-form" @submit.prevent="submit" class="stack-form">
          <UiAreaSelect
            id="rescue-area"
            v-model="draft['rescue-area']"
            label="Tổ dân phố"
            empty="Chưa xác định"
          />
          <UiField
            label="Mốc gần vị trí"
            id="rescue-landmark"
            v-model="draft['rescue-landmark']"
            :limit="200"
            autocomplete="off"
            placeholder="Ví dụ: gần cổng trường"
          />
          <UiNumberStepper
            id="rescue-count"
            v-model="draft['rescue-count']"
            label="Số người cần hỗ trợ"
          />
          <label
            >Mức ưu tiên
            <select id="rescue-priority" v-model="draft['rescue-priority']">
              <option value="thuong">Thường</option>
              <option value="cao">Cao</option>
              <option value="khan_cap">Khẩn cấp</option>
            </select></label
          >
          <UiField
            label="Nội dung cầu cứu"
            id="rescue-notes"
            v-model="draft['rescue-notes']"
            :limit="1000"
            multiline
            required
            placeholder="Mô tả tình huống và nhu cầu hỗ trợ"
          />
          <div class="phone-actions">
            <UiButton data-tone="secondary" type="button" id="rescue-locate" @click="locate"
              ><LocateFixed :size="18" aria-hidden="true" />Dùng GPS khi có mặt tại hiện trường</UiButton
            >

            <UiButton data-tone="primary" type="submit" :busy="busy"
              ><Save :size="18" aria-hidden="true" />Ghi nhận tin</UiButton
            >
          </div>
          <p id="rescue-location-status" role="status">{{ locationStatus }}</p>
        </form>
        <p id="rescue-status" role="status">{{ feedback }}</p></UiDropdown
      >
    </section>
    <HazardReview v-if="display.command" />
    <section>
      <h2>Danh sách xử lý</h2>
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
          <select id="rescue-filter-status" v-model="filters.status">
            <option value="">Tất cả</option>
            <option value="moi_nhan">Mới nhận</option>
            <option value="dang_xac_minh">Đã tiếp nhận</option>
            <option value="da_phan_cong">Đã phân công</option>
            <option value="da_ket_thuc">Đã kết thúc</option>
          </select></label
        >
        <UiAreaSelect id="rescue-filter-area" v-model="filters.area" label="Địa bàn" empty="Tất cả" />
        <UiDatePicker
          label="Ngày tiếp nhận"
          class="min-w-[0]"
          id="rescue-filter-date"
          v-model="filters.date"
        />
      </div>
      <p id="rescue-filter-count" class="muted tabular-nums" role="status">
        <template v-if="ready">{{ visible.length }} / {{ rows.length }} tin</template
        ><template v-else>Đang tải phiếu cứu hộ…</template>
      </p>
      <div id="rescue-list">
        <p class="empty-state" v-if="ready && !visible.length">
          {{ filtered ? 'Không có phiếu phù hợp với bộ lọc.' : 'Chưa có phiếu cứu hộ.' }}
        </p>
        <RescueCard
          :ref="(card) => (card ? tickets.set(item.id, card) : tickets.delete(item.id))"
          v-for="item in visible"
          :key="item.id"
          :report="item"
        />
      </div>
    </section>
  </div>
</template>
