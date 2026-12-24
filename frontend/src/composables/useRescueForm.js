import { reactive, ref, onUnmounted } from 'vue';
import { state, postRescue } from '../services/api.js';
import { loadRescues } from './useDispatch.js';
export function useRescueForm() {
  const draft = reactive({
    'rescue-count': 1,
    'rescue-area': '',
    'rescue-priority': 'thuong',
    'rescue-notes': '',
    'rescue-landmark': '',
    'team-name': '',
  });
  const feedback = ref('');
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
    draft['rescue-notes'] = '';
    draft['rescue-landmark'] = '';
  }
  async function submit() {
    if (busy.value) return;
    if (!state.activeIncident) {
      feedback.value = 'Chưa mở sự kiện điều hành.';
      return;
    }
    const body = {
      operator: document.body.dataset.operator,
      incidentId: state.activeIncident.id,
      requestId: crypto.randomUUID(),
      areaId: draft['rescue-area'] || null,
      peopleCount: Number(draft['rescue-count']),
      notes: draft['rescue-notes'],
      priority: draft['rescue-priority'],
      latitude: coordinates?.latitude ?? null,
      longitude: coordinates?.longitude ?? null,
      landmark: draft['rescue-landmark'],
    };
    busy.value = true;
    try {
      const result = await postRescue('/api/dieu-hanh/cau-cuu', body);
      feedback.value = result.message;
      clear();
      await loadRescues().catch(() => {
        feedback.value = 'Đã ghi nhận. Chưa tải lại được danh sách.';
      });
    } catch (error) {
      if (!(error instanceof TypeError)) {
        feedback.value = error.message;
        return;
      }
      try {
        const { savePendingRescue } = await import('../services/offline.js');
        await savePendingRescue(body);
        feedback.value = 'Tin đang chờ gửi. Chưa được tiếp nhận.';
        clear();
      } catch {
        feedback.value = 'Không lưu được trên máy. Giữ lại nội dung và thử lại.';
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
      const response = await postRescue('/api/danh-muc/doi', { name: draft['team-name'] });
      teamStatus.value = response.message;
      form.reset();
      draft['team-name'] = '';
    } catch (error) {
      teamStatus.value = error.message;
    } finally {
      teamBusy.value = false;
    }
  }
  return { draft, feedback, busy, locationStatus, teamBusy, teamStatus, locate, submit, createTeam };
}
