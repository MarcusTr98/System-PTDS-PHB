import { ref, onUnmounted } from 'vue';
import { el, state, postRescue } from '../../core/core.js';
import { loadRescues } from './useDispatch.js';
export function useRescueForm() {
  const busy = ref(false),
    locationStatus = ref(''),
    teamBusy = ref(false),
    teamStatus = ref('');
  let coordinates = null,
    version = 0;
  onUnmounted(() => version++);
  function locate() {
    if (!navigator.geolocation) {
      locationStatus.value = 'Thiết bị chưa hỗ trợ định vị.';
      return;
    }
    const current = ++version;
    locationStatus.value = 'Đang lấy vị trí. Trình duyệt sẽ yêu cầu quyền định vị.';
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (current !== version) return;
        coordinates = { latitude: coords.latitude, longitude: coords.longitude };
        locationStatus.value = 'Đã gắn vị trí hiện tại vào tin cầu cứu.';
      },
      () => {
        if (current === version)
          locationStatus.value = 'Chưa lấy được vị trí. Bạn có thể mô tả mốc gần đó.';
      },
      { timeout: 12000, maximumAge: 30000 }
    );
  }
  function clear() {
    version++;
    coordinates = null;
    locationStatus.value = '';
    el('rescue-notes').value = '';
    el('rescue-landmark').value = '';
  }
  async function submit() {
    const status = el('rescue-status');
    if (busy.value) return;
    if (!state.activeIncident) {
      status.textContent = 'Chưa mở sự kiện điều hành.';
      return;
    }
    const body = {
      operator: document.body.dataset.operator,
      incidentId: state.activeIncident.id,
      requestId: crypto.randomUUID(),
      areaId: el('rescue-area').value || null,
      peopleCount: Number(el('rescue-count').value),
      notes: el('rescue-notes').value,
      priority: el('rescue-priority').value,
      latitude: coordinates?.latitude ?? null,
      longitude: coordinates?.longitude ?? null,
      landmark: el('rescue-landmark').value,
    };
    busy.value = true;
    try {
      const result = await postRescue('/api/dieu-hanh/cau-cuu', body);
      status.textContent = result.message;
      clear();
      await loadRescues().catch(() => {
        status.textContent = 'Đã ghi nhận. Chưa tải lại được danh sách.';
      });
    } catch (error) {
      if (!(error instanceof TypeError)) {
        status.textContent = error.message;
        return;
      }
      try {
        const { savePendingRescue } = await import('../../data/offline.js');
        await savePendingRescue(body);
        status.textContent = 'Tin đang chờ gửi. Chưa được tiếp nhận.';
        clear();
      } catch {
        status.textContent = 'Không lưu được trên máy. Giữ lại nội dung và thử lại.';
      }
    } finally {
      busy.value = false;
    }
  }
  async function createTeam(event) {
    if (teamBusy.value) return;
    const form = event.currentTarget;
    teamBusy.value = true;
    try {
      const response = await postRescue('/api/danh-muc/doi', { name: el('team-name').value });
      teamStatus.value = response.message;
      form.reset();
    } catch (error) {
      teamStatus.value = error.message;
    } finally {
      teamBusy.value = false;
    }
  }
  return { busy, locationStatus, teamBusy, teamStatus, locate, submit, createTeam };
}
