import crypto from 'node:crypto';
import express, { Router, type RequestHandler, type Response } from 'express';
import { adminOnly, checkPassword, hashPassword, readCookie } from './auth.ts';
import { production } from './config.ts';
import type { Db } from './db.ts';
import { audit, clearRateLimit, hmac, HttpError, rateLimit, wrap } from './http.ts';

const COOKIE = production ? '__Host-trial' : 'trial';
const DAYS = 7;
const MIN = 8;

type State = { enabled: boolean; hash: string };

/** Paths that stay open: the admin panel with its code and fonts, sign-in, the password form and the health check. */
const OPEN = /^\/(admin(\/.*)?|assets\/.*|fonts\/.*|art\/rsp-logo\.svg|robots\.txt|api\/(health|auth\/.*|admin\/.*|site-access))$/;
const DEV = /^\/(@|src\/|shared\/|node_modules\/)/;

export function siteAccess(db: Db) {
  let known: { state: State; at: number } | undefined;
  // Kept for a few seconds, because one page view asks for many files.
  const read = async (): Promise<State> => {
    if (known && Date.now() - known.at < 5_000) return known.state;
    const [row] = await db.query('SELECT enabled, password_hash AS hash FROM site_access');
    known = { state: { enabled: !!row?.enabled, hash: row?.hash ?? '' }, at: Date.now() };
    return known.state;
  };
  // Signed with the password's hash, so a new password ends every earlier trial view.
  const sign = (expires: string, hash: string) => hmac(`trial:${expires}:${hash}`);
  const valid = (token: string, hash: string) => {
    const [expires, signature = ''] = token.split('.');
    if (!/^\d{13}$/.test(expires) || Number(expires) < Date.now()) return false;
    const a = Buffer.from(signature);
    const b = Buffer.from(sign(expires, hash));
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  const gate: RequestHandler = (req, res, next) => {
    // Paths are compared the way the router reads them: without regard to upper and lower case.
    const path = req.path.toLowerCase();
    if (OPEN.test(path) || (!production && DEV.test(path))) return next();
    read().then((state) => {
      if (!state.enabled) return next();
      if (req.user || valid(readCookie(req, COOKIE), state.hash)) {
        // A shared cache must not keep a page or image that only trial visitors may see.
        const set = res.setHeader.bind(res);
        res.setHeader = (name: string, value: any) => set(name, name.toLowerCase() === 'cache-control' ? 'private, no-cache' : value);
        res.set('X-Robots-Tag', 'noindex');
        return next();
      }
      res.set({ 'Cache-Control': 'no-store', 'Retry-After': '86400', 'X-Robots-Tag': 'noindex' });
      if (path.startsWith('/api/')) return void res.status(503).json({ error: 'The website is under maintenance.' });
      if (/\.[a-z0-9]{2,5}$/.test(path) || path.startsWith('/uploads/')) return void res.status(503).type('text/plain').send('The website is under maintenance.');
      sendPage(res, 503, req.path);
    }).catch(next);
  };

  const enter = Router();
  enter.post('/', express.urlencoded({ extended: false, limit: '5kb' }), wrap(async (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 200) : '';
    const next = safePath(req.body?.next);
    const state = await read();
    if (!state.enabled) return res.redirect(303, next);
    try {
      await rateLimit(db, 'trial-ip', req.ip ?? '', 10, 900);
    } catch (e) {
      if (e instanceof HttpError) return sendPage(res, e.status, next, 'wait');
      throw e;
    }
    if (!(await checkPassword(password, state.hash))) return sendPage(res, 401, next, 'wrong');
    await clearRateLimit(db, 'trial-ip', req.ip ?? '');
    const expires = String(Date.now() + DAYS * 86_400_000);
    res.cookie(COOKIE, `${expires}.${sign(expires, state.hash)}`, { httpOnly: true, secure: production, sameSite: 'lax', path: '/', maxAge: DAYS * 86_400_000 });
    res.redirect(303, next);
  }));

  const admin = Router();
  admin.use(adminOnly);
  const answer = (s: State) => ({ enabled: s.enabled, hasPassword: !!s.hash });
  admin.get('/', wrap(async (_req, res) => { known = undefined; res.json(answer(await read())); }));
  admin.put('/', wrap(async (req, res) => {
    const { enabled, password } = req.body ?? {};
    if (typeof enabled !== 'boolean') throw new HttpError(400, 'Choose on or off.');
    if (password !== undefined && (typeof password !== 'string' || password.length < MIN || password.length > 200)) throw new HttpError(400, `Use a trial password with ${MIN} to 200 characters.`);
    known = undefined;
    const before = await read();
    if (enabled && !password && !before.hash) throw new HttpError(400, 'Set a trial password first.');
    const hash = password ? await hashPassword(password) : before.hash;
    await db.tx(async (q) => {
      await q.query('INSERT INTO site_access(enabled, password_hash) VALUES ($1,$2) ON CONFLICT (id) DO UPDATE SET enabled = $1, password_hash = $2, updated_at = now()', [enabled, hash]);
      if (enabled !== before.enabled) await audit(q, req.user!, enabled ? 'site.protection_on' : 'site.protection_off');
      if (password) await audit(q, req.user!, 'site.trial_password_changed');
    });
    known = undefined;
    res.json(answer(await read()));
  }));
  return { gate, enter, admin };
}

