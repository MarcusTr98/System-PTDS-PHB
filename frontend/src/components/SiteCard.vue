<script setup>
import { ask } from '../services/ui.js';
import RecordActions from '../components/RecordActions.vue';
import { computed, onMounted, ref, watch } from 'vue';
import { postRescue } from '../services/api.js';
import { loadSites } from '../composables/useSites.js';
import UiButton from './UiButton.vue';
const visitDialog = ref(null);
const props = defineProps({ site: { type: Object, required: true } });
const command = document.body.dataset.group === 'command';
const details = ref(null),
  directions = ref(null),
  mapPane = ref(null);
onMounted(() => {
  window.dispatchEvent(
    new CustomEvent('siteinfo', { detail: { item: details.value, site: props.site } })
  );
  const actions = details.value.querySelector('.map-tool-actions');
  if (actions) directions.value.append(actions);
  const frame = details.value.querySelector('iframe.school-map');
  if (frame) mapPane.value.append(frame);
});
watch(
  () => props.site.needs,
  (needs) => details.value.dispatchEvent(new CustomEvent('needsupdated', { detail: needs }))
);
const base = computed(() => '/api/dieu-hanh/diem/' + props.site.code);
const qrBusy = ref(false),
  visitBusy = ref(false),
  needBusy = ref(false),
  message = ref('');
async function qr(action, label) {
  if (!(await ask([label + ' cho ', props.site.name, '? Mã cũ sẽ ngừng hoạt động.']))) return;
  qrBusy.value = true;
  try {
    const response = await fetch(base.value + '/qr', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, revision: props.site.qr_revision }),
    });
    if (!response.ok) throw Error((await response.json()).message);
    await loadSites();
  } catch (error) {
    await ask(error.message, true);
  } finally {
    qrBusy.value = false;
  }
}
const count = ref(null),
  direction = ref('den');
const room = computed(() => Math.max(0, (props.site.capacity ?? 0) - props.site.occupied));
const full = computed(() => direction.value === 'den' && !room.value);
let pending = null;
async function visit() {
  if (!count.value.reportValidity() || visitBusy.value || full.value) return;
  const value = Number(count.value.value);
  if (pending?.count !== value || pending.direction !== direction.value)
    pending = { count: value, direction: direction.value, requestId: crypto.randomUUID() };
  visitBusy.value = true;
  try {
    await postRescue(base.value + '/luot', pending);
    pending = null;
    await loadSites();
  } catch (error) {
    message.value = error.message;
  } finally {
    visitBusy.value = false;
  }
}
const category = ref('nuoc'),
  quantity = ref(null),
  unit = ref(null);
