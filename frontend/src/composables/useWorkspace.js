import { roleTitle } from '../services/roleTitle.js';
import { syncAccount } from './useDisplay.js';
import { useTemplateRef, computed, shallowRef, ref } from 'vue';
import { getData } from '../services/api.js';
import { useWindowEvent } from './useWindowEvent.js';
const profile = shallowRef(null),
  summary = ref(''),
  situation = shallowRef(null),
  orders = shallowRef(null);
let generation = 0,
  orderVersion = 0;
export async function refreshOrders() {
  const current = ++orderVersion;
  const result = await getData('/api/dieu-hanh/lenh');
  if (current === orderVersion && !document.querySelector('#staff-order-list form[data-editing]'))
    orders.value = result;
}
export async function loadWorkspace() {
  const current = ++generation;
  const [roles, session, info] = await Promise.all([
    getData('/api/danh-muc/vai-tro'),
    getData('/api/admin/session'),
    getData('/api/tong-quan'),
  ]);
  if (!session.staff || current !== generation) return;
  syncAccount(session);
  const user = session.staff;
  const local = session.group === 'staff' && !!user.area;
  profile.value = {
    user,
    active: session.active,
    local,
    command: session.group === 'command',
    role: roleTitle(user.role, roles.data.find((r) => r.code === user.role)?.name || 'Ban chỉ huy'),
    fields: [
      ['Họ và tên', user.personalName || 'Chưa cập nhật'],
      [
        'Địa bàn',
        info.areas.find((a) => a.id === user.area)?.name ||
          (session.active ? 'Toàn phường' : 'Chưa phân tổ'),
      ],
      ['Tên đăng nhập', user.login],
      ['Điện thoại', user.phone || '—'],
      ['Đăng nhập gần nhất', user.lastLogin ? new Date(user.lastLogin).toLocaleString('vi-VN') : '—'],
    ],
  };
  if (local) await refreshOrders();
  const { incident, rows } = await getData('/api/tinh-hinh');
  if (current !== generation) return;
  const pending = rows.filter((r) => r.status === 'can_ho_tro' && !r.completed_at);
  situation.value = { name: incident?.name, count: pending.length };
  summary.value = incident
    ? incident.name + ' · ' + pending.length + ' tin cần hỗ trợ trong phạm vi phụ trách'
    : 'Chưa mở sự kiện.';
}
export function useWorkspace() {
  const passwordSettings = useTemplateRef('password-settings');
  const passwordForm = useTemplateRef('password-form');
  const links = computed(() => {
    const pages = [
      ['map', 'Tình hình trên bản đồ'],
      ['areas/sites', 'Điểm sơ tán'],
    ];
    if (profile.value?.command) pages.push(['staff', 'Cán bộ và phân công'], ['reports', 'Báo cáo']);
    return pages;
  });
  const passwordStatus = ref(''),
    saving = ref(false);
  useWindowEvent('hashchange', () => {
    passwordForm.value.reset();
    passwordStatus.value = '';
    passwordSettings.value.$el.open = false;
  });
  async function changePassword(event) {
    const form = event.currentTarget;
    const { current, next, repeat } = Object.fromEntries(new FormData(form));
    if (next === current || next !== next.trim() || !/[\p{L}]/u.test(next) || !/[0-9]/.test(next)) {
      passwordStatus.value =
        'Mật khẩu mới cần khác mật khẩu cũ, có chữ và số, không có khoảng trắng đầu cuối.';
      return;
    }
    if (next !== repeat) {
      passwordStatus.value = 'Hai mật khẩu mới chưa khớp.';
      return;
    }
    saving.value = true;
    try {
      const response = await fetch('/api/admin/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current, next, repeat }),
      });
      passwordStatus.value = (await response.json()).message;
      if (response.ok) form.reset();
    } catch {
      passwordStatus.value = 'Lỗi kết nối. Hãy kiểm tra lại trước khi gửi.';
    } finally {
      saving.value = false;
    }
  }
  return { profile, situation, summary, orders, links, passwordStatus, saving, changePassword };
}
export const notifications = shallowRef(null);
let inboxGeneration = 0;
export async function loadNotifications() {
  const current = ++inboxGeneration;
  const { data } = await getData('/api/dieu-hanh/thong-bao');
  if (current === inboxGeneration)
    notifications.value = { data, command: document.body.dataset.group === 'command' };
}
