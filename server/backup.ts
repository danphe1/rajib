import fs from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { Db } from './db.ts';

// Parents before children, so foreign keys hold during a restore. Sessions and rate limits are left out on purpose.
const TABLES = ['users', 'entries', 'media', 'media_blobs', 'messages', 'audit_log', 'site_access'];

/** A backup holds password hashes and private messages. Keep the file somewhere safe. */
export async function exportBackup(db: Db, file: string) {
  const tables: Record<string, unknown[]> = {};
  await db.tx(async (q) => {
    await q.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
    for (const t of TABLES) {
      const rows = await q.query(t === 'media_blobs' ? "SELECT media_id, variant, mime, encode(data, 'base64') AS data FROM media_blobs" : `SELECT to_jsonb(x) AS row FROM ${t} x`);
      tables[t] = t === 'media_blobs' ? rows : rows.map((r) => r.row);
    }
  });
  fs.writeFileSync(file, gzipSync(JSON.stringify({ format: 1, createdAt: new Date().toISOString(), tables })), { mode: 0o600, flag: 'wx' });
  return Object.entries(tables).map(([t, r]) => `${r.length} ${t}`).join(', ');
}

/** Fills an empty database only, so a mistake can never overwrite live data. */
export async function restoreBackup(db: Db, file: string) {
  const { format, tables } = JSON.parse(gunzipSync(fs.readFileSync(file)).toString('utf8'));
  if (format !== 1) throw new Error('This is not a backup from this website.');
  return db.tx(async (q) => {
    for (const t of TABLES) {
      const [{ count }] = await q.query(`SELECT count(*)::int AS count FROM ${t}`);
      if (count) throw new Error(`The target database is not empty (${t} has ${count} rows). Restore into a new database.`);
    }
    // Originals before their illustrated versions.
    tables.media.sort((a: any, b: any) => Number(!!a.illustration_of) - Number(!!b.illustration_of));
    for (const t of TABLES) {
      // Older backups do not have every table.
      for (const row of tables[t] ?? []) {
        if (t === 'media_blobs') await q.query("INSERT INTO media_blobs(media_id, variant, mime, data) VALUES ($1,$2,$3, decode($4,'base64'))", [row.media_id, row.variant, row.mime, row.data]);
        else await q.query(`INSERT INTO ${t} SELECT * FROM jsonb_populate_record(NULL::${t}, $1::jsonb)`, [JSON.stringify(row)]);
      }
    }
    await q.query("SELECT setval(pg_get_serial_sequence('audit_log','id'), (SELECT COALESCE(max(id),0)+1 FROM audit_log), false)");
    return TABLES.map((t) => `${tables[t]?.length ?? 0} ${t}`).join(', ');
  });
}
