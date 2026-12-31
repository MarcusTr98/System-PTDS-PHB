<script setup>
import { Siren, MapPin, Clock, ChevronDown } from 'lucide-vue-next';
import { useNotices } from '../composables/useNotices.js';
const { alerts, simulation, failed, reload } = useNotices();
const time = (value) =>
  new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
</script>
<template>
  <div v-if="alerts.length || failed" class="bulletins" aria-live="polite">
    <p v-if="failed" role="status">
      Chưa cập nhật được cảnh báo. <button data-tone="secondary" @click="reload">Thử lại</button>
    </p>
    <article v-for="a in alerts" :key="a.id" class="bulletin" :class="{ simulation }">
      <details :open="!simulation || !!$slots.default">
        <summary>
          <span class="alert-label"
            ><Siren :size="18" aria-hidden="true" />{{
              simulation ? 'Diễn tập' : 'Cảnh báo khẩn cấp'
            }}</span
          >
          <span class="headline">{{
            simulation ? a.title.replace(/^diễn tập\s*[·:–-]\s*/iu, '') : a.title
          }}</span>
          <ChevronDown class="toggle" :size="18" aria-hidden="true" />
        </summary>
        <div class="alert-content">
          <span>{{ a.topic }}</span>
          <div class="area">
            <MapPin :size="18" aria-hidden="true" /><strong class="data-value">{{ a.scope }}</strong>
          </div>
          <p>{{ a.body }}</p>
          <div class="alert-footer">
            <small
              ><Clock :size="18" aria-hidden="true" /><span
                >Công bố {{ time(a.published_at) }} · Hiệu lực đến <b>{{ time(a.expires_at) }}</b></span
              ></small
            >
          </div>
        </div>
      </details>
      <slot :alert="a" />
    </article>
  </div>
</template>
<style scoped>
.bulletins {
  display: grid;
  gap: 16px;
  margin: 0 auto 16px;
  max-width: 1200px;
  min-width: 0;
}
.bulletin {
  background: white;
  padding: 8px 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
  min-width: 0;
  overflow-wrap: anywhere;
  line-height: 1.55;
  color: #153b54;
}
.bulletin summary {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  min-height: 44px;
}
summary::-webkit-details-marker {
  display: none;
}
.alert-label,
.area,
.alert-footer small {
  display: flex;
  align-items: center;
  gap: 6px;
}
.alert-label {
  color: var(--danger);
  font-size: 15px;
  font-weight: 700;
}
.simulation .alert-label {
  color: #855500;
}
.headline {
  font-weight: 650;
  font-size: 16px;
  flex: 1;
}
.toggle {
  margin-left: auto;
}
details[open] .toggle {
  transform: rotate(180deg);
}
.alert-content {
  display: grid;
  gap: 8px;
  padding: 12px 0;
  border-top: 1px solid var(--line);
}
.alert-content > span,
.alert-footer small {
  font-size: 14px;
  color: #415e72;
}
.bulletin .area strong {
  font-size: 16px;
}
.bulletin p {
  white-space: pre-wrap;
  margin: 0;
}
.bulletin svg {
  flex: none;
}
@media (max-width: 768px) {
  .bulletin {
    padding: 12px;
  }
  .bulletin summary {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 4px 8px;
  }
  .headline {
    grid-column: 1/-1;
  }
  .toggle {
    grid-column: 2;
    grid-row: 1;
  }
}
</style>
