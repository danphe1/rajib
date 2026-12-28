import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.ts';
import { lockFolder } from './lock.ts';

type Row = Record<string, any>;
export type Queryable = { query<T extends Row = Row>(sql: string, params?: unknown[]): Promise<T[]> };
export type Db = Queryable & {
  tx<T>(fn: (q: Queryable) => Promise<T>): Promise<T>;
  exec(sql: string): Promise<void>;
  close(): Promise<void>;
  kind: 'postgres' | 'local';
};

async function openPostgres(url: string): Promise<Db> {
  const { default: pg } = await import('pg');
  const local = /@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url);
  const pool = new pg.Pool({ connectionString: url, max: 5, ssl: local || !config.databaseSsl ? undefined : { rejectUnauthorized: true } });
  pool.on('error', (e) => console.error('Database connection error:', e.message));
  return {
    kind: 'postgres',
    query: async (sql, params) => (await pool.query(sql, params as any[])).rows as any,
    exec: async (sql) => void (await pool.query(sql)),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const out = await fn({ query: async (sql, params) => (await client.query(sql, params as any[])).rows as any });
        await client.query('COMMIT');
        return out;
      } catch (e) {
        await client.query('ROLLBACK').catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

/** Embedded Postgres for local work, so nothing has to be installed. Same SQL as production. */
async function openLocal(dir: string): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  let unlock = () => {};
  if (dir !== 'memory://') {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    unlock = await lockFolder(`${path.resolve(dir)}.lock`);
  }
  const lite = await PGlite.create(dir);
  return {
    kind: 'local',
    query: async (sql, params) => (await lite.query(sql, params as any[])).rows as any,
    exec: async (sql) => void (await lite.exec(sql)),
    tx: (fn) => lite.transaction((t) => fn({ query: async (sql, params) => (await t.query(sql, params as any[])).rows as any })) as any,
    close: () => lite.close().finally(unlock),
  };
}

export const openDb = (): Promise<Db> => (config.databaseUrl ? openPostgres(config.databaseUrl) : openLocal(config.dataDir));

export const root = (() => {
  // Works from server/ in development and from dist-server/ after a build.
  let dir = import.meta.dirname;
  while (!fs.existsSync(path.join(dir, 'package.json')) && path.dirname(dir) !== dir) dir = path.dirname(dir);
  return dir;
})();

export async function migrate(db: Db): Promise<string[]> {
  await db.exec('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const dir = path.join(root, 'server/migrations');
  const done = new Set((await db.query('SELECT name FROM schema_migrations')).map((r) => r.name));
  const applied: string[] = [];
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(file)) continue;
    const statements = fs.readFileSync(path.join(dir, file), 'utf8').replace(/--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean);
    await db.tx(async (q) => {
      for (const s of statements) await q.query(s);
      await q.query('INSERT INTO schema_migrations(name) VALUES ($1)', [file]);
    });
    applied.push(file);
  }
  return applied;
}
