<script setup>
import PageNumbers from './PageNumbers.vue';
import { ref } from 'vue';
import { CloudSnow, CloudRain, Waves, Sun, CloudDrizzle, Umbrella } from 'lucide-vue-next';
const page = ref(1);
const articles = [
  [
    '20/12/2026',
    'Không khí lạnh',
    'Không khí lạnh tăng cường, Hải Phòng có rét hại, biển động mạnh',
    'https://baohaiphong.vn/khong-khi-lanh-tang-cuong-hai-phong-co-ret-hai-bien-dong-manh-561415.html',
    'https://bhd.1cdn.vn/2026/12/20/ret-dam.png',
    CloudSnow,
  ],
  [
    '15/06/2026',
    'Mưa bão',
    'Hải Phòng chủ động kịch bản tiêu thoát nước đô thị mùa mưa bão',
    'https://baohaiphong.vn/hai-phong-chu-dong-kich-ban-tieu-thoat-nuoc-do-thi-mua-mua-bao-545513.html',
    'https://bhd.1cdn.vn/2026/06/15/thoat-nuoc1.jpg',
    CloudRain,
  ],
  [
    '20/05/2026',
    'Ngập úng',
    'Hải Phòng ứng phó ngập úng đô thị',
    'https://baohaiphong.vn/hai-phong-ung-pho-ngap-ung-do-thi-543320.html',
    'https://bhd.1cdn.vn/2026/05/19/ho-sau.png',
    Waves,
  ],
  [
    '29/04/2026',
    'Nắng nóng',
    'Hè 2026, nắng nóng xuất hiện sớm và gay gắt hơn ở Hải Phòng',
    'https://baohaiphong.vn/he-2026-nang-nong-xuat-hien-som-va-gay-gat-hon-o-hai-phong-541716.html',
    'https://bhd.1cdn.vn/2026/04/28/khi-tuong3-f61f399c5bc5dbbcd9343b190b9efdf8.jpg',
    Sun,
  ],
  [
    '10/06/2024',
    'Triều cường',
    'Lượng mưa lớn ngày 9-6 do ảnh hưởng của rãnh áp thấp',
    'https://baohaiphong.vn/luong-mua-lon-ngay-9-6-do-anh-huong-cua-ranh-ap-thap-499977.html',
    'https://bhd.1cdn.vn/2024/06/10/baohaiphong.vn-files-ecm-transcode_files-2024-06-10-_554409a9-70c5-4bff-908f-4684fd341ef1-z5524017792665_f5bcc9c9b4f3acebcea195e7ee92ff09_highres.jpg',
    CloudDrizzle,
  ],
  [
    '10/06/2024',
    'Đô thị',
    'Sớm giải quyết tình trạng “mưa là ngập”',
    'https://baohaiphong.vn/som-giai-quyet-tinh-trang-mua-la-ngap-499971.html',
    'https://bhd.1cdn.vn/2024/06/10/baohaiphong.vn-files-ecm-transcode_files-2024-06-10-_425b9e14-e94e-4e2d-8963-6e36561246de-screenshot_1717986762-copy_highres.png',
    Umbrella,
  ],
];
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
