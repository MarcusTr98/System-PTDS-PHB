import { sendCitizen } from '../services/citizenDelivery.js';
import { display } from './useDisplay.js';
import { watch, reactive, useTemplateRef, nextTick, ref, onUnmounted } from 'vue';
import { useWindowEvent } from './useWindowEvent.js';
import { getData } from '../services/api.js';
export function useCitizen() {
  const qrId = new URLSearchParams(location.search).get('baoTin');
  const needs = ref([]);
  const draft = reactive({
    photo: '',
    caseKind: '',
    callback: '',
    unknownLocation: false,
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
  const receipt = ref(null);
  async function retry() {
    if (sending.value || !receipt.value) return;
    sending.value = true;
    try {
      const item = (await citizenBox.list()).find((x) => x.code === receipt.value.code);
      if (!item) throw Error('Không còn tin trên máy. Hãy tra cứu mã trước khi gửi tin khác.');
      const sent = item.sent || (await citizenBox.deliver(item));
      receipt.value.sent = !!sent;
      result.value = sent
        ? 'Máy chủ đã nhận tin.'
        : 'Chưa xác nhận gửi thành công. Hãy kiểm tra kết nối.';
      window.dispatchEvent(new Event('outboxchange'));
    } catch (e) {
      result.value = e.message;
    } finally {
      sending.value = false;
    }
  }
  async function reconcile() {
    const current = receipt.value;
    if (!current || current.sent) return;
    const items = await citizenBox.list().catch(() => []);
    if (receipt.value === current && items.some((item) => item.code === current.code && item.sent)) {
      current.sent = true;
      result.value = 'Máy chủ đã nhận tin.';
    }
  }
  useWindowEvent('outboxchange', reconcile);
  useWindowEvent('receiptsupdated', reconcile);
  const attached = ref(false);
  const confirmed = ref(false);
  const pointRole = ref('');
  function chooseMap(mode) {
    locationRequest++;
    visible.value = false;
    location.hash = 'page/map';
    requestAnimationFrame(() =>
      window.dispatchEvent(new CustomEvent('choose-report-point', { detail: mode }))
    );
  }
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
      display.dutyPhone = duty.value = data.duty || '';
      exercise.value = data.exercise;
      if (data.incident) {
        if (!incident.value && !sending.value && !receipt.value) result.value = '';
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
      if (!cached && !receipt.value && !sending.value)
        result.value = 'Tin sẽ được lưu trên máy để gửi trực ban khi có mạng.';
    }
  }
  const container = useTemplateRef('panel'),
    extra = useTemplateRef('extra'),
    visible = ref(false);
  watch(visible, (active) => {
    if (!active) container.value?.close();
  });
  async function open(event) {
    if (event?.detail?.kind) {
      condition.value = 'can_ho_tro';
      draft.caseKind = event.detail.kind;
      if (!draft['citizen-details']) draft['citizen-details'] = event.detail.note;
    }
    visible.value = true;
    await nextTick();
    void check();
    const panel = container.value;

    if (!visible.value || !panel) return;
    panel.showModal();
    panel.scrollTop = 0;
    panel.querySelector('input[name=condition]').focus({ preventScroll: true });
  }
  function choose(event) {
    if (event.target.name !== 'condition') return;
    if (event.target.value === 'an_toan' && pointRole.value === 'scene') detach();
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
    pointRole.value = '';
    point = null;
    confirmed.value = false;
    attached.value = false;
  }
  useWindowEvent('clearpoint', (e) => {
    clear();
    feedback.value = e.detail || '';
  });
  useWindowEvent('attachpoint', ({ detail: [latitude, longitude, role = 'reporter'] }) => {
    locationRequest++;
    pointRole.value = role;
    point = { latitude, longitude };
    confirmed.value = false;
    attached.value = true;
    feedback.value = 'Đã đính kèm ' + latitude.toFixed(6) + ', ' + longitude.toFixed(6);
  });
  onUnmounted(() => {
    clear();
    version++;
  });
  function locate() {
    if (!window.isSecureContext) {
      feedback.value = 'Định vị cần HTTPS. Hãy ghim trên bản đồ hoặc nhập mốc gần đó.';
      return;
    }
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
          '. Sai số ước tính ' +
          Math.ceil(coords.accuracy) +
          ' m. Kiểm tra vị trí trước khi gửi.';
      },
      ({ code }) => {
        if (token !== locationRequest) return;
        const reason =
          code === 1
            ? 'Chưa được cấp quyền định vị.'
            : code === 3
              ? 'Định vị quá thời gian.'
              : 'Chưa lấy được vị trí.';
        feedback.value =
          reason +
          (point
            ? ' Vẫn giữ vị trí trước đó. Hãy kiểm tra lại.'
            : ' Hãy ghim trên bản đồ hoặc nhập mốc gần đó.');
      },
      { timeout: 12000, maximumAge: 0, enableHighAccuracy: true }
    );
  }
  async function send(event) {
    if (sending.value) return;
    const form = event.currentTarget;
    if (qrId !== null && (!qrId || qrId !== incident.value)) {
      result.value = 'Mã QR không khớp sự kiện đang mở. Kiểm tra kết nối hoặc quét mã mới.';
      return;
    }
    if (qrId && point && !confirmed.value) {
      result.value = 'Hãy xác nhận vị trí hoặc bỏ vị trí trước khi gửi.';
      form.querySelector('#qr-confirm-point')?.focus();
      return;
    }
    locationRequest++;
    const status = condition.value;
    const callback = status === 'can_ho_tro' ? draft.callback.replace(/[ .-]/g, '') : '';
    const payload = {
      callback: callback || undefined,
      unknownLocation:
        status === 'can_ho_tro' &&
        !point &&
        !callback &&
        !draft['citizen-landmark'].trim() &&
        draft.unknownLocation,
      incidentId: incident.value || null,
      ...(qrId ? { fromQr: true } : {}),
      duty: !incident.value,
      requestId: crypto.randomUUID(),
      status,
      urgent: status === 'can_ho_tro' && draft['citizen-urgent'],
      peopleCount: Number(people.value),
      areaId: draft['citizen-area'] || null,
      landmark: draft['citizen-landmark'],
      photo: status === 'can_ho_tro' ? draft.photo || undefined : undefined,
      caseKind: status === 'can_ho_tro' ? draft.caseKind || undefined : undefined,
      pointRole: point ? pointRole.value : undefined,
      latitude: point?.latitude ?? null,
      longitude: point?.longitude ?? null,
      details: [status === 'can_ho_tro' ? needs.value.join(', ') : '', draft['citizen-details']]
        .filter(Boolean)
        .join('\n'),
    };
    if (payload.details.length > 1000) {
      result.value = 'Lời nhắn và các nhu cầu đã chọn vượt 1000 ký tự. Hãy rút ngắn lời nhắn.';
      extra.value.$el.open = true;
      form.querySelector('#citizen-details').focus();
      return;
    }
    sending.value = true;
    receipt.value = null;
    result.value = 'Đang gửi…';
    try {
      receipt.value = {
        ...(await sendCitizen(payload)),
        help: status === 'can_ho_tro',
        kind: payload.caseKind || '',
      };
      result.value = receipt.value.sent
        ? 'Máy chủ đã nhận tin.' + (status === 'can_ho_tro' ? ' Đang chờ cán bộ tiếp nhận.' : '')
        : 'Đã lưu trên máy. Chưa xác nhận gửi thành công.';
      clear();
      await nextTick();
      container.value?.querySelector('.send-receipt')?.scrollIntoView({ block: 'nearest' });
      form.reset();
      needs.value = [];
      people.value = 1;
      condition.value = '';
      for (const key in draft)
        draft[key] = ['citizen-urgent', 'unknownLocation'].includes(key) ? false : '';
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
    needs,
    receipt,
    retry,
    feedback,
    visible,
    attached,
    qrId,
    confirmed,
    pointRole,
    chooseMap,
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

    choose,
    locate,
    send,
  };
}
