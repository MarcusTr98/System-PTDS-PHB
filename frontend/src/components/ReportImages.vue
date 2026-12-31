<script setup>
import { ref } from 'vue';
import { MapPin, Trash2 } from 'lucide-vue-next';
import UiButton from './UiButton.vue';
import UiDropdown from './UiDropdown.vue';
import { fieldPhoto } from '../services/fieldPhoto.js';
import { ask } from '../services/ui.js';
const props = defineProps({ sites: Array });
const images = defineModel();
const error = ref(''),
  busy = ref(false);
async function add(event) {
  if (busy.value || images.value.length >= 4) return;
  const file = event?.target.files?.[0];
  if (event && !file) return;
  busy.value = true;
  error.value = '';
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 640;
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 960, 640);
    let label = 'Bản đồ điểm sơ tán toàn phường';
    if (file) {
      const img = new Image();
      img.src = await fieldPhoto(file);
      await img.decode();
      const s = Math.min(960 / img.width, 640 / img.height);
      c.drawImage(
        img,
        (960 - img.width * s) / 2,
        (640 - img.height * s) / 2,
        img.width * s,
        img.height * s
      );
      label = 'Ảnh hiện trường ' + (images.value.length + 1);
    } else {
      const sites = props.sites.filter((s) => s.latitude != null && s.longitude != null);
      if (!sites.length) throw Error('Chưa có tọa độ điểm sơ tán.');
      const { default: roads } = await import('virtual:roads');
      const xs = sites.map((s) => Number(s.longitude)),
        ys = sites.map((s) => Number(s.latitude));
      const mid = (a) => (Math.max(...a) + Math.min(...a)) / 2;
      const x0 = mid(xs),
        y0 = mid(ys),
        ratio = Math.cos((y0 * Math.PI) / 180);
      const scale = Math.min(
        540 / Math.max(0.02, (Math.max(...xs) - Math.min(...xs)) * ratio),
        520 / Math.max(0.02, Math.max(...ys) - Math.min(...ys))
      );
      const x = (v) => 315 + (v - x0) * ratio * scale,
        y = (v) => 310 - (v - y0) * scale;
      c.save();
      c.beginPath();
      c.rect(0, 0, 630, 600);
      c.clip();
      roads.forEach((paths, i) => {
        c.strokeStyle = i ? '#af7536' : '#bacad2';
        c.lineWidth = i ? 2 : 1;
        c.beginPath();
        for (const path of paths) {
          let lat = 0,
            lng = 0;
          for (let j = 0; j < path.length; j += 2) {
            lat += path[j];
            lng += path[j + 1];
            c[j ? 'lineTo' : 'moveTo'](x(lng / 1e5), y(lat / 1e5));
          }
        }
        c.stroke();
      });
      c.restore();
      c.font = 'bold 19px system-ui';
      sites.forEach((s, i) => {
        c.fillStyle = '#00766e';
        c.beginPath();
        c.arc(x(xs[i]), y(ys[i]), 15, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'white';
        c.textAlign = 'center';
        c.fillText(String(i + 1), x(xs[i]), y(ys[i]) + 6);
        c.textAlign = 'left';
        c.fillStyle = '#153b54';
        c.fillText(i + 1 + '. ' + s.name, 640, 35 + i * Math.min(46, 560 / sites.length), 310);
      });
      c.fillStyle = '#153b54';
      c.fillText('↑ Bắc · © OpenStreetMap · ODbL · Chỉ để tham khảo', 14, 628);
    }
    const src = canvas.toDataURL('image/jpeg', 0.78);
    if (src.length > 300000) throw Error('Ảnh quá lớn. Hãy chọn ảnh khác.');
    images.value.push({ label, src });
  } catch (e) {
    error.value = e.message || 'Không đọc được ảnh.';
  } finally {
    busy.value = false;
    if (event) event.target.value = '';
  }
}
async function remove(item) {
  if (await ask(['Bỏ ', item.label, ' khỏi phụ lục?']))
    images.value.splice(images.value.indexOf(item), 1);
}
</script>
<template>
  <UiDropdown
    ><summary>Phụ lục bản đồ và ảnh ({{ images.length }}/4)</summary>
    <p>Chỉ chọn ảnh đã được phép đưa vào báo cáo. Kiểm tra phạm vi trước khi chốt.</p>
    <UiButton
      type="button"
      data-tone="secondary"
      :busy="busy"
      :disabled="images.length >= 4"
      @click="add()"
      ><MapPin :size="18" aria-hidden="true" />Thêm bản đồ điểm sơ tán</UiButton
    >
    <label
      >Thêm ảnh hiện trường<input
        type="file"
        accept="image/*"
        :disabled="busy || images.length >= 4"
        @change="add"
    /></label>
    <p v-if="error" role="alert">{{ error }}</p>
    <div v-for="(item, i) in images" :key="i">
      <img :src="item.src" width="150" :alt="item.label" /><label
        >Chú thích<input v-model.trim="item.label" required maxlength="160"
      /></label>
      <UiButton type="button" data-tone="danger" @click="remove(item)"
        ><Trash2 :size="18" aria-hidden="true" />Bỏ ảnh</UiButton
      >
    </div>
  </UiDropdown>
</template>
