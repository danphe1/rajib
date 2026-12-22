import crypto from 'node:crypto';
import { createApp } from './app.ts';
import { checkConfig, config } from './config.ts';
import { migrate, openDb } from './db.ts';
import { builtPages } from './pages.ts';
import { seed } from './seed.ts';

// A Vercel function has no lasting disk, so the embedded local database would lose every change.
if (!config.databaseUrl) throw new Error('DATABASE_URL must be set on Vercel.');
const db = await openDb();
// Sets up a new database on the first visit. The lock keeps two starting functions from doing it together.
await db.tx(async (q) => {
  await q.query('SELECT pg_advisory_xact_lock(2082001)');
  await migrate(db);
  await seed(db);
  if (config.secret) return;
  // Without APP_SECRET, one random secret is made here and shared by all functions through the database.
  await q.query('INSERT INTO server_secret(value) VALUES ($1) ON CONFLICT (id) DO NOTHING', [crypto.randomBytes(48).toString('base64url')]);
  config.secret = (await q.query('SELECT value FROM server_secret'))[0].value;
});
checkConfig();
export default createApp(db, await builtPages());
