<script setup>
import { ref } from 'vue';
import { QrCode, Download, X } from 'lucide-vue-next';
import { getData } from '../services/api.js';
import UiButton from './UiButton.vue';
import UiDialog from './UiDialog.vue';
const props = defineProps({ incident: { type: Object, required: true } });
const dialog = ref(null),
  src = ref(''),
  error = ref(''),
  busy = ref(false);
const link = ref(null);
async function present() {
  busy.value = true;
  error.value = '';
  try {
    const { default: qr } = await import('qrcode');
    const { qrOrigin } = await getData('/api/branding');
    link.value = new URL(
      '/?baoTin=' + props.incident.id + '#page/map/report',
      qrOrigin || location.origin
    );
    src.value = await qr.toDataURL(link.value.href, {
      width: 1024,
      margin: 4,
      errorCorrectionLevel: 'Q',
    });
    dialog.value?.showModal();
  } catch {
    error.value = 'Không tạo được QR. Kiểm tra kết nối và thử lại.';
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div>
    <UiButton type="button" data-tone="navigate" :busy="busy" @click="present"
      ><QrCode :size="18" aria-hidden="true" />Hiện QR báo tin</UiButton
    >
    <p v-if="error" role="alert">{{ error }}</p>
    <UiDialog ref="dialog" class="qr-stage" aria-label="Quét mã để báo tin">
      <template #close
        ><UiButton
          type="button"
          class="dialog-close"
          data-tone="neutral"
          title="Đóng"
          aria-label="Đóng"
          @click="dialog.close()"
          ><X :size="18" aria-hidden="true" /></UiButton
      ></template>
      <h2>Quét mã để báo tin</h2>
      <strong class="data-value">{{ incident.name }}</strong>
      <p v-if="link?.protocol === 'https:'">
        Kết nối cùng Wi-Fi với máy trình chiếu rồi mở camera để quét.
      </p>
      <img v-if="src" :src="src" alt="QR mở biểu mẫu báo tin sự kiện" />
      <p
        v-if="
          link &&
          (link.protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(link.hostname))
        "
        role="alert"
      >
        Đang dùng địa chỉ cục bộ hoặc HTTP. Mở bằng HTTPS mà điện thoại truy cập được trước khi chiếu.
      </p>
      <a :href="src" :download="'bao-tin-' + incident.id + '.png'" data-tone="export"
        ><Download :size="18" aria-hidden="true" />Tải mã QR</a
      >
    </UiDialog>
  </div>
</template>
<style scoped>
dialog.qr-stage {
  width: 100vw;
  max-width: 100vw;
  height: 100dvh;
  max-height: 100dvh;
  margin: auto;
  text-align: center;
  overflow: auto;
  padding: 56px 16px 16px;
  box-sizing: border-box;
}
.qr-stage img {
  display: block;
  width: min(100%, 64dvh);
  margin: auto;
}
.qr-stage a {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 16px;
  border-radius: 8px;
  background: #6941a5;
  color: white;
  font-weight: 600;
}
@media (min-width: 1024px) {
  dialog.qr-stage {
    padding: 16px 68px;
  }
  .qr-stage h2 {
    margin: 0;
    font-size: 28px;
  }
  .qr-stage strong {
    font-size: 20px;
  }
  .qr-stage img {
    width: min(72dvh, calc(100dvh - 200px));
  }
  .qr-stage p {
    margin: 4px auto;
  }
}
</style>
