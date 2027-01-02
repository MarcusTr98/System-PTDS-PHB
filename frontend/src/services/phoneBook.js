import { pointOf, distanceKm } from './coordination.js';
import { recommended } from './partners.js';
import { normalizeText } from './portal.js';
export function phoneNumber(value) {
  const n = String(value || '').replace(/[ ().-]/g, '');
  return /^(?:(?:0|\+84)\d{9,10}|(?:1800|1900)\d{4,6}|11[245])$/.test(n) ? n : '';
}
export function facility(r) {
  const d = r.details;
  return {
    id: r.id,
    name: r.name,
    category: r.category,
    address: r.address || d?.address,
    point: r.point || pointOf(d),
    approximate: r.approximate || d?.approximate,
    paused: d?.state === 'Tạm ngừng',
    phone: phoneNumber(d?.phone) || phoneNumber(r.phone || (d?.published && d.publicPhone)),
    internal: !!d?.phone,
    publicPhone: phoneNumber(d?.published && d.publicPhone),
  };
}
export function person(r) {
  const leader = r.role === 'TO_TRUONG';
  return {
    person: true,
    id: [r.id, r.role, r.area_id].join('/'),
    name: r.name,
    phone: phoneNumber(r.phone),
    internal: true,
    leader,
    areaId: r.area_id,
    category: leader ? 'Tổ trưởng' : r.area_id ? 'Lực lượng địa bàn' : 'Ban chỉ huy',
    address: [r.title, r.area && 'TDP ' + r.area, r.area_code].filter(Boolean).join(' · '),
    point: r.coordinates?.length === 2 ? [r.coordinates[1], r.coordinates[0]] : null,
  };
}
export function priorities(ticket) {
  if (!ticket) return [];
  const kind = ticket.suggestionKind || ticket.verification?.kind || ticket.case_kind;
  const injured = ticket.details?.split('\n')[0].split(', ').includes('Có người bị thương');
  const list = [...recommended(kind)];
  if (kind === 'Ngập lụt') list.splice(2, 0, 'Tổ trưởng');
  if (kind === 'Cây đổ') list.unshift('Môi trường', 'Điện lực', 'Công an');
  if (kind === 'Có người bị thương' || (injured && !ticket.suggestionKind)) list.unshift('Y tế');
  return [...new Set(list)];
}
export function filterContacts(rows, query, group) {
  const text = normalizeText(query);
  const digits = /^[+0-9 .()-]+$/.test(text) ? text.replace(/\D/g, '') : '';
  return rows.filter(
    (r) =>
      (!group || r.category === group) &&
      (!text ||
        r.searchText.includes(text) ||
        (digits && [r.phone, r.publicPhone].some((n) => n?.includes(digits))))
  );
}
export function rankContacts(rows, ticket) {
  const origin = ticket?.point_role === 'scene' ? pointOf(ticket) : null;
  const priority = priorities(ticket);
  return rows
    .filter((r) => r.phone)
    .map((r) => {
      const local = !!ticket?.area_id && r.leader && r.areaId === ticket.area_id;
      const index = priority.indexOf(r.category);
      const rank = local
        ? index < 0
          ? priority.length
          : index
        : r.leader || index < 0
          ? priority.length + 1
          : index;
      return {
        ...r,
        searchText: normalizeText([r.name, r.address, r.category].join(' ')),
        local,
        rank,
        km: !r.areaId && !r.approximate ? distanceKm(origin, r.point) : null,
      };
    })
    .sort(
      (a, b) =>
        Number(!!a.paused) - Number(!!b.paused) ||
        a.rank - b.rank ||
        (a.km ?? Infinity) - (b.km ?? Infinity)
    );
}
export function openPhoneBook(ticket = null) {
  window.dispatchEvent(new CustomEvent('open-phone-book', { detail: ticket }));
}
