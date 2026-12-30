import { ref, onUnmounted } from 'vue';
export function useMobile() {
  const media = window.matchMedia('(max-width: 768px)');
  const mobile = ref(media.matches);
  const sync = () => {
    mobile.value = media.matches;
  };
  media.addEventListener('change', sync);
  onUnmounted(() => media.removeEventListener('change', sync));
  return mobile;
}
