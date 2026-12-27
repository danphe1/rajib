import fs from 'node:fs';
import path from 'node:path';
import type { RequestHandler } from 'express';
import { createApp, type Pages } from './app.ts';
import { config, production } from './config.ts';
import { openDb, root } from './db.ts';
import { firstAccountCode } from './first-account.ts';
import { builtPages } from './pages.ts';
import { prepare } from './setup.ts';

async function devPages(): Promise<Pages> {
  const { createServer } = await import('vite');
  const vite = await createServer({ root, appType: 'custom', server: { middlewareMode: true } });
  return {
    assets: vite.middlewares as unknown as RequestHandler,
    template: (url) => vite.transformIndexHtml(url, fs.readFileSync(path.join(root, 'index.html'), 'utf8')),
  };
}

const db = await openDb();
if (production) {
  await prepare(db);
  await firstAccountCode(db);
}
const app = createApp(db, production ? await builtPages() : await devPages());
const server = app.listen(config.port, config.host, () => {
  console.log(`Site:  http://localhost:${config.port}\nAdmin: http://localhost:${config.port}/admin\nDatabase: ${db.kind === 'local' ? `local files in ${config.dataDir}` : 'DATABASE_URL'}`);
});
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => server.close(() => db.close().finally(() => process.exit(0))) && server.closeIdleConnections());
}
