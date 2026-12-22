import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const root = path.resolve(import.meta.dirname, '..');
// The page is filled in by the server, so it must not be served as a plain file at "/".
fs.renameSync(path.join(root, 'dist/index.html'), path.join(root, 'dist/template.html'));
fs.rmSync(path.join(root, 'dist-server'), { recursive: true, force: true });
await build({
  absWorkingDir: root, entryPoints: { index: 'server/index.ts', cli: 'server/cli.ts', vercel: 'server/vercel.ts' }, outdir: 'dist-server',
  bundle: true, splitting: true, format: 'esm', platform: 'node', target: 'node22', packages: 'external', logLevel: 'info',
});
