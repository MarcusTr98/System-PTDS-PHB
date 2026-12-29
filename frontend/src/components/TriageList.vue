<script setup>
import PagedGrid from '../components/PagedGrid.vue';
import IncidentContact from './IncidentContact.vue';
import { computed } from 'vue';
import {
  pending,
  selectedTicket,
  busy,
  viewReport,
  mark,
  processReport,
} from '../composables/useTriage.js';
import { display } from '../composables/useDisplay.js';
const filtered = computed(() =>
  selectedTicket.value ? pending.value.filter((r) => r.id === selectedTicket.value) : pending.value
);
</script>
<template>
  <button v-if="selectedTicket" type="button" class="secondary" @click="selectedTicket = null">
    Tất cả tin chờ ({{ pending.length }})
  </button>
  <p v-if="!filtered.length">
    {{ selectedTicket ? 'Tin này không còn trong danh sách chờ.' : 'Không có tin chờ xử lý.' }}
  </p>
  <PagedGrid :items="filtered" :size="6" label="Tin cần hỗ trợ" class="triage-grid" v-slot="{ rows }">
    <article v-for="r in rows" tabindex="-1" :key="r.id" class="rescue-card">
      <div class="ticket-line">
        <strong class="data-value">{{ r.area || 'Chưa rõ tổ' }}</strong><strong
          >{{ r.people_count }} người</strong
        ><span>{{ r.accepted_at ? 'Đã tiếp nhận' : 'Chờ nhận' }}</span
        ><strong class="late-case" v-if="r.urgent || r.overdue">{{
          r.urgent ? 'KHẨN' : 'Quá hạn tiếp nhận'
        }}</strong>
      </div>
      <p class="case-detail">
        {{
          [
            new Date(r.created_at).toLocaleString('vi-VN'),
            r.area === r.landmark ? null : r.landmark,
            r.details,
          ]
            .filter(Boolean)
            .join(' · ')
        }}
      </p>

      <div class="case-actions">
        <IncidentContact :area="r.area" v-if="display.command" />
        <button
          data-tone="navigate"
          v-if="r.latitude != null"
          type="button"
          class="secondary"
          @click="viewReport(r)"
        >
          Xem vị trí
        </button>
        <span v-else>Chưa có tọa độ </span>
        <button data-tone="secondary" v-if="!r.seen" type="button" class="secondary" @click="mark(r)">
          Đã đọc
        </button>
        <button
          v-if="display.command && r.accepted_at"
          type="button"
          class="secondary"
          :disabled="busy"
          @click="processReport(r, true)"
        >
          {{ r.ticket_id ? 'Mở phiếu cứu hộ' : 'Lập phiếu cứu hộ' }}
        </button>
        <button
          data-tone="primary"
          v-if="display.command && !r.ticket_id"
          type="button"
          class="take-case"
          :disabled="busy"
          @click="processReport(r)"
        >
          {{ r.accepted_at ? 'Hoàn thành tại chỗ' : '✓ Tiếp nhận' }}
        </button>
      </div>
    </article></PagedGrid
  >
</template>
