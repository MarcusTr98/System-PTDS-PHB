<script setup>
import UiNumberStepper from '../components/UiNumberStepper.vue';
import PagedGrid from '../components/PagedGrid.vue';
import RecordActions from '../components/RecordActions.vue';
import { display } from '../composables/useDisplay.js';
import UiButton from '../components/UiButton.vue';
import CabinetMap from '../components/CabinetMap.vue';
import { useCabinets } from '../composables/useCabinets.js';
const {
  command,
  staff,
  rows,
  selected,
  current,
  message,
  item,
  action,
  count,
  note,
  busy,
  balance,
  history,
  more,
  reset,
  logs,
  refresh,
  select,
  save,
} = useCabinets();
</script>
<template>
  <div data-view="cabinets" :hidden="display.page !== 'cabinets'">
    <section id="stock-directory" :hidden="!command && !staff">
      <div class="panel-heading" id="stock-heading">
        <h2>Tủ cứu hộ tại cầu</h2>
        <RecordActions />
        <UiButton data-tone="secondary" class="secondary" id="stock-refresh" @click="refresh"
          >Cập nhật</UiButton
        >
      </div>
      <div id="stock-list">
        <PagedGrid
          v-if="command || staff"
          label="Tủ cứu hộ"
          :items="rows"
          :size="4"
          v-slot="{ rows: cabinets }"
          ><article v-for="row in cabinets" :key="row.id" class="rescue-card">
            <strong>{{ row.name }}</strong>
            <p>{{ row.route }}</p>
            <p>Áo phao · {{ row.life_jackets ?? '—' }} Phao · {{ row.buoys ?? '—' }}</p>
            <div>
              <CabinetMap :cabinet="row" />
              <div class="cabinet-actions">
                <UiButton
                  data-tone="primary"
                  v-if="command"
                  :data-id="row.id"
                  :aria-pressed="row.id === selected"
                  @click="select(row.id, true)"
                  >Kiểm kê</UiButton
                >
                <RecordActions :record="row" />
              </div>
            </div></article
        ></PagedGrid>
      </div>
    </section>
    <dialog ref="stock-panel" id="stock-panel" class="entry-modal" aria-labelledby="stock-name">
      <header>
        <button
          data-tone="neutral"
          type="button"
          class="secondary"
          @click="$event.currentTarget.closest('dialog').close()"
        >
          Đóng
        </button>
        <h2 id="stock-name">
          {{ current ? current.name + ' · ' + current.route : 'Chọn tủ để kiểm kê' }}
        </h2>
      </header>
      <form class="stack-form" id="stock-form" :hidden="!current" @submit.prevent="save">
        <label
          >Vật tư<select v-model="item" name="item" required @change="reset">
            <option>Áo phao</option>
            <option>Phao</option>
          </select></label
        >
        <label
          >Thao tác<select
            v-model="action"
            name="actionType"
            required
            :disabled="balance == null"
            @change="reset"
          >
            <option>Kiểm kê</option>
            <option>Nhập</option>
            <option>Xuất</option>
          </select></label
        >
        <UiNumberStepper
          id="stock-count"
          name="count"
          v-model="count"
          label="Số lượng"
          :min="action === 'Kiểm kê' ? 0 : 1"
          :max="1000000"
          ><span id="stock-label"
            >{{ action === 'Kiểm kê' ? 'Số thực tế' : 'Số lượng' }} · Tồn {{ balance ?? '—' }}</span
          ></UiNumberStepper
        ><label
          >Ghi chú<input
            v-model="note"
            name="note"
            maxlength="300"
            placeholder="Người nhận, lý do, tình trạng…"
        /></label>
        <UiButton type="submit" data-tone="primary" data-action="save" :busy="busy"
          >Lưu giao dịch</UiButton
        >
      </form>
      <p id="stock-status" role="status">{{ message }}</p>
      <h3>Lịch sử thay đổi</h3>
      <div id="stock-history">
        <PagedGrid :items="history" :size="5" label="Giao dịch vật tư" v-slot="{ rows: entries }"
          ><article v-for="entry in entries" :key="entry.id">
            <strong
              >{{ entry.action }} · {{ entry.item }} · {{ entry.before_count ?? '—' }} →
              {{ entry.after_count ?? '—' }}</strong
            >
            <small
              >{{ new Date(entry.recorded_at).toLocaleString('vi-VN') }}
              <span
                >Người kiểm kê · <strong class="data-value">{{ entry.actor }}</strong></span
              ></small
            >
            <p v-if="entry.note">{{ entry.note }}</p>
          </article></PagedGrid
        >
      </div>
      <UiButton
        data-tone="secondary"
        class="secondary"
        id="stock-more"
        :hidden="!more"
        @click="logs(true)"
        >Tải giao dịch cũ hơn</UiButton
      >
    </dialog>
  </div>
</template>
