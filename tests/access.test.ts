import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Client, start } from './helpers.ts';

let site: Awaited<ReturnType<typeof start>>;
let admin: Client;
before(async () => { site = await start(); admin = new Client(site.base, '10.1.0.1'); await admin.login('admin@site.test'); });
after(() => site.stop());

const enter = async (ip: string, password: string, next = '/agendas', headers = {}) => {
  const res = await fetch(`${site.base}/api/site-access`, { method: 'POST', redirect: 'manual', headers: { 'x-forwarded-for': ip, 'content-type': 'application/x-www-form-urlencoded', ...headers }, body: new URLSearchParams({ password, next }) });
  return { status: res.status, location: res.headers.get('location'), cookie: res.headers.get('set-cookie')?.split(';')[0] ?? '', body: await res.text() };
};
const BLOCKED = ['/agendas', '/AGENDAS', '/nothing', '/api/content', '/API/content', '/api/chat', '/sitemap.xml', '/maps/x.svg', '/art/x', '/assets/x', '/media/x/y', '/uploads/zz', '/uploads/', '/index.html', '/template.html', '/administrator', '/%61gendas', '//agendas', '/admin/../agendas'];

test('protection is off at first and needs a password to turn on', async () => {
  const visitor = new Client(site.base, '10.1.0.2');
  assert.equal((await visitor.call('GET', '/')).status, 200);
  assert.deepEqual((await admin.call('GET', '/api/admin/site-access')).body, { enabled: false, hasPassword: false });
  assert.equal((await admin.call('PUT', '/api/admin/site-access', { enabled: true })).status, 400);
  assert.equal((await admin.call('PUT', '/api/admin/site-access', { enabled: true, password: 'short' })).status, 400);
  const editor = new Client(site.base, '10.1.0.3');
  await editor.login('editor@site.test');
  assert.equal((await editor.call('PUT', '/api/admin/site-access', { enabled: true, password: 'trial-pass' })).status, 403);
  assert.equal((await visitor.call('PUT', '/api/admin/site-access', { enabled: true, password: 'trial-pass' })).status, 401);
});

test('visitors see only the home page, the password opens the site, and staff keep access', async () => {
  assert.deepEqual((await admin.call('PUT', '/api/admin/site-access', { enabled: true, password: 'trial-pass' })).body, { enabled: true, hasPassword: true });
  const visitor = new Client(site.base, '10.1.0.4');
  for (const path of BLOCKED) {
    const res = await visitor.call('GET', path);
    assert.equal(res.status, 401, path);
    assert.doesNotMatch(JSON.stringify(res.body), /site-content/, path);
  }
  const page = await visitor.call('GET', '/agendas');
  assert.match(page.body, /पासवर्ड चाहिन्छ/);
  assert.match(page.body, /name="next" value="\/agendas"/);
  assert.equal(page.headers.get('cache-control'), 'no-store');
  assert.match((await visitor.call('GET', '/stories?item=a-1&x=2')).body, /name="next" value="\/stories\?item=a-1&amp;x=2"/);
  for (const path of ['/art/x.webp', '/ART/x.webp', '/uploads/00000000-0000-4000-8000-000000000000', '/admin/x', '/api/admin/x', '/api/auth/x']) assert.doesNotMatch(JSON.stringify((await visitor.call('GET', path)).body), /site-content/, path);
  const home = await visitor.call('GET', '/');
  assert.equal(home.status, 200);
  assert.equal(home.headers.get('cache-control'), 'private, no-store');
  const content = JSON.parse(/type="application\/json">(.*?)<\/script>/s.exec(home.body)![1]);
  assert.equal(content.locked, true);
  for (const key of ['timeline', 'municipalities', 'sectors', 'gallery', 'replies']) assert.deepEqual(content.collections[key], [], key);
  assert.ok(content.collections.stories.length && content.collections.stories.every((x: any) => !x.body.ne && !x.summary.ne && x.images.length === 1));
  assert.equal((await visitor.call('POST', '/api/contact', {})).status, 422);
  assert.equal((await visitor.call('POST', '/', {})).status, 401);
  for (const path of ['/admin', '/api/health', '/api/auth/me']) assert.equal((await visitor.call('GET', path)).status, 200, path);
  assert.equal((await admin.call('GET', '/agendas')).status, 200);

  assert.equal((await enter('10.1.0.5', 'not-it')).status, 401);
  assert.equal((await enter('10.1.0.5', 'trial-pass', '/', { origin: 'https://evil.test' })).status, 403);
  const ok = await enter('10.1.0.5', 'trial-pass');
  assert.equal(ok.status, 303);
  assert.equal(ok.location, '/agendas');
  for (const bad of ['https://evil.test', '//evil.test', '/\\evil.test', '/"><script>']) assert.equal((await enter('10.1.0.6', 'trial-pass', bad)).location, '/', bad);
  const trial = new Client(site.base, '10.1.0.5');
  trial.cookie = ok.cookie;
  const seen = await trial.call('GET', '/agendas');
  assert.equal(seen.status, 200);
  assert.equal(seen.headers.get('cache-control'), 'private, no-store');
  assert.equal((await trial.call('GET', '/api/content')).status, 200);
  assert.equal((await trial.call('GET', '/api/admin/messages')).status, 401);
  const [name, value] = ok.cookie.split('=');
  trial.cookie = `${name}=${Number(value.split('.')[0]) + 1}.${value.split('.')[1]}`;
  assert.equal((await trial.call('GET', '/agendas')).status, 401);

  await admin.call('PUT', '/api/admin/site-access', { enabled: true, password: 'another-pass' });
  trial.cookie = ok.cookie;
  assert.equal((await trial.call('GET', '/agendas')).status, 401, 'a new password ends earlier trial views');
});

test('guessing is limited, and turning protection off opens the site', async () => {
  let last = 0;
  for (let i = 0; i < 11; i++) last = (await enter('10.1.0.7', `guess-${i}-xx`)).status;
  assert.equal(last, 429);
  assert.deepEqual((await admin.call('PUT', '/api/admin/site-access', { enabled: false })).body, { enabled: false, hasPassword: true });
  assert.equal((await new Client(site.base, '10.1.0.8').call('GET', '/agendas')).status, 200);
  const log = JSON.stringify((await admin.call('GET', '/api/admin/audit')).body);
  assert.match(log, /site\.protection_on/);
  assert.doesNotMatch(log, /trial-pass|another-pass/);
});
