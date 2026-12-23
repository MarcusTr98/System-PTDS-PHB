import { onMounted, onUnmounted } from 'vue';
export function useWindowEvent(name, handler) {
  onMounted(() => window.addEventListener(name, handler));
  onUnmounted(() => window.removeEventListener(name, handler));
}
