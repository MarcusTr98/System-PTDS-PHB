<script setup>
import { Handshake } from 'lucide-vue-next';
import { coordinateTicket } from '../services/partners.js';
import { MapPin, Check, ClipboardList } from 'lucide-vue-next';
import TicketHistory from './TicketHistory.vue';
import IntakeReview from './IntakeReview.vue';
import PagedGrid from '../components/PagedGrid.vue';
import IncidentContact from './IncidentContact.vue';
import UiButton from './UiButton.vue';
import ReportContext from './ReportContext.vue';
import { computed, reactive, ref, watch } from 'vue';
import {
  pending,
  selectedTicket,
  busy,
  viewReport,
  mark,
  processReport,
} from '../composables/useTriage.js';
import { display, areaOptions } from '../composables/useDisplay.js';
const areas = reactive({});
const comparison = ref(null);
watch(selectedTicket, (id) => {
  if (id) comparison.value = null;
});
const similar = computed(() => {
  const groups = new Map(),
    result = new Map();
  for (const r of [...pending.value].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
  )) {
    const key =
      r.landmark?.trim().toLowerCase() ||
      (r.latitude != null ? Number(r.latitude).toFixed(4) + ',' + Number(r.longitude).toFixed(4) : null);
    if (!key) continue;
    const other = groups.get(key);
    if (other && Math.abs(Date.parse(other.created_at) - Date.parse(r.created_at)) <= 600000) {
      const group = result.get(other.id) || new Set([other.id]);
      group.add(r.id);
      result.set(other.id, group);
      result.set(r.id, group);
    }
    groups.set(key, r);
  }
  return result;
});
const newest = ref(false);
const queue = computed(() =>
  newest.value
    ? [...pending.value].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    : pending.value
);
const filtered = computed(() => {
  const group = similar.value.get(comparison.value);
  if (group) return pending.value.filter((r) => group.has(r.id));
  return selectedTicket.value ? pending.value.filter((r) => r.id === selectedTicket.value) : queue.value;
});
</script>
<template>
  <button
    v-if="selectedTicket || comparison"
    data-tone="secondary"
    type="button"
    class="secondary"
    @click="
      selectedTicket = null;
      comparison = null;
    "
  >
    Tất cả tin chờ ({{ pending.length }})
  </button>
  <div v-if="pending.length > 1 && !selectedTicket && !comparison" class="queue-order">
    <label for="ticket-sort">Thứ tự tin</label>
    <select id="ticket-sort" v-model="newest">
      <option :value="false">Ưu tiên xử lý</option>
      <option :value="true">Mới nhận trước</option>
    </select>
    <span v-if="newest" role="status"
      >Tin khẩn đang chờ ·
      <strong class="data-value">{{ pending.filter((r) => r.urgent).length }}</strong></span
    >
  </div>
  <p v-if="!filtered.length">
    {{ selectedTicket ? 'Tin này không còn trong danh sách chờ.' : 'Không có tin chờ xử lý.' }}
  </p>
  <PagedGrid :items="filtered" :size="4" label="Tin cần hỗ trợ" class="triage-grid" v-slot="{ rows }">
    <article v-for="r in rows" tabindex="-1" :key="r.id" class="rescue-card">
      <div class="ticket-line">
        <strong class="data-value">{{ r.area || 'Chưa rõ tổ' }}</strong><strong
          >{{ r.people_count }} người</strong
        ><span>{{ r.accepted_at ? 'Đã tiếp nhận' : 'Chờ nhận' }}</span
        ><strong class="late-case" v-if="r.urgent || r.overdue">{{
          [r.urgent ? 'KHẨN' : '', r.overdue ? 'Quá hạn tiếp nhận' : ''].filter(Boolean).join(' · ')
        }}</strong>
      </div>
      <div class="ticket-ref">
        Mã tin <strong class="data-value">{{ r.id.slice(0, 8) }}</strong> ·
        <time class="case-time" :datetime="r.created_at">{{
          new Date(r.created_at).toLocaleString('vi-VN')
        }}</time>
      </div>
      <p class="case-detail" v-if="r.details || (r.landmark && r.landmark !== r.area)">
        <strong class="data-value" v-if="r.landmark && r.landmark !== r.area">{{ r.landmark }}</strong>
        {{ r.details }}
      </p>
      <ReportContext :row="r" />
      <IntakeReview v-if="display.command && r.accepted_at" :row="r" />
      <UiButton
        v-if="similar.has(r.id) && !similar.has(comparison)"
        type="button"
        data-tone="secondary"
        @click="comparison = r.id"
        >Đối chiếu <strong class="data-value">{{ similar.get(r.id).size }}</strong> tin có thể
        trùng</UiButton
      >
      <form
        v-if="display.command && !r.area"
        class="case-actions"
        @submit.prevent="processReport(r, false, areas[r.id])"
      >
        <select required aria-label="Chọn tổ phụ trách" v-model="areas[r.id]">
          <option :value="undefined" disabled>Chọn tổ phụ trách</option>
          <option v-for="area in areaOptions" :key="area.id" :value="area.id">{{ area.name }}</option>
        </select>
        <UiButton type="submit" data-tone="edit" :busy="busy" :disabled="!areas[r.id]">Gán tổ</UiButton>
      </form>
      <div class="case-actions ticket-actions">
        <TicketHistory v-if="display.command" :id="r.id" />
        <UiButton v-if="display.command" type="button" data-tone="navigate" @click="coordinateTicket(r)"
          ><Handshake :size="18" aria-hidden="true" />Chọn đơn vị hoặc cơ sở</UiButton
        >
        <IncidentContact :area="r.area" v-if="display.command" />
        <button
          data-tone="navigate"
          v-if="r.latitude != null"
          type="button"
          class="secondary"
          @click="viewReport(r)"
        >
          <MapPin :size="18" aria-hidden="true" />Xem vị trí
        </button>
        <span v-else>Chưa có tọa độ </span>
        <button data-tone="secondary" v-if="!r.seen" type="button" class="secondary" @click="mark(r)">
          Đã đọc
        </button>
        <button
          data-tone="navigate"
          v-if="display.command && r.accepted_at"
          type="button"
          class="secondary"
          :disabled="busy"
          @click="processReport(r, true)"
        >
          <ClipboardList :size="18" aria-hidden="true" />{{
            r.ticket_id ? 'Mở phiếu cứu hộ' : 'Lập phiếu cứu hộ'
          }}
        </button>
        <button
          data-tone="primary"
          v-if="display.command && !r.ticket_id"
          type="button"
          class="take-case"
          :disabled="busy"
          @click="processReport(r)"
        >
          <Check :size="18" aria-hidden="true" />{{ r.accepted_at ? 'Hoàn thành tại chỗ' : 'Tiếp nhận' }}
        </button>
      </div>
    </article></PagedGrid
  >
</template>
<style scoped>
.queue-order {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}
.queue-order select {
  min-height: 44px;
  width: auto;
  max-width: 100%;
}
.ticket-ref {
  font-size: 14px;
  color: var(--muted, #415e72);
}
.ticket-ref .case-time {
  display: inline;
  margin: 0;
}
</style>
