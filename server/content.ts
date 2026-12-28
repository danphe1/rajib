import { Router } from 'express';
import { COLLECTIONS, findDef, SETTINGS, validateEntry } from '../shared/schema.ts';
import type { SiteContent } from '../shared/types.ts';
import { staff, adminOnly } from './auth.ts';
import type { Db, Queryable } from './db.ts';
import { audit, HttpError, likeText, paging, uuidParam, wrap } from './http.ts';

function assemble(rows: { id: string; collection: string; slug: string; data: any }[]): SiteContent {
  const settings: any = {};
  const collections: any = Object.fromEntries(COLLECTIONS.map((c) => [c.key, []]));
  for (const row of rows) {
    if (row.collection === 'settings') settings[row.slug] = row.data;
    else collections[row.collection]?.push({ ...row.data, id: row.id, slug: row.slug });
  }
  const missing = SETTINGS.filter((s) => !settings[s.key]).map((s) => s.key);
  if (missing.length) throw new HttpError(503, `The site content is not ready (missing: ${missing.join(', ')}). Run "npm run db:setup".`);
  return { settings, collections };
}

export const publicContent = async (db: Queryable) =>
  assemble(await db.query("SELECT id, collection, slug, published AS data FROM entries WHERE status = 'published' ORDER BY collection, position, created_at") as any);

/** Drafts laid over the live site, for signed-in preview only. */
export const previewContent = async (db: Queryable) =>
  assemble(await db.query("SELECT id, collection, slug, draft AS data FROM entries WHERE status <> 'archived' ORDER BY collection, position, created_at") as any);

/** Only what the home page shows. The rest must not reach a visitor who has not entered the trial password. */
export function homeOnly({ settings, collections: c }: SiteContent): SiteContent {
  const nothing = { ne: '', en: '' };
  const media = ['writing', 'parliament', 'news'].flatMap((tab) => c.media.filter((m) => m.homeTab === tab).slice(0, 3));
  return {
    locked: true,
    settings: { ...settings, constituency: {} as SiteContent['settings']['constituency'] },
    collections: {
      agendas: c.agendas.filter((a) => a.featured).map((a) => ({ ...a, summary: nothing, details: { ne: [], en: [] } })),
      records: c.records.filter((r) => r.type === 'responsibility').slice(0, 4).map((r) => ({ ...r, points: { ne: [], en: [] } })),
      stories: c.stories.map((s) => ({ ...s, summary: nothing, body: nothing, images: s.images.filter((i) => i === (s.images.find((x) => x.main) ?? s.images[0])) })),
      media: c.media.filter((m) => m.interview || media.includes(m)).map((m) => ({ ...m, body: nothing })),
      timeline: [], municipalities: [], sectors: [], gallery: [], replies: [],
    },
  };
}

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const titleOf = (def: { titleField: string }, data: any) => {
  const t = data?.[def.titleField];
  return typeof t === 'string' ? t : t?.en || t?.ne || '';
};

