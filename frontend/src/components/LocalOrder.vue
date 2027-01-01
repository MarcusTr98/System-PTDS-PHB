<script setup>
import { fieldPhoto } from '../services/fieldPhoto.js';
import ProgressLog from './ProgressLog.vue';
import { useOrderTarget } from '../composables/useOrderBell.js';
import { computed, ref } from 'vue';
import {
  CheckCheck,
  CircleCheck,
  Clock3,
  MapPin,
  Camera,
  Send,
  ClipboardList,
  X,
} from 'lucide-vue-next';
import UiNumberStepper from './UiNumberStepper.vue';
import UiButton from './UiButton.vue';
import { postRescue } from '../services/api.js';
import { refreshOrders } from '../composables/useWorkspace.js';
const props = defineProps({
  order: { type: Object, required: true },
  incidentId: { type: String, default: null },
});
const recipient = computed(() => props.order.recipients[0]);
const closed = computed(() => props.order.status !== 'da_phat');
const stage = computed(() =>
  recipient.value.report
    ? 'Đã báo cáo'
    : closed.value
      ? 'Đã đóng'
      : recipient.value.acknowledgedAt
        ? 'Đang thực hiện'
        : 'Chờ nhận lệnh'
);
const upload = ref();
const time = (value) =>
  new Date(value).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
const used = ref('');
const report = ref(''),
  saving = ref(false),
  status = ref('');
const people = ref(0),
  evacuated = ref(0),
  place = ref(''),
  photo = ref(),
  processing = ref(false);
async function attach(event) {
  photo.value = undefined;
  const file = event.target.files[0];
  if (!file) return;
  processing.value = true;
  status.value = '';
  try {
    photo.value = await fieldPhoto(file);
  } catch {
    status.value = 'Không đọc được ảnh hoặc ảnh quá lớn. Chọn ảnh khác.';
    event.target.value = '';
  } finally {
    processing.value = false;
  }
}
async function send(event) {
  if (processing.value || saving.value) return;
  const form = event.currentTarget;
  status.value = '';
  saving.value = true;
  try {
    await postRescue('/api/dieu-hanh/lenh/' + props.order.id, {
      incidentId: props.incidentId,
      areaId: recipient.value.areaId,
      action: recipient.value.acknowledgedAt ? 'bao_cao' : 'xac_nhan',
      report: report.value,
      result: recipient.value.acknowledgedAt
        ? {
            people: people.value,
            evacuated: evacuated.value,
            location: place.value.trim(),
            used: used.value.trim(),
            photo: photo.value,
          }
        : undefined,
    });
    delete form.dataset.editing;
    await refreshOrders();
  } catch (error) {
    status.value = error.message;
  } finally {
    saving.value = false;
  }
}
useOrderTarget(props);
</script>
<template>
  <article tabindex="-1" :data-order-id="order.id" class="task" :aria-labelledby="'order-' + order.id">
    <div class="task-top">
      <span
        class="stage"
        :class="{ waiting: !recipient.acknowledgedAt && !closed, finished: recipient.report || closed }"
        role="status"
      >
        <component
          :is="
            recipient.report || closed ? CircleCheck : recipient.acknowledgedAt ? ClipboardList : Clock3
          "
          :size="18"
          aria-hidden="true"
        />
        {{ stage }}
      </span>
      <span v-if="order.published_at">Phát lúc {{ time(order.published_at) }}</span>
    </div>
    <h3 :id="'order-' + order.id">{{ order.title }}</h3>
    <div class="meta">
      <span
        ><MapPin :size="18" aria-hidden="true" /><strong class="data-value">{{
          recipient.areaName
        }}</strong></span
      >
      <span v-if="recipient.acknowledgedAt"
        ><CheckCheck :size="18" aria-hidden="true" />Đã nhận {{ time(recipient.acknowledgedAt) }}</span
      >
    </div>
    <p class="description">{{ order.summary }}</p>
    <p v-if="!closed && !recipient.report" class="next-step">
      {{
        !recipient.acknowledgedAt
          ? 'Xác nhận khi đã đọc và nhận nhiệm vụ.'
          : 'Dùng Cập nhật tiến độ khi đang làm. Chỉ gửi báo cáo hoàn thành khi đã có kết quả.'
      }}
    </p>
    <ProgressLog
      :row="recipient"
      :order="order"
      :editable="!closed && !!recipient.acknowledgedAt && !recipient.report"
    />
    <div v-if="recipient.report" class="result">
      <h4>Kết quả thực hiện</h4>
      <p class="description">{{ recipient.report }}</p>
      <div v-if="recipient.result" class="meta">
        <span
          >Hỗ trợ <strong class="data-value">{{ recipient.result.people }}</strong> lượt</span
        >
        <span
          >Sơ tán <strong class="data-value">{{ recipient.result.evacuated }}</strong> lượt</span
        >
        <strong v-if="recipient.result.location" class="data-value">{{
          recipient.result.location
        }}</strong>
      </div>
      <details v-if="recipient.result?.photo">
        <summary>Xem ảnh hiện trường</summary>
        <img :src="recipient.result.photo" alt="Ảnh hiện trường đã gửi" loading="lazy" />
      </details>
    </div>
    <form v-else-if="!closed" @submit.prevent="send">
      <fieldset v-if="recipient.acknowledgedAt" :disabled="saving">
        <legend>Báo cáo hoàn thành nhiệm vụ</legend>
        <label
          >Kết quả thực hiện
          <textarea
            v-model="report"
            maxlength="2000"
            required
            rows="3"
            placeholder="Ví dụ: Đã kiểm tra các điểm ngập và hướng dẫn người dân đi đường an toàn."
          ></textarea>
        </label>
        <label
          >Vật tư và phương tiện đã dùng (tổng cuối)<input
            v-model="used"
            maxlength="300"
            autocomplete="off"
        /></label>
        <div class="fields">
          <UiNumberStepper
            :id="'help-' + order.id"
            label="Số lượt người hỗ trợ"
            :min="0"
            :max="1000000"
            v-model="people"
          />
          <UiNumberStepper
            :id="'evac-' + order.id"
            label="Số lượt sơ tán"
            :min="0"
            :max="1000000"
            v-model="evacuated"
          />
          <label
            >Vị trí thực hiện (nếu có)<input
              maxlength="160"
              v-model="place"
              placeholder="Địa chỉ hoặc tọa độ"
              autocomplete="off"
          /></label>
          <label
            ><span><Camera :size="18" aria-hidden="true" />Ảnh hiện trường (nếu có)</span
            ><input ref="upload" type="file" accept="image/*" :disabled="processing" @change="attach"
          /></label>
        </div>
        <div class="meta" v-if="photo">
          <img :src="photo" alt="Ảnh sẽ gửi kèm báo cáo" width="112" />
          <UiButton
            type="button"
            data-tone="neutral"
            @click="
              photo = undefined;
              upload.value = '';
            "
            ><X :size="18" aria-hidden="true" />Bỏ ảnh</UiButton
          >
        </div>
      </fieldset>
      <p v-if="status" role="alert">{{ status }}</p>
      <UiButton type="submit" data-tone="primary" :busy="saving || processing">
        <component :is="recipient.acknowledgedAt ? Send : CheckCheck" :size="18" aria-hidden="true" />
        {{ recipient.acknowledgedAt ? 'Gửi báo cáo hoàn thành' : 'Xác nhận đã nhận lệnh' }}
      </UiButton>
    </form>
  </article>
