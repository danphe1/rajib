import crypto from 'node:crypto';
import { checkConfig, config } from './config.ts';
import { migrate, type Db, type Queryable } from './db.ts';
import { seed } from './seed.ts';

/** Creates the tables, the starting content and, without APP_SECRET, one lasting random secret. Safe to repeat. */
export async function prepare(db: Db) {
  const run = async (q: Queryable) => {
    await migrate(db);
    await seed(db);
    if (config.secret) return;
    await q.query('INSERT INTO server_secret(value) VALUES ($1) ON CONFLICT (id) DO NOTHING', [crypto.randomBytes(48).toString('base64url')]);
    config.secret = (await q.query('SELECT value FROM server_secret'))[0].value;
  };
  // Several servers can share one Postgres, so a lock lets only one prepare it. The built-in database has a single user.
  if (db.kind === 'local') await run(db);
  else await db.tx(async (q) => {
    await q.query('SELECT pg_advisory_xact_lock(2082001)');
    await run(q);
  });
  checkConfig();
}
