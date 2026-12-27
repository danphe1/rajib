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

export function checkCode(sent: unknown) {
  if (!code || typeof sent !== 'string') return false;
  const digest = (s: string) => crypto.createHash('sha256').update(s).digest();
  return crypto.timingSafeEqual(digest(sent.trim()), digest(code));
}
