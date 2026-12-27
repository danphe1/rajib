import { createApp } from './app.ts';
import { config } from './config.ts';
import { openDb } from './db.ts';
import { builtPages } from './pages.ts';
import { prepare } from './setup.ts';

// A Vercel function has no lasting disk, so the embedded local database would lose every change.
if (!config.databaseUrl) throw new Error('DATABASE_URL must be set on Vercel.');
const db = await openDb();
await prepare(db);
export default createApp(db, await builtPages());
