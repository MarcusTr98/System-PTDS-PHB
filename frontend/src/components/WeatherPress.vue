<script setup>
import { ref } from 'vue';
const expanded = ref(false);
const articles = [
  [
    '20/12/2026',
    'Không khí lạnh',
    'Đợt rét sâu ở Hải Phòng và tình hình biển động',
    'https://baohaiphong.vn/khong-khi-lanh-tang-cuong-hai-phong-co-ret-hai-bien-dong-manh-561415.html',
  ],
  [
    '15/06/2026',
    'Mưa bão',
    'Các phương án tiêu thoát nước của thành phố trong mùa mưa',
    'https://baohaiphong.vn/hai-phong-chu-dong-kich-ban-tieu-thoat-nuoc-do-thi-mua-mua-bao-545513.html',
  ],
  [
    '20/05/2026',
    'Ngập úng',
    'Áp lực lên hệ thống thoát nước sau trận mưa đầu mùa',
    'https://baohaiphong.vn/hai-phong-ung-pho-ngap-ung-do-thi-543320.html',
  ],
  [
    '29/04/2026',
    'Nắng nóng',
    'Nhận định về các đợt nóng mùa hè 2026 tại Hải Phòng',
    'https://baohaiphong.vn/he-2026-nang-nong-xuat-hien-som-va-gay-gat-hon-o-hai-phong-541716.html',
  ],
  [
    '10/06/2024',
    'Triều cường',
    'Vì sao mưa trùng đỉnh triều gây ngập nhiều tuyến đường ngày 9/6?',
    'https://baohaiphong.vn/luong-mua-lon-ngay-9-6-do-anh-huong-cua-ranh-ap-thap-499977.html',
  ],
  [
    '10/06/2024',
    'Đô thị',
    'Bài toán giảm ngập tại các khu dân cư sau mưa lớn',
    'https://baohaiphong.vn/som-giai-quyet-tinh-trang-mua-la-ngap-499971.html',
  ],
];
</script>
<template>
  <section class="weather-press">
    <h2>Thời tiết Hải Phòng qua báo chí</h2>
    <p>
      Bài lưu trữ của Báo Hải Phòng. Xem
      <a href="https://nchmf.gov.vn/" target="_blank" rel="noopener">bản tin mới nhất ↗</a> trước khi sử
      dụng.
    </p>
    <div class="press-grid">
      <a
        v-for="[date, tag, title, url] in expanded ? articles : articles.slice(0, 3)"
        :key="url"
        :href="url"
        target="_blank"
        rel="noopener"
      >
        <small>{{ tag }} · {{ date }}</small
        ><strong>{{ title }}</strong
        ><span>Đọc bài gốc ↗</span></a
      >
    </div>
    <button type="button" class="secondary" :aria-expanded="expanded" @click="expanded = !expanded">
      {{ expanded ? 'Thu gọn' : 'Xem thêm 3 bài' }}
    </button>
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
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 255px), 1fr));
  margin: 14px 0;
}
.press-grid a {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  background: #f3faf9;
  padding: 16px;
  border: 1px solid #cfe3df;
  border-radius: 14px;
  text-decoration: none;
  color: #103749;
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
