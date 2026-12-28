import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';

const BEAT = 2_000;
const STALE = 15_000;
const read = (file: string) => { try { return { text: fs.readFileSync(file, 'utf8'), age: Date.now() - fs.statSync(file).mtimeMs }; } catch { return null; } };
const running = (pid: number) => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };

/**
 * Lets one program at a time open the built-in database, because two would damage it.
 * During a restart the new server waits here until the old one has stopped.
 */
export async function lockFolder(file: string, waitMs = 60_000, onLost = () => { console.error('The database lock was taken by another program. Stopping.'); process.exit(1); }) {
  const mine = `${os.hostname()} ${process.pid} ${crypto.randomUUID()}`;
  const until = Date.now() + waitMs;
  for (;;) {
    try {
      fs.writeFileSync(file, mine, { flag: 'wx', mode: 0o600 });
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
    }
    const held = read(file);
    if (held) {
      const [host, pid] = held.text.split(' ');
      const ended = host === os.hostname() && Number(pid) > 0 && Number(pid) !== process.pid && !running(Number(pid));
      if (ended || held.age > STALE) {
        // Renaming works for one program only, so two waiting servers cannot both take over.
        const old = `${file}.${crypto.randomUUID()}`;
        try {
          fs.renameSync(file, old);
          const moved = read(old)?.text;
          fs.rmSync(old, { force: true });
          if (moved !== held.text && moved) fs.writeFileSync(file, moved, { flag: 'wx', mode: 0o600 });
        } catch { /* another program was faster */ }
        continue;
      }
    }
    if (Date.now() > until) throw new Error('The built-in database is in use by another program. Stop that program first.');
    await new Promise((done) => setTimeout(done, 300));
  }
  const timer = setInterval(() => {
    if (read(file)?.text !== mine) { clearInterval(timer); onLost(); return; }
    const now = new Date();
    try { fs.utimesSync(file, now, now); } catch { /* checked again on the next beat */ }
  }, BEAT);
  timer.unref();
  return () => {
    clearInterval(timer);
    if (read(file)?.text === mine) fs.rmSync(file, { force: true });
  };
}