export function contentRoutes(db: Db) {
  const r = Router();
  r.use(staff);

  r.get('/preview', wrap(async (_req, res) => res.json(await previewContent(db))));

  r.get('/entries', wrap(async (req, res) => {
    const collection = String(req.query.collection ?? '');
    const def = COLLECTIONS.find((c) => c.key === collection);
    if (!def) throw new HttpError(400, 'Unknown content type.');
    const { page, size, offset } = paging(req);
    const params: unknown[] = [collection];
    let where = 'collection = $1';
    const status = String(req.query.status ?? '');
    if (['draft', 'published', 'archived'].includes(status)) where += ` AND status = $${params.push(status)}`;
    else where += " AND status <> 'archived'";
    if (req.query.q) where += ` AND draft::text ILIKE $${params.push(likeText(req.query.q))}`;
    if (req.query.category && def.filterField) where += ` AND draft->>'${def.filterField}' = $${params.push(String(req.query.category))}`;
    const [{ total }] = await db.query(`SELECT count(*)::int AS total FROM entries WHERE ${where}`, params);
    const items = await db.query(
      `SELECT id, slug, status, position, version, draft, published IS NOT NULL AND draft <> published AS changed, updated_at, published_at
       FROM entries WHERE ${where} ORDER BY position, created_at LIMIT ${size} OFFSET ${offset}`, params);
    res.json({ items, total, page, size });
  }));

  r.get('/settings/:slug', wrap(async (req, res) => {
    const [row] = await db.query("SELECT *, published IS NOT NULL AND draft <> published AS changed FROM entries WHERE collection = 'settings' AND slug = $1", [req.params.slug]);
    if (!row) throw new HttpError(404, 'Not found.');
    res.json(row);
  }));

  r.get('/entries/:id', wrap(async (req, res) => {
    const [row] = await db.query('SELECT *, published IS NOT NULL AND draft <> published AS changed FROM entries WHERE id = $1', [uuidParam(req)]);
    if (!row) throw new HttpError(404, 'Not found.');
    res.json(row);
  }));

  r.post('/entries', wrap(async (req, res) => {
    const collection = String(req.body?.collection ?? '');
    const def = COLLECTIONS.find((c) => c.key === collection);
    if (!def) throw new HttpError(400, 'Unknown content type.');
    const { value, errors } = validateEntry(collection, '', req.body?.data, false);
    if (errors.length) throw new HttpError(422, 'Please correct the marked fields.', errors);
    const slug = `${slugify(titleOf(def, value)) || def.key}-${Math.random().toString(36).slice(2, 7)}`;
    const row = await db.tx(async (q) => {
      const [made] = await q.query(
        `INSERT INTO entries(collection, slug, draft, position, updated_by)
         VALUES ($1,$2,$3::jsonb,(SELECT COALESCE(max(position),0)+1 FROM entries WHERE collection = $1),$4) RETURNING *`,
        [collection, slug, JSON.stringify(value), req.user!.id]);
      await audit(q, req.user!, 'content.created', `${collection}/${slug}`, titleOf(def, value));
      return made;
    });
    res.status(201).json(row);
  }));

  r.put('/entries/:id', wrap(async (req, res) => {
    const id = uuidParam(req);
    const [cur] = await db.query('SELECT collection, slug, status FROM entries WHERE id = $1', [id]);
    if (!cur) throw new HttpError(404, 'Not found.');
    if (cur.status === 'archived') throw new HttpError(409, 'Restore this item before you edit it.');
    const { value, errors } = validateEntry(cur.collection, cur.slug, req.body?.data, false);
    if (errors.length) throw new HttpError(422, 'Please correct the marked fields.', errors);
    const [row] = await db.query(
      'UPDATE entries SET draft = $2::jsonb, version = version + 1, updated_at = now(), updated_by = $3 WHERE id = $1 AND version = $4 RETURNING *, published IS NOT NULL AND draft <> published AS changed',
      [id, JSON.stringify(value), req.user!.id, Number(req.body?.version)]);
    if (!row) throw new HttpError(409, 'Someone else changed this item. Reload it before you save, so their work is not lost.');
    res.json(row);
  }));

  r.post('/entries/:id/:action', wrap(async (req, res) => {
    const id = uuidParam(req);
    const action = req.params.action;
    const row = await db.tx(async (q) => {
      const [cur] = await q.query('SELECT * FROM entries WHERE id = $1 FOR UPDATE', [id]);
      if (!cur) throw new HttpError(404, 'Not found.');
      if (Number(req.body?.version) !== cur.version) throw new HttpError(409, 'Someone else changed this item. Reload it first.');
      const def = findDef(cur.collection, cur.slug)!;
      const isSettings = cur.collection === 'settings';
      let set: string;
      if (action === 'publish') {
        if (cur.status === 'archived') throw new HttpError(409, 'Restore this item before you publish it.');
        const { value, errors } = validateEntry(cur.collection, cur.slug, cur.draft, true);
        if (errors.length) throw new HttpError(422, 'This cannot be published yet. Please complete the marked fields.', errors);
        await checkUploads(q, value);
        set = "status = 'published', published = draft, published_at = now()";
      } else if (action === 'unpublish' && !isSettings && cur.status === 'published') set = "status = 'draft', published = NULL";
      else if (action === 'archive' && !isSettings) set = "status = 'archived', published = NULL";
      else if (action === 'restore' && cur.status === 'archived') set = "status = 'draft'";
      else if (action === 'discard' && cur.published) set = 'draft = published';
      else throw new HttpError(400, 'This action is not available for this item.');
      const [next] = await q.query(`UPDATE entries SET ${set}, version = version + 1, updated_at = now(), updated_by = $2 WHERE id = $1 RETURNING *, false AS changed`, [id, req.user!.id]);
      await audit(q, req.user!, `content.${action}`, `${cur.collection}/${cur.slug}`, titleOf(def, cur.draft));
      return next;
    });
    res.json(row);
  }));

  r.post('/reorder', wrap(async (req, res) => {
    const { collection, id, direction } = req.body ?? {};
    if (!COLLECTIONS.some((c) => c.key === collection) || ![1, -1].includes(direction)) throw new HttpError(400, 'Unknown order change.');
    await db.tx(async (q) => {
      const rows = await q.query("SELECT id FROM entries WHERE collection = $1 AND status <> 'archived' ORDER BY position, created_at FOR UPDATE", [collection]);
      const from = rows.findIndex((x) => x.id === id);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= rows.length) return;
      [rows[from], rows[to]] = [rows[to], rows[from]];
      for (const [i, x] of rows.entries()) await q.query('UPDATE entries SET position = $2 WHERE id = $1', [x.id, i + 1]);
      await audit(q, req.user!, 'content.reordered', collection);
    });
    res.json({ ok: true });
  }));

  r.delete('/entries/:id', adminOnly, wrap(async (req, res) => {
    const [row] = await db.query("DELETE FROM entries WHERE id = $1 AND status = 'archived' AND collection <> 'settings' RETURNING collection, slug", [uuidParam(req)]);
    if (!row) throw new HttpError(409, 'Only archived items can be deleted.');
    await audit(db, req.user!, 'content.deleted', `${row.collection}/${row.slug}`);
    res.json({ ok: true });
  }));

  r.get('/audit', adminOnly, wrap(async (req, res) => {
    const { page, size, offset } = paging(req, 50);
    const [{ total }] = await db.query('SELECT count(*)::int AS total FROM audit_log');
    res.json({ items: await db.query(`SELECT id::text, at, user_email, action, target, detail FROM audit_log ORDER BY id DESC LIMIT ${size} OFFSET ${offset}`), total, page, size });
  }));
  return r;
}

export const uploadIds = (data: unknown) => [...new Set([...JSON.stringify(data).matchAll(/\/uploads\/([0-9a-f-]{36})/g)].map((m) => m[1]))];

async function checkUploads(q: Queryable, data: unknown) {
  const ids = uploadIds(data);
  if (!ids.length) return;
  const rows = await q.query('SELECT id, illustration_of, illustration_status FROM media WHERE id = ANY($1::uuid[])', [ids]);
  if (rows.length < ids.length) throw new HttpError(422, 'An image in this item was deleted from the library. Choose another one.');
  if (rows.some((m) => m.illustration_of && m.illustration_status !== 'approved')) throw new HttpError(422, 'An illustrated image in this item is still waiting for review. Approve it in the library first.');
}
