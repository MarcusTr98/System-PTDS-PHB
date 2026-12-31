<script setup>
import TicketHistory from './TicketHistory.vue';
import { display } from '../composables/useDisplay.js';
import { useMobile } from '../composables/useMobile.js';
const mobile = useMobile();
import ReportContext from './ReportContext.vue';
import PageNumbers from './PageNumbers.vue';
import IncidentContact from './IncidentContact.vue';
import { ref, computed, onUnmounted } from 'vue';
import { useWindowEvent } from '../composables/useWindowEvent.js';
import { getData, postRescue } from '../services/api.js';
import { dutyCount } from '../composables/useDispatch.js';
import { ask } from '../services/ui.js';
const props = defineProps({ incident: Object });
const rows = ref([]),
  loading = ref(false),
  error = ref(''),
  busy = ref(false),
  now = ref(Date.now()),
  phone = computed(() => display.dutyPhone);
const expanded = ref(false);
const short = computed(
  () =>
    mobile.value &&
    !total.value &&
    filter.value === 'active' &&
    !failed.value &&
    !error.value &&
    !loading.value
);
const page = ref(1),
  pages = ref(1),
  total = ref(0),
  filter = ref('active'),
  failed = ref(0),
  notes = ref({});
function move(n) {
  page.value = n;
  rows.value = [];
  void load();
}
const date = (value) => new Date(value).toLocaleString('vi-VN');
let version = 0;
async function load() {
  if (document.body.dataset.group !== 'command' || document.hidden) return;
  const id = ++version;
  loading.value = true;
  try {
    const result = await getData(`/api/truc-ban?filter=${filter.value}&page=${page.value}`);
    if (id !== version) return;
    total.value = result.total;
    if (filter.value === 'active') dutyCount.value = result.total;
    failed.value = result.failed;
    pages.value = Math.max(1, Math.ceil(result.total / result.size));
    if (page.value > pages.value) return move(pages.value);
    rows.value = result.rows;
    now.value = Date.now();
    error.value = '';
  } catch (e) {
    if (id === version) error.value = e.message;
  } finally {
    if (id === version) loading.value = false;
  }
}
async function save(row, target, result) {
  if (busy.value) return;
  if (target && !(await ask(['Chuyển tin vào đợt ', target.name, '?']))) return;
  busy.value = true;
  try {
    await postRescue('/api/truc-ban', { id: row.id, incidentId: target?.id, result });
    delete notes.value[row.id];
    await load();
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
useWindowEvent('incidentchange', async () => {
  if (document.body.dataset.group !== 'command') return;
  void load();
  await refreshPhone();
});
useWindowEvent('commandready', refreshPhone);
async function refreshPhone() {
  try {
    display.dutyPhone = (await getData('/api/cong-dan/trang-thai')).data.duty || '';
  } catch {}
}
useWindowEvent('dutychange', load);
useWindowEvent('focus', load);
const timer = setInterval(load, 30000);
onUnmounted(() => clearInterval(timer));
useWindowEvent('pagechanged', ({ detail }) => {
  if (detail === 'overview') {
    filter.value = 'active';
    move(1);
  }
});
const minutes = (row) => Math.max(0, Math.floor((now.value - Date.parse(row.created_at)) / 60000));
</script>
<template>
  <section class="panel duty-queue" :class="{ 'compact-duty': short && !expanded }">
    <button
      v-if="short"
      data-tone="secondary"
      type="button"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      {{ expanded ? 'Thu gọn' : 'Trực ban · 0 tin · Xem bộ lọc' }}
    </button>
    <div class="duty-summary">
      <h2>Trực ban</h2>
      <span class="duty-count">{{ total }} tin</span>
      <p v-if="!phone">Chưa cấu hình số điện thoại trực ban.</p>
      <p v-else>
        Điện thoại trực ban · <strong class="data-value">{{ phone }}</strong>
      </p>
    </div>
    <div class="tools">
      <label
        >Hiển thị
        <select v-model="filter" @change="move(1)">
          <option value="active">Hàng chờ</option>
          <option value="waiting">Chưa nhận</option>
          <option value="accepted">Đã nhận</option>
          <option value="history">Lịch sử chuyển và hoàn thành</option>
        </select></label
      >
    </div>
    <p v-if="failed" class="late" role="alert">
      {{ failed }} tin chưa có thiết bị xác nhận hiển thị thông báo. Kiểm tra trực tiếp và kiểm tra đăng
      ký nhận tin.
    </p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="!rows.length" role="status">
      {{
        loading
          ? 'Đang tải tin trực ban…'
          : filter === 'active'
            ? 'Không có tin chờ xử lý.'
            : 'Không có tin phù hợp với bộ lọc.'
      }}
    </p>
    <article v-for="row in rows" :key="row.id">
      <strong
        >{{ row.urgent ? 'KHẨN · ' : '' }}{{ row.status === 'an_toan' ? 'An toàn' : 'Cần hỗ trợ' }} ·
        {{ row.people_count }} người</strong
      >
      <p>
        <strong v-if="row.area" class="data-value">{{ row.area }} · </strong
        ><strong v-if="row.landmark" class="data-value">{{ row.landmark }} · </strong>{{ row.details }}
      </p>
      <ReportContext
        v-if="row.status === 'can_ho_tro' && !row.completed_at && !row.transferred_at"
        :row="row"
        :show-wait="false"
      />
      <TicketHistory v-if="true" :id="row.id" />
      <IncidentContact :area="row.area" :lat="row.latitude" :lng="row.longitude" :label="row.landmark" />
      <p v-if="row.push_failed" class="late">Chưa có xác nhận hiển thị thông báo</p>
      <p v-if="row.accepted_at && (!row.transferred_at || row.duty_accepted_by)">
        <strong class="data-value">{{ row.operator }}</strong> đã nhận lúc
        {{ new Date(row.accepted_at).toLocaleString('vi-VN') }}
      </p>
      <p v-else-if="!row.transferred_at" :class="{ late: minutes(row) >= (row.urgent ? 1 : 3) }">
        Đã chờ {{ minutes(row) }} phút
      </p>
      <p v-if="row.transferred_at">
        <strong class="data-value">{{ row.duty_transferred_by || 'Trực ban' }}</strong> chuyển vào
        <strong class="data-value">{{ row.incident }}</strong> ·
        {{ date(row.transferred_at) }}
      </p>
      <p v-else-if="row.completed_at">
        <strong class="data-value">{{ row.duty_completed_by }}</strong> hoàn thành ·
        {{ date(row.completed_at) }} · {{ row.duty_result }}
      </p>
      <template v-else>
        <form v-if="row.accepted_at" @submit.prevent="save(row, null, notes[row.id])">
          <label
            >Kết quả xử lý<textarea v-model="notes[row.id]" maxlength="500" required rows="2"></textarea>
          </label>
          <button data-tone="primary" type="submit" :disabled="busy || !notes[row.id]?.trim()">
            Hoàn thành
          </button>
        </form>
        <button
          data-tone="primary"
          v-if="!row.accepted_at"
          type="button"
          :disabled="busy"
          @click="save(row)"
        >
          Tiếp nhận
        </button>
        <button v-if="props.incident" type="button" :disabled="busy" @click="save(row, props.incident)">
          Chuyển vào {{ props.incident.name }}
        </button>
      </template>
    </article>
    <PageNumbers label="Tin trực ban" :page="page" :pages="pages" @move="move" />
  </section>
</template>
<style scoped>
.tools {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin: 12px 0;
}
select,
textarea {
  width: 100%;
  max-width: 100%;
  font: inherit;
  padding: 8px;
}
.tools label {
  max-width: 100%;
  margin-right: auto;
}
.duty-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  align-items: center;
}
.duty-summary h2,
.duty-summary p {
  margin: 0;
}
.duty-summary p {
  color: var(--muted);
  font-size: 14px;
}
.duty-count {
  padding: 5px 12px;
  border-radius: 20px;
  background: #e5f6f2;
  color: #075e59;
  font-size: 14px;
  font-weight: 600;
}
.duty-summary + article {
  margin-top: 16px;
}
@media (min-width: 1000px) {
  .duty-summary p {
    margin-left: auto;
  }
}
@media (max-width: 600px) {
  .duty-summary p {
    flex-basis: 100%;
  }
}

article {
  border-top: 1px solid #c9dcda;
  padding: 12px 0;
  overflow-wrap: anywhere;
}
button {
  margin: 4px;
}
.late {
  color: #a32116;
  font-weight: 700;
}
</style>
