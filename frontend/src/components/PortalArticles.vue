<script setup>
import PhotoCredit from './PhotoCredit.vue';
import { computed, nextTick, ref, watch } from 'vue';
import { Star, Eye, PencilLine, Plus, Trash2, Upload, X } from 'lucide-vue-next';
import { apiRequest } from '../services/api.js';
import { ask } from '../services/ui.js';
import { display } from '../composables/useDisplay.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import UiButton from './UiButton.vue';
import UiDialog from './UiDialog.vue';
import UiInput from './UiInput.vue';
import PageNumbers from './PageNumbers.vue';

const active = computed(() => display.page === 'articles');
const rows = ref([]),
  page = ref(1),
  pages = ref(0),
  error = ref(''),
  loading = ref(false);
const categories = ref([]);
const editor = ref(null);
const draft = ref(null),
  busy = ref(false),
  processing = ref(false),
  photoError = ref(''),
  feedback = ref(''),
  preview = ref(false);
const photoUrl = (row) => row.photo || '/api/bai-viet?image=' + row.id + '&v=' + row.revision;
let generation = 0;
async function load(next = page.value) {
  const token = ++generation;
  loading.value = true;
  error.value = '';
  try {
    const result = await apiRequest('/api/bai-viet?page=' + next);
    if (token !== generation) return;
    if (next > 1 && next > result.pages) return load(Math.max(1, result.pages));
    categories.value = result.categories;
    rows.value = result.data;
    pages.value = result.pages;
    page.value = next;
  } catch {
    if (token === generation) error.value = 'Chưa tải được tin bài. Kiểm tra kết nối và thử lại.';
  } finally {
    if (token === generation) loading.value = false;
  }
}
watch(
  active,
  (on) => {
    if (on) void load();
  },
  { immediate: true }
);
useWindowEvent('online', () => {
  if (active.value) void load();
});
async function start(row) {
  if (draft.value) return;
  draft.value = row
    ? {
        id: row.id,
        revision: row.revision,
        category: row.category,
        title: row.title,
        body: row.body,
        caption: row.caption,
      }
    : { category: categories.value[0], title: '', body: '', caption: '' };
  feedback.value = photoError.value = '';
  preview.value = false;
  await nextTick();
  editor.value.showModal();
}
function cancel() {
  if (busy.value || processing.value) return;
  editor.value.close();
  feedback.value = '';
  draft.value = null;
}
async function selectPhoto(event) {
  const input = event.target,
    file = input.files[0];
  if (!file) return;
  photoError.value = '';
  processing.value = true;
  try {
    if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 12000000)
      throw Error();
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    try {
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    } finally {
      bitmap.close();
    }
    for (const quality of [0.86, 0.72, 0.55, 0.4]) {
      const photo = canvas.toDataURL('image/jpeg', quality);
      if (photo.length <= 1000023 && photo.startsWith('data:image/jpeg;base64,')) {
        draft.value.photo = photo;
        return;
      }
    }
    throw Error();
  } catch {
    input.value = '';
    photoError.value = 'Không xử lý được ảnh. Chọn lại ảnh JPG, PNG hoặc WebP tối đa 12 MB.';
  } finally {
    processing.value = false;
  }
}
async function submit(row, action) {
  if (busy.value || processing.value) return;
  const messages = {
    publish: ['Đăng bài “', row.title, '” công khai trên cổng thông tin?'],
    edit: ['Cập nhật bài “', row.title, '” công khai trên cổng thông tin?'],
    remove: ['Gỡ bài “', row.title, '” khỏi cổng thông tin?'],
    feature: [
      'Đặt bài “',
      row.title,
      '” làm tin nổi bật? Bài nổi bật trước đó vẫn nằm trong danh sách tin.',
    ],
    unfeature: ['Bỏ nổi bật cho bài “', row.title, '”? Bài vẫn hiển thị trong danh sách tin.'],
  };
  if (!(await ask(messages[action]))) return;
  busy.value = true;
  feedback.value = '';
  try {
    const payload = ['remove', 'feature', 'unfeature'].includes(action)
      ? { id: row.id, revision: row.revision }
      : row;
    await apiRequest('/api/bai-viet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...payload }),
    });
    editor.value?.close();
    draft.value = null;
    feedback.value =
      {
        feature: 'Đã đặt tin nổi bật.',
        unfeature: 'Đã bỏ nổi bật.',
        remove: 'Đã gỡ bài khỏi cổng thông tin.',
      }[action] || 'Đã lưu bài trên cổng thông tin.';
    await load(action === 'publish' ? 1 : page.value);
  } catch (e) {
    feedback.value = e.status
      ? e.message
      : 'Chưa xác nhận được kết quả. Kiểm tra danh sách trước khi gửi lại.';
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="articles">
    <UiDialog
      v-if="draft"
      ref="editor"
      class="article-editor entry-modal"
      aria-labelledby="article-editor-title"
      @cancel.prevent="cancel"
    >
      <template #close
        ><UiButton
          class="dialog-close"
          type="button"
          data-tone="neutral"
          aria-label="Đóng trình soạn bài"
          title="Đóng trình soạn bài"
          :disabled="busy || processing"
          @click="cancel"
          ><X :size="18" aria-hidden="true" /></UiButton
      ></template>
      <h2 id="article-editor-title">{{ draft.id ? 'Sửa bài viết' : 'Soạn bài viết' }}</h2>
      <form class="stack-form" @submit.prevent="submit(draft, draft.id ? 'edit' : 'publish')">
        <label
          >Chuyên mục<select v-model="draft.category" required>
            <option v-for="name in categories" :key="name">{{ name }}</option>
          </select></label
        >
        <label
          >Tiêu đề<UiInput
            name="articleTitle"
            required
            maxlength="200"
            :value="draft.title"
            @input="draft.title = $event.target.value"
        /></label>
        <label
          >Nội dung<textarea
            name="articleText"
            required
            maxlength="20000"
            rows="8"
            v-model="draft.body"
          ></textarea>
        </label>
        <label
          >{{ draft.id ? 'Thay ảnh bài viết' : 'Ảnh bài viết' }} · JPG, PNG, WebP tối đa 12 MB
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            :required="!draft.id && !draft.photo"
            :disabled="busy || processing"
            :aria-invalid="!!photoError"
            aria-describedby="article-photo-status"
            @change="selectPhoto"
        /></label>
        <small id="article-photo-status" role="status">{{
          processing ? 'Đang xử lý ảnh…' : photoError
        }}</small>
        <label
          >Chú thích ảnh (nếu có)<UiInput
            maxlength="300"
            :value="draft.caption"
            @input="draft.caption = $event.target.value"
        /></label>
        <article v-if="preview" class="story">
          <small>{{ draft.category }}</small>
          <h3>{{ draft.title || 'Xem trước bài viết' }}</h3>
          <img
            v-if="draft.photo || draft.id"
            :src="photoUrl(draft)"
            :alt="draft.caption?.split('Ảnh:')[0] || draft.title"
          />
          <small><PhotoCredit :caption="draft.caption" /></small>
          <p>{{ draft.body }}</p>
        </article>
        <div class="article-actions">
          <UiButton type="button" data-tone="navigate" @click="preview = !preview"
            ><Eye aria-hidden="true" :size="18" />{{
              preview ? 'Ẩn bản xem trước' : 'Xem trước'
            }}</UiButton
          >
          <UiButton type="submit" data-tone="primary" :busy="busy" :disabled="processing || !!photoError"
            ><Upload aria-hidden="true" :size="18" />{{
              draft.id ? 'Lưu thay đổi' : 'Đăng bài'
            }}</UiButton
          >
          <UiButton type="button" data-tone="neutral" :disabled="busy || processing" @click="cancel"
            >Hủy</UiButton
          >
        </div>
        <p v-if="feedback" role="alert">{{ feedback }}</p>
      </form>
    </UiDialog>
    <p v-if="feedback && !draft" role="status">{{ feedback }}</p>
    <section>
      <header class="article-actions">
        <h2>Bài đã đăng</h2>
        <UiButton v-if="!draft" type="button" data-tone="primary" :disabled="busy" @click="start()"
          ><Plus aria-hidden="true" :size="18" />Thêm bài viết</UiButton
        >
        <UiButton type="button" data-tone="secondary" :busy="loading" @click="load()">Làm mới</UiButton>
      </header>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else-if="!rows.length" role="status">
        {{ loading ? 'Đang tải tin bài…' : 'Chưa có bài viết.' }}
      </p>
      <div class="published">
        <article class="story" v-for="row in rows" :key="row.id">
          <strong v-if="row.featured" class="data-value"
            ><Star :size="18" aria-hidden="true" /> Đang nổi bật</strong
          >
          <small>{{ row.category }}</small>
          <h3>{{ row.title }}</h3>
          <small>{{
            new Date(row.published_at).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
          }}</small>
          <figure>
            <img :src="photoUrl(row)" loading="lazy" :alt="row.caption?.split('Ảnh:')[0] || row.title" />
            <figcaption v-if="row.caption"><PhotoCredit :caption="row.caption" /></figcaption>
          </figure>
          <details>
            <summary>Đọc toàn bài</summary>
            <p>{{ row.body }}</p>
          </details>
          <div v-if="!draft" class="article-actions">
            <UiButton
              type="button"
              :data-tone="row.featured ? 'secondary' : 'primary'"
              :disabled="busy"
              @click="submit(row, row.featured ? 'unfeature' : 'feature')"
              ><Star :size="18" aria-hidden="true" />{{
                row.featured ? 'Bỏ nổi bật' : 'Đặt làm tin nổi bật'
              }}</UiButton
            >
            <UiButton type="button" data-tone="edit" :disabled="busy" @click="start(row)"
              ><PencilLine aria-hidden="true" :size="18" />Sửa bài</UiButton
            >
            <UiButton type="button" data-tone="danger" :disabled="busy" @click="submit(row, 'remove')"
              ><Trash2 aria-hidden="true" :size="18" />Gỡ bài</UiButton
            >
          </div>
        </article>
      </div>
      <PageNumbers label="Tin bài của phường" :page="page" :pages="pages" @move="load" />
    </section>
  </div>
</template>
<style scoped>
.article-editor {
  width: min(720px, calc(100vw - 24px));
  max-height: 90dvh;
  overflow: auto;
  margin: auto;
}
.article-editor h2 {
  padding-right: 48px;
}
.article-editor .dialog-close {
  position: absolute;
  top: 10px;
  right: 10px;
  min-height: 44px;
  width: 44px;
}
.article-editor .stack-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
.article-editor label {
  display: grid;
  min-width: 0;
  gap: 6px;
}
.article-editor textarea {
  resize: vertical;
  font-size: 16px;
}

.articles {
  display: grid;
  gap: 16px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.articles section {
  margin: 0;
  padding: 20px;
  border-radius: 12px;
  background: white;
  border: 1px solid var(--line);
  min-width: 0;
}
.article-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.article-actions h2 {
  margin: 0 auto 0 0;
}
.published {
  display: grid;
  gap: 20px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
  margin-block: 16px;
}
.story {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 8px;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
}
.story h3 {
  font-size: 20px;
  line-height: 1.4;
  margin: 0 0 4px;
}
.story figure {
  margin: 0;
}
.story img {
  width: 100%;
  aspect-ratio: 16/9;
  display: block;
  object-fit: cover;
  border-radius: 8px;
  background: #f1f5f9;
}
.story p {
  white-space: pre-wrap;
  line-height: 1.6;
}
.story summary {
  padding-block: 12px;
  min-height: 44px;
  font-weight: 600;
  color: #0968ad;
  cursor: pointer;
}
.story figcaption,
.story small {
  color: var(--muted);
  font-size: 14px;
}
.articles input,
.articles textarea {
  max-width: 100%;
  min-width: 0;
}
.story .article-actions :deep(button) {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
}
.story .article-actions {
  margin-top: auto;
}
.story h3 {
  margin: 0;
  font-size: 18px;
}
.story small:first-of-type {
  color: var(--data-color);
  font-weight: 600;
}
.story .data-value {
  display: flex;
  align-items: center;
  gap: 6px;
}
@media (max-width: 768px) {
  .published .story {
    padding: 12px;
  }
  .articles section {
    padding: 16px;
  }
  .published {
    grid-template-columns: 1fr;
  }
}
</style>
