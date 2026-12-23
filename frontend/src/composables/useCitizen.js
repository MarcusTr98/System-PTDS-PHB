import { ref, onUnmounted } from 'vue';
import { useWindowEvent } from './useWindowEvent.js';
import { el, getData } from '../../core/core.js';
export function useCitizen() {
  const intake = ref('Đang kiểm tra khả năng tiếp nhận…'),
    incident = ref(''),
    result = ref(''),
    sending = ref(false);
  const duty = ref(''),
    exercise = ref(false),
    condition = ref(''),
    people = ref(1);
  let point = null,
    locationRequest = 0,
    version = 0;
  async function check() {
    const token = ++version;
    try {
      const { data } = await getData('/api/cong-dan/trang-thai');
      if (token !== version) return;
      duty.value = data.duty || '';
      exercise.value = data.exercise;
      if (data.accepting) {
        if (!incident.value && !sending.value) result.value = '';
        incident.value = data.incident.id;
        intake.value = 'Đang tiếp nhận · ' + data.incident.name;
        try {
          localStorage.setItem('hb-intake', incident.value);
        } catch {}
      } else {
        incident.value = '';
        intake.value = 'Hiện chưa mở đợt nhận báo trạng thái';
        result.value = 'Bạn có thể gửi tin khi đợt tiếp nhận bắt đầu.';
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
      if (!cached) result.value = 'Kiểm tra kết nối và tải lại trang để xem trạng thái tiếp nhận.';
    }
  }
  function open() {
    void check();
    const panel = el('citizen-status-panel');
    panel.hidden = false;
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    panel.querySelector('input[name=condition]').focus({ preventScroll: true });
  }
  function step(direction) {
    const input = el('citizen-people');
    if (direction > 0) input.stepUp();
    else input.stepDown();
    people.value = input.valueAsNumber;
  }
  function choose(event) {
    if (event.target.name !== 'condition') return;
    condition.value = event.target.value;
    if (condition.value !== 'can_ho_tro') el('citizen-urgent').checked = false;
  }
  function clear() {
    locationRequest++;
    point = null;
  }
  useWindowEvent('clearpoint', clear);
  useWindowEvent('attachpoint', ({ detail: [latitude, longitude] }) => {
    locationRequest++;
    point = { latitude, longitude };
    el('citizen-location-status').textContent =
      'Đã đính kèm ' + latitude.toFixed(6) + ', ' + longitude.toFixed(6);
  });
  onUnmounted(() => {
    clear();
    version++;
  });
  function locate() {
    const status = el('citizen-location-status');
    if (!navigator.geolocation) {
      status.textContent = 'Thiết bị chưa hỗ trợ định vị.';
      return;
    }
    status.textContent = 'Đang xin quyền định vị của thiết bị…';
    const token = ++locationRequest;
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (token !== locationRequest) return;
        window.dispatchEvent(
          new CustomEvent('located', { detail: [coords.latitude, coords.longitude] })
        );
        status.textContent =
          'Đã chọn ' +
          coords.latitude.toFixed(6) +
          ', ' +
          coords.longitude.toFixed(6) +
          '. Chỉ gửi khi xác nhận.';
      },
      () => {
        if (token === locationRequest)
          status.textContent = 'Chưa lấy được vị trí. Bạn vẫn có thể gửi tổ dân phố hoặc mốc gần đó.';
      },
      { timeout: 12000, maximumAge: 30000 }
    );
  }
  async function send(event) {
    if (sending.value || !incident.value) return;
    const form = event.currentTarget;
    const status = form.elements.condition.value;
    const payload = {
      incidentId: incident.value,
      requestId: crypto.randomUUID(),
      status,
      urgent: status === 'can_ho_tro' && el('citizen-urgent').checked,
      peopleCount: Number(el('citizen-people').value),
      areaId: el('citizen-area').value || null,
      landmark: el('citizen-landmark').value,
      latitude: point?.latitude ?? null,
      longitude: point?.longitude ?? null,
      details: el('citizen-details').value,
    };
    sending.value = true;
    result.value = 'Đang gửi…';
    try {
      const { sendCitizen } = await import('../../features/priority.js');
      result.value = await sendCitizen(payload);
      clear();
      form.reset();
      people.value = el('citizen-people').valueAsNumber;
      condition.value = form.elements.condition.value;
      el('citizen-extra').open = false;
      window.dispatchEvent(new Event('statussent'));
      el('citizen-location-status').textContent = '';
    } catch (error) {
      result.value = error.message || 'Mất kết nối. Trạng thái chưa được gửi.';
    } finally {
      sending.value = false;
    }
  }
  return {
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
