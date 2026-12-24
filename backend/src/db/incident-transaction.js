export class IncidentConflict extends Error {
  constructor() {
    super('Sự kiện đã thay đổi hoặc đã kết thúc. Vui lòng tải lại.');
    this.status = 409;
  }
}

// Giữ khóa đến khi giao dịch ghi kết thúc. Thao tác kết thúc sự kiện
// phải chờ các giao dịch đang sử dụng sự kiện này.
export async function lockActiveIncident(client, id) {
  if (!id) throw new IncidentConflict();
  const result = await client.query(
    "SELECT id FROM incidents WHERE id=$1 AND mode='thuc' AND status='dang_dien_ra' FOR SHARE",
    [id]
  );
  if (!result.rowCount) throw new IncidentConflict();
}
export async function withIncidentTransaction(pool, id, work) {
  return withTransaction(pool, async (client) => {
    await lockActiveIncident(client, id);
    return work(client);
  });
}
export async function withTransaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
