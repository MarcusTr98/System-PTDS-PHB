<script setup>
import TriageList from '../components/TriageList.vue';
import { display, areaOptions } from '../composables/useDisplay.js';
import { ListFilter, RotateCcw } from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';
import UiInput from '../components/UiInput.vue';
import UiDropdown from '../components/UiDropdown.vue';
import { defineAsyncComponent } from 'vue';
import { rescue } from '../composables/useDispatch.js';
const RescueCard = defineAsyncComponent(() => import('../components/RescueCard.vue'));
const { rows, visible, ready, sync, filtered, clearFilters } = rescue;
import { useRescueForm } from '../composables/useRescueForm.js';
const { busy, locationStatus, teamBusy, teamStatus, locate, submit, createTeam } = useRescueForm();
</script>
<template>
  <div data-view="rescue" :hidden="display.page !== 'rescue'">
    <div class="page-heading">
      <p class="eyebrow">NGHIỆP VỤ</p>
      <h1>Tiếp nhận cầu cứu</h1>
      <p class="muted">Theo dõi và phân công yêu cầu hỗ trợ.</p>
    </div>
    <section>
      <h2>Tin cần hỗ trợ</h2>
      <div id="triage"><TriageList /></div>
    </section>
    <section>
      <UiDropdown
        ><summary>Nhập hộ tin nhận qua điện thoại</summary>
        <p class="muted">Tình huống thật cần liên hệ lực lượng khẩn cấp tại địa phương.</p>
        <form id="rescue-form" @submit.prevent="submit" class="stack-form">
          <label
            >Tổ dân phố
            <select id="rescue-area">
              <option value="">Chưa xác định</option>
              <option v-for="item in areaOptions" :key="item.id" :value="item.id">
                {{ item.name }}
              </option>
            </select></label
          >
          <label
            >Số người cần hỗ trợ
            <UiInput id="rescue-count" type="number" min="1" max="1000" value="1" required
          /></label>
          <label
            >Nội dung cầu cứu
            <textarea
              id="rescue-notes"
              maxlength="1000"
              required
              placeholder="Mô tả tình huống và nhu cầu hỗ trợ"
            ></textarea>
          </label>
          <label
            >Mốc gần vị trí
            <UiInput id="rescue-landmark" maxlength="200" placeholder="Ví dụ: gần cổng trường"
          /></label>
          <label
            >Mức ưu tiên
            <select id="rescue-priority">
              <option value="thuong">Thường</option>
              <option value="cao">Cao</option>
              <option value="khan_cap">Khẩn cấp</option>
            </select></label
          >
          <UiButton type="button" id="rescue-locate" @click="locate">Gắn vị trí hiện tại</UiButton>
          <p id="rescue-location-status" role="status">{{ locationStatus }}</p>
          <UiButton type="submit" :busy="busy">Ghi nhận tin</UiButton>
        </form>
        <p id="rescue-status" role="status"></p
      ></UiDropdown>
    </section>
    <section>
      <h2>Đội hỗ trợ</h2>
      <form id="team-form" @submit.prevent="createTeam" class="stack-form">
        <label>Tên đội <UiInput id="team-name" maxlength="200" required /></label
        ><UiButton type="submit" :busy="teamBusy">Thêm đội</UiButton>
      </form>
      <p id="team-status" role="status">{{ teamStatus }}</p>
    </section>
    <section>
      <h2>Danh sách xử lý</h2>
      <div class="filter-heading">
        <span><ListFilter :size="16" aria-hidden="true" /> Bộ lọc</span>
        <UiButton v-if="filtered" type="button" class="text-button" @click="clearFilters"
          ><RotateCcw :size="14" aria-hidden="true" />Đặt lại bộ lọc</UiButton
        >
      </div>
      <div class="filter-bar">
        <label
          >Trạng thái
          <select id="rescue-filter-status" @change="sync">
            <option value="">Tất cả</option>
            <option value="moi_nhan">Mới nhận</option>
            <option value="dang_xac_minh">Đang xác minh</option>
            <option value="da_phan_cong">Đã phân công</option>
            <option value="da_ket_thuc">Đã kết thúc</option>
          </select></label
        >
        <label
          >Địa bàn
          <select id="rescue-filter-area" @change="sync">
            <option value="">Tất cả</option>
            <option v-for="item in areaOptions" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select></label
        >
        <label>Ngày tiếp nhận <UiInput id="rescue-filter-date" @change="sync" type="date" /></label>
      </div>
      <p id="rescue-filter-count" class="muted tabular-nums" role="status">
        <template v-if="ready">{{ visible.length }} / {{ rows.length }} tin</template>
      </p>
      <div id="rescue-list">
        <p class="empty-state" v-if="ready && !visible.length">Chưa có tin phù hợp.</p>
        <RescueCard v-for="item in visible" :key="item.id" :report="item" />
      </div>
    </section>
  </div>
</template>
