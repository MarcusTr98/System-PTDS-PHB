import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

export const migrationFiles = Object.freeze([
  '001_schema.sql',
  '004_vai_tro_nghiep_vu.sql',
  '012_danh_muc_van_hanh.sql',
  '014_thong_bao_cong_khai.sql',
  '015_doi_tuong_ban_do.sql',
  '016_bieu_tuong_ban_do.sql',
  '017_mot_su_kien_dang_mo.sql',
  '018_bao_trang_thai_nguoi_dan.sql',
  '019_theo_doi.sql',
  '020_gia_dinh.sql',
  '021_can_bo.sql',
  '022_cau.sql',
  '023_tu_cuu_ho.sql',
  '024_users.sql',
  '025_ten_chi_huy_truong.sql',
  '026_password.sql',
  '027_field.sql',
  '028_priority.sql',
  '029_operations.sql',
  '030_auth_directory.sql',
  '031_field_readiness.sql',
  '032_handover.sql',
  '033_safety.sql',
  '034_operations.sql',
  '035_roles.sql',
  '036_device_ids.sql',
  '037_duty.sql',
  '038_duty_history.sql',
  '039_trusted_devices.sql',
  '040_contest.sql',
  '041_command_team.sql',
  '042_callback.sql',
  '043_articles.sql',
  '044_featured_article.sql',
  '045_emergency_alerts.sql',
  '046_article_category.sql',
  '047_intake_workflow.sql',
  '048_field_updates.sql',
  '049_partners.sql',
  '050_public_partners.sql',
  '051_partner_phones.sql',
  '052_health_phone.sql',
  '053_partner_points.sql',
  '054_health_points.sql',
  '055_health_contacts.sql',
  '056_public_health_points.sql',
  '057_standing_office.sql',
]);
export function migrationSql(source) {
  // Các tệp cũ có BEGIN/COMMIT riêng. Runner quản lý giao dịch và lịch sử.
  return source.replace(/^\s*(BEGIN|COMMIT);\s*$/gm, '');
}
// Permit only the exact old/new pair for the two redacted demo fixtures.
const redactedHistory = {
  '025_ten_chi_huy_truong.sql': [
    '4ab84f1c4de87b7aa8f79a6b9956c529a08c56eb24565590d3864462f85fe4b9',
    'f2557aad529985941244229907bee8678014aaa31513cdb0067a54acdd60a7a4',
  ],
  '040_contest.sql': [
    '22989cc0cf19ad1fbbb21a35663876201d60fcd9cef5d3bce97761a8922e2f9f',
    '4b8ee3ca4d83dacac626bbc6c365dc43c0bafb3d30bae102a353fd0417aad438',
  ],
};
export async function runMigrations(pool, { baseline } = {}) {
  const sources = await Promise.all(
    migrationFiles.map(async (file) => {
      const source = await readFile(
        new URL('../../../database/migrations/' + file, import.meta.url),
        'utf8'
      );
      return {
        file,
        sql: migrationSql(source),
        checksum: createHash('sha256').update(source).digest('hex'),
      };
    })
  );
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(734281904)');
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())`);
    const history = await client.query('SELECT filename,checksum FROM schema_migrations');
    const applied = new Map(history.rows.map((r) => [r.filename, r.checksum]));
    for (const [file, checksum] of applied) {
      const source = sources.find((s) => s.file === file);
      const pair = redactedHistory[file];
      if (
        !source ||
        (source.checksum !== checksum && !(pair?.[0] === checksum && pair[1] === source.checksum))
      )
        throw new Error('Lịch sử migration không khớp: ' + file);
    }
    const existing = await client.query("SELECT to_regclass('public.areas') AS areas");
    if (!applied.size && existing.rows[0].areas) {
      if (!baseline)
        throw new Error('Cơ sở dữ liệu cũ chưa có lịch sử. Xem hướng dẫn --baseline trong README.');
      const end = sources.findIndex((s) => s.file.startsWith(baseline + '_'));
      if (end < 0 || baseline > '017') throw new Error('Phiên bản baseline chưa hợp lệ.');
      const checks = {
        '001': ['areas', 'staff', 'incidents', 'sos_reports', 'shelter_visits'],
        '004': ['work_roles', 'staff_work_roles'],
        '012': [],
        '014': ['public_notices'],
        '015': ['map_features'],
        '016': ['map_features'],
        '017': [],
      };
      for (const source of sources.slice(0, end + 1)) {
        for (const table of checks[source.file.slice(0, 3)]) {
          const check = await client.query('SELECT to_regclass($1) AS name', ['public.' + table]);
          if (!check.rows[0].name) throw new Error('Thiếu bảng để nhận baseline: ' + table);
        }
      }
      if (baseline === '017') {
        const uniqueIndex = await client.query(
          "SELECT 1 FROM pg_indexes WHERE schemaname='public' AND indexname='incidents_one_active_real'"
        );
        if (!uniqueIndex.rowCount)
          throw new Error(
            'Thiếu chỉ mục incidents_one_active_real để nhận baseline 017. Chạy migration 017 trước hoặc chọn baseline 016.'
          );
      }
      const columnChecks = [
        ...(end >= 2 ? ['areas.is_example', 'incidents.type'] : []),
        ...(end >= 5 ? ['map_features.symbol'] : []),
      ];
      for (const entry of columnChecks) {
        const [table, column] = entry.split('.');
        const check = await client.query(
          `SELECT 1 FROM information_schema.columns
          WHERE table_schema='public' AND table_name=$1 AND column_name=$2`,
          [table, column]
        );
        if (!check.rowCount) throw new Error('Thiếu cột để nhận baseline: ' + entry);
      }
      for (const source of sources.slice(0, end + 1)) {
        await client.query('INSERT INTO schema_migrations(filename,checksum) VALUES($1,$2)', [
          source.file,
          source.checksum,
        ]);
        applied.set(source.file, source.checksum);
      }
    } else if (baseline) throw new Error('Chỉ nhận baseline khi chưa có lịch sử và đã có schema.');
    let gap = false;
    for (const source of sources) {
      if (applied.has(source.file)) {
        if (gap) throw new Error('Lịch sử migration bị thiếu trước ' + source.file);
        continue;
      }
      gap = true;
      await client.query(source.sql);
      await client.query('INSERT INTO schema_migrations(filename,checksum) VALUES($1,$2)', [
        source.file,
        source.checksum,
      ]);
      console.log('Đã áp dụng', source.file);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
