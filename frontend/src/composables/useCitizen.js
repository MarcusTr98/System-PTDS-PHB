import { display } from './useDisplay.js';
import { watch, reactive, useTemplateRef, nextTick, ref, onUnmounted } from 'vue';
import { useWindowEvent } from './useWindowEvent.js';
import { getData } from '../services/api.js';
export function useCitizen() {
  const draft = reactive({
    'citizen-urgent': false,
    'citizen-area': '',
    'citizen-landmark': '',
    'citizen-details': '',
  });
  const feedback = ref('');
  const intake = ref('Đang kiểm tra khả năng tiếp nhận…'),
    incident = ref(''),
    result = ref(''),
    sending = ref(false);
  const duty = ref(''),
    exercise = ref(false),
    condition = ref(''),
    people = ref(1);
  const attached = ref(false);
  let point = null,
    locationRequest = 0,
    version = 0;
  watch(incident, (value) => {
    display.intakeId = value;
  });
  async function check() {
    const token = ++version;
    try {
      const { data } = await getData('/api/cong-dan/trang-thai');
      if (token !== version) return;
      duty.value = data.duty || '';
      exercise.value = data.exercise;
      if (data.incident) {
        if (!incident.value && !sending.value) result.value = '';
        incident.value = data.incident.id;
        intake.value = 'Đang tiếp nhận · ' + data.incident.name;
        try {
          localStorage.setItem('hb-intake', incident.value);
        } catch {}
      } else {
        incident.value = '';
        intake.value = 'Chưa mở đợt · Trực ban vẫn nhận tin 24/7';

        try {
          localStorage.removeItem('hb-intake');
        } catch {}
      }
    } catch {
      if (token !== version) return;
      let cached = '';
      try {
        cached = localStorage.getItem('hb-intake') || '';
      } catch {}
      incident.value = cached;
      intake.value = cached
        ? 'Mất kết nối · lưu tin chờ gửi theo sự kiện gần nhất'
        : 'Chưa kiểm tra được kết nối';
      if (!cached) result.value = 'Tin sẽ được lưu trên máy để gửi trực ban khi có mạng.';
    }
  }
  const container = useTemplateRef('panel'),
    extra = useTemplateRef('extra'),
    visible = ref(false);
  watch(visible, (active) => {
    if (!active) container.value?.close();
  });
  async function open() {
    visible.value = true;
    await nextTick();
    void check();
    const panel = container.value;

    if (!visible.value || !panel) return;
    panel.showModal();
    panel.scrollTop = 0;
    panel.querySelector('input[name=condition]').focus({ preventScroll: true });
  }
  function step(direction) {
    people.value = Math.max(1, Math.min(1000, Number(people.value || 0) + direction));
  }
  function choose(event) {
    if (event.target.name !== 'condition') return;
    condition.value = event.target.value;
    if (condition.value !== 'can_ho_tro') draft['citizen-urgent'] = false;
  }
  function detach() {
    window.dispatchEvent(new CustomEvent('clearpoint', { detail: 'Đã bỏ tọa độ khỏi tin.' }));
  }
  useWindowEvent('openintake', open);
  useWindowEvent('closeintake', () => {
    visible.value = false;
  });
  useWindowEvent('pagechanged', ({ detail }) => {
    if (detail !== 'map') {
      visible.value = false;
      locationRequest++;
    }
  });
  function clear() {
    locationRequest++;
    point = null;
    attached.value = false;
  }
  useWindowEvent('clearpoint', (e) => {
    clear();
    feedback.value = e.detail || '';
  });
  useWindowEvent('attachpoint', ({ detail: [latitude, longitude] }) => {
    locationRequest++;
    point = { latitude, longitude };
    attached.value = true;
    feedback.value = 'Đã đính kèm ' + latitude.toFixed(6) + ', ' + longitude.toFixed(6);
  });
  onUnmounted(() => {
    clear();
    version++;
  });
  function locate() {
    if (!navigator.geolocation) {
      feedback.value = 'Thiết bị chưa hỗ trợ định vị.';
      return;
    }
    feedback.value = 'Đang xin quyền định vị của thiết bị…';
    const token = ++locationRequest;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (token !== locationRequest) return;
        window.dispatchEvent(
          new CustomEvent('located', { detail: [coords.latitude, coords.longitude] })
        );
        window.dispatchEvent(
          new CustomEvent('attachpoint', { detail: [coords.latitude, coords.longitude] })
        );
        feedback.value =
          'Đã chọn ' +
          coords.latitude.toFixed(6) +
          ', ' +
          coords.longitude.toFixed(6) +
          '. Chỉ gửi khi xác nhận.';
      },
      () => {
        if (token === locationRequest)
          feedback.value = 'Chưa lấy được vị trí. Bạn vẫn có thể gửi tổ dân phố hoặc mốc gần đó.';
      },
      { timeout: 12000, maximumAge: 30000 }
    );
  }
  async function send(event) {
    if (sending.value) return;
    const form = event.currentTarget;
    const status = condition.value;
    const payload = {
      incidentId: incident.value || null,
      duty: !incident.value,
      requestId: crypto.randomUUID(),
      status,
      urgent: status === 'can_ho_tro' && draft['citizen-urgent'],
      peopleCount: Number(people.value),
      areaId: draft['citizen-area'] || null,
      landmark: draft['citizen-landmark'],
      latitude: point?.latitude ?? null,
      longitude: point?.longitude ?? null,
      details: draft['citizen-details'],
    };
    sending.value = true;
    result.value = 'Đang gửi…';
    try {
      const { sendCitizen } = await import('../services/citizenDelivery.js');
      result.value = await sendCitizen(payload);
      clear();
      form.reset();
      people.value = 1;
      condition.value = '';
      for (const key in draft) draft[key] = key === 'citizen-urgent' ? false : '';
      extra.value.$el.open = false;
      window.dispatchEvent(new Event('statussent'));
      feedback.value = '';
    } catch (error) {
      result.value = error.message || 'Mất kết nối. Trạng thái chưa được gửi.';
    } finally {
      sending.value = false;
    }
  }
  return {
    draft,
    feedback,
    visible,
    attached,
    detach,
    intake,
    incident,
    result,
    sending,
    duty,
    exercise,
    condition,
    people,
    check,
    open,
    step,
    choose,
    locate,
    send,
  };
}
