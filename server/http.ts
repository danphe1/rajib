import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { Queryable } from './db.ts';
import { config } from './config.ts';

export class HttpError extends Error {
  constructor(public status: number, message: string, public errors?: { path: string; message: string }[]) {
    super(message);
  }
}

export const wrap = (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res).catch(next);
};

export const isUuid = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(s);
export const uuidParam = (req: Request) => {
  if (!isUuid(req.params.id)) throw new HttpError(404, 'Not found.');
  return req.params.id;
};

export const hmac = (value: string) => crypto.createHmac('sha256', config.secret).update(value).digest('hex');

/** Counts one use of `key` and throws when the limit for the window is passed. */
export async function rateLimit(db: Queryable, name: string, key: string, limit: number, seconds: number) {
  const id = `${name}:${hmac(`${name}:${key}`).slice(0, 32)}`;
  const [row] = await db.query(
    `INSERT INTO rate_limits(key, window_start, count) VALUES ($1, now(), 1)
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $2) THEN 1 ELSE rate_limits.count + 1 END,
       window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $2) THEN now() ELSE rate_limits.window_start END
     RETURNING count`,
    [id, seconds],
  );
  if (row.count > limit) throw new HttpError(429, 'Too many attempts. Please wait a while and try again.');
}

export const clearRateLimit = (db: Queryable, name: string, key: string) =>
  db.query('DELETE FROM rate_limits WHERE key = $1', [`${name}:${hmac(`${name}:${key}`).slice(0, 32)}`]);

export const audit = (db: Queryable, user: { id: string; email: string } | null, action: string, target = '', detail = '') =>
  db.query('INSERT INTO audit_log(user_id, user_email, action, target, detail) VALUES ($1,$2,$3,$4,$5)', [user?.id ?? null, user?.email ?? 'system', action, target, detail.slice(0, 500)]);

/** Reads a page number and size from the query string. */
export const paging = (req: Request, size = 20) => {
  const page = Math.max(1, Math.min(10_000, Number(req.query.page) || 1));
  return { page, size, offset: (page - 1) * size };
};
export const likeText = (s: unknown) => `%${String(s ?? '').trim().slice(0, 100).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
