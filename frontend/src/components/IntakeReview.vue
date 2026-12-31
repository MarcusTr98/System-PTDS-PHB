<script setup>
import { ref, computed, shallowRef } from 'vue';
import { ClipboardCheck, FileText, Send, FilePenLine, X } from 'lucide-vue-next';
import UiButton from './UiButton.vue';
import UiField from './UiField.vue';
import UiDialog from './UiDialog.vue';
import { postRescue } from '../services/api.js';
import { display } from '../composables/useDisplay.js';
const props = defineProps({ row: { type: Object, required: true } });
const stages = [
  { key: 'verification', label: 'Xác minh tin', field: 'Kết quả xác minh', icon: ClipboardCheck },
  { key: 'briefing', label: 'Gửi báo cáo nhanh', field: 'Báo cáo gửi lãnh đạo BCH', icon: FileText },
  { key: 'directive', label: 'Ghi ý kiến chỉ đạo', field: 'Ý kiến chỉ đạo', icon: Send },
];
const next = computed(() => stages.find((s) => !props.row[s.key]));
const stage = shallowRef(null),
  dialog = ref(),
  busy = ref(false),
  error = ref('');
const kind = ref(''),
  risk = ref(''),
  note = ref('');
function open() {
  if (stage.value?.key !== next.value.key) {
    stage.value = next.value;
    const r = props.row;
    kind.value = r.case_kind || '';
    note.value =
      stage.value.key === 'briefing'
        ? [
            r.verification.kind,
            r.verification.risk,
            r.area,
            r.landmark,
            r.people_count + ' người',
            r.verification.note,
          ]
            .filter(Boolean)
            .join(' · ')
            .slice(0, 1000)
        : '';
  }
  error.value = '';
  dialog.value.showModal();
}
async function save() {
  if (busy.value) return;
  busy.value = true;
  const step = stage.value.key;
  try {
    await postRescue('/api/nhan-tin/xu-ly', {
      id: props.row.id,
      incidentId: props.row.incident_id,
      step,
      note: note.value,
      ...(step === 'verification' ? { kind: kind.value, risk: risk.value } : {}),
    });
    dialog.value?.close();
    await display.reloadSituation();
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
function compose() {
  window.dispatchEvent(new CustomEvent('compose-from-report', { detail: props.row }));
}
</script>
<template>
  <div class="review-flow">
    <template v-for="s in stages" :key="s.key">
      <p v-if="row[s.key]">
        <b>{{ s.field }}</b> · <strong class="data-value">{{ row[s.key].account }}</strong> ·
        {{ new Date(row[s.key].at).toLocaleString('vi-VN') }}<br />
        <strong v-if="s.key === 'verification'" class="data-value"
          >{{ row.verification.kind }} · {{ row.verification.risk }} · </strong
        >{{ row[s.key].note }}
      </p>
    </template>
    <p v-for="order in row.linked_orders" :key="order.id">
      Lệnh liên quan · <strong class="data-value">{{ order.title }}</strong> ·
      {{ { nhap: 'Nháp', da_duyet: 'Đã duyệt', da_phat: 'Đã phát', da_dong: 'Đã đóng' }[order.status] }}
    </p>
    <p v-if="next?.key === 'directive' && row.own_briefing" role="status">
      Đã gửi BCH · Chờ chỉ huy khác ghi ý kiến.
    </p>
    <div class="case-actions">
      <UiButton
        v-if="next && !(next.key === 'directive' && row.own_briefing)"
        type="button"
        data-tone="secondary"
        @click="open"
        ><component :is="next.icon" :size="18" aria-hidden="true" />{{ next.label }}</UiButton
      >
      <UiButton type="button" data-tone="navigate" @click="compose"
        ><FilePenLine :size="18" aria-hidden="true" />Soạn lệnh từ tin</UiButton
      >
    </div>
    <UiDialog ref="dialog" :aria-label="stage?.label" class="review-dialog">
      <template #close
        ><UiButton
          class="dialog-close"
          type="button"
          data-tone="neutral"
          aria-label="Đóng"
          title="Đóng"
          @click="dialog.close()"
          ><X :size="18" aria-hidden="true" /></UiButton
      ></template>
      <form v-if="stage" class="stack-form" @submit.prevent="save">
        <h3>{{ stage.label }}</h3>
        <p>
          Tin <strong class="data-value">{{ row.id.slice(0, 8) }}</strong> ·
          <strong class="data-value">{{ row.landmark || row.area || 'Chưa rõ vị trí' }}</strong>
        </p>
        <template v-if="stage.key === 'verification'">
          <label
            >Phân loại sự cố<select required v-model="kind">
              <option disabled value="">Chọn sự cố</option>
              <option>Cháy nổ</option>
              <option>Ngập lụt</option>
              <option>Khác</option>
            </select></label
          >
          <label
            >Mức nguy cơ<select required v-model="risk">
              <option disabled value="">Chọn mức nguy cơ</option>
              <option>Khẩn cấp</option>
              <option>Cao</option>
              <option>Thông thường</option>
            </select></label
          >
        </template>
        <p v-if="stage.key === 'directive'">{{ row.briefing.note }}</p>
        <UiField
          :id="'review-' + row.id"
          :label="stage.field"
          v-model="note"
          required
          multiline
          :limit="1000"
        />
        <p v-if="error" role="alert">{{ error }}</p>
        <div class="case-actions">
          <UiButton type="submit" data-tone="primary" :disabled="!note.trim()" :busy="busy"
            ><Send :size="18" aria-hidden="true" />{{
              stage.key === 'briefing' ? 'Gửi BCH' : 'Lưu kết quả'
            }}</UiButton
          >
          <UiButton type="button" data-tone="neutral" @click="dialog.close()">Hủy</UiButton>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
<style scoped>
.review-flow {
  display: grid;
  gap: 12px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.review-dialog {
  width: min(520px, calc(100vw - 24px));
  max-height: 90dvh;
  overflow: auto;
  margin: auto;
  box-sizing: border-box;
}
.review-dialog h3 {
  padding-right: 44px;
}
.review-dialog select {
  width: 100%;
  min-height: 44px;
  font-size: 16px;
}
</style>
