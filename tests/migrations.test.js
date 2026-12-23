import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { migrationFiles, migrationSql, runMigrations } from '../backend/src/db/migrations.js';
test('Các migration tồn tại và bỏ giao dịch ngoài cùng', async () => {
  assert.equal(new Set(migrationFiles).size, migrationFiles.length);
  for (const file of migrationFiles) {
    const sql = migrationSql(await readFile(new URL('../database/migrations/' + file, import.meta.url), 'utf8'));
    assert.doesNotMatch(sql, /^\s*(BEGIN|COMMIT);\s*$/m, file);
  }
});
test('Không tự nhận cơ sở dữ liệu cũ khi thiếu lịch sử', async () => {
  const steps = [];
  const client = {
    async query(sql) {
      steps.push(sql);
      if (sql.startsWith('SELECT filename')) return { rows: [] };
      if (sql.includes("to_regclass('public.areas')")) return { rows: [{ areas:'areas' }] };
      return { rows: [] };
    },
    release() { steps.push('release'); }
  };
  await assert.rejects(runMigrations({ connect: async () => client }), /chưa có lịch sử/);
  assert.deepEqual(steps.slice(-2), ['ROLLBACK','release']);
});
