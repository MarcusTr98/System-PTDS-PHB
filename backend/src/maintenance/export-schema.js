import { pool } from '../db/database.js';
import { migrationFiles, migrationSql, runMigrations } from '../db/migrations.js';
import pg from 'pg';
import { randomUUID, createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const url = new URL(process.env.DATABASE_URL);
if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw Error('Local only');
const name = 'hb_export_' + randomUUID().replaceAll('-', '');
url.pathname = '/' + name;
const db = new pg.Pool({ connectionString: url.href });
const write = (file, data) => writeFileSync('database/release/' + file, data + '\n');
let sql = `-- Fresh database only. Includes migration data, no demo or user records from source DB.
BEGIN;
SELECT pg_advisory_xact_lock(734281904);
CREATE TABLE schema_migrations(filename text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now());
`;
for (const file of migrationFiles) {
  const raw = readFileSync('database/migrations/' + file, 'utf8');
  sql +=
    '\n-- ' +
    file +
    '\n' +
    migrationSql(raw) +
    "\nINSERT INTO schema_migrations(filename,checksum) VALUES ('" +
    file +
    "','" +
    createHash('sha256').update(raw).digest('hex') +
    "');\n";
}
sql += 'COMMIT;';
await pool.query('CREATE DATABASE ' + name + ' TEMPLATE template0');
try {
  await db.query(sql);
  await runMigrations(db);
  const query = async (q) => (await db.query(q)).rows;
  const cols =
    await query(`SELECT c.relname t,a.attname n,format_type(a.atttypid,a.atttypmod) typ,a.attnotnull required
    FROM pg_class c JOIN pg_attribute a ON c.oid=a.attrelid
    WHERE c.relnamespace='public'::regnamespace AND c.relkind='r' AND a.attnum>0 AND NOT a.attisdropped ORDER BY 1,a.attnum`);
  const keys = await query(`SELECT conrelid::regclass::text t,contype k,
    ARRAY(SELECT attname::text FROM pg_attribute WHERE attrelid=conrelid AND attnum=ANY(conkey)) fields,
    pg_get_constraintdef(oid) def FROM pg_constraint
    WHERE connamespace='public'::regnamespace AND contype IN ('p','u','f') ORDER BY 1,2,3`);
  let model = '',
    refs = '',
    erd = 'erDiagram\n',
    counts = [];
  for (const t of new Set(cols.map((c) => c.t))) {
    const local = keys.filter((r) => r.t === t);
    model += 'Table ' + t + ' {\n';
    erd += '  ' + t + ' {\n';
    for (const { n, typ, required } of cols.filter((c) => c.t === t)) {
      model += '  ' + n + ' "' + typ + '"' + (required ? ' [not null]' : '') + '\n';
      const marks = [];
      for (const { k, fields } of local) {
        if (!fields.includes(n)) continue;
        if (k === 'p') marks.push('PK');
        if (k === 'f') marks.push('FK');
        if (k === 'u' && fields.length === 1) marks.push('UK');
      }
      erd +=
        '    ' +
        typ.replace(/[^a-z0-9]/gi, '_') +
        ' ' +
        n +
        (marks.length ? ' ' + [...new Set(marks)].join(', ') : '') +
        '\n';
    }
    erd += '  }\n';
    model += '  indexes {\n';
    for (const { k, def } of local) {
      if (k === 'f') {
        const [, a, b, c] = def.match(/^FOREIGN KEY \((\w+)\) REFERENCES (\w+)\((\w+)\)/);
        const req = cols.find((x) => x.t === t && x.n === a).required;
        const one = local.some((x) => x.k !== 'f' && x.def.endsWith('(' + a + ')'));
        const action = def.includes('ON DELETE CASCADE')
          ? ' [delete: cascade]'
          : def.includes('ON DELETE SET NULL')
            ? ' [delete: set null]'
            : '';
        refs +=
          'Ref: ' +
          (one ? b + '.' + c + ' - ' + t + '.' + a : t + '.' + a + ' > ' + b + '.' + c) +
          action +
          '\n';
        erd +=
          '  ' +
          b +
          (req ? ' ||' : ' |o') +
          (local.some((x) => x.k === 'p' && x.fields.includes(a)) ? '--' : '..') +
          (one ? 'o|' : 'o{') +
          ' ' +
          t +
          ' : ' +
          a +
          '\n';
      } else
        model +=
          '    ' +
          def.match(/\((.*)\)/)[0].replace(/^\((\w+)\)$/, '$1') +
          ' [' +
          (k === 'p' ? 'pk' : 'unique') +
          ']\n';
    }
    model += '  }\n}\n\n';
    counts.push(t + ' ' + (await query('SELECT count(*) FROM public."' + t + '"'))[0].count);
  }
  write('install.sql', sql);
  writeFileSync('database/schema.dbml', model + refs);
  write('ERD.md', '# Quan hệ bảng public\n\n```mermaid\n' + erd + '```');
  write('initial-counts.txt', counts.join('\n'));
} finally {
  await db.end();
  await pool.query('DROP DATABASE ' + name);
  await pool.end();
}
