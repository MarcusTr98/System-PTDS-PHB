<script setup>
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import NoticeCalendar from '../components/NoticeCalendar.vue';
import { ask } from '../services/ui.js';
import RecordActions from '../components/RecordActions.vue';
import { ref, watch } from 'vue';
import UiAreaSelect from '../components/UiAreaSelect.vue';
import { areaOptions, display } from '../composables/useDisplay.js';
import UiInput from '../components/UiInput.vue';
import UiButton from '../components/UiButton.vue';
import WeatherPress from '../components/WeatherPress.vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { useNotices } from '../composables/useNotices.js';
import { publishNotice } from '../services/notices.js';
const areaId = ref('');
const { reload, notices } = useNotices();
const source = ref(''),
  scopeMode = ref(''),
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
watch(
  [issued, expires],
  () => {
    if (!publishing.value) preview.value = noticeStatus.value = '';
  },
  { flush: 'sync' }
);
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
    areaId.value = '';
    scopeMode.value = '';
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
      <p class="notice-links">
        <a href="https://nchmf.gov.vn/" target="_blank" rel="noopener"
          >Bản tin khí tượng thủy văn quốc gia ↗</a
        >
        <span class="source-divider">·</span>
        <a
          href="https://nchmf.gov.vn/KttvsiteE/vi-VN/1/hai-phong-w54.html"
          target="_blank"
          rel="noopener"
          >Tham khảo thời tiết Lê Chân, Hải Phòng ↗</a
        >
        <span class="source-divider">·</span>
        <a href="/?guest=1#page/public" target="_blank" rel="noopener">Xem giao diện người dân ↗</a>
      </p>
      <form
        id="public-notice-form"
        @submit.prevent="publish"
        class="stack-form"
        @input="preview = noticeStatus = ''"
      >
        <div class="notice-copy">
          <label
            >Tiêu đề
            <UiInput
              placeholder="Ví dụ: Cảnh báo ngập tại khu vực ven sông"
              id="notice-title"
              required
              maxlength="200"
          /></label>
          <label
            >Nội dung
            <textarea
              rows="6"
              placeholder="Mô tả nguy cơ, việc cần làm và nơi liên hệ…"
              id="notice-body"
              required
              maxlength="3000"
            ></textarea>
          </label>
          <label
            >Đường dẫn nguồn tin<input
              type="url"
              v-model.trim="source"
              placeholder="https://nchmf.gov.vn/"
          /></label>
          <label v-if="mobile"
            >Phạm vi mô tả<select
              v-model="scopeMode"
              @change="
                areaId = '';
                scope = scopeMode === 'all' ? 'Toàn phường' : '';
              "
            >
              <option value="">Tự nhập</option>
              <option value="all">Toàn phường</option>
              <option value="area">Tổ dân phố</option>
              <option value="place">Khu vực cụ thể</option>
            </select></label
          >
          <UiAreaSelect
            v-if="mobile && scopeMode === 'area'"
            id="notice-scope-area"
            v-model="areaId"
            label="Tổ dân phố bị ảnh hưởng"
            empty="Chọn tổ"
            required
            @update:model-value="
              scope = areaOptions.find((a) => a.id === $event)?.name || '';
              preview = '';
              noticeStatus = '';
            "
          />
          <label v-else
            >Khu vực ảnh hưởng (phạm vi cảnh báo)<input
              v-model.trim="scope"
              :readonly="mobile && scopeMode === 'all'"
              :required="mobile && scopeMode === 'place'"
              maxlength="150"
              list="scope-options"
              aria-describedby="scope-help"
              placeholder="Ví dụ: các tuyến đường ven sông Tam Bạc"
          /></label>
          <datalist id="scope-options">
            <option value="Toàn phường" />
            <option value="Khu vực ven sông Tam Bạc" />
          </datalist>
          <small id="scope-help"
            >Ghi tổ dân phố, tuyến đường hoặc khu vực có nguy cơ. Mọi người trên cổng đều thấy tin khi
            công bố. Mục này không lọc người nhận.</small
          >
        </div>
        <NoticeCalendar v-model:issued="issued" v-model:expires="expires" />
        <div class="notice-footer">
          <label><input type="checkbox" v-model="exercise" /> Diễn tập · không đăng công khai</label>
          <div class="form-buttons">
            <UiButton data-tone="primary" type="submit" :busy="publishing">{{
              exercise ? 'Xem trước diễn tập' : 'Xem trước và công bố'
            }}</UiButton>
          </div>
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
    <section class="reference-press" v-if="display.page === 'warnings'">
      <h2>Tin báo chí tham khảo</h2>
      <WeatherPress />
    </section>
  </div>
</template>
