import { Router } from 'express';
import { adminOnly, staff } from './auth.ts';
import type { Db } from './db.ts';
import { audit, HttpError, likeText, paging, rateLimit, uuidParam, wrap } from './http.ts';

const PLACES = ['thimi', 'suryabinayak', 'other'];
const TOPICS = ['development', 'land', 'parliament', 'education-health', 'appointment', 'other'];
const STATUSES = ['new', 'in_progress', 'resolved', 'spam'];

export function contactRoute(db: Db) {
  const r = Router();
  r.post('/', wrap(async (req, res) => {
    const b = req.body ?? {};
    const text = (k: string) => (typeof b[k] === 'string' ? b[k].trim() : '');
    const errors: { path: string; message: string }[] = [];
    const bad = (path: string, message: string) => errors.push({ path, message });
    const digits = text('phone').replace(/[\s()+-]/g, '');
    if (text('name').length < 2 || text('name').length > 100) bad('name', 'name');
    if (!/^\+?[0-9 ()-]+$/.test(text('phone')) || digits.length < 7 || digits.length > 15) bad('phone', 'phone');
    if (text('email') && (text('email').length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text('email')))) bad('email', 'email');
    if (!PLACES.includes(b.municipality)) bad('municipality', 'municipality');
    if (!TOPICS.includes(b.topic)) bad('topic', 'topic');
    if (text('ward').length > 20) bad('ward', 'ward');
    if (text('message').length < 10 || text('message').length > 4000) bad('message', 'message');
    if (b.consent !== true) bad('consent', 'consent');
    if (errors.length) throw new HttpError(422, 'Some fields need attention.', errors);
    // The hidden "website" field is filled by bots only. They get a refusal, never a false "sent".
    if (text('website')) throw new HttpError(400, 'The message was not accepted.');
    await rateLimit(db, 'contact', req.ip ?? '', 5, 3600);
    await rateLimit(db, 'contact-all', 'all', 300, 86_400);
    const [row] = await db.query(
      `INSERT INTO messages(name, phone, email, municipality, ward, topic, body, language, consent_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now()) RETURNING id`,
      [text('name'), text('phone'), text('email'), b.municipality, text('ward'), b.topic, text('message'), b.language === 'en' ? 'en' : 'ne']);
    res.status(201).json({ stored: true, reference: row.id.slice(0, 8).toUpperCase() });
  }));
  return r;
}

export function inboxRoutes(db: Db) {
  const r = Router();
  r.use(staff);
  r.get('/', wrap(async (req, res) => {
    const { page, size, offset } = paging(req);
    const params: unknown[] = [];
    let where = 'true';
    if (STATUSES.includes(String(req.query.status))) where += ` AND status = $${params.push(req.query.status)}`;
    if (req.query.q) {
      const p = params.push(likeText(req.query.q));
      where += ` AND (name ILIKE $${p} OR phone ILIKE $${p} OR body ILIKE $${p} OR id::text ILIKE $${p})`;
    }
    const [{ total }] = await db.query(`SELECT count(*)::int AS total FROM messages WHERE ${where}`, params);
    const [{ unread }] = await db.query("SELECT count(*)::int AS unread FROM messages WHERE status = 'new'");
    res.json({ items: await db.query(`SELECT * FROM messages WHERE ${where} ORDER BY created_at DESC LIMIT ${size} OFFSET ${offset}`, params), total, unread, page, size });
  }));
  r.patch('/:id', wrap(async (req, res) => {
    const { status, note } = req.body ?? {};
    if (!STATUSES.includes(status)) throw new HttpError(400, 'Choose a status from the list.');
    const [row] = await db.query('UPDATE messages SET status = $2, note = $3, updated_at = now() WHERE id = $1 RETURNING *', [uuidParam(req), status, String(note ?? '').slice(0, 4000)]);
    if (!row) throw new HttpError(404, 'Message not found.');
    await audit(db, req.user!, 'message.updated', row.id.slice(0, 8).toUpperCase(), status);
    res.json(row);
  }));
  r.delete('/:id', adminOnly, wrap(async (req, res) => {
    const [row] = await db.query('DELETE FROM messages WHERE id = $1 RETURNING id', [uuidParam(req)]);
    if (!row) throw new HttpError(404, 'Message not found.');
    await audit(db, req.user!, 'message.deleted', row.id.slice(0, 8).toUpperCase());
    res.json({ ok: true });
  }));
  return r;
}
