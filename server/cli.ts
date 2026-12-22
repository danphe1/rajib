import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { Writable } from 'node:stream';
import { createUser } from './auth.ts';
import { exportBackup, restoreBackup } from './backup.ts';
import { checkConfig } from './config.ts';
import { migrate, openDb } from './db.ts';
import { audit } from './http.ts';
import { importPhotos } from './photos.ts';
import { seed } from './seed.ts';

const [command, ...args] = process.argv.slice(2);

async function ask(question: string, hidden = false) {
  let mute = false;
  const output = new Writable({ write(chunk, _e, done) { if (!mute) process.stdout.write(chunk); done(); } });
  const rl = readline.createInterface({ input: process.stdin, output, terminal: process.stdin.isTTY });
  const answer = rl.question(question);
  mute = hidden;
  const value = await answer;
  rl.close();
  if (hidden) process.stdout.write('\n');
  return value;
}

if (command !== 'secret') checkConfigQuietly();
function checkConfigQuietly() {
  // Database commands do not need SITE_URL or APP_SECRET.
  try { checkConfig(); } catch { /* the server itself reports this */ }
}

if (command === 'secret') {
  console.log(crypto.randomBytes(48).toString('base64url'));
  process.exit(0);
}
const db = await openDb();
try {
  if (command === 'setup') {
    const applied = await migrate(db);
    const made = await seed(db);
    console.log(`Migrations applied: ${applied.join(', ') || 'none needed'}\nStarting content: ${made ? `${made} items published` : 'already present, nothing changed'}`);
  } else if (command === 'admin') {
    const email = args[0] || (await ask('Admin email: '));
    // ADMIN_PASSWORD allows setup without a keyboard. It is read once and never stored in clear text.
    const password = process.env.ADMIN_PASSWORD || (await ask('Password (12 or more characters, not shown): ', true));
    const user = await createUser(db, { email, name: args[1], role: 'admin', password });
    await audit(db, null, 'account.created', user.email, 'admin, from the command line');
    console.log(`Administrator created: ${user.email}`);
  } else if (command === 'backup') {
    const file = args[0] || path.join('backups', `backup-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.json.gz`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    console.log(`Backup written to ${file} (${await exportBackup(db, file)}).`);
  } else if (command === 'restore') {
    if (!args[0]) throw new Error('Give the backup file: npm run db:restore -- backups/<file>.json.gz');
    await migrate(db);
    console.log(`Restored ${await restoreBackup(db, args[0])}.`);
  } else if (command === 'photos') {
    await importPhotos(db, args.length ? args : undefined);
  } else {
    throw new Error('Commands: setup, admin, backup, restore, photos, secret');
  }
} catch (e) {
  console.error((e as Error).message);
  process.exitCode = 1;
} finally {
  await db.close();
}
