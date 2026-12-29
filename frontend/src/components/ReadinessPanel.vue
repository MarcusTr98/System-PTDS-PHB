<script setup>
import { ref } from 'vue';
import { ask } from '../services/ui.js';
import { postRescue, getData } from '../services/api.js';

const data = ref(null),
  error = ref(''),
  groups = ref(new Map()),
  names = ref({}),
  busy = ref(false);
let version = 0;
async function refresh() {
  const key = ++version;
  error.value = 'Đang kiểm tra…';
  data.value = null;
  try {
    const result = await getData('/api/admin/readiness');
    if (key !== version) return;
    data.value = result;
    error.value = '';
    groups.value = new Map();
    for (const { issue, code } of result.rows) {
      if (!groups.value.has(issue)) groups.value.set(issue, []);
      groups.value.get(issue).push(code);
    }
  } catch (e) {
    if (key === version) error.value = e.message;
  }
}
async function link(login) {
  const name = names.value[login]?.trim();
  if (
    !name ||
    busy.value ||
    !(await ask(['Tạo hồ sơ ', name, ' cho ', login, '? Người dùng cần đăng nhập lại.']))
  )
    return;
  busy.value = true;
  try {
    const result = await postRescue('/api/admin/command-profile', { login, name });
    if (result.relogin) {
      location.replace('/#page/login');
      location.reload();
      return;
    }
    await refresh();
  } catch (e) {
    await ask(e.message, true);
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <details class="csv-panel" id="readiness" @toggle="$event.target.open && refresh()">
    <summary>Kiểm tra dữ liệu và thiết lập chỉ huy</summary>
    <button data-tone="secondary" class="secondary" @click="refresh">Kiểm tra lại</button>
    <div>
      <p v-if="error">{{ error }}</p>
      <template v-if="data"
        ><p>{{ data.rows.length }} mục cần rà soát. Một hồ sơ có thể xuất hiện ở nhiều nhóm.</p>
        <p v-if="!data.https">Chưa cấu hình địa chỉ HTTPS cho QR và thông báo nền.</p>
        <p v-if="!data.mirror">Chưa cấu hình nơi lưu bản sao thứ hai.</p>
        <details
          v-for="[issue, codes] in groups"
          :key="issue"
          :open="issue === 'Chỉ huy chưa liên kết hồ sơ'"
        >
          <summary>{{ issue }} ({{ codes.length }})</summary>
          <p v-if="issue !== 'Chỉ huy chưa liên kết hồ sơ'">{{ codes.join(' · ') }}</p>
          <template v-else
            ><form v-for="login in codes" :key="login" @submit.prevent="link(login)">
              <label
                >{{ login }} · Họ và tên<input required maxlength="100" v-model="names[login]" /></label
              ><button :disabled="busy">Tạo và liên kết</button>
            </form></template
          >
        </details></template
      >
    </div>
  </details>
</template>
