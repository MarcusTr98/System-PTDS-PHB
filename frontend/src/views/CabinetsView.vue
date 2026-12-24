<script setup>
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
        <UiButton class="secondary" id="stock-refresh" @click="refresh">Cập nhật</UiButton>
      </div>
      <div id="stock-list">
        <template v-if="command"
          ><UiButton
            v-for="row in rows"
            :key="row.id"
            class="secondary"
            :data-id="row.id"
            :aria-pressed="row.id === selected"
            @click="select(row.id, true)"
          >
            <strong>{{ row.name }}</strong><span>Áo phao · {{ row.life_jackets ?? '—' }}</span
            ><span>Phao · {{ row.buoys ?? '—' }}</span></UiButton
          ></template
        >
        <template v-else-if="staff"
          ><article v-for="row in rows" :key="row.id" class="rescue-card">
            <strong>{{ row.name }}</strong>
            <p>{{ row.route }}</p>
            <p>Áo phao · {{ row.life_jackets ?? '—' }} Phao · {{ row.buoys ?? '—' }}</p>
            <CabinetMap :cabinet="row" /></article
        ></template>
      </div>
    </section>
    <section ref="stock-panel" id="stock-panel" :hidden="!command">
      <div id="stock-map"><CabinetMap v-if="command && current" :cabinet="current" /></div>
      <h2 id="stock-name">
        {{ current ? current.name + ' · ' + current.route : 'Chọn tủ để kiểm kê' }}
      </h2>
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
        <label
          ><span id="stock-label"
            >{{ action === 'Kiểm kê' ? 'Số thực tế' : 'Số lượng' }} · Tồn {{ balance ?? '—' }}</span
          ><input
            v-model="count"
            name="count"
            type="number"
            :min="action === 'Kiểm kê' ? 0 : 1"
            max="1000000"
            required
        /></label>
        <label
          >Ghi chú<input
            v-model="note"
            name="note"
            maxlength="300"
            placeholder="Người nhận, lý do, tình trạng…"
        /></label>
        <UiButton data-action="save" :busy="busy">Lưu giao dịch</UiButton>
      </form>
      <p id="stock-status" role="status">{{ message }}</p>
      <h3>Lịch sử thay đổi</h3>
      <div id="stock-history">
        <article v-for="entry in history" :key="entry.id">
          <strong
            >{{ entry.action }} · {{ entry.item }} · {{ entry.before_count ?? '—' }} →
            {{ entry.after_count ?? '—' }}</strong
          >
          <small>{{ new Date(entry.recorded_at).toLocaleString('vi-VN') }} · {{ entry.actor }}</small>
          <p v-if="entry.note">{{ entry.note }}</p>
        </article>
      </div>
      <UiButton class="secondary" id="stock-more" :hidden="!more" @click="logs(true)">Xem thêm</UiButton>
    </section>
  </div>
</template>
