import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import sharp from 'sharp';
import { Client, PASSWORD, png, start } from './helpers.ts';

let site: Awaited<ReturnType<typeof start>>;
let admin: Client;
let editor: Client;
let visitor: Client;
before(async () => {
  site = await start();
  admin = new Client(site.base, '10.0.0.2');
  editor = new Client(site.base, '10.0.0.3');
  visitor = new Client(site.base, '10.0.0.4');
  assert.equal((await admin.login('admin@site.test')).status, 200);
  assert.equal((await editor.login('editor@site.test')).status, 200);
});
after(() => site.stop());

const upload = (c: Client, data: Buffer, name = 'photo.png', path = '/api/admin/media') => c.call('POST', path, data, { 'x-file-name': encodeURIComponent(name) });
const bi = (s: string) => ({ ne: `${s} ने`, en: s });
const story = (images: unknown[]) => ({ title: bi('A new story'), dateLabel: bi('2026'), location: bi('Thimi'), summary: bi('Summary'), body: bi('Body'), images, sourceUrl: 'https://example.org/a', verifiedOn: '2026-12-01' });
const image = (id: string, main = false) => ({ src: `/uploads/${id}`, caption: bi('Caption'), kind: 'photo', credit: 'Tester', main });

test('every public page is served with its own head tags, and unknown pages are 404', async () => {
  const titles = new Set<string>();
  for (const path of ['/', '/agendas', '/bills', '/stories', '/media', '/timeline', '/constituency']) {
    const res = await visitor.call('GET', path);
    assert.equal(res.status, 200, path);
    titles.add(/<title>(.*?)<\/title>/.exec(res.body)![1]);
    assert.match(res.body, /rel="canonical" href="https:\/\/site\.test/);
  }
  assert.equal(titles.size, 7);
  assert.equal((await visitor.call('GET', '/nothing-here')).status, 404);
  assert.equal((await visitor.call('GET', '/missing.png')).status, 404);
});

test('sitemap and robots leave out the admin panel', async () => {
  const map = await visitor.call('GET', '/sitemap.xml');
  assert.equal(map.body.match(/<url>/g).length, 7);
  assert.doesNotMatch(map.body, /admin/);
  assert.match((await visitor.call('GET', '/robots.txt')).body, /Disallow: \/admin/);
  assert.match((await visitor.call('GET', '/admin')).body, /noindex/);
});

test('protected routes refuse visitors', async () => {
  const id = '00000000-0000-4000-8000-000000000000';
  const routes: [string, string][] = [
    ['GET', '/api/admin/preview'], ['GET', '/api/admin/entries?collection=stories'], ['POST', '/api/admin/entries'], ['PUT', `/api/admin/entries/${id}`], ['POST', `/api/admin/entries/${id}/publish`],
    ['DELETE', `/api/admin/entries/${id}`], ['POST', '/api/admin/reorder'], ['GET', '/api/admin/audit'], ['GET', '/api/admin/media'], ['POST', '/api/admin/media'], ['PATCH', `/api/admin/media/${id}`],
    ['DELETE', `/api/admin/media/${id}`], ['GET', `/api/admin/media/${id}/original`], ['POST', '/api/admin/media/cleanup'], ['POST', `/api/admin/media/${id}/illustrate`], ['GET', '/api/admin/messages'], ['PATCH', `/api/admin/messages/${id}`],
    ['GET', '/api/admin/users'], ['POST', '/api/admin/users'], ['PATCH', `/api/admin/users/${id}`], ['POST', '/api/auth/password'],
  ];
  for (const [method, path] of routes) assert.equal((await visitor.call(method, path, method === 'GET' ? undefined : {})).status, 401, `${method} ${path}`);
});

test('editors cannot use administrator actions', async () => {
  const id = '00000000-0000-4000-8000-000000000000';
  for (const [method, path] of [['GET', '/api/admin/users'], ['POST', '/api/admin/users'], ['GET', '/api/admin/audit'], ['DELETE', `/api/admin/entries/${id}`], ['DELETE', `/api/admin/messages/${id}`], ['POST', '/api/admin/media/cleanup']])
    assert.equal((await editor.call(method, path, method === 'GET' ? undefined : {})).status, 403, `${method} ${path}`);
});

test('changes need the CSRF token and must come from this site', async () => {
  const none = new Client(site.base, '10.0.0.5');
  none.cookie = editor.cookie;
  assert.equal((await none.call('POST', '/api/admin/entries', { collection: 'stories', data: {} })).status, 403);
  assert.equal((await editor.call('POST', '/api/admin/entries', { collection: 'stories', data: {} }, { origin: 'https://evil.test' })).status, 403);
  assert.equal((await visitor.call('POST', '/api/contact', {}, { 'sec-fetch-site': 'cross-site' })).status, 403);
});

test('login: cookie flags, wrong password, account lock and logout', async () => {
  const c = new Client(site.base, '10.0.1.1');
  const ok = await c.login('editor@site.test');
  assert.match(ok.headers.get('set-cookie')!, /HttpOnly/);
  assert.match(ok.headers.get('set-cookie')!, /SameSite=Lax/);
  assert.equal(ok.body.user.password_hash, undefined);
  const old = c.cookie;
  assert.equal((await c.call('POST', '/api/auth/logout', {})).status, 200);
  c.cookie = old;
  assert.equal((await c.call('GET', '/api/admin/entries?collection=stories')).status, 401);
  const bad = new Client(site.base, '10.0.1.2');
  const statuses = [];
  for (let i = 0; i < 9; i++) statuses.push((await bad.login('nobody@site.test', 'wrong')).status);
  assert.deepEqual(statuses, [...Array(8).fill(401), 429]);
});

test('an editor drafts, uploads, previews, publishes and changes a gallery', async () => {
  const ids: string[] = [];
  for (const color of ['#aa0000', '#00aa00', '#0000aa']) {
    const res = await upload(editor, await png(900, 600, color), 'भक्तपुर photo.png');
    assert.equal(res.status, 201);
    ids.push(res.body.id);
  }
  assert.equal((await visitor.call('GET', `/uploads/${ids[0]}`)).status, 404, 'an unused upload is private');
  assert.equal((await editor.call('GET', `/uploads/${ids[0]}`)).status, 200);

  const empty = await editor.call('POST', '/api/admin/entries', { collection: 'stories', data: {} });
  assert.equal(empty.status, 201);
  const refused = await editor.call('POST', `/api/admin/entries/${empty.body.id}/publish`, { version: empty.body.version });
  assert.equal(refused.status, 422);
  assert.ok(refused.body.errors.some((e: any) => e.path === 'title.ne'));

  const made = await editor.call('POST', '/api/admin/entries', { collection: 'stories', data: story([image(ids[0]), image(ids[1], true)]) });
  const mine = (c: any) => c.collections.stories.find((s: any) => s.id === made.body.id);
  assert.equal(mine((await visitor.call('GET', '/api/content')).body), undefined, 'a draft is not public');
  assert.ok(mine((await editor.call('GET', '/api/admin/preview')).body), 'a draft is in the preview');

  const live = await editor.call('POST', `/api/admin/entries/${made.body.id}/publish`, { version: made.body.version });
  assert.equal(live.status, 200);
  assert.equal(mine((await visitor.call('GET', '/api/content')).body).images[1].main, true);
  assert.equal((await visitor.call('GET', `/uploads/${ids[0]}`)).status, 200);

  const saved = await editor.call('PUT', `/api/admin/entries/${made.body.id}`, { version: live.body.version, data: story([image(ids[2], true), image(ids[1])]) });
  assert.equal(saved.body.changed, true);
  assert.equal(mine((await visitor.call('GET', '/api/content')).body).images[0].src, `/uploads/${ids[0]}`, 'the live version stays until publishing');
  assert.equal((await admin.call('PUT', `/api/admin/entries/${made.body.id}`, { version: live.body.version, data: story([]) })).status, 409, 'an old copy cannot overwrite newer work');
  const again = await editor.call('POST', `/api/admin/entries/${made.body.id}/publish`, { version: saved.body.version });
  assert.deepEqual(mine((await visitor.call('GET', '/api/content')).body).images.map((x: any) => x.src), [`/uploads/${ids[2]}`, `/uploads/${ids[1]}`]);
  assert.equal((await visitor.call('GET', `/uploads/${ids[0]}`)).status, 404, 'a removed image is private again');
  assert.equal((await editor.call('DELETE', `/api/admin/media/${ids[1]}`)).status, 409, 'an image in use cannot be deleted');

  const off = await editor.call('POST', `/api/admin/entries/${made.body.id}/unpublish`, { version: again.body.version });
  assert.equal(mine((await visitor.call('GET', '/api/content')).body), undefined);
  const arch = await editor.call('POST', `/api/admin/entries/${made.body.id}/archive`, { version: off.body.version });
  assert.equal(arch.body.status, 'archived');
  assert.equal((await editor.call('PUT', `/api/admin/entries/${made.body.id}`, { version: arch.body.version, data: story([]) })).status, 409);
  assert.equal((await admin.call('DELETE', `/api/admin/entries/${made.body.id}`)).status, 200);
  const log = (await admin.call('GET', '/api/admin/audit')).body.items.map((x: any) => x.action);
  for (const a of ['content.created', 'content.publish', 'content.unpublish', 'content.archive', 'content.deleted', 'media.uploaded']) assert.ok(log.includes(a), a);
});

test('order, search, filters and settings', async () => {
  const list = async () => (await editor.call('GET', '/api/admin/entries?collection=agendas')).body.items.map((x: any) => x.id);
  const first = await list();
  await editor.call('POST', '/api/admin/reorder', { collection: 'agendas', id: first[0], direction: 1 });
  const next = await list();
  assert.deepEqual(next.slice(0, 2), [first[1], first[0]]);
  assert.deepEqual((await visitor.call('GET', '/api/content')).body.collections.agendas.slice(0, 2).map((x: any) => x.id), next.slice(0, 2));
  assert.equal((await editor.call('GET', '/api/admin/entries?collection=agendas&q=zzzzzz')).body.total, 0);
  const all = (await editor.call('GET', '/api/admin/entries?collection=agendas')).body;
  const { category } = all.items[0].draft;
  const some = (await editor.call('GET', `/api/admin/entries?collection=agendas&category=${category}`)).body;
  assert.equal(some.total, all.items.filter((x: any) => x.draft.category === category).length);
  assert.equal((await editor.call('GET', "/api/admin/entries?collection=agendas&q=%25'--")).status, 200);

  const s = (await editor.call('GET', '/api/admin/settings/parliament')).body;
  const bad = await editor.call('PUT', `/api/admin/entries/${s.id}`, { version: s.version, data: { ...s.draft, houseAttended: 999 } });
  assert.equal(bad.status, 422);
  assert.equal((await editor.call('POST', `/api/admin/entries/${s.id}/archive`, { version: s.version })).status, 400);
});

test('uploads are checked by content', async () => {
  assert.equal((await upload(editor, Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><script>alert(1)</script></svg>'), 'x.png')).status, 422);
  assert.equal((await upload(editor, Buffer.from('<html>'), 'x.jpg')).status, 422);
  assert.equal((await upload(editor, await png(50, 50))).status, 422);
  assert.equal((await upload(editor, (await png()).subarray(0, 400))).status, 422);
  assert.equal((await upload(editor, Buffer.alloc(11 * 1024 * 1024))).status, 413);
  assert.equal((await upload(visitor, await png())).status, 401);
  const rotated = await sharp({ create: { width: 800, height: 400, channels: 3, background: 'red' } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
  const res = await upload(editor, rotated, '../../evil"\r\nname.jpg');
  assert.deepEqual([res.body.width, res.body.height], [400, 800]);
  assert.doesNotMatch(res.body.filename, /[\/"\r\n]/);
  const back = await editor.call('GET', `/api/admin/media/${res.body.id}/original`);
  assert.ok(back.body.equals(rotated), 'the original is kept byte for byte');
  assert.match(back.headers.get('content-disposition')!, /^attachment/);
  assert.equal((await sharp((await editor.call('GET', `/uploads/${res.body.id}?w=100`)).body).metadata()).exif, undefined, 'camera data is dropped');
});

test('an uploaded illustration needs approval before publication', async () => {
  const src = (await upload(editor, await png())).body;
  assert.equal((await editor.call('POST', `/api/admin/media/${src.id}/illustrate`, {})).status, 409, 'no service is connected');
  const art = (await upload(editor, await png(900, 600, '#2255ff'), 'art.png', `/api/admin/media/${src.id}/illustration`)).body;
  assert.equal(art.illustration_status, 'review');
  const made = (await editor.call('POST', '/api/admin/entries', { collection: 'stories', data: story([image(art.id)]) })).body;
  assert.equal((await editor.call('POST', `/api/admin/entries/${made.id}/publish`, { version: made.version })).status, 422);
  await editor.call('POST', `/api/admin/media/${art.id}/approve`, {});
  assert.equal((await editor.call('POST', `/api/admin/entries/${made.id}/publish`, { version: made.version })).status, 200);
  assert.equal((await editor.call('DELETE', `/api/admin/media/${src.id}`)).status, 409, 'the original of a used illustration is kept');
});

test('cleanup removes only old, unused images', async () => {
  const fresh = (await upload(editor, await png())).body.id;
  const old = (await upload(editor, await png())).body.id;
  await site.db.query("UPDATE media SET created_at = now() - interval '3 days' WHERE id = $1 OR id IN (SELECT illustration_of FROM media)", [old]);
  const list = (await admin.call('POST', '/api/admin/media/cleanup', {})).body.items.map((x: any) => x.id);
  assert.deepEqual(list, [old]);
  assert.equal((await admin.call('POST', '/api/admin/media/cleanup', { confirm: true, ids: [old, fresh] })).body.deleted, 1);
  assert.equal((await editor.call('GET', `/uploads/${fresh}`)).status, 200);
});

const message = { name: 'Test Person', phone: '+977 9800000000', email: '', municipality: 'thimi', ward: '4', topic: 'land', message: 'यो परीक्षण सन्देश हो।', consent: true, language: 'ne', website: '' };
test('contact messages are stored, validated and limited', async () => {
  const c = new Client(site.base, '10.0.2.1');
  const sent = await c.call('POST', '/api/contact', message);
  assert.equal(sent.status, 201);
  const inbox = (await editor.call('GET', '/api/admin/messages')).body;
  assert.equal(inbox.items[0].body, message.message);
  assert.equal(inbox.items[0].id.slice(0, 8).toUpperCase(), sent.body.reference);
  assert.equal((await editor.call('PATCH', `/api/admin/messages/${inbox.items[0].id}`, { status: 'resolved', note: 'done' })).body.status, 'resolved');
  const bad = await c.call('POST', '/api/contact', { ...message, phone: 'abc', consent: false });
  assert.deepEqual(bad.body.errors.map((e: any) => e.path), ['phone', 'consent']);
  const bot = await c.call('POST', '/api/contact', { ...message, website: 'x' });
  assert.equal(bot.status, 400);
  assert.equal(bot.body.stored, undefined);
  for (let i = 0; i < 4; i++) await c.call('POST', '/api/contact', message);
  assert.equal((await c.call('POST', '/api/contact', message)).status, 429);
  assert.equal((await site.db.query('SELECT count(*)::int AS n FROM messages'))[0].n, 5);
});

test('accounts: reset, turn off, and the last administrator is protected', async () => {
  const made = (await admin.call('POST', '/api/admin/users', { email: 'temp@site.test', name: 'Temp', role: 'editor', password: PASSWORD })).body;
  const temp = new Client(site.base, '10.0.3.1');
  await temp.login('temp@site.test');
  await admin.call('PATCH', `/api/admin/users/${made.id}`, { active: false });
  assert.equal((await temp.call('GET', '/api/admin/entries?collection=stories')).status, 401);
  assert.equal((await temp.login('temp@site.test')).status, 401);
  const users = (await admin.call('GET', '/api/admin/users')).body.items;
  assert.ok(users.every((u: any) => !('password_hash' in u)));
  assert.equal((await admin.call('PATCH', `/api/admin/users/${users.find((u: any) => u.role === 'admin').id}`, { role: 'editor' })).status, 400);
  assert.equal((await admin.call('POST', '/api/admin/users', { email: 'x@site.test', role: 'admin', password: 'short' })).status, 400);
});

test('page data cannot break out of its script tag', async () => {
  const s = (await editor.call('GET', '/api/admin/settings/chat')).body;
  const evil = '</script><script>alert(1)</script>';
  const saved = (await editor.call('PUT', `/api/admin/entries/${s.id}`, { version: s.version, data: { ...s.draft, greeting: { ne: evil, en: evil } } })).body;
  assert.equal((await editor.call('POST', `/api/admin/entries/${s.id}/publish`, { version: saved.version })).status, 200);
  assert.ok(!(await visitor.call('GET', '/')).body.includes('<script>alert(1)'));
});
