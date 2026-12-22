import { createApp } from './app.ts';
import { checkConfig, config } from './config.ts';
import { migrate, openDb } from './db.ts';
import { builtPages } from './pages.ts';
import { seed } from './seed.ts';

// A Vercel function has no lasting disk, so the embedded local database would lose every change.
if (!config.databaseUrl) throw new Error('DATABASE_URL must be set on Vercel.');
checkConfig();
const db = await openDb();
// Sets up a new database on the first visit. The lock keeps two starting functions from doing it together.
await db.tx(async (q) => {
  await q.query('SELECT pg_advisory_xact_lock(2082001)');
  await migrate(db);
  await seed(db);
});
export default createApp(db, await builtPages());
