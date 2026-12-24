import { validate } from '../shared/schemas.js';
import { stockChange, stockQuery } from './schemas.js';
import { cabinetHistory } from './read-repository.js';
import { pool } from '../db/database.js';
import { HttpError, readJson } from '../shared/http-errors.js';

const error = (message, status = 400) => {
  throw new HttpError(status, message);
};
export async function stock(req, json, res) {
  if (req.method === 'GET') {
    const q = new URL(req.url, 'http://localhost').searchParams;
    const id = q.get('id'),
      before = q.get('before');
    validate(stockQuery, { id, before }, 'Chọn tủ hợp lệ.');
    const { rows } = await cabinetHistory(id, before);
    return json(res, 200, { data: rows });
  }
  if (req.method !== 'POST') error('Sai phương thức.', 405);
  const { id, item, action, count, note, requestId, expected } = validate(
    stockChange,
    await readJson(req, 3000),
    'Kiểm tra tủ, vật tư, số lượng và ghi chú.'
  );
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    if (!(await c.query('SELECT id FROM cabinets WHERE id=$1 FOR UPDATE', [id])).rowCount)
      error('Không tìm thấy tủ.', 404);
    const prior = (await c.query('SELECT * FROM cabinet_log WHERE request_id=$1', [requestId])).rows[0];
    const rows = (
      await c.query('SELECT id,quantity FROM cabinet_items WHERE cabinet_id=$1 AND item_name=$2', [
        id,
        item,
      ])
    ).rows;
    if (rows.length > 1) error('Có nhiều bản ghi cùng vật tư. Cần đối chiếu.', 409);
    const current = rows[0]?.quantity ?? null;
    if (prior) {
      if (
        prior.cabinet_id !== id ||
        prior.item !== item ||
        prior.action !== action ||
        prior.note !== note.trim() ||
        (action === 'Kiểm kê' ? prior.after_count : Math.abs(prior.after_count - prior.before_count)) !==
          count
      )
        error('Mã thao tác đã sử dụng.', 409);
    } else {
      if (expected !== current) error('Tồn kho đã thay đổi. Cập nhật lại trước khi ghi.', 409);
      if (current === null && action !== 'Kiểm kê')
        error('Cần kiểm kê lần đầu trước khi xuất hoặc nhập.', 409);
      const next = action === 'Kiểm kê' ? count : current + (action === 'Nhập' ? count : -count);
      if (next < 0 || next > 2147483647) error('Số lượng vượt phạm vi tồn kho.', 409);
      await c.query(
        "SELECT set_config('hb.actor',$1,true),set_config('hb.stock_action',$2,true),set_config('hb.stock_note',$3,true),set_config('hb.stock_request',$4,true)",
        [req.user.username, action, note.trim(), requestId]
      );
      if (rows.length)
        await c.query(
          "UPDATE cabinet_items SET quantity=$1,checked_at=CASE WHEN $2='Kiểm kê' THEN now() ELSE checked_at END WHERE id=$3",
          [next, action, rows[0].id]
        );
      else
        await c.query(
          'INSERT INTO cabinet_items(cabinet_id,item_name,quantity,checked_at) VALUES($1,$2,$3,now())',
          [id, item, next]
        );
    }
    await c.query('COMMIT');
    return json(res, 200, {
      message: 'Đã ghi ' + action.toLowerCase() + ' ' + item.toLowerCase() + '.',
    });
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
