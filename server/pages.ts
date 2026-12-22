import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Pages } from './app.ts';
import { root } from './db.ts';

export async function builtPages(): Promise<Pages> {
  const dist = path.join(root, 'dist');
  const html = fs.readFileSync(path.join(dist, 'template.html'), 'utf8');
  return {
    template: async () => html,
    assets: express.static(dist, {
      index: false, redirect: false,
      setHeaders: (res, file) => {
        if (file.endsWith('template.html')) res.setHeader('X-Robots-Tag', 'noindex');
        res.setHeader('Cache-Control', file.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600');
      },
    }),
  };
}
