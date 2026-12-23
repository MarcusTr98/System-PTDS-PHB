export function incidentRepository(pool) {
  async function current() {
    const result = await pool.query(
      "SELECT id,name,type,starts_at FROM incidents WHERE mode='thuc' AND status='dang_dien_ra' ORDER BY starts_at DESC LIMIT 1"
    );
    return result.rows[0] ?? null;
  }
  async function edit(work) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('LOCK TABLE incidents IN SHARE ROW EXCLUSIVE MODE');
      const { rows } = await client.query(
        "SELECT id,name,type FROM incidents WHERE mode='thuc' AND status='dang_dien_ra' FOR UPDATE"
      );
      const transaction = {
        active: rows,
        async pending(id) {
          const result = await client.query(
            `SELECT
 (SELECT count(*)::int FROM sos_reports WHERE incident_id=$1 AND status <> 'da_ket_thuc') +
 (SELECT count(*)::int FROM citizen_status_reports WHERE incident_id=$1 AND status='can_ho_tro' AND completed_at IS NULL) AS reports,
 (SELECT count(*)::int FROM orders WHERE incident_id=$1 AND status <> 'da_dong') AS orders`,
            [id]
          );
          return result.rows[0];
        },
        create: (name, type) =>
          client.query(
            "INSERT INTO incidents(name,type,mode,status,starts_at) VALUES ($1,$2,'thuc','dang_dien_ra',now())",
            [name, type]
          ),
        update: (id, name, type) =>
          client.query('UPDATE incidents SET name=$1,type=$2 WHERE id=$3', [name, type, id]),
        close: (id) =>
          client.query("UPDATE incidents SET status='da_ket_thuc',ends_at=now() WHERE id=$1", [id]),
      };
      const result = await work(transaction);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  return { current, edit };
}