async function addNeed() {
  if (!quantity.value.reportValidity() || !unit.value.reportValidity() || needBusy.value) return;
  needBusy.value = true;
  try {
    await postRescue(base.value + '/nhu-cau', {
      category: category.value,
      quantity: Number(quantity.value.value),
      unit: unit.value.value,
    });
    await loadSites();
  } catch (error) {
    message.value = error.message;
  } finally {
    needBusy.value = false;
  }
}
</script>
<template>
  <article :id="'site-' + site.code" class="rescue-card">
    <strong>{{ site.name }} · {{ site.occupied }} người</strong>
    <div
      class="visit-summary tabular-nums"
      :class="{ 'near-limit': site.capacity && site.occupied >= site.capacity * 0.9 }"
    >
      <b>{{
        site.capacity
          ? room
            ? (site.occupied >= site.capacity * 0.9 ? 'Sắp đầy · Còn ' : 'Còn ') +
              room +
              ' / ' +
              site.capacity +
              ' chỗ'
            : 'Đã đầy'
          : 'Cần xác nhận số chỗ'
      }}</b>
      <progress
        v-if="site.capacity"
        :max="site.capacity"
        :value="site.occupied"
        aria-label="Số người đang trú trên sức chứa"
      ></progress>
      <small
        >Tự khai QR · {{ site.qr_count }} người (không cộng vào số đang trú) | Đã xác nhận ·
        {{ site.occupied }} người</small
      >
    </div>
    <div class="site-layout">
      <div class="site-information">
        <div class="site-actions">
          <RecordActions v-if="command" :record="site" />
          <div ref="directions"></div>
        </div>
        <div ref="details"></div>
        <template v-if="command">
          <small>{{ site.qr_enabled ? 'QR đang hoạt động' : 'QR đã thu hồi' }}</small>
          <div class="qr-actions">
            <UiButton
              v-for="[action, label] in [
                ['rotate', 'Cấp QR mới'],
                ['revoke', 'Thu hồi QR'],
              ]"
              :key="action"
              :data-tone="action === 'revoke' ? 'danger' : 'secondary'"
              :disabled="qrBusy"
              @click="qr(action, label)"
              >{{ label }}</UiButton
            >
            <a
              data-tone="navigate"
              :href="base + '/qr'"
              target="_blank"
              rel="noopener"
              :hidden="!site.qr_enabled"
              >Mở QR ↗</a
            >
            <UiButton data-tone="primary" type="button" @click="visitDialog.showModal()"
              >Ghi lượt đến, đi và nhu cầu</UiButton
            >
          </div>
        </template>
      </div>
      <div class="site-map-pane" ref="mapPane"></div>
    </div>
    <template v-if="command"
      ><dialog
        ref="visitDialog"
        class="entry-modal"
        :aria-label="'Ghi lượt đến, đi và nhu cầu · ' + site.name"
      >
        <header>
          <h2>{{ site.name }} · {{ site.occupied }} người</h2>
          <button data-tone="neutral" type="button" class="secondary" @click="visitDialog.close()">
            Đóng
          </button>
        </header>
        <p>
          {{
            full
              ? site.capacity
                ? 'Điểm đã đầy. Chỉ ghi lượt đi.'
                : 'Cần xác nhận sức chứa trước khi ghi lượt đến.'
              : 'Xác nhận mỗi người một lần, kể cả người đã tự khai QR.'
          }}
        </p>
        <div class="site-entry">
          <label
            >Số người<input
              ref="count"
              type="number"
              min="1"
              :max="direction === 'den' ? Math.min(1000, room) : 1000"
              value="1"
              required
              aria-label="Số người"
              title="Số người *"
              inputmode="numeric"
              :disabled="visitBusy"
          /></label>
          <select v-model="direction" aria-label="Hướng di chuyển" :disabled="visitBusy">
            <option value="den">Đến</option>
            <option value="di">Đi</option>
          </select>
          <UiButton
            data-tone="primary"
            data-action="save"
            :disabled="full"
            :busy="visitBusy"
            @click="visit"
            >{{ direction === 'den' ? 'Ghi lượt đến' : 'Ghi lượt đi' }}</UiButton
          >
        </div>
        <div class="site-entry">
          <select v-model="category" aria-label="Loại nhu cầu">
            <option
              v-for="(label, key) in {
                nuoc: 'Nước',
                thuc_an: 'Thức ăn',
                y_te: 'Y tế',
                dien: 'Điện',
                khac: 'Khác',
              }"
              :key="key"
              :value="key"
            >
              {{ label }}
            </option>
          </select>
          <label
            >Số lượng nhu cầu<input
              ref="quantity"
              type="number"
              min="1"
              value="1"
              aria-label="Số lượng nhu cầu"
              required
          /></label>
          <label
            >Đơn vị<input ref="unit" maxlength="30" required placeholder="Đơn vị * (lít, kg…)"
          /></label>
          <UiButton data-tone="primary" data-action="save" :busy="needBusy" @click="addNeed"
            >Ghi nhu cầu</UiButton
          >
        </div>
        <p role="status">{{ message }}</p>
      </dialog></template
    >
  </article>
</template>
