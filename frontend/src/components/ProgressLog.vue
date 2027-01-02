<script setup>
import { ref, reactive } from 'vue';
import { Send, ClipboardList } from 'lucide-vue-next';
import UiField from './UiField.vue';
import UiButton from './UiButton.vue';
import UiNumberStepper from './UiNumberStepper.vue';
import UiDropdown from './UiDropdown.vue';
import { getData, postRescue } from '../services/api.js';
import { refreshOrders } from '../composables/useWorkspace.js';
const props = defineProps({ order: Object, row: Object, editable: Boolean });
const last = props.row.progress?.at(-1);
const sites = ref([]),
  plan = reactive({
    siteId: last?.evacuation?.siteId || '',
    planned: last?.evacuation?.planned || 0,
    moved: last?.evacuation?.moved || 0,
  });
async function loadSites(event) {
  if (!props.editable || !event.target.open || sites.value.length) return;
  try {
    sites.value = (await getData('/api/tong-quan')).sites;
  } catch {
    message.value = 'Không tải được điểm sơ tán. Đóng và mở lại để thử lại.';
  }
}
const draft = reactive({
  used: last?.used || '',
  unit: last?.unit || '',
  personnel: last?.personnel || 0,
  vehicles: last?.vehicles || 0,
  equipment: last?.equipment || '',
  note: '',
});
const busy = ref(false),
  message = ref('');
const key = props.order.id + '-' + props.row.areaId;
async function save() {
  if (busy.value) return;
  busy.value = true;
  try {
    await postRescue('/api/dieu-hanh/lenh/' + props.order.id, {
      action: 'tien_do',
      incidentId: props.order.incidentId,
      areaId: props.row.areaId,
      ...draft,
      evacuation: plan.siteId ? { ...plan } : undefined,
    });
    draft.note = '';
    message.value = 'Đã ghi tiến độ. Nhiệm vụ vẫn đang thực hiện.';
    await refreshOrders();
  } catch (e) {
    message.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <UiDropdown v-if="editable || row.progress?.length" class="progress-log" @toggle="loadSites">
    <summary>
      <ClipboardList :size="18" aria-hidden="true" />
      {{ editable ? 'Cập nhật tiến độ' : 'Xem tiến độ' }} ({{ row.progress?.length || 0 }})
    </summary>
    <p v-for="item in row.progress" :key="item.at">
      {{ new Date(item.at).toLocaleString('vi-VN') }} · {{ item.note }}<br />
      <strong class="data-value">{{ item.unit }}</strong> · {{ item.personnel }} người ·
      {{ item.vehicles }} phương tiện · {{ item.equipment }}
      <span v-if="item.used"> · Đã dùng {{ item.used }}</span>
      <span v-if="item.evacuation"
        ><br /><strong class="data-value">{{ item.evacuation.name }}</strong> · Sơ tán
        {{ item.evacuation.moved }}/{{ item.evacuation.planned }} · Còn
        {{ Math.max(0, item.evacuation.planned - item.evacuation.moved) }}</span
      >
    </p>
    <form v-if="editable" class="stack-form" @submit.prevent="save">
      <UiField
        :id="'note-' + key"
        label="Diễn biến hiện trường"
        v-model="draft.note"
        required
        multiline
        :limit="600"
      />
      <UiField :id="'unit-' + key" label="Đơn vị tham gia" v-model="draft.unit" :limit="100" />
      <p>Nhập tổng lực lượng đang huy động cho nhiệm vụ tại thời điểm này.</p>
      <UiNumberStepper
        :id="'personnel-' + key"
        label="Quân số"
        v-model="draft.personnel"
        :min="0"
        :max="100000"
      />
      <UiNumberStepper
        :id="'vehicles-' + key"
        label="Số phương tiện"
        v-model="draft.vehicles"
        :min="0"
        :max="10000"
      />
      <UiField
        :id="'tools-' + key"
        label="Loại phương tiện và trang thiết bị"
        v-model="draft.equipment"
        :limit="200"
      />
      <UiField
        :id="'used-' + key"
        label="Vật tư và phương tiện đã dùng lũy kế"
        v-model="draft.used"
        :limit="300"
        placeholder="Ví dụ 2 xe, 10 áo phao"
      />
      <label
        >Điểm tiếp nhận sơ tán<select v-model="plan.siteId">
          <option value="">Không khai báo sơ tán</option>
          <option v-for="s in sites" :key="s.id" :value="s.id">{{ s.name }}</option>
        </select></label
      >
      <template v-if="plan.siteId">
        <UiNumberStepper
          :id="'plan-' + key"
          label="Số người cần sơ tán"
          v-model="plan.planned"
          :min="0"
          :max="1000000"
        />
        <UiNumberStepper
          :id="'moved-' + key"
          label="Đã di chuyển lũy kế"
          v-model="plan.moved"
          :min="0"
          :max="1000000"
        />
        <p>
          Còn <strong class="data-value">{{ Math.max(0, plan.planned - plan.moved) }}</strong> người theo
          kế hoạch. Đối chiếu lượt đến tại điểm riêng.
        </p>
      </template>
      <UiButton type="submit" data-tone="primary" :busy="busy" :disabled="!draft.note.trim()"
        ><Send :size="18" aria-hidden="true" />Gửi tiến độ</UiButton
      >
      <p role="status">{{ message }}</p>
    </form>
  </UiDropdown>
</template>
<style scoped>
.progress-log {
  grid-column: 1/-1;
  min-width: 0;
  width: 100%;
  overflow-wrap: anywhere;
}
.progress-log summary {
  min-height: 44px;
  padding: 8px;
}
</style>
