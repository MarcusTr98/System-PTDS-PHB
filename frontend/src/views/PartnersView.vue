<script setup>
import PartnerMap from '../components/PartnerMap.vue';
import { pointOf, distanceKm, coordinationSummary } from '../services/coordination.js';
import { normalizeText } from '../services/portal.js';
import { ref, shallowRef, computed, onUnmounted, watch, nextTick } from 'vue';
import {
  Phone,
  Plus,
  PencilLine,
  Trash2,
  Route,
  MapPin,
  RefreshCw,
  ClipboardPenLine,
  Check,
  X,
  ExternalLink,
} from 'lucide-vue-next';
import UiButton from '../components/UiButton.vue';
import UiSearchInput from '../components/UiSearchInput.vue';
import UiField from '../components/UiField.vue';
import UiDialog from '../components/UiDialog.vue';
import PagedGrid from '../components/PagedGrid.vue';
import PartnerEditor from '../components/PartnerEditor.vue';
import { getData, postRescue } from '../services/api.js';
import { ask } from '../services/ui.js';
import { focusPoint } from '../services/fieldTools.js';
import { display } from '../composables/useDisplay.js';
import { incident } from '../composables/useIncident.js';
import { categories, states, partnerTicket, recommended, sortPartners } from '../services/partners.js';
const rows = shallowRef([]),
  requests = shallowRef([]),
  manage = ref(false),
  loading = ref(false),
  busy = ref(false),
  error = ref(''),
  message = ref('');
const query = ref(''),
  category = ref(''),
  status = ref(''),
  editor = ref(),
  dialog = ref(),
  action = ref(),
  note = ref(''),
  failure = ref('');
const showMap = ref(false),
  pendingOnly = ref(false);
