import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { Client, listen, PASSWORD } from './helpers.ts';
import { lockFolder } from '../server/lock.ts';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-hosting-'));
after(() => fs.rmSync(dir, { recursive: true, force: true }));

test('a second program waits for the database and takes over when the first one stops', async () => {
  const file = path.join(dir, 'a.lock');
  const release = await lockFolder(file);
  await assert.rejects(lockFolder(file, 400), /in use by another program/);
  const next = lockFolder(file, 5_000);
  setTimeout(release, 300);
  (await next)();
  assert.equal(fs.existsSync(file), false);
});

test('a lock left by a program that no longer runs is replaced', async () => {
  const file = path.join(dir, 'b.lock');
  fs.writeFileSync(file, `${os.hostname()} 99999999 left-over`);
  (await lockFolder(file, 1_000))();
});

test('the first administrator needs the code from the server, and it works once', async () => {
  const { config } = await import('../server/config.ts');
  const { openDb } = await import('../server/db.ts');
  const { prepare } = await import('../server/setup.ts');
  const { firstAccountCode } = await import('../server/first-account.ts');
  const { createApp } = await import('../server/app.ts');
  config.databaseUrl = '';
  config.dataDir = path.join(dir, 'data', 'db');
  const db = await openDb();
  await prepare(db);
  await firstAccountCode(db);
  const file = path.join(dir, 'data', 'setup-code.txt');
  const code = fs.readFileSync(file, 'utf8').trim();
  const server = http.createServer(createApp(db, { template: async () => '<html></html>' }));
  const visitor = new Client(await listen(server));
  try {
    assert.equal((await visitor.call('GET', '/api/auth/me')).body.setup, true);
    const input = { email: 'owner@site.test', name: 'Owner', password: PASSWORD };
    assert.equal((await visitor.call('POST', '/api/auth/first-account', { ...input, code: 'wrong' })).status, 403);
    assert.equal((await visitor.call('POST', '/api/auth/first-account', { ...input, password: 'short', code })).status, 400);
    const made = await visitor.call('POST', '/api/auth/first-account', { ...input, code });
    assert.equal(made.status, 201);
    assert.equal(made.body.user.role, 'admin');
    assert.equal((await visitor.call('GET', '/api/admin/users')).status, 200);
    assert.equal(fs.existsSync(file), false);
    const other = new Client(visitor.base, '10.0.0.9');
    assert.equal((await other.call('GET', '/api/auth/me')).body.setup, false);
    assert.equal((await other.call('POST', '/api/auth/first-account', { ...input, email: 'b@site.test', code })).status, 403);
  } finally {
    server.closeAllConnections();
    server.close();
    await db.close();
  }
});
