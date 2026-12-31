import { ref } from 'vue';
import { display } from '../composables/useDisplay.js';
export const portalSearch = ref('');
export function goToSection(id) {
  const scroll = () =>
    requestAnimationFrame(() => {
      const target = document.getElementById(id);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start' });
    });
  if (display.page === 'public') scroll();
  else {
    window.addEventListener('pagechanged', scroll, { once: true });
    location.hash = '#page/public';
  }
}
export function normalizeText(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd').trim();
}
