import { ask } from './ui.js';
import { postRescue } from './api.js';
import './outbox.js';
export async function sendCitizen(body) {
  const item = { code: crypto.randomUUID(), time: Date.now(), body };
  body.code = item.code;
  if (!body.incidentId && !body.duty) throw Error('Chưa xác định sự kiện. Cần kết nối để kiểm tra.');
  let saved = false;
  try {
    const entries = await citizenBox.list();
    if (
      entries.some((x) => x.sent && Date.now() - x.time < 60000) &&
      !(await ask(
        'Máy này vừa gửi tin. Nếu cần đổi tình trạng, hãy tra cứu tin cũ. Bạn vẫn muốn gửi tin riêng cho nhóm khác?'
      ))
    )
      throw Error('Đã hủy gửi tin mới.');
    if (
      entries.some(
        (x) =>
          x.body &&
          !x.error &&
          x.body.incidentId === body.incidentId &&
          [
            'urgent',
            'areaId',
            'landmark',
            'status',
            'peopleCount',
            'details',
            'latitude',
            'longitude',
          ].every((k) => body[k] === x.body[k])
      )
    )
      throw Error('Tin này đã ở hàng chờ.');
    await citizenBox.put(item);
    saved = true;
  } catch (e) {
    if (e.message === 'Tin này đã ở hàng chờ.' || e.message === 'Đã hủy gửi tin mới.') throw e;
  }
  let sent = false;
  if (saved) sent = await citizenBox.deliver(item);
  else {
    try {
      await postRescue('/api/cong-dan/trang-thai', body);
      sent = true;
    } catch {
      throw Error('Không xác nhận được tin và không lưu được trên máy. Mã tra cứu ' + item.code);
    }
  }
  if (!sent) {
    const latest = (await citizenBox.list()).find((x) => x.code === item.code);
    if (latest?.error) {
      window.dispatchEvent(new Event('outboxchange'));
      throw Error(latest.error + ' Tin chưa được xác nhận. Kiểm tra mã tra cứu trước khi gửi lại.');
    }
    navigator.serviceWorker?.ready.then((r) => r.sync?.register('citizen-send')).catch(() => {});
  }
  window.dispatchEvent(new Event('outboxchange'));
  return (
    (sent
      ? 'Máy chủ đã nhận tin. Cán bộ chưa xác nhận tiếp nhận.'
      : 'Đã lưu trên máy, chưa xác nhận gửi thành công. Xem hàng chờ bên dưới.') +
    ' Giữ kín mã tra cứu ' +
    item.code
  );
}
