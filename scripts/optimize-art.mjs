// Makes the WebP copies in public/art/web. Originals are never changed.
// Run "npm run art" after adding or replacing a PNG in public/art.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const art = path.resolve(import.meta.dirname, '../public/art');
const out = path.join(art, 'web');
for (const file of fs.readdirSync(art, { recursive: true }).map(String)) {
  if (!file.endsWith('.png')) continue;
  const base = path.join(out, file.slice(0, -4));
  fs.mkdirSync(path.dirname(base), { recursive: true });
  const source = path.join(art, file);
  await sharp(source).webp({ quality: 90, smartSubsample: true }).toFile(`${base}.webp`);
  for (const width of [640, 1280]) await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 88, smartSubsample: true }).toFile(`${base}-${width}.webp`);
}
