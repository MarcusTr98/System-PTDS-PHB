<script setup>
import { MapPin, Route } from 'lucide-vue-next';
import { ref } from 'vue';
const visible = ref(false);
const address = '856 Tôn Đức Thắng, Hồng Bàng, Hải Phòng, Việt Nam';
const query = encodeURIComponent(address);
</script>
<template>
  <details class="office-map" @toggle="visible = $event.target.open">
    <summary><MapPin :size="18" aria-hidden="true" /> Cơ quan thường trực phòng thủ dân sự</summary>
    <strong class="data-value">Ban chỉ huy quân sự phường Hồng Bàng</strong>
    <p>{{ address }}</p>
    <iframe
      v-if="visible"
      title="Bản đồ cơ quan thường trực phòng thủ dân sự"
      loading="lazy"
      referrerpolicy="no-referrer"
      :src="'https://www.google.com/maps?q=' + query + '&output=embed'"
    ></iframe>
    <a
      data-tone="navigate"
      target="_blank"
      rel="noopener noreferrer"
      :href="'https://www.google.com/maps/dir/?api=1&destination=' + query"
      ><Route :size="18" aria-hidden="true" />Chỉ đường</a
    >
  </details>
</template>
<style scoped>
.office-map {
  margin-block: 16px;
  min-width: 0;
  line-height: 1.55;
}
summary {
  min-height: 44px;
  padding-block: 10px;
  font-weight: 600;
}
summary svg {
  vertical-align: middle;
}
.office-map strong.data-value {
  font-size: 16px;
  display: inline;
}
p {
  margin: 4px 0 12px;
}
iframe {
  display: block;
  width: 100%;
  height: clamp(200px, 36vh, 340px);
  border: 1px solid var(--line);
  border-radius: 8px;
}
a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  gap: 6px;
  margin-top: 8px;
  padding: 8px 12px;
  border-radius: 8px;
  color: white;
  background: #0968ad;
  font-weight: 600;
}
</style>
