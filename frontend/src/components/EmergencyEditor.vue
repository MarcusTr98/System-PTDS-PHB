<script setup>
import { ref, watch, computed } from 'vue';
import { Siren, Eye, X } from 'lucide-vue-next';
import { display } from '../composables/useDisplay.js';
import { useNotices } from '../composables/useNotices.js';
import { sendNotice } from '../services/notices.js';
import { ask } from '../services/ui.js';
import AlertList from './AlertList.vue';
import NoticeCalendar from './NoticeCalendar.vue';
import UiButton from './UiButton.vue';
import UiInput from './UiInput.vue';
const { alerts, topics, reload, failed, simulation } = useNotices();
const active = computed(() => display.page === 'emergency');
const exercise = ref(true),
  busy = ref(false),
  message = ref(''),
  preview = ref(false);
const title = ref(''),
  body = ref(''),
  scope = ref(''),
  topic = ref(''),
  expires = ref('');
watch(
  active,
  (on) => {
    exercise.value = true;
    if (on) void reload();
  },
  { immediate: true }
);
watch(
  [title, body, scope, topic, expires, exercise],
  () => {
    preview.value = false;
    message.value = '';
  },
  { flush: 'sync' }
);
async function save(payload) {
  busy.value = true;
  try {
    await sendNotice({ ...payload, confirmed: true });
    if (payload.action === 'alert') {
      title.value = body.value = scope.value = topic.value = expires.value = '';
      exercise.value = true;
      message.value = 'Đã đăng cảnh báo trên cổng thông tin.';
    } else message.value = 'Đã gỡ cảnh báo.';
  } catch (e) {
    message.value = e.status
      ? e.message
      : 'Chưa xác định được kết quả. Kiểm tra danh sách trước khi thử lại.';
  } finally {
    await reload();
    busy.value = false;
  }
}
async function publish() {
  if (busy.value) return;
  const end = new Date(expires.value);
  if (!title.value.trim() || !body.value.trim() || !scope.value.trim() || !topic.value) {
    message.value = 'Nhập đủ chủ đề, tiêu đề, khu vực và nội dung.';
    return;
  }
  if (!(end.getTime() > Date.now())) {
    message.value = 'Chọn thời điểm hết hạn sau giờ hiện tại.';
    return;
  }
  preview.value = true;
  if (exercise.value) {
    message.value = 'Diễn tập · Chỉ xem trước trên thiết bị này.';
    return;
  }
  const payload = {
    action: 'alert',
    title: title.value,
    body: body.value,
    scope: scope.value,
    topic: topic.value,
    expiresAt: end.toISOString(),
  };
  if (
    (await ask([
      'Công bố ngay trên toàn cổng thông tin?\n',
      payload.title,
      '\nKhu vực ',
      payload.scope,
      '\nĐến ',
      end.toLocaleString('vi-VN'),
      '\n' + payload.body,
    ])) &&
    active.value &&
    !exercise.value
  )
    await save(payload);
}
async function withdraw(a) {
  if (!busy.value && (await ask(['Gỡ cảnh báo ', a.title, ' khỏi cổng thông tin?'])))
    await save({ action: 'withdraw', id: a.id });
}
</script>
<template>
  <div data-view="emergency" :hidden="!active">
    <section>
      <h2>Soạn cảnh báo khẩn cấp</h2>
      <p>Cảnh báo hiện trên toàn cổng thông tin. Khu vực chỉ mô tả nơi bị ảnh hưởng.</p>
      <p v-if="simulation">Môi trường diễn tập. Cảnh báo công bố sẽ có nhãn Diễn tập.</p>
      <form class="compose-alert" @submit.prevent="publish">
        <div class="fields">
          <label
            >Nhóm nguy cơ<select required v-model="topic">
              <option disabled value="">Chọn nhóm nguy cơ</option>
              <option v-for="t in topics" :key="t">{{ t }}</option>
            </select></label
          >
          <label
            >Tiêu đề<UiInput
              required
              maxlength="200"
              :value="title"
              @input="title = $event.target.value"
          /></label>
          <label
            >Khu vực bị ảnh hưởng<UiInput
              required
              maxlength="200"
              :value="scope"
              @input="scope = $event.target.value"
              placeholder="Tên đường, tổ dân phố hoặc khu vực"
          /></label>
          <label
            >Nội dung và việc cần làm<textarea v-model="body" required rows="5" maxlength="3000" />
          </label>
          <label class="exercise"
            ><UiInput
              type="checkbox"
              :checked="exercise"
              @change="exercise = $event.target.checked"
            />Diễn tập · Chỉ xem trước</label
          >
          <UiButton :busy="busy" type="submit" :data-tone="exercise ? 'secondary' : 'danger'"
            ><component :is="exercise ? Eye : Siren" :size="18" aria-hidden="true" />{{
              exercise ? 'Xem trước' : 'Công bố cảnh báo'
            }}</UiButton
          >
        </div>
        <NoticeCalendar v-if="active" expiry-only v-model:expires="expires" />
      </form>
      <p role="status">{{ message }}</p>
      <div v-if="preview" class="proof">
        <strong>Bản xem trước · {{ topic }}</strong>
        <h3>{{ title }}</h3>
        {{ scope }} · Đến {{ new Date(expires).toLocaleString('vi-VN') }}
        <p>{{ body }}</p>
      </div>
    </section>
    <section class="active-alerts">
      <h2>
        <Siren :size="18" aria-hidden="true" />Cảnh báo còn hiệu lực
        <span v-if="!failed">({{ alerts.length }})</span>
      </h2>
      <p v-if="!alerts.length && !failed">Không có cảnh báo còn hiệu lực.</p>
      <AlertList v-slot="{ alert }"
        ><UiButton data-tone="danger" :disabled="busy" @click="withdraw(alert)"
          ><X :size="18" aria-hidden="true" />Gỡ cảnh báo</UiButton
        ></AlertList
      >
    </section>
  </div>
</template>
<style scoped>
.compose-alert,
.fields,
.fields label {
  display: grid;
  gap: 16px;
  min-width: 0;
  align-content: start;
}
.compose-alert {
  grid-template-columns: minmax(0, 3fr) minmax(300px, 2fr);
}
.fields label {
  gap: 6px;
}
.fields :is(input:not([type='checkbox']), select, textarea) {
  min-width: 0;
  max-width: 100%;
  width: 100%;
  font-size: 16px;
}
.fields .exercise {
  display: flex;
  align-items: center;
  min-height: 44px;
}
.proof {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  background: #f8fafc;
  padding: 16px;
}
section + section {
  margin-top: 20px;
}
@media (max-width: 1024px) {
  .compose-alert {
    grid-template-columns: minmax(0, 1fr);
  }
  .fields {
    display: contents;
  }
  .exercise,
  .fields > button {
    order: 2;
  }
}
.active-alerts h2 {
  display: flex;
  gap: 6px;
  align-items: center;
  flex-wrap: wrap;
  margin: 0 0 16px;
  font-size: 20px;
}
.active-alerts :deep(.bulletins) {
  margin: 0;
  max-width: none;
}
.active-alerts :deep(.bulletin h2) {
  font-size: 18px;
}
</style>
