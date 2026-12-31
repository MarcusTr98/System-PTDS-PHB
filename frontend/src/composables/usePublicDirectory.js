import { useTemplateRef, ref, shallowRef, onUnmounted } from 'vue';
import { getData } from '../services/api.js';
import { useWindowEvent } from './useWindowEvent.js';
import { useNotices } from './useNotices.js';
function directory(path) {
  const data = shallowRef([]),
    status = ref(''),
    failed = ref(false);
  let generation = 0;
  async function load() {
    const current = ++generation;
    failed.value = false;
    status.value = 'Đang tải danh mục…';
    try {
      const response = await getData(path);
      if (current !== generation) return;
      const rows = Array.isArray(response) ? response : response.data;
      if (!Array.isArray(rows)) throw Error();
      data.value = rows;
      status.value = '';
    } catch {
      if (current !== generation) return;
      failed.value = true;
      status.value = 'Chưa tải được danh sách. Kiểm tra kết nối rồi thử lại.';
    }
  }
  return { data, status, failed, load };
}
export function usePublicDirectory(check) {
  const areas = directory('/api/to-dan-pho'),
    sites = directory('/api/diem-so-tan');
  const { reload } = useNotices();
  const panels = {
    'public-sites': useTemplateRef('public-sites'),
    'public-areas': useTemplateRef('public-areas'),
  };
  const citizenForm = useTemplateRef('citizenForm');
  function show(id) {
    if (id === 'public-areas') {
      panels[id].value.showModal();
      void areas.load();
      return;
    }
    const target = panels[id].value;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  let stream,
    timer,
    fallback,
    batchTimer,
    started = false;
  function update(topics) {
    if (document.hidden) return;
    if (topics.includes('notices') || topics.includes('directory')) {
      void reload();
      window.dispatchEvent(new Event('articleschanged'));
    }
    if (topics.includes('incident')) void check();
    if (topics.includes('directory')) {
      void sites.load();
      if (panels['public-areas'].value.open) void areas.load();
      if (!citizenForm.value.querySelector(':focus'))
        void import('../services/directory.js').then((m) => m.refresh());
    }
    if (topics.includes('map')) void import('../maps/map-editor.js').then((m) => m.loadMapFeatures());
  }
  const changes = new Set();
  function schedule(event) {
    for (const topic of event.data.split(' ').slice(1)) changes.add(topic);
    if (batchTimer) return;
    batchTimer = setTimeout(() => {
      batchTimer = null;
      const topics = [...changes];
      changes.clear();
      update(topics);
    }, Math.random() * 500);
  }
  const initial = ['notices', 'incident', 'map'];
  function disconnect() {
    stream?.close();
    stream = null;
    clearInterval(timer);
    clearTimeout(batchTimer);
    batchTimer = null;
    changes.clear();
    clearTimeout(fallback);
  }
  function connect() {
    disconnect();
    if (document.hidden) return;
    if (!navigator.onLine) {
      update(initial);
      return;
    }
    timer = setInterval(
      () => {
        if (stream?.readyState !== 1) update(initial);
      },
      30000 + Math.random() * 5000
    );
    if (!window.EventSource) {
      update(initial);
      return;
    }
    // Read once after subscribing. A slow SSE handshake must not block the form.
    fallback = setTimeout(() => update(initial), 1000);
    stream = new EventSource('/api/public-updates');
    stream.onmessage = schedule;
    stream.onopen = () => {
      clearTimeout(fallback);
      update(initial);
    };
  }
  function start() {
    if (started) return;
    started = true;
    const group = document.body.dataset.group;
    if (group !== 'public') void reload();
    if (group === 'command') return;
    if (group === 'staff') void check();
    if (group === 'public') {
      void sites.load();
      connect();
      window.addEventListener('online', connect);
      window.addEventListener('offline', disconnect);
    }
    document.addEventListener('visibilitychange', visibility);
  }
  function visibility() {
    if (!document.hidden && document.body.dataset.group === 'staff') void check();
    if (document.body.dataset.group === 'public') connect();
  }
  useWindowEvent('publicready', start);
  useWindowEvent('pagehide', disconnect);
  onUnmounted(() => {
    disconnect();
    window.removeEventListener('online', connect);
    window.removeEventListener('offline', disconnect);
    document.removeEventListener('visibilitychange', visibility);
  });
  return {
    show,
    areaRows: areas.data,
    areaStatus: areas.status,
    siteRows: sites.data,
    siteStatus: sites.status,
    siteFailed: sites.failed,
    loadAreas: areas.load,
    loadSites: sites.load,
  };
}
