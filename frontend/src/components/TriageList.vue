<script setup>
import { pending, busy, viewReport, mark, processReport } from '../composables/useTriage.js';
import { display } from '../composables/useDisplay.js';
</script>
<template>
  <p v-if="!pending.length">Không có tin chờ xử lý.</p>
  <article v-for="r in pending" :key="r.id" class="rescue-card">
    <strong
      >{{ r.urgent ? 'KHẨN · ' : '' }}{{ r.overdue ? 'Quá hạn tiếp nhận · ' : ''
      }}{{ r.area || 'Chưa rõ tổ' }} · {{ r.people_count }} người ·
      {{ r.accepted_at ? 'Đã tiếp nhận' : 'Chờ nhận' }}</strong
    >
    <p>
      {{
        [new Date(r.created_at).toLocaleString('vi-VN'), r.landmark, r.details]
          .filter(Boolean)
          .join(' · ')
      }}
    </p>
    <button v-if="r.latitude != null" type="button" class="secondary" @click="viewReport(r)">
      Xem vị trí
    </button>
    <span v-else>Chưa có tọa độ </span>
    <button v-if="!r.seen" type="button" class="secondary" @click="mark(r)">Đã đọc</button>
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
      v-if="display.command && !r.ticket_id"
      type="button"
      class="secondary"
      :disabled="busy"
      @click="processReport(r)"
    >
      {{ r.accepted_at ? 'Hoàn thành tại chỗ' : '✓ Tiếp nhận' }}
    </button>
  </article>
</template>
