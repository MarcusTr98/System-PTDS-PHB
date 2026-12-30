import { roleTitle } from '../services/roleTitle.js';
import { computed, shallowRef, ref } from 'vue';
import { getData } from '../services/api.js';
const staff = shallowRef([]),
  areas = shallowRef([]),
  admin = ref(false);
let generation = 0;
export async function loadStaffDirectory() {
  const token = ++generation;
  const [people, districts] = await Promise.all([
    getData('/api/danh-sach-can-bo'),
    getData('/api/to-dan-pho'),
  ]);
  if (token !== generation) return;
  admin.value = ['admin', 'truongban', 'chihuypho'].includes(document.body.dataset.operator);
  staff.value = people.data.map((p) => ({ ...p, role_name: roleTitle(p.role_code, p.role_name) }));
  areas.value = districts.data;
}
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd');
export function useStaff() {
  const query = ref('');
  const indexed = computed(() =>
    staff.value.map((p) => [
      p,
      normalize([p.name, p.role_name, p.area, p.area_code, p.phone, p.login].join(' ')),
    ])
  );
  const people = computed(() => {
    const term = normalize(query.value.trim());
    return indexed.value.filter(([, text]) => text.includes(term)).map(([p]) => p);
  });
  const organization = computed(() => {
    const leaders = [],
      byCode = new Map();
    for (const p of people.value) {
      if (!p.active) continue;
      if (!p.area_code) {
        leaders.push(p);
        continue;
      }
      if (!byCode.has(p.area_code)) byCode.set(p.area_code, []);
      byCode.get(p.area_code).push(p);
    }
    const branches = areas.value
      .map((a) => ({ ...a, members: byCode.get(a.code) ?? [] }))
      .filter((a) => !query.value.trim() || a.members.length);
    return { leaders, branches };
  });
  return { admin, people, query, organization };
}
