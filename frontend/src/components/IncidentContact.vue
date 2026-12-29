<script setup>
import { ref, computed } from 'vue';
import { Phone, MapPin } from 'lucide-vue-next';
import { getData } from '../services/api.js';
import { focusPoint } from '../services/fieldTools.js';
const props = defineProps({ area: String, label: String, lat: [String, Number], lng: [String, Number] });
const people = ref([]),
  opened = ref(false),
  status = ref(''),
  areaName = ref('');
const contacts = computed(() => people.value.filter((p) => p.area === areaName.value));
async function toggle() {
  opened.value = !opened.value;
  if (!opened.value) return;
  status.value = 'Đang tải danh bạ…';
  try {
    const { data } = await getData('/api/danh-sach-can-bo');
    people.value = data.filter((p) => p.active && p.phone && p.area);
    areaName.value = props.area || '';
    status.value = '';
  } catch {
    status.value = 'Chưa tải được danh bạ.';
  }
}
</script>
<template>
  <div class="contact-tools">
    <button
      data-tone="navigate"
      v-if="lat != null && lng != null"
      type="button"
      class="secondary"
      @click="focusPoint([Number(lat), Number(lng)], label || area || 'Điểm cầu cứu')"
    >
      <MapPin :size="17" /> Xem vị trí
    </button>
    <button data-tone="navigate" class="secondary" type="button" :aria-expanded="opened" @click="toggle">
      <Phone :size="17" /> Liên hệ địa bàn
    </button>
    <div v-if="opened" class="contact-list">
      <span v-if="status" role="status">{{ status }}</span>
      <template v-else>
        <label
          >Tổ dân phố<select v-model="areaName">
            <option value="">Chọn tổ</option>
            <option v-for="a in [...new Set(people.map((p) => p.area))].sort()" :key="a">{{ a }}</option>
          </select></label
        >
        <p v-if="!people.length">Chưa có cán bộ địa bàn kèm số liên hệ.</p>
        <p v-else-if="areaName && !contacts.length">Chưa có số liên hệ của tổ này.</p>
        <p v-for="p in contacts" :key="p.id">
          {{ p.role_name }} · <strong class="data-value">{{ p.name }}</strong> ·
          <a v-if="/^\+?\d{9,12}$/.test(p.phone)" class="data-value" :href="'tel:' + p.phone">{{
            p.phone
          }}</a><strong v-else class="data-value">{{ p.phone }}</strong>
        </p>
      </template>
    </div>
  </div>
</template>
