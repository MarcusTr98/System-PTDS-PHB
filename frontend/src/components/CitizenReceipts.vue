<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { ask } from '../services/ui.js';
import { postRescue } from '../services/api.js';

import '../services/outbox.js';
import { useWindowEvent } from '../composables/useWindowEvent.js';
const rows = ref([]),
  code = ref(''),
  editable = ref(false),
  message = ref(''),
  status = ref(''),
  count = ref(1),
  panel = ref(null);
let version = 0;
async function lookup(key, payload = {}) {
  code.value = key;
  editable.value = false;
  const current = ++version;
  try {
    const { data: r } = await postRescue('/api/tra-cuu', { code: key, ...payload });
    if (current !== version || key !== code.value.trim()) return;
    const state = r.completed_at
      ? 'Đã hoàn thành'
      : r.accepted_at
        ? 'Cán bộ đã tiếp nhận'
        : r.status === 'an_toan'
          ? 'Đã báo an toàn'
          : 'Đang chờ tiếp nhận';
    message.value = [
      r.name,
      state,
      r.people_count + ' người',
      new Date(r.updated_at || r.created_at).toLocaleString('vi-VN'),
      r.active ? '' : 'Sự kiện đã đóng',
    ]
      .filter(Boolean)
      .join(' · ');

    status.value = r.status;
    count.value = r.people_count;
    editable.value = r.active && !r.completed_at && !r.accepted_at;
  } catch (e) {
    if (current === version) message.value = e.message;
  }
}
async function change() {
  if (await ask('Cập nhật tin đã gửi? Khi báo an toàn, tin sẽ rời hàng chờ hỗ trợ.'))
    await lookup(code.value.trim(), { status: status.value, count: Number(count.value) });
}
async function refresh() {
  const items = await citizenBox.list().catch(() => []);
  rows.value = items.sort((a, b) => b.time - a.time);
  if (panel.value && items.some((item) => !item.sent)) panel.value.open = true;
}
async function remove(key) {
  if (await ask('Xóa trên máy? Thao tác này không thu hồi tin đã đến máy chủ.')) {
    try {
      await citizenBox.remove(key);
      await refresh();
    } catch (e) {
      message.value = e.message;
    }
  }
}
async function sync() {
  try {
    if (navigator.onLine) await citizenBox.flush();
    await refresh();
  } catch {
    message.value = 'Không truy cập được bộ nhớ máy.';
  }
}
const receive = (e) => {
  if (e.data === 'outbox') void refresh();
};
useWindowEvent('online', sync);
useWindowEvent('outboxchange', refresh);
let timer;
onMounted(() => {
  navigator.serviceWorker?.addEventListener('message', receive);
  timer = setInterval(() => {
    if (!document.hidden && navigator.onLine) void sync();
  }, 30000);
  void sync();
});
onUnmounted(() => {
  clearInterval(timer);
  navigator.serviceWorker?.removeEventListener('message', receive);
  version++;
});
</script>
<template>
  <details class="csv-panel receipt-panel" ref="panel">
    <summary>Tin báo của tôi · Tra cứu và cập nhật</summary>
    <p>Nhập mã hoặc chọn tin đã lưu để tra cứu. Giữ kín mã của bạn.</p>
    <details>
      <summary>ⓘ Hướng dẫn cập nhật</summary>
      <p>
        Có thể sửa tình trạng và số người trước khi cán bộ tiếp nhận. Trên máy dùng chung, hãy sao chép
        mã rồi xóa mã đã lưu.
      </p>
    </details>
    <div v-if="rows.length">
      <h3>Tin đã gửi và tin chờ gửi trên máy này</h3>
      <small
        >Mã đã gửi lưu trên máy tối đa 24 giờ khi ứng dụng hoạt động. Xóa mã sau khi sao chép nếu dùng
        máy chung.</small
      >
      <article v-for="item in rows" :key="item.code" class="rescue-card">
        <strong>{{ item.sent ? 'Đã gửi' : item.error || 'Chờ gửi · chưa xác nhận' }}</strong>
        <small>{{ new Date(item.time).toLocaleString('vi-VN') }}</small>
        <p>{{ item.code }}</p>
        <p v-if="item.body">
          {{ item.body.status === 'an_toan' ? 'Báo an toàn' : 'Cần hỗ trợ' }} ·
          {{ item.body.peopleCount }} người
        </p>
        <button data-tone="navigate" class="secondary" @click="lookup(item.code)">Tra cứu</button>
        <button data-tone="danger" class="secondary" @click="remove(item.code)">
          {{ item.sent ? 'Xóa mã trên máy' : 'Bỏ tin trên máy' }}
        </button>
      </article>
    </div>
    <button data-tone="secondary" v-if="rows.some((r) => !r.sent)" class="secondary" @click="sync">
      Gửi lại tin đang chờ
    </button>
    <form class="stack-form lookup-row" @submit.prevent="lookup(code.trim())">
      <label
        >Mã tra cứu tin báo<input
          v-model="code"
          name="code"
          placeholder="Dán mã của tin đã gửi"
          maxlength="36"
          required
          autocomplete="off"
          @input="
            editable = false;
            message = '';
            version++;
          " /></label
      ><button data-tone="navigate">Tra cứu</button>
    </form>
    <p role="status">{{ message }}</p>
    <form class="stack-form" :hidden="!editable" @submit.prevent="change">
      <label
        >Tình trạng<select name="status" v-model="status">
          <option value="can_ho_tro">Cần hỗ trợ</option>
          <option value="an_toan">Đã an toàn</option>
        </select></label
      ><label
        >Số người<input type="number" min="1" max="1000" required name="count" v-model="count" /></label
      ><button data-tone="secondary">Cập nhật tin</button>
    </form>
  </details>
</template>