/** Only a plain path on this site, so the form can never send a visitor to another website. */
const safePath = (v: unknown) => (typeof v === 'string' && /^\/(?:[a-z0-9-]+\/?)*$/i.test(v) && v.length < 200 ? v : '/');

const NOTES = {
  wrong: 'पासवर्ड मिलेन। फेरि प्रयास गर्नुहोस्।<br><span lang="en">The password is not correct. Please try again.</span>',
  wait: 'धेरै पटक प्रयास भयो। केही समयपछि फेरि प्रयास गर्नुहोस्।<br><span lang="en">Too many attempts. Please wait a while and try again.</span>',
};

function sendPage(res: Response, status: number, path: string, note?: keyof typeof NOTES) {
  res.status(status).set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }).type('html').send(`<!doctype html>
<html lang="ne"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow">
<title>राजिव खत्री · साइटमा काम भइरहेको छ</title><link rel="icon" href="/art/rsp-logo.svg" type="image/svg+xml">
<style>
@font-face{font-family:Site;font-weight:400;src:url(/fonts/noto-sans-devanagari-devanagari-400-normal.woff2);unicode-range:U+0900-097F,U+200C-200D,U+25CC}
@font-face{font-family:Site;font-weight:800;src:url(/fonts/noto-sans-devanagari-devanagari-800-normal.woff2);unicode-range:U+0900-097F,U+200C-200D,U+25CC}
@font-face{font-family:Site;font-weight:400;src:url(/fonts/noto-sans-latin-400-normal.woff2);unicode-range:U+0000-00FF,U+2000-200B,U+200E-206F}
*{box-sizing:border-box}body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:32px 20px;background:#f5f5f1;color:#073b62;font:16px/1.7 Site,sans-serif}
main{width:min(460px,100%);text-align:center}h1{margin:0;font-size:clamp(44px,12vw,64px);font-weight:800;line-height:1.35}h2{margin:18px 0 6px;font-size:22px;font-weight:800}p{margin:0 0 6px}.en{color:#48627a;font-size:15px}
form{margin-top:32px;padding-top:26px;border-top:1px solid #12395226;text-align:left}label{display:block;font-size:14px}input,button{width:100%;min-height:48px;border-radius:8px;font:inherit}input{margin:6px 0 12px;padding:8px 14px;border:1px solid #7d93a6;background:#fff;color:inherit}button{border:0;background:#0077a8;color:#fff;cursor:pointer}:focus-visible{outline:3px solid #0098ce;outline-offset:2px}.note{color:#a91b1b;margin-bottom:12px;font-size:14px}
</style></head><body><main><h1>राजिव खत्री</h1><h2>साइटमा काम भइरहेको छ</h2><p>हामी छिट्टै फर्किनेछौं।</p><p class="en" lang="en">The website is under maintenance. We will be back soon.</p>
<form method="post" action="/api/site-access">${note ? `<p class="note" role="alert">${NOTES[note]}</p>` : ''}<label for="p">ट्रायल भ्यूको पासवर्ड · <span lang="en">Password for trial view</span></label><input id="p" name="password" type="password" autocomplete="current-password" maxlength="200" required${note ? ' autofocus' : ''}><input type="hidden" name="next" value="${safePath(path)}"><button>साइट हेर्नुहोस् · <span lang="en">View site</span></button></form></main></body></html>`);
}
