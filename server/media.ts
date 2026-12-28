import express, { Router } from 'express';
import sharp, { type Metadata } from 'sharp';
import { config, illustrationConfigured } from './config.ts';
import { adminOnly, staff, type User } from './auth.ts';
import type { Db, Queryable } from './db.ts';
import { generate, ProviderError } from './gemini.ts';
import { audit, HttpError, isUuid, likeText, paging, rateLimit, uuidParam, wrap } from './http.ts';
import { isWebUrl } from '../shared/schema.ts';

export const WIDTHS = [400, 800, 1600, 2400];
const MIME: Record<string, string> = { jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
sharp.concurrency(2);

export async function processImage(data: Buffer, kind: 'photo' | 'illustration') {
  let meta: Metadata;
  try {
    meta = await sharp(data, { limitInputPixels: 60_000_000 }).metadata();
  } catch {
    throw new HttpError(422, 'This file is not a readable image. Use a JPEG, PNG or WebP file.');
  }
  const mime = MIME[meta.format ?? ''];
  if (!mime) throw new HttpError(422, 'Use a JPEG, PNG or WebP file.');
  if (meta.width! < 200 || meta.height! < 200) throw new HttpError(422, 'This image is too small. Use one that is at least 200 by 200 pixels.');
  // autoOrient applies the camera rotation. Re-encoding also drops location and camera data.
  const swap = (meta.orientation ?? 1) >= 5;
  const width = swap ? meta.height! : meta.width!;
  const height = swap ? meta.width! : meta.height!;
  const sizes = WIDTHS.filter((w) => w < width);
  if (sizes.length < WIDTHS.length) sizes.push(Math.min(width, WIDTHS.at(-1)!));
  try {
    const variants: { variant: string; mime: string; data: Buffer }[] = [];
    for (const w of new Set(sizes)) {
      const out = await sharp(data, { limitInputPixels: 60_000_000 }).autoOrient().resize({ width: w, withoutEnlargement: true })
        .webp({ quality: kind === 'illustration' ? 90 : 84, smartSubsample: true }).toBuffer();
      variants.push({ variant: `w${w}`, mime: 'image/webp', data: out });
    }
    return { mime, width, height, variants };
  } catch {
    throw new HttpError(422, 'This image is damaged and could not be processed.');
  }
}

type MediaInput = { filename: string; kind: 'photo' | 'illustration'; illustrationOf?: string; status?: string; credit?: string; license?: string; sourceUrl?: string; caption?: unknown };

export async function saveMedia(q: Queryable, data: Buffer, input: MediaInput, user: User | null) {
  const img = await processImage(data, input.kind);
  const name = input.filename.replace(/[^\p{L}\p{M}\p{N}._ -]/gu, '_').slice(-120) || 'image';
  const [row] = await q.query(
    `INSERT INTO media(filename, mime, bytes, width, height, kind, illustration_of, illustration_status, credit, license, source_url, caption, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,$13) RETURNING *`,
    [name, img.mime, data.length, img.width, img.height, input.kind, input.illustrationOf ?? null, input.status ?? 'none',
      input.credit ?? '', input.license ?? '', input.sourceUrl ?? '', JSON.stringify(input.caption ?? { ne: '', en: '' }), user?.id ?? null]);
  for (const v of [{ variant: 'original', mime: img.mime, data }, ...img.variants]) {
    await q.query('INSERT INTO media_blobs(media_id, variant, mime, data) VALUES ($1,$2,$3,$4)', [row.id, v.variant, v.mime, v.data]);
  }
  return row;
}

const USED = (column: string) => `EXISTS (SELECT 1 FROM entries e WHERE e.${column}::text LIKE '%/uploads/' || m.id || '%')`;
const LIST = `m.id, m.filename, m.mime, m.bytes, m.width, m.height, m.kind, m.alt, m.caption, m.credit, m.license, m.source_url,
  m.illustration_of, m.illustration_status, m.illustration_error, m.created_at, ${USED('draft')} OR ${USED('published')} AS used`;

export function mediaRoutes(db: Db) {
  const r = Router();
  r.use(staff);
  const raw = express.raw({ type: ['image/*', 'application/octet-stream'], limit: `${config.maxUploadMb}mb` });
  const body = (req: express.Request) => {
    if (!Buffer.isBuffer(req.body) || !req.body.length) throw new HttpError(400, 'The upload was empty. Choose an image file.');
    return req.body;
  };
  const fileName = (req: express.Request) => {
    try { return decodeURIComponent(String(req.headers['x-file-name'] ?? 'image')); } catch { return 'image'; }
  };

  r.get('/', wrap(async (req, res) => {
    const { page, size, offset } = paging(req, 24);
    const params: unknown[] = [];
    let where = 'true';
    if (req.query.q) {
      const p = params.push(likeText(req.query.q));
      where += ` AND (filename ILIKE $${p} OR caption::text ILIKE $${p} OR credit ILIKE $${p})`;
    }
    if (['photo', 'illustration'].includes(String(req.query.kind))) where += ` AND kind = $${params.push(req.query.kind)}`;
    if (req.query.review) where += " AND illustration_status = 'review'";
    const [{ total }] = await db.query(`SELECT count(*)::int AS total FROM media WHERE ${where}`, params);
    const items = await db.query(`SELECT ${LIST} FROM media m WHERE ${where} ORDER BY created_at DESC, id LIMIT ${size} OFFSET ${offset}`, params);
    res.json({ items, total, page, size, maxUploadMb: config.maxUploadMb, illustrationService: illustrationConfigured() });
  }));

  r.post('/', raw, wrap(async (req, res) => {
    await rateLimit(db, 'upload', req.user!.id, 200, 3600);
    const kind = req.query.kind === 'illustration' ? 'illustration' : 'photo';
    const row = await db.tx((q) => saveMedia(q, body(req), { filename: fileName(req), kind }, req.user!));
    await audit(db, req.user!, 'media.uploaded', row.id, row.filename);
    res.status(201).json(row);
  }));

  r.get('/:id/original', wrap(async (req, res) => {
    const [row] = await db.query("SELECT b.mime, b.data, m.filename FROM media_blobs b JOIN media m ON m.id = b.media_id WHERE b.media_id = $1 AND b.variant = 'original'", [uuidParam(req)]);
    if (!row) throw new HttpError(404, 'Not found.');
    res.attachment(row.filename).type(row.mime).set('Cache-Control', 'private, no-store').send(Buffer.from(row.data));
  }));

  r.patch('/:id', wrap(async (req, res) => {
    const b = req.body ?? {};
    const text = (v: unknown, max = 400) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
    const bi = (v: any) => JSON.stringify({ ne: text(v?.ne), en: text(v?.en) });
    const url = text(b.source_url, 1000);
    if (url && !isWebUrl(url)) throw new HttpError(422, 'The source must be a full web address that starts with https://.');
    const [row] = await db.query(
      `UPDATE media m SET alt = $2::jsonb, caption = $3::jsonb, credit = $4, license = $5, source_url = $6, kind = CASE WHEN illustration_of IS NULL THEN $7 ELSE 'illustration' END
       WHERE id = $1 RETURNING ${LIST}`,
      [uuidParam(req), bi(b.alt), bi(b.caption), text(b.credit), text(b.license, 200), url, b.kind === 'illustration' ? 'illustration' : 'photo']);
    if (!row) throw new HttpError(404, 'Not found.');
    res.json(row);
  }));

  // A person supplies the illustrated version. Works without any outside service.
  r.post('/:id/illustration', raw, wrap(async (req, res) => {
    const id = uuidParam(req);
    const row = await db.tx(async (q) => {
      const [src] = await q.query('SELECT * FROM media WHERE id = $1 AND illustration_of IS NULL FOR UPDATE', [id]);
      if (!src) throw new HttpError(404, 'The original image was not found.');
      const made = await saveMedia(q, body(req), { filename: fileName(req), kind: 'illustration', illustrationOf: id, status: 'review', credit: src.credit, caption: src.caption }, req.user!);
      await audit(q, req.user!, 'media.illustration_uploaded', id, made.id);
      return made;
    });
    res.status(201).json(row);
  }));

  r.post('/:id/illustrate', wrap(async (req, res) => {
    if (!illustrationConfigured()) throw new HttpError(409, 'No illustration service is connected. Upload an illustrated image instead.');
    const id = uuidParam(req);
    await rateLimit(db, 'illustrate', 'all', 40, 86_400);
    const [src] = await db.query(
      "UPDATE media SET illustration_status = 'processing', illustration_error = '' WHERE id = $1 AND illustration_of IS NULL AND illustration_status <> 'processing' RETURNING *", [id]);
    if (!src) throw new HttpError(409, 'This image is already being converted, or it is not an original.');
    try {
      const [blob] = await db.query("SELECT data FROM media_blobs WHERE media_id = $1 AND variant <> 'original' ORDER BY length(data) DESC LIMIT 1", [id]);
      const input = await sharp(Buffer.from(blob.data)).resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 92 }).toBuffer();
      const parts = await generate(config.illustrationModel, {
        contents: [{ role: 'user', parts: [
          { inlineData: { mimeType: 'image/jpeg', data: input.toString('base64') } },
          { text: 'Redraw this photograph as a hand-made blue ink and watercolour illustration on white paper. Keep the same people, faces, clothing, objects, text and composition. Do not add or remove anything. Use shades of blue only.' },
        ] }],
        generationConfig: { responseModalities: ['IMAGE'] },
      }, AbortSignal.timeout(55_000));
      const image = parts.find((p) => p.inlineData)?.inlineData;
      if (!image) throw new ProviderError('The AI service returned no image.');
      const row = await db.tx(async (q) => {
        const made = await saveMedia(q, Buffer.from(image.data, 'base64'), { filename: `illustrated-${src.filename}`, kind: 'illustration', illustrationOf: id, status: 'review', credit: src.credit, caption: src.caption }, req.user!);
        await q.query("UPDATE media SET illustration_status = 'none' WHERE id = $1", [id]);
        await audit(q, req.user!, 'media.illustration_generated', id, made.id);
        return made;
      });
      res.status(201).json(row);
    } catch (e) {
      const message = e instanceof ProviderError || e instanceof HttpError ? e.message : 'The conversion did not finish.';
      await db.query("UPDATE media SET illustration_status = 'failed', illustration_error = $2 WHERE id = $1", [id, message]);
      throw new HttpError(502, `${message} The original is unchanged.`);
    }
  }));

  r.post('/:id/approve', wrap(async (req, res) => {
    const [row] = await db.query(`UPDATE media m SET illustration_status = 'approved' WHERE id = $1 AND illustration_of IS NOT NULL RETURNING ${LIST}`, [uuidParam(req)]);
    if (!row) throw new HttpError(404, 'Not found.');
    await audit(db, req.user!, 'media.illustration_approved', row.id);
    res.json(row);
  }));

  r.delete('/:id', wrap(async (req, res) => {
    const id = uuidParam(req);
    await db.tx(async (q) => {
      const [row] = await q.query(
        `SELECT m.filename, ${USED('draft')} OR ${USED('published')} AS used,
          EXISTS (SELECT 1 FROM media d, entries e WHERE d.illustration_of = m.id AND (e.draft::text LIKE '%/uploads/' || d.id || '%' OR e.published::text LIKE '%/uploads/' || d.id || '%')) AS child_used
         FROM media m WHERE m.id = $1`, [id]);
      if (!row) throw new HttpError(404, 'Not found.');
      if (row.used || row.child_used) throw new HttpError(409, 'This image, or its illustrated version, is used in content. Remove it there first.');
      await q.query('DELETE FROM media WHERE id = $1', [id]);
      await audit(q, req.user!, 'media.deleted', id, row.filename);
    });
    res.json({ ok: true });
  }));

  // Two steps: without `confirm` it only lists what would go. Anything newer than a day is kept.
  r.post('/cleanup', adminOnly, wrap(async (req, res) => {
    const orphan = `m.created_at < now() - interval '1 day' AND NOT (${USED('draft')} OR COALESCE(${USED('published')}, false))
      AND NOT EXISTS (SELECT 1 FROM media k WHERE (k.illustration_of = m.id OR k.id = m.illustration_of)
        AND EXISTS (SELECT 1 FROM entries e WHERE e.draft::text LIKE '%/uploads/' || k.id || '%' OR e.published::text LIKE '%/uploads/' || k.id || '%'))`;
    if (req.body?.confirm !== true) return res.json({ items: await db.query(`SELECT m.id, m.filename, m.bytes FROM media m WHERE ${orphan} ORDER BY m.created_at`) });
    const ids = (Array.isArray(req.body.ids) ? req.body.ids : []).filter(isUuid);
    const gone = await db.query(`DELETE FROM media m WHERE m.id = ANY($1::uuid[]) AND ${orphan} RETURNING m.id`, [ids]);
    await audit(db, req.user!, 'media.cleanup', '', `${gone.length} unused images deleted`);
    res.json({ deleted: gone.length });
  }));
  return r;
}

/** Public image address: /uploads/<id>?w=800. Visitors only get images that published content uses. */
export const serveUpload = (db: Db) => wrap(async (req, res) => {
  const id = uuidParam(req);
  const [media] = await db.query(`SELECT ${USED('published')} AS live FROM media m WHERE m.id = $1`, [id]);
  if (!media || (!media.live && !req.user)) throw new HttpError(404, 'Not found.');
  const want = Math.min(Number(req.query.w) || 1600, 2400);
  const names = await db.query("SELECT variant FROM media_blobs WHERE media_id = $1 AND variant <> 'original'", [id]);
  const widths = names.map((n) => Number(n.variant.slice(1))).sort((a, b) => a - b);
  const pick = widths.find((w) => w >= want) ?? widths.at(-1);
  const etag = `"${id}-${pick}"`;
  res.set('ETag', etag).set('Cache-Control', media.live ? 'public, max-age=300, stale-while-revalidate=86400' : 'private, no-store');
  if (req.headers['if-none-match'] === etag) return res.status(304).end();
  const [blob] = await db.query('SELECT mime, data FROM media_blobs WHERE media_id = $1 AND variant = $2', [id, `w${pick}`]);
  res.type(blob.mime).send(Buffer.from(blob.data));
});
