<script setup>
import { ask } from '../services/ui.js';
import RecordActions from '../components/RecordActions.vue';
import { ref } from 'vue';
import { display } from '../composables/useDisplay.js';
import UiInput from '../components/UiInput.vue';
import UiButton from '../components/UiButton.vue';
import WeatherPress from '../components/WeatherPress.vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { useNotices } from '../composables/useNotices.js';
import { publishNotice } from '../services/notices.js';
const { reload, notices } = useNotices();
const source = ref(''),
  scope = ref(''),
  issued = ref(''),
  expires = ref(''),
  exercise = ref(true),
  preview = ref('');
function compose(form) {
  return [
    form.querySelector('#notice-body').value.trim(),
    scope.value && 'Phạm vi: ' + scope.value,
    issued.value && 'Phát lúc: ' + new Date(issued.value).toLocaleString('vi-VN'),
    expires.value && 'Hiệu lực đến: ' + new Date(expires.value).toLocaleString('vi-VN'),
    source.value && 'Nguồn: ' + source.value,
  ]
    .filter(Boolean)
    .join('\n');
}
const publishing = ref(false),
  noticeStatus = ref('');
async function publish(event) {
  if (publishing.value) return;
  const form = event.currentTarget;
  const body = compose(form),
    title = form.querySelector('#notice-title').value;
  if (body.length > 3000) {
    noticeStatus.value = 'Nội dung và nguồn vượt 3.000 ký tự.';
    return;
  }
  if (issued.value && expires.value && issued.value >= expires.value) {
    noticeStatus.value = 'Kiểm tra thời gian hiệu lực.';
    return;
  }
  preview.value = title + '\n' + body;
  if (exercise.value) {
    noticeStatus.value = 'Diễn tập · Chỉ xem trước trên thiết bị này.';
    return;
  }
  if (expires.value && new Date(expires.value).getTime() <= Date.now()) {
    noticeStatus.value = 'Thời gian hiệu lực đã qua.';
    return;
  }
  if (!(await ask(['Đăng công khai đến người dân?\n', title, '\n' + body]))) return;
  publishing.value = true;
  try {
    const response = await publishNotice(
      form.querySelector('#notice-title').value,
      body,
      expires.value ? new Date(expires.value).toISOString() : undefined
    );
    noticeStatus.value = response.message;
    form.reset();
    source.value = scope.value = issued.value = expires.value = preview.value = '';
    exercise.value = true;
    await reload();
  } catch (error) {
    noticeStatus.value = error.message || 'Chưa công bố được.';
  } finally {
    publishing.value = false;
  }
}
useWindowEvent('pagechanged', (e) => {
  if (e.detail === 'warnings') void reload();
});
</script>
<template>
  <div data-view="warnings" :hidden="display.page !== 'warnings'">
    <div class="page-heading">
      <p class="eyebrow">BAN CHỈ HUY</p>
      <h1>Cảnh báo và thông báo</h1>
    </div>
    <section>
      <h2>Soạn tin cho người dân</h2>
      <p>
        <a href="https://nchmf.gov.vn/" target="_blank" rel="noopener"
          >Bản tin khí tượng thủy văn quốc gia ↗</a
        >
        ·
        <a
          href="https://nchmf.gov.vn/KttvsiteE/vi-VN/1/hai-phong-w54.html"
          target="_blank"
          rel="noopener"
          >Tham khảo thời tiết Lê Chân, Hải Phòng ↗</a
        >
        · <a href="/?guest=1#page/public" target="_blank" rel="noopener">Xem giao diện người dân ↗</a>
      </p>
      <form id="public-notice-form" @submit.prevent="publish" class="stack-form">
        <label>Tiêu đề <UiInput id="notice-title" required maxlength="200" /></label>
        <label>Nội dung <textarea id="notice-body" required maxlength="3000"></textarea></label>
        <label
          >Đường dẫn nguồn tin<input
            type="url"
            v-model.trim="source"
            placeholder="https://nchmf.gov.vn/"
        /></label>
        <label>Phạm vi cảnh báo<input v-model.trim="scope" maxlength="150" /></label>
        <label>Giờ phát bản tin<input type="datetime-local" v-model="issued" /></label>
        <label>Hiệu lực đến<input type="datetime-local" v-model="expires" /></label>
        <label><input type="checkbox" v-model="exercise" /> Diễn tập · không đăng công khai</label>
        <div class="form-buttons">
          <UiButton type="submit" :busy="publishing">{{
            exercise ? 'Xem trước diễn tập' : 'Xem trước và công bố'
          }}</UiButton>
        </div>
        <p v-if="preview" style="white-space: pre-wrap; overflow-wrap: anywhere">{{ preview }}</p>
      </form>
      <p id="notice-status" role="status">{{ noticeStatus }}</p>
    </section>
    <section v-if="display.page === 'warnings'">
      <h2>Đang hiển thị trên cổng thông tin</h2>
      <RecordActions />
      <p v-if="!notices.length">Chưa có thông báo còn hiệu lực.</p>
      <article class="notice-card" v-for="item in notices" :key="item.id">
        <details>
          <summary>{{ item.title }} · {{ new Date(item.published_at).toLocaleString('vi-VN') }}</summary>
          <p style="white-space: pre-wrap; overflow-wrap: anywhere">{{ item.body }}</p>
        </details>
        <RecordActions :record="item" />
      </article>
    </section>
    <details class="reference-press" v-if="display.page === 'warnings'">
      <summary>Tin báo chí tham khảo</summary>
      <WeatherPress />
    </details>
  </div>
</template>
