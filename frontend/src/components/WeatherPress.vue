<script setup>
import PageNumbers from './PageNumbers.vue';
import { ref } from 'vue';
import { articles } from '../services/press.js';
const page = ref(1);
</script>
<template>
  <section class="weather-press">
    <h2>Thời tiết Hải Phòng qua báo chí</h2>
    <p>
      Báo Hải Phòng · Tin lưu trữ ·
      <a href="https://nchmf.gov.vn/" target="_blank" rel="noopener">Dự báo mới nhất ↗</a>
    </p>
    <div class="press-grid">
      <a
        v-for="[date, tag, title, url, image, icon] in articles.slice((page - 1) * 3, page * 3)"
        :key="url"
        :href="url"
        target="_blank"
        rel="noopener"
      >
        <div class="cover" aria-hidden="true">
          <component :is="icon" :size="64" :stroke-width="1.3" />
          <img :src="image" loading="lazy" alt="" @error="$event.target.hidden = true" />
        </div>
        <small>{{ tag }} · {{ date }}</small
        ><strong>{{ title }}</strong
        ><span>Báo Hải Phòng ↗</span></a
      >
    </div>
    <PageNumbers
      label="Tin thời tiết"
      :page="page"
      :pages="Math.ceil(articles.length / 3)"
      @move="page = $event"
    />
  </section>
</template>
<style scoped>
.weather-press {
  margin-block: 18px;
  grid-column: 1/-1;
}
.press-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 14px 0;
}
.press-grid a {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  overflow: hidden;
  background: white;
  padding: 16px;
  border: 1px solid #cfe3df;
  border-radius: 14px;
  text-decoration: none;
  color: #103749;
}
.cover {
  width: calc(100% + 32px);
  margin: -16px -16px 4px;
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 16/9;
  background: linear-gradient(135deg, #105169, #28887e);
  color: white;
}
.press-grid a:nth-child(3n + 2) .cover {
  background: linear-gradient(135deg, #173d61, #538eb1);
}
.press-grid a:nth-child(4) .cover {
  background: linear-gradient(135deg, #b85027, #eba736);
}
.cover img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.press-grid strong {
  font-size: 17px;
  line-height: 1.4;
}
.weather-press {
  container-type: inline-size;
}
@container (max-width: 690px) {
  .press-grid {
    grid-template-columns: 1fr;
  }
  .press-grid a {
    display: grid;
    grid-template-columns: 30% 1fr;
    padding: 12px;
    gap: 6px 12px;
    align-items: center;
  }
  .cover {
    grid-row: 1/4;
    margin: 0;
    width: 100%;
    height: 100%;
    aspect-ratio: auto;
    min-height: 100px;
    border-radius: 8px;
  }
  .press-grid strong {
    font-size: 15px;
  }
}
.press-grid span,
.press-grid small {
  font-size: 13px;
  color: #15675e;
  font-weight: 600;
}
.press-grid span {
  margin-top: auto;
}
.press-grid a:hover {
  border-color: #13766a;
}
</style>
