import crypto from 'node:crypto';
import { promisify } from 'node:util';
import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import type { Role } from '../shared/types.ts';
import type { Db, Queryable } from './db.ts';
import { config, production } from './config.ts';
import { canReset, checkCode, checkResetCode, clearCode, clearResetCode, codeActive, hasAccount, makeResetCode } from './first-account.ts';
import { audit, clearRateLimit, hmac, HttpError, rateLimit, uuidParam, wrap } from './http.ts';

const scrypt = promisify(crypto.scrypt) as (p: string, s: Buffer, l: number, o: crypto.ScryptOptions) => Promise<Buffer>;
const COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
const SESSION_HOURS = 12;
const COOKIE = production ? '__Host-session' : 'session';

export type User = { id: string; email: string; name: string; role: Role };
declare global {
  namespace Express {
    interface Request {
      user?: User;
      sessionToken?: string;
    }
  }
}

export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password.normalize('NFKC'), salt, 32, COST);
  return `scrypt$${COST.N}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function checkPassword(password: string, stored: string) {
  const [, n, salt, key] = stored.split('$');
  const expected = Buffer.from(key, 'base64');
  const actual = await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length, { ...COST, N: Number(n) });
  return crypto.timingSafeEqual(actual, expected);
}

export function checkNewPassword(password: unknown): string {
  if (typeof password !== 'string' || password.length < 12) throw new HttpError(400, 'Use a password with at least 12 characters.');
  if (password.length > 200) throw new HttpError(400, 'Use a password with at most 200 characters.');
  if (new Set(password).size < 5) throw new HttpError(400, 'This password repeats too few characters. Choose another one.');
  return password;
}

export const cleanEmail = (v: unknown) => {
  const email = typeof v === 'string' ? v.trim().toLowerCase() : '';
  if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Enter a valid email address.');
  return email;
};

export async function createUser(db: Queryable, input: { email: unknown; name: unknown; role: unknown; password: unknown }): Promise<User> {
  const email = cleanEmail(input.email);
  const name = typeof input.name === 'string' && input.name.trim() ? input.name.trim().slice(0, 80) : email.split('@')[0];
  if (input.role !== 'admin' && input.role !== 'editor') throw new HttpError(400, 'Choose a role: administrator or editor.');
  const hash = await hashPassword(checkNewPassword(input.password));
  const [user] = await db.query<User>(
    'INSERT INTO users(email, name, role, password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING RETURNING id, email, name, role',
    [email, name, input.role, hash],
  );
  if (!user) throw new HttpError(409, 'An account with this email already exists.');
  return user;
}

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');
const csrfFor = (token: string) => hmac(`csrf:${token}`);
export const readCookie = (req: Request, cookie = COOKIE) => {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === cookie) return rest.join('=');
  }
  return '';
};

export const loadUser = (db: Db) => (req: Request, _res: Response, next: NextFunction) => {
  const token = readCookie(req);
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return next();
  db.query<User>(
    'SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now() AND u.active',
    [sha(token)],
  ).then(([user]) => {
    if (user) {
      req.user = user;
      req.sessionToken = token;
    }
    next();
  }, next);
};

/** Blocks requests that another website makes in the visitor's browser. */
export function sameOrigin(req: Request, _res: Response, next: NextFunction) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const site = req.headers['sec-fetch-site'];
  const origin = req.headers.origin;
  const host = req.headers.host;
  const originHost = (() => { try { return origin ? new URL(origin).host : ''; } catch { return 'invalid'; } })();
  if ((site && site !== 'same-origin') || (originHost && originHost !== host && origin !== config.siteUrl)) {
    return next(new HttpError(403, 'This request came from another website and was blocked.'));
  }
  next();
}

export const requireRole = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.user) return next(new HttpError(401, 'Please sign in.'));
  if (!['GET', 'HEAD'].includes(req.method)) {
    const sent = Buffer.from(String(req.headers['x-csrf-token'] ?? ''));
    const good = Buffer.from(csrfFor(req.sessionToken!));
    if (sent.length !== good.length || !crypto.timingSafeEqual(sent, good)) return next(new HttpError(403, 'Your session changed. Reload the page and try again.'));
  }
  if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Your account does not have permission to do this.'));
  next();
};
export const staff = requireRole('admin', 'editor');
export const adminOnly = requireRole('admin');

let dummyHash: Promise<string> | undefined;

export function authRoutes(db: Db) {
  const r = Router();
  const session = (req: Request) => ({ user: req.user, csrf: csrfFor(req.sessionToken!) });

  const signIn = async (req: Request, res: Response, user: User) => {
    const token = crypto.randomBytes(32).toString('base64url');
    await db.query('DELETE FROM sessions WHERE expires_at < now()');
    await db.query('INSERT INTO sessions(token_hash, user_id, expires_at) VALUES ($1,$2, now() + make_interval(hours => $3))', [sha(token), user.id, SESSION_HOURS]);
    res.cookie(COOKIE, token, { httpOnly: true, secure: production, sameSite: 'lax', path: '/', maxAge: SESSION_HOURS * 3_600_000 });
    await audit(db, user, 'login');
    req.user = { id: user.id, email: user.email, name: user.name, role: user.role };
    req.sessionToken = token;
  };

  // Works only while the site has no account, and only with the code from the server's own disk.
  r.post('/first-account', wrap(async (req, res) => {
    await rateLimit(db, 'first-account', req.ip ?? '', 10, 900);
    if (!checkCode(req.body?.code) || (await hasAccount(db))) throw new HttpError(403, 'The setup code is not correct, or an administrator already exists.');
    const user = await createUser(db, { email: req.body?.email, name: req.body?.name, role: 'admin', password: req.body?.password });
    clearCode();
    await audit(db, user, 'account.created', user.email, 'first administrator, with the setup code');
    await signIn(req, res, user);
    res.status(201).json(session(req));
  }));

  // The answer never contains the code: it is only in a file that the owner of the hosting account can open.
  r.post('/reset-code', wrap(async (req, res) => {
    if (!canReset(db)) throw new HttpError(404, 'Not found.');
    await rateLimit(db, 'reset-code', req.ip ?? '', 5, 3600);
    makeResetCode();
    res.json({ ok: true });
  }));

  r.post('/reset', wrap(async (req, res) => {
    if (!canReset(db)) throw new HttpError(404, 'Not found.');
    await rateLimit(db, 'reset', req.ip ?? '', 10, 900);
    if (!checkResetCode(req.body?.code)) throw new HttpError(403, 'The reset code is not correct or is older than one hour.');
    const email = cleanEmail(req.body?.email);
    const hash = await hashPassword(checkNewPassword(req.body?.password));
    const user = await db.tx(async (q) => {
      const [row] = await q.query<User>("UPDATE users SET password_hash = $1 WHERE email = $2 AND active AND role = 'admin' RETURNING id, email, name, role", [hash, email]);
      if (!row) throw new HttpError(404, 'There is no active administrator with this email.');
      await q.query('DELETE FROM sessions WHERE user_id = $1', [row.id]);
      await audit(q, row, 'account.password_reset', row.email, 'with the reset code');
      return row;
    });
    clearResetCode();
    await clearRateLimit(db, 'login-account', email);
    await signIn(req, res, user);
    res.json(session(req));
  }));

  r.post('/login', wrap(async (req, res) => {
    const email = cleanEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 200) : '';
    await rateLimit(db, 'login-ip', req.ip ?? '', 20, 900);
    await rateLimit(db, 'login-account', email, 8, 900);
    const [row] = await db.query('SELECT id, email, name, role, password_hash, active FROM users WHERE email = $1', [email]);
    // Hash even for unknown accounts so response time does not reveal which emails exist.
    const ok = await checkPassword(password, row?.password_hash ?? (await (dummyHash ??= hashPassword(crypto.randomUUID()))));
    if (!row || !ok || !row.active) {
      if (row) await audit(db, row as User, 'login.failed');
      throw new HttpError(401, 'The email or password is not correct.');
    }
    await clearRateLimit(db, 'login-account', email);
    await signIn(req, res, row as User);
    res.json(session(req));
  }));

  r.get('/me', wrap(async (req, res) => res.json(req.user ? session(req) : { user: null, setup: codeActive(), reset: canReset(db) })));

  r.post('/logout', staff, wrap(async (req, res) => {
    await db.query('DELETE FROM sessions WHERE token_hash = $1', [sha(req.sessionToken!)]);
    res.clearCookie(COOKIE, { httpOnly: true, secure: production, sameSite: 'lax', path: '/' });
    res.json({ ok: true });
  }));

  r.post('/password', staff, wrap(async (req, res) => {
    await rateLimit(db, 'password', req.user!.id, 8, 900);
    const [row] = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.user!.id]);
    if (!(await checkPassword(String(req.body?.current ?? '').slice(0, 200), row.password_hash))) throw new HttpError(400, 'The current password is not correct.');
    const hash = await hashPassword(checkNewPassword(req.body?.next));
    await db.tx(async (q) => {
      await q.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user!.id]);
      await q.query('DELETE FROM sessions WHERE user_id = $1 AND token_hash <> $2', [req.user!.id, sha(req.sessionToken!)]);
      await audit(q, req.user!, 'account.password_changed');
    });
    res.json({ ok: true });
  }));
  return r;
}

export function userRoutes(db: Db) {
  const r = Router();
  r.use(adminOnly);
  r.get('/', wrap(async (_req, res) => res.json({ items: await db.query('SELECT id, email, name, role, active, created_at FROM users ORDER BY created_at') })));
  r.post('/', wrap(async (req, res) => {
    const user = await createUser(db, req.body ?? {});
    await audit(db, req.user!, 'account.created', user.email, user.role);
    res.status(201).json(user);
  }));
  r.patch('/:id', wrap(async (req, res) => {
    const id = uuidParam(req);
    const body = req.body ?? {};
    const hash = body.password ? await hashPassword(checkNewPassword(body.password)) : null;
    if (body.role !== undefined && !['admin', 'editor'].includes(body.role)) throw new HttpError(400, 'Choose a role: administrator or editor.');
    await db.tx(async (q) => {
      // Lock the administrators so two requests cannot remove the last one together.
      const admins = await q.query("SELECT id FROM users WHERE role = 'admin' AND active ORDER BY id FOR UPDATE");
      const [target] = await q.query('SELECT id, email, role, active FROM users WHERE id = $1 FOR UPDATE', [id]);
      if (!target) throw new HttpError(404, 'Account not found.');
      const role = body.role ?? target.role;
      const active = typeof body.active === 'boolean' ? body.active : target.active;
      if (admins.length === 1 && admins[0].id === id && (role !== 'admin' || !active)) throw new HttpError(400, 'This is the only active administrator. Add another one first.');
      await q.query('UPDATE users SET role = $2, active = $3, password_hash = COALESCE($4, password_hash) WHERE id = $1', [id, role, active, hash]);
      if (hash || !active || role !== target.role) await q.query('DELETE FROM sessions WHERE user_id = $1', [id]);
      await audit(q, req.user!, 'account.updated', target.email, [`role=${role}`, `active=${active}`, hash && 'password reset'].filter(Boolean).join(', '));
    });
    res.json({ ok: true });
  }));
  return r;
}
