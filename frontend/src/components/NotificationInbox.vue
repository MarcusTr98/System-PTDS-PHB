<script setup>
import { Bell, CheckCheck, CheckCircle2, Siren } from 'lucide-vue-next';
import PageNumbers from './PageNumbers.vue';
import { ref, computed, watch } from 'vue';
import UiButton from './UiButton.vue';
import { notifications, loadNotifications } from '../composables/useWorkspace.js';
import { postRescue } from '../services/api.js';
const page = ref(1);
const pages = computed(() => Math.ceil((notifications.value?.data.length || 0) / 5));
watch(pages, (n) => (page.value = Math.max(1, Math.min(page.value, n))));
const labels = {
  hoan_thanh: 'Đã hoàn thành',
  cau_cuu_moi: 'Có tin cầu cứu mới',
  lenh_da_phat: 'Đã phát lệnh',
  diem_gan_day: 'Điểm sơ tán gần đầy',
};
const failures = ref({}),
  pending = ref(new Set());
async function mark(id) {
  pending.value.add(id);
  try {
    await postRescue('/api/dieu-hanh/thong-bao/' + id, {});
    await loadNotifications();
  } catch (error) {
    failures.value[id] = error.message;
  } finally {
    pending.value.delete(id);
  }
}
</script>
<template>
  <div id="notifications">
    <div v-if="!notifications" role="status">Đang tải thông báo…</div>
    <div v-else-if="!notifications.data.length" class="empty">
      <CheckCheck :size="20" aria-hidden="true" />Không có thông báo mới.
    </div>
    <article
      v-for="item in notifications?.data.slice((page - 1) * 5, page * 5)"
      :key="item.id"
      class="notice-entry"
    >
      <div class="message-body">
        <div class="meta">
          <component
            :is="
              item.event_type === 'hoan_thanh'
                ? CheckCircle2
                : item.event_type === 'cau_cuu_moi'
                  ? Siren
                  : Bell
            "
            :size="18"
            aria-hidden="true"
          />
          <b>{{ labels[item.event_type] || item.event_type }}</b>
          <time :datetime="item.created_at">{{
            new Date(item.created_at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
          }}</time>
        </div>
        <component
          :is="notifications.command ? 'a' : 'div'"
          v-if="item.title || item.area"
          :href="notifications.command ? '#page/reports' : undefined"
          class="subject"
        >
          <strong class="data-value">{{ item.title || item.area }}</strong></component
        >
        <div class="counts" v-if="item.area">
          <strong v-if="item.title" class="data-value">{{ item.area }}</strong><span
            >Hỗ trợ <strong class="data-value">{{ item.people ?? '—' }}</strong></span
          ><span
            >Sơ tán <strong class="data-value">{{ item.evacuated ?? '—' }}</strong></span
          >
        </div>
        <span v-if="failures[item.id]" role="alert">{{ failures[item.id] }}</span>
      </div>
      <UiButton
        v-if="notifications.command && item.status === 'moi'"
        data-tone="secondary"
        :busy="pending.has(item.id)"
        @click="mark(item.id)"
        ><CheckCheck :size="18" aria-hidden="true" />Đánh dấu đã đọc</UiButton
      >
    </article>
    <PageNumbers :page="page" :pages="pages" label="Thông báo hoạt động" @move="page = $event" />
  </div>
</template>
<style scoped>
#notifications {
  margin-top: 12px;
  min-width: 0;
}
#notifications .notice-entry {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  padding: 16px 0;
  border: 0;
  border-top: 1px solid var(--line);
  border-radius: 0;
  box-shadow: none;
}
.message-body {
  flex: 1 1 320px;
  display: grid;
  gap: 8px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.meta,
.counts,
.empty,
#notifications button {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.meta {
  color: var(--primary);
  font-size: 14px;
}
.meta time,
.counts,
.empty {
  color: var(--muted);
  font-size: 14px;
}
.meta time {
  margin-left: auto;
}
#notifications .notice-entry strong.data-value {
  display: inline;
  font-size: inherit;
  line-height: inherit;
  letter-spacing: normal;
  font-weight: 600;
}
#notifications .counts > span {
  display: inline-flex;
  gap: 4px;
  align-items: baseline;
  font-size: inherit;
  white-space: nowrap;
}
#notifications .counts {
  gap: 4px 16px;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}
.subject {
  font-size: 16px;
  line-height: 1.5;
}
a.subject:hover {
  text-decoration: underline;
}
#notifications button {
  margin: 0;
}
.empty {
  padding: 16px 0;
}
</style>
