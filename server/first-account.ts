import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.ts';
import type { Db, Queryable } from './db.ts';

const file = () => path.join(path.dirname(path.resolve(config.dataDir)), 'setup-code.txt');
let code = '';

export const hasAccount = async (db: Queryable) => (await db.query('SELECT 1 FROM users LIMIT 1')).length > 0;
export const codeActive = () => !!code;
export function clearCode() {
  code = '';
  fs.rmSync(file(), { force: true });
}

/**
 * On hosting without a terminal the first administrator is created in the browser.
 * The code is written next to the built-in database, so only someone who can open the server's files can use it.
 */
export async function firstAccountCode(db: Db) {
  if (db.kind !== 'local' || config.dataDir === 'memory://') return;
  if (await hasAccount(db)) return clearCode();
  try { code = fs.readFileSync(file(), 'utf8').trim(); } catch { /* made below */ }
  if (code.length < 20) {
    code = crypto.randomBytes(18).toString('base64url');
    fs.writeFileSync(file(), `${code}\n`, { mode: 0o600 });
  }
  console.log(`No account exists yet. Open /admin and use the setup code in ${file()}`);
}

const same = (sent: unknown, right: string) => {
  if (!right || typeof sent !== 'string') return false;
  const digest = (s: string) => crypto.createHash('sha256').update(s).digest();
  return crypto.timingSafeEqual(digest(sent.trim()), digest(right));
};
export const checkCode = (sent: unknown) => same(sent, code);

const RESET_MINUTES = 60;
const resetFile = () => path.join(path.dirname(path.resolve(config.dataDir)), 'reset-code.txt');
const readReset = () => {
  try { return Date.now() - fs.statSync(resetFile()).mtimeMs < RESET_MINUTES * 60_000 ? fs.readFileSync(resetFile(), 'utf8').trim() : ''; } catch { return ''; }
};
/** The file sits next to the built-in database, so a site on a separate Postgres has no such reset. */
export const canReset = (db: Db) => db.kind === 'local' && config.dataDir !== 'memory://';
/** Writes the code only to the server's disk. A code that still works is kept, so nobody can replace it from outside. */
export function makeResetCode() {
  if (readReset()) return;
  fs.rmSync(resetFile(), { force: true });
  fs.writeFileSync(resetFile(), `${crypto.randomBytes(18).toString('base64url')}\n`, { mode: 0o600 });
}
export const checkResetCode = (sent: unknown) => same(sent, readReset());
export const clearResetCode = () => fs.rmSync(resetFile(), { force: true });
