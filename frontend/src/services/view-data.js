// Dữ liệu lọc theo ngày được hiển thị tại múi giờ Việt Nam.

const dateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
function dayOf(value) {
  const time = new Date(value);
  if (value == null || Number.isNaN(time.getTime())) return '';
  const parts = Object.fromEntries(
    dateFormat.formatToParts(time).map((part) => [part.type, part.value])
  );
  return parts.year + '-' + parts.month + '-' + parts.day;
}
export const ViewData = Object.freeze({
  filterReports(rows, { status = '', area = '', date = '' } = {}) {
    return rows.filter(
      (row) =>
        (!status || row.status === status) &&
        (!area || row.area_id === area) &&
        (!date || dayOf(row.received_at) === date)
    );
  },
  filterOrders(rows, { status = '', area = '', date = '' } = {}) {
    return rows.filter(
      (row) =>
        (!status || row.status === status) &&
        (!area || row.recipients?.some((recipient) => recipient.areaId === area)) &&
        (!date || dayOf(row.created_at) === date)
    );
  },
});
