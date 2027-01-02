<script setup>
import { mapSymbol } from '../maps/leaflet.js';
import { display } from '../composables/useDisplay.js';
const shapes = [
  ['pin', '#2362aa', 'Tổ dân phố'],
  ['facility', '#00766e', 'Cơ sở'],
  ['office', '#0968ad', 'Cơ quan thường trực'],
  ['sites', '#087064', 'Điểm sơ tán'],
  ['cabinets', '#db580e', 'Tủ cứu hộ'],
  ['flood', '#1263b5', 'Ngập úng'],
  ['fire', '#a51d30', 'Cháy nổ'],
  ['slide', '#b34a13', 'Sạt lở'],
  ['tree', '#41751a', 'Cây nguy hiểm'],
  ['flag', '#bc1c2a', 'Nguy cơ đã xác minh'],
  ['person', '#2563eb', 'Vị trí của tôi'],
  ['person', '#8054a8', 'Vị trí chia sẻ'],
  ['pin', '#176b62', 'Ghim công khai'],
  ['pin', '#b36a18', 'Ghim nháp'],
];
const clusters = [
  ['12', '#235791', 'Số ghim trong cụm'],
  ['!', '#c32b32', 'Cần hỗ trợ'],
  ['✓', '#14744d', 'An toàn'],
  ['✓', '#435370', 'Đã hỗ trợ'],
];
</script>
<template>
  <div class="map-legend">
    <strong>Chú giải bản đồ</strong>
    <div>
      <template v-for="[shape, color, label] in shapes" :key="label"
        ><span v-if="color !== '#b36a18' || display.command"
          ><i v-html="mapSymbol(shape, color).options.html"></i>{{ label }}</span
        ></template
      >
      <template v-for="[symbol, color, label] in clusters" :key="label"
        ><span v-if="symbol === '12' || display.group !== 'public'"
          ><b :style="{ background: color }">{{ symbol }}</b
          >{{ label }}</span
        ></template
      >
      <span><b style="color: var(--danger); background: white" aria-hidden="true">✚</b>Cơ sở y tế</span>
      <span><i class="danger-swatch"></i>Vùng nguy hiểm</span
      ><span><i class="line-swatch"></i>Đường đã vẽ</span>
    </div>
  </div>
</template>