const summary = computed(() => coordinationSummary(requests.value));
const historyRows = computed(() =>
  pendingOnly.value ? requests.value.filter((r) => !r.result) : requests.value
);
const suggestions = computed(() => recommended(partnerTicket.value?.kind));
const filtered = computed(() => {
  const term = normalizeText(query.value);
  return sortPartners(
    rows.value
      .filter(
        (r) =>
          (!category.value || r.category === category.value) &&
          (!status.value || r.details.state === status.value) &&
          normalizeText([r.name, r.category, r.details.address, r.details.duties].join(' ')).includes(
            term
          )
      )
      .map((r) => {
        const point = pointOf(r.details);
        return {
          ...r,
          point,
          km: r.details.approximate ? null : distanceKm(partnerTicket.value?.point, point),
        };
      }),
    suggestions.value
  );
});
const showMissing = ref(false);
const listed = computed(() =>
  filtered.value.filter(
    ({ details: d }) => (manage.value && showMissing.value) || d.phone || (d.published && d.publicPhone)
  )
);
const mapped = computed(() => filtered.value.filter((r) => r.point));
let generation = 0;
async function load() {
  const token = ++generation;
  loading.value = true;
  error.value = '';
  try {
    const res = await getData('/api/partners');
    if (token !== generation) return;
    rows.value = res.rows;
    manage.value = res.manage;
    requests.value = res.requests.filter((r) => r.incident_id === incident.value?.id);
  } catch (e) {
    if (token === generation) error.value = e.message;
  } finally {
    if (token === generation) loading.value = false;
  }
}
watch(
  () => incident.value?.id,
  (now, old) => {
    if (old || (partnerTicket.value?.incidentId && now && now !== partnerTicket.value.incidentId))
      partnerTicket.value = null;
    pendingOnly.value = false;
    requests.value = [];
    load();
  },
  { immediate: true }
);
onUnmounted(() => {
  partnerTicket.value = null;
});
function saved() {
  message.value = 'Đã cập nhật danh mục.';
  load();
}
async function remove(row) {
  if (
    busy.value ||
    !(await ask(['Xóa đơn vị ', row.name, ' khỏi danh mục? Nhật ký đã ghi vẫn được giữ.']))
  )
    return;
  busy.value = true;
  try {
    await postRescue('/api/partners', { action: 'remove', id: row.id, version: row.version });
    saved();
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
function destination(d) {
  if (d.approximate) return null;
  return d.latitude != null ? [d.latitude, d.longitude].join(',') : d.address;
}
function directions(d) {
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destination(d));
}
async function locate(row) {
  location.hash = 'page/map';
  await nextTick();
  requestAnimationFrame(() => focusPoint([row.details.latitude, row.details.longitude], row.name));
}
function prepare(row, finish = false) {
  action.value = {
    name: finish ? row.unit_name : row.name,
    event: incident.value.name,
    phone: finish ? '' : row.details.phone || (row.details.published && row.details.publicPhone),
    payload: {
      incidentId: incident.value.id,
      ...(finish
        ? { action: 'finish', id: row.id }
        : {
            action: 'request',
            id: crypto.randomUUID(),
            partnerId: row.id,
            ticketId: partnerTicket.value?.id || null,
          }),
    },
  };
  failure.value = note.value = '';
  dialog.value.showModal();
}
async function record() {
  if (busy.value) return;
  const b = action.value.payload;
  busy.value = true;
  try {
    await postRescue('/api/partners', {
      ...b,
      [b.action === 'finish' ? 'result' : 'request']: note.value.trim(),
    });
    dialog.value.close();
    message.value =
      b.action === 'finish'
        ? 'Đã lưu kết quả.'
        : 'Đã ghi nhận vào nhật ký. Cần liên hệ trực tiếp với đơn vị.';
    await load();
  } catch (e) {
    failure.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div data-view="partners" class="partners">
    <div class="page-heading">
      <h1>Cơ quan, đơn vị và cơ sở</h1>
      <p class="muted">Tra cứu cơ sở và ghi nhận hoạt động theo sự kiện. Trụ sở có thể khác nơi trực.</p>
    </div>
    <section>
      <h2>Tra cứu đơn vị</h2>
      <div class="filters">
        <UiSearchInput
          v-model="query"
          aria-label="Tìm đơn vị"
          placeholder="Tìm tên, địa chỉ, nhiệm vụ"
        />
        <select aria-label="Lọc nhóm đơn vị" v-model="category">
          <option value="">Tất cả nhóm</option>
          <option v-for="c in categories" :key="c">{{ c }}</option>
        </select>
        <select aria-label="Lọc trạng thái" v-model="status">
          <option value="">Tất cả trạng thái</option>
          <option v-for="s in states.slice(1)" :key="s">{{ s }}</option>
        </select>
        <UiButton type="button" data-tone="secondary" :busy="loading" @click="load"
          ><RefreshCw />Làm mới</UiButton
        >
      </div>
      <div v-if="partnerTicket" class="actions">
        Ghi nhận cho tin
        <strong class="data-value">{{ partnerTicket.id.slice(0, 8) }} {{ partnerTicket.kind }}</strong>
        <UiButton type="button" data-tone="neutral" @click="partnerTicket = null"
          ><X />Bỏ liên kết tin</UiButton
        >
      </div>
      <p v-if="suggestions.length">Gợi ý theo loại sự cố · {{ suggestions.join(' · ') }}</p>
      <p v-if="partnerTicket?.point">
        {{ partnerTicket.label }} · Khoảng cách đường thẳng đến trụ sở, ưu tiên điểm gần trong cùng nhóm.
        Cần xác nhận khả năng hỗ trợ.
      </p>
      <p v-else-if="partnerTicket">Tin chưa có tọa độ để tính khoảng cách.</p>
      <p v-if="error" role="alert">{{ error }}</p>
      <p v-else-if="message" role="status">{{ message }}</p>
    </section>
    <section>
      <div class="actions">
        <h2>Danh mục · {{ listed.length }} cơ sở</h2>
        <label v-if="manage"
          ><input type="checkbox" v-model="showMissing" />Hiện cả cơ sở thiếu số để bổ sung</label
        >
        <UiButton v-if="manage" type="button" data-tone="primary" @click="editor.open()"
          ><Plus />Thêm đơn vị</UiButton
        >
        <UiButton type="button" data-tone="navigate" :aria-expanded="showMap" @click="showMap = !showMap"
          ><MapPin aria-hidden="true" />{{ showMap ? 'Ẩn' : 'Xem' }} bản đồ lực lượng ({{
            mapped.length
          }}/{{ filtered.length }})</UiButton
        >
      </div>
      <template v-if="showMap">
        <p v-if="!mapped.length">Chưa có đơn vị có tọa độ trong bộ lọc.</p>
        <template v-else>
          <p>Chọn ghim để xem tên và trạng thái. Cần xác minh thực địa.</p>
          <PartnerMap :units="mapped" :ticket="partnerTicket" />
        </template>
      </template>
      <p v-if="loading" role="status">Đang tải danh mục…</p>
      <p v-else-if="!listed.length && !error">
        Không có đơn vị phù hợp. Có thể thêm hồ sơ hoặc đổi bộ lọc.
      </p>
      <PagedGrid :items="listed" :size="6" label="Cơ quan, đơn vị và cơ sở" v-slot="{ rows: page }">
        <article v-for="r in page" :key="r.id">
          <div class="unit-head">
            <strong>{{ r.category }}</strong><small>{{
              r.details.published ? 'Công khai' : 'Nội bộ'
            }}</small>
          </div>
          <small v-if="r.details.state && r.details.state !== states[0]"
            >Huy động · {{ r.details.state }}</small
          >
          <h3>{{ r.name }}</h3>
          <p>{{ r.details.address || 'Chưa có địa chỉ' }}</p>
          <p v-if="r.details.approximate">
            Ghim tham khảo gần trạm. Cần xác nhận vị trí trước khi di chuyển.
          </p>
          <p v-if="r.km != null">
            Cách điểm báo khoảng
            <strong class="data-value"
              >{{ r.km.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) }} km</strong
            >
          </p>
          <p v-if="r.details.duties">{{ r.details.duties }}</p>
          <p v-if="r.details.contact">
            Đầu mối · <strong class="data-value">{{ r.details.contact }}</strong>
          </p>
          <p v-if="r.details.personnel != null">
            Quân số · <strong class="data-value">{{ r.details.personnel }} người</strong>
          </p>
          <p v-if="r.details.vehicles">Phương tiện · {{ r.details.vehicles }}</p>
          <p v-if="r.details.equipment">Thiết bị · {{ r.details.equipment }}</p>
          <div class="actions">
            <a v-if="r.details.source" :href="r.details.source" target="_blank" rel="noopener noreferrer"
              ><ExternalLink />Xem nguồn</a
            >
            <small v-if="r.details.verified"
              >Xác minh ngày {{ r.details.verified.split('-').reverse().join('/') }}</small
            >
          </div>
          <div class="actions tools">
            <a v-if="r.details.phone" :href="'tel:' + r.details.phone" data-tone="navigate"
              ><Phone />Gọi {{ r.details.phone }}</a
            >
            <a
              v-if="
                r.details.published && r.details.publicPhone && r.details.publicPhone !== r.details.phone
              "
              :href="'tel:' + r.details.publicPhone"
              data-tone="navigate"
            >
              <Phone aria-hidden="true" />Gọi số công khai {{ r.details.publicPhone }}
            </a>
            <UiButton
              v-if="r.details.latitude != null && !r.details.approximate"
              type="button"
              data-tone="navigate"
              @click="locate(r)"
              ><MapPin />Xem bản đồ</UiButton
            >
            <a
              v-if="destination(r.details)"
              :href="directions(r.details)"
              target="_blank"
              rel="noopener noreferrer"
              data-tone="navigate"
              ><Route />Chỉ đường</a
            >
            <UiButton
              v-if="display.command && incident"
              type="button"
              data-tone="primary"
              :disabled="r.details.state === 'Tạm ngừng'"
              @click="prepare(r)"
              ><ClipboardPenLine />Ghi nhận</UiButton
            >
          </div>
          <div v-if="manage" class="actions">
            <UiButton type="button" data-tone="edit" @click="editor.open(r)"
              ><PencilLine />Sửa đơn vị</UiButton
            >
            <UiButton type="button" data-tone="danger" :disabled="busy" @click="remove(r)"
              ><Trash2 />Xóa</UiButton
            >
          </div>
        </article></PagedGrid
      >
    </section>
    <section v-if="display.command">
      <h2>Nhật ký hoạt động</h2>
      <p v-if="!incident">Chưa mở sự kiện điều hành.</p>
      <template v-else
        ><p>
          Sự kiện · <strong class="data-value">{{ incident.name }}</strong>
        </p>
        <p v-if="!requests.length && !loading && !error">Chưa có ghi nhận.</p>
        <template v-if="requests.length">
          <p>
            <strong class="data-value">{{ summary.units }}</strong> đơn vị · {{ summary.total }} lượt ghi
            nhận · {{ summary.completed }} đã ghi kết quả · {{ summary.pending }} chờ kết quả
          </p>
          <label class="pending-filter"
            ><input type="checkbox" v-model="pendingOnly" />Chỉ xem lượt ghi nhận chờ kết quả</label
          >
          <p v-if="!historyRows.length">Đã ghi đủ kết quả.</p>
        </template>
        <PagedGrid :items="historyRows" :size="6" label="Nhật ký hoạt động" v-slot="{ rows: page }">
          <article v-for="r in page" :key="r.id">
            <h3>{{ r.unit_name }}</h3>
            <small
              >{{ new Date(r.created_at).toLocaleString('vi-VN') }}
              {{ r.ticket_id ? ' · Tin ' + r.ticket_id.slice(0, 8) : '' }}</small
            >
            <p>{{ r.request }}</p>
            <p v-if="r.result">Kết quả · {{ r.result }}</p>
            <UiButton v-else type="button" data-tone="primary" @click="prepare(r, true)"
              ><Check />Ghi kết quả</UiButton
            >
          </article></PagedGrid
        ></template
      >
    </section>
    <PartnerEditor v-if="manage" ref="editor" @saved="saved" />
    <UiDialog
      ref="dialog"
      class="partner-dialog"
      aria-labelledby="coordinate-heading"
      @cancel="busy && $event.preventDefault()"
    >
      <template #close
        ><UiButton
          type="button"
          class="dialog-close"
          title="Đóng"
          aria-label="Đóng"
          data-tone="neutral"
          :disabled="busy"
          @click="dialog.close()"
          ><X /></UiButton
      ></template>
      <form v-if="action" @submit.prevent="record" class="stack-form">
        <h2 id="coordinate-heading">
          {{ action.payload.action === 'finish' ? 'Ghi kết quả' : 'Ghi nhận' }}
        </h2>
        <p>
          <strong class="data-value">{{ action.name }}</strong> · {{ action.event }}
        </p>
        <p v-if="action.payload.ticketId">
          Mã tin <strong class="data-value">{{ action.payload.ticketId.slice(0, 8) }}</strong>
        </p>
        <a v-if="action.phone" data-tone="navigate" :href="'tel:' + action.phone"
          ><Phone aria-hidden="true" />Gọi {{ action.phone }}</a
        >
        <p>Chỉ ghi nhật ký nội bộ. Trực ban cần liên hệ đơn vị qua kênh đã xác nhận.</p>
        <UiField
          id="coordination-text"
          v-model="note"
          required
          multiline
          :limit="500"
          :label="action.payload.action === 'finish' ? 'Kết quả thực hiện' : 'Nội dung ghi nhận'"
        />
        <p v-if="failure" role="alert">{{ failure }}</p>
        <div class="actions">
          <UiButton type="submit" data-tone="primary" :busy="busy"><Check />Lưu nhật ký</UiButton>
          <UiButton type="button" data-tone="neutral" :disabled="busy" @click="dialog.close()"
            >Hủy</UiButton
          >
        </div>
      </form></UiDialog
    >
  </div>
</template>
<style>
.partners .pending-filter {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  cursor: pointer;
}
.partners .unit-head {
  display: flex;
  align-items: center;
  gap: 8px;
  justify-content: space-between;
}
.partners .unit-head strong {
  font-size: 14px;
  letter-spacing: normal;
  color: var(--teal);
  background: #eff8f8;
  padding: 4px 8px;
  border-radius: 8px;
}
.partners article .actions:last-child:not(.tools) {
  border-top: 1px solid var(--line);
  padding-top: 12px;
  margin-top: 4px;
}

.partners section {
  padding: 16px;
  margin-bottom: 16px;
}
.partners .filters,
.partners .grid-items {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr));
}
.partners .filters {
  grid-template-columns: 2fr 1fr 1fr auto;
  gap: 12px;
}
.partners .actions {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.partners article {
  min-width: 0;
  padding: 16px;
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow-wrap: anywhere;
}
.partners article :is(p, h3) {
  margin: 0;
}
.partners article strong.data-value {
  font-size: inherit;
  display: inline;
  letter-spacing: normal;
}
.partners :is(h2, h3) {
  font-size: 18px;
}
.partners .tools {
  margin-top: auto;
}
.partners .paged-grid {
  margin-top: 16px;
}
.partners
  :is(a, button:not(.dialog-close, .leaflet-control-zoom-in, .leaflet-control-zoom-out)):not(
    .leaflet-container *
  ) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 44px;
  max-width: 100%;
  margin: 0;
}
.partners a[data-tone] {
  padding: 8px 12px;
  text-decoration: none;
  font-size: 14px;
}
.partners svg.lucide {
  width: 18px;
  height: 18px;
  flex: none;
}
.partners :is(input, select, textarea) {
  min-width: 0;
  max-width: 100%;
  font-size: 16px;
}
.partners select {
  min-height: 44px;
}
dialog.partner-dialog {
  width: min(720px, 94vw);
  max-height: 90dvh;
  overflow: auto;
  padding: 20px;
  margin: auto;
  color: var(--ink);
  box-sizing: border-box;
}
.partner-dialog h2 {
  padding-right: 44px;
  margin: 0 0 16px;
}
@media (max-width: 768px) {
  .partners .filters {
    grid-template-columns: minmax(0, 1fr);
  }
  .partners section,
  .partners article,
  dialog.partner-dialog {
    padding: 12px;
  }
}
</style>