</template>
<style scoped>
.next-step {
  font-size: 14px;
  line-height: 1.5;
  margin-block: 8px;
  color: #415e72;
}

#staff-order-list .task {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  min-width: 0;
  padding: 16px;
  background: white;
  border: 1px solid var(--line);
  border-radius: 12px;
  overflow-wrap: anywhere;
  line-height: 1.55;
}
.task-top,
.meta,
.meta span,
.stage,
label span {
  display: flex;
  align-items: center;
  gap: 6px;
}
.task-top,
.meta {
  flex-wrap: wrap;
  gap: 8px 16px;
  color: var(--muted);
  font-size: 14px;
}
.task-top {
  justify-content: space-between;
}
.stage {
  border-radius: 8px;
  padding: 4px 10px;
  background: #eaf5ff;
  color: #0968ad;
  font-weight: 600;
}
.waiting {
  background: #fff4d6;
  color: #855500;
}
.finished {
  background: #eff8f8;
  color: #006861;
}
#staff-order-list .task :is(h3, h4, p, form) {
  margin: 0;
}
.task h3 {
  font-size: 20px;
  line-height: 1.4;
}
.task h4,
legend {
  font-size: 18px;
  font-weight: 650;
}
.description {
  white-space: pre-wrap;
}
.task form,
.result,
fieldset,
label,
.fields {
  display: grid;
  gap: 12px;
  min-width: 0;
}
.task form,
.result {
  padding-top: 16px;
  border-top: 1px solid var(--line);
}
fieldset {
  padding: 0;
  border: 0;
  margin: 0;
}
legend {
  padding: 0;
  margin-bottom: 12px;
}
.fields {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 290px), 1fr));
  gap: 16px;
}
label,
.fields :deep(.ui-stepper) {
  gap: 6px;
  display: grid;
  align-content: start;
  font-weight: 600;
}
.task :is(input, textarea) {
  font: inherit;
  font-weight: 400;
  min-width: 0;
  max-width: 100%;
  width: 100%;
  min-height: 44px;
}
.task input[type='file'] {
  padding: 8px;
  font-size: 14px;
}
.task img {
  max-width: 100%;
  border-radius: 8px;
}
.task [role='alert'] {
  color: var(--danger);
}
.task :deep(svg) {
  flex-shrink: 0;
}
.task form > button {
  justify-self: start;
  margin: 0;
}
@media (max-width: 768px) {
  #staff-order-list .task {
    padding: 12px;
  }
  .task h3 {
    font-size: 18px;
  }
  .task form > button {
    width: 100%;
  }
  .task :is(input, textarea) {
    font-size: 16px;
  }
}
</style>
