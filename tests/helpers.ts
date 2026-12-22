import http from 'node:http';
import type { AddressInfo } from 'node:net';
import sharp from 'sharp';

process.env.LOCAL_DATA_DIR = 'memory://';
process.env.APP_SECRET = 'test-secret-test-secret-test-secret-1234';
process.env.SITE_URL = 'https://site.test';
process.env.TRUST_PROXY = '1';
delete process.env.GEMINI_API_KEY;
if (!process.env.TEST_DATABASE_URL) delete process.env.DATABASE_URL;
else process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;

export const PASSWORD = 'a-long-test-password-42';
export const listen = async (server: http.Server) => {
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
};
export const png = (width = 900, height = 600, color = '#1177aa') => sharp({ create: { width, height, channels: 3, background: color } }).png().toBuffer();

export async function start() {
  const { openDb, migrate } = await import('../server/db.ts');
  const { seed } = await import('../server/seed.ts');
  const { createApp } = await import('../server/app.ts');
  const { createUser } = await import('../server/auth.ts');
  const db = await openDb();
  if (process.env.TEST_DATABASE_URL) await db.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await migrate(db);
  await seed(db);
  await createUser(db, { email: 'admin@site.test', name: 'Admin', role: 'admin', password: PASSWORD });
  await createUser(db, { email: 'editor@site.test', name: 'Editor', role: 'editor', password: PASSWORD });
  const server = http.createServer(createApp(db, { template: async () => '<html lang="ne"><head><!--app-head--></head><body><!--app-data--></body></html>' }));
  const base = await listen(server);
  return { db, base, stop: async () => { server.closeAllConnections(); server.close(); await db.close(); } };
}

/** A small browser: keeps the cookie and sends the CSRF token. */
export class Client {
  cookie = '';
  csrf = '';
  constructor(public base: string, public ip = '10.0.0.1') {}
  async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const raw = Buffer.isBuffer(body);
    const res = await fetch(this.base + path, {
      method,
      headers: { 'x-forwarded-for': this.ip, cookie: this.cookie, 'x-csrf-token': this.csrf, ...(body === undefined ? {} : { 'content-type': raw ? 'application/octet-stream' : 'application/json' }), ...headers },
      body: body === undefined ? undefined : raw ? new Uint8Array(body) : typeof body === 'string' ? body : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0];
    const type = res.headers.get('content-type') ?? '';
    return { status: res.status, headers: res.headers, body: type.includes('json') ? await res.json() as any : type.startsWith('image/') ? Buffer.from(await res.arrayBuffer()) : await res.text() as any };
  }
  async login(email: string, password = PASSWORD) {
    const res = await this.call('POST', '/api/auth/login', { email, password });
    this.csrf = res.body.csrf ?? '';
    return res;
  }
}
