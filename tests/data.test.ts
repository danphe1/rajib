import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { Client, listen, png, start } from './helpers.ts';
import wards from '../src/lib/wards.json' with { type: 'json' };

test('the starting content is valid and every local image exists', async () => {
  const { COLLECTIONS, SETTINGS, validateEntry } = await import('../shared/schema.ts');
  const site = await start();
  try {
    const rows = await site.db.query('SELECT collection, slug, published FROM entries');
    for (const r of rows) assert.deepEqual(validateEntry(r.collection, r.slug, r.published, true).errors, [], `${r.collection}/${r.slug}`);
    assert.equal(rows.filter((r) => r.collection === 'settings').length, SETTINGS.length);
    for (const c of COLLECTIONS) assert.ok(rows.some((r) => r.collection === c.key), c.key);
    for (const m of JSON.stringify(rows).matchAll(/"(\/(?:art|media|maps)\/[^"]+|\/rajib-portrait\.webp)"/g)) assert.ok(fs.existsSync(path.join('public', m[1])), m[1]);
    const { imageSources } = await import('../shared/images.ts');
    for (const m of new Set([...JSON.stringify(rows).matchAll(/"(\/art\/[^"]+)"/g)].map((x) => x[1]))) {
      const s: any = imageSources(m);
      for (const url of [s.src, ...(s.srcSet ?? '').split(',').map((x: string) => x.trim().split(' ')[0])].filter(Boolean)) assert.ok(fs.existsSync(path.join('public', url)), url);
    }
  } finally { await site.stop(); }
});

test('ward counts: Madhyapur Thimi 9, Suryabinayak 10, no duplicates', () => {
  assert.ok(JSON.stringify(wards).length > 10_000);
  const geo = JSON.parse(fs.readFileSync('public/maps/bhaktapur-2-wards.geojson', 'utf8'));
  const numbers = (name: string) => geo.features.filter((f: any) => f.properties.municipality === name).map((f: any) => f.properties.ward).sort((a: number, b: number) => a - b);
  assert.deepEqual(numbers('Madhyapur Thimi'), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual(numbers('Suryabinayak'), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(geo.features.length, 19);
});

test('a backup restores into an empty database and is refused by a full one', async () => {
  const { exportBackup, restoreBackup } = await import('../server/backup.ts');
  const { migrate, openDb } = await import('../server/db.ts');
  const site = await start();
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'backup-')), 'b.json.gz');
  const c = new Client(site.base);
  await c.login('admin@site.test');
  const up = (await c.call('POST', '/api/admin/media', await png())).body;
  const art = (await c.call('POST', `/api/admin/media/${up.id}/illustration`, await png(900, 600, '#22f'))).body;
  await c.call('POST', '/api/contact', { name: 'A B', phone: '9800000000', municipality: 'other', topic: 'other', message: 'सन्देश message text', consent: true });
  const dump = async (db: typeof site.db) => {
    const out: any = {};
    for (const t of ['users', 'entries', 'messages', 'audit_log']) out[t] = (await db.query(`SELECT to_jsonb(x) AS r FROM ${t} x ORDER BY id`)).map((r) => r.r);
    out.media = (await db.query('SELECT to_jsonb(m) AS r FROM media m ORDER BY id')).map((r) => r.r);
    out.blobs = await db.query('SELECT media_id, variant, md5(data) AS sum FROM media_blobs ORDER BY media_id, variant');
    return out;
  };
  await exportBackup(site.db, file);
  await assert.rejects(restoreBackup(site.db, file), /not empty/);
  const want = await dump(site.db);
  assert.equal(want.media.length, 2);
  await site.stop();
  const fresh = await openDb();
  if (process.env.TEST_DATABASE_URL) await fresh.exec('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  await migrate(fresh);
  await restoreBackup(fresh, file);
  assert.deepEqual(await dump(fresh), want);
  assert.ok(art.id);
  await fresh.query("INSERT INTO audit_log(user_email, action, target, detail) VALUES ('x','after.restore','','')");
  await fresh.close();
});

test('the photo importer takes only freely licensed pictures and leaves a draft', async () => {
  const file = await png(1200, 800);
  const licences: Record<string, string> = { 'File:Free.jpg': 'CC BY-SA 4.0', 'File:Closed.jpg': 'CC BY-NC 2.0' };
  const commons = http.createServer((req, res) => {
    const url = new URL(req.url!, 'http://x');
    if (url.pathname === '/img') return res.writeHead(200, { 'content-type': 'image/png' }).end(file);
    const title = url.searchParams.get('titles')!;
    const base = `http://${req.headers.host}`;
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ query: { pages: licences[title]
      ? { 1: { imageinfo: [{ url: `${base}/img`, descriptionurl: 'https://commons.wikimedia.org/wiki/x', extmetadata: { LicenseShortName: { value: licences[title] }, Artist: { value: '<a href="x">A. Photographer</a>' } } }] } }
      : { '-1': { missing: '' } } } }));
  });
  process.env.COMMONS_API = `${await listen(commons)}/api`;
  const { importPhotos } = await import('../server/photos.ts');
  const site = await start();
  try {
    await importPhotos(site.db, ['File:Free.jpg', 'File:Closed.jpg', 'File:Gone.jpg']);
    const [group] = await site.db.query("SELECT * FROM entries WHERE collection = 'gallery' AND status = 'draft'");
    assert.equal(group.draft.images.length, 1);
    assert.match(group.draft.images[0].credit, /A\. Photographer · CC BY-SA 4\.0/);
    assert.equal(group.published, null);
  } finally { await site.stop(); commons.closeAllConnections(); commons.close(); }
});
