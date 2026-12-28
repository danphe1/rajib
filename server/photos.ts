import type { Db } from './db.ts';
import { validateEntry } from '../shared/schema.ts';
import { saveMedia } from './media.ts';

const API = process.env.COMMONS_API || 'https://commons.wikimedia.org/w/api.php';
/** Pages found by search on 2026-12-22. Their licences are read from Commons at import time. */
const FILES = [
  'File:Pani Pokhari, Madhyapur Thimi, Nepal (45103342712).jpg',
  'File:NP-thimi-strasse-1.jpg',
  'File:Dibyaswori Temple Mdhyapur Thimi, Lokanthali Bhaktapur Nepal Rajesh Dhungana (2).jpg',
  'File:Suryabinayak forest, Bhaktapur.jpg',
  'File:Suryabinayak bhaktapur kathmandu .jpeg',
];
const FREE = /^(cc0|cc[ -]by([ -]sa)?([ -]\d|$)|public domain|pd\b)/i;
const plain = (html: unknown) => String(html ?? '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();

/**
 * Copies photographs from Wikimedia Commons into the library with author and licence,
 * and puts them in a DRAFT gallery group. An editor writes the captions and publishes it.
 */
export async function importPhotos(db: Db, files = FILES) {
  const headers = { 'user-agent': 'site-photo-import/1.0' };
  const images: unknown[] = [];
  for (const title of files) {
    const url = `${API}?${new URLSearchParams({ action: 'query', format: 'json', titles: title, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '2000' })}`;
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`Commons answered with status ${res.status}`);
      const page: any = Object.values((await res.json() as any).query?.pages ?? {})[0];
      const info = page?.imageinfo?.[0];
      if (!info) throw new Error('not found on Commons');
      const meta = info.extmetadata ?? {};
      const license = plain(meta.LicenseShortName?.value);
      const author = plain(meta.Artist?.value);
      if (!FREE.test(license)) throw new Error(`skipped, licence "${license || 'unknown'}" is not on the allowed list`);
      if (!author) throw new Error('skipped, no author is given');
      const file = await fetch(info.thumburl || info.url, { headers, signal: AbortSignal.timeout(60_000) });
      if (!file.ok) throw new Error(`the image download answered with status ${file.status}`);
      const credit = `${author} · ${license} · Wikimedia Commons`.slice(0, 300);
      const data = Buffer.from(await file.arrayBuffer());
      const row = await db.tx((q) => saveMedia(q, data, { filename: title.slice(5), kind: 'photo', credit, license, sourceUrl: info.descriptionurl }, null));
      images.push({ src: `/uploads/${row.id}`, caption: { ne: '', en: '' }, kind: 'photo', credit, main: images.length === 0 });
      console.log(`Added: ${title} (${credit})`);
    } catch (e) {
      console.log(`Not added: ${title}: ${(e as Error).message}`);
    }
  }
  if (!images.length) return console.log('No photographs were added.');
  const { value } = validateEntry('gallery', '', { title: { ne: 'भक्तपुर–२ का तस्बिर', en: 'Photographs of Bhaktapur–2' }, images }, false);
  await db.query("INSERT INTO entries(collection, slug, draft, position) VALUES ('gallery', $1, $2::jsonb, 0)", [`photographs-${Date.now().toString(36)}`, JSON.stringify(value)]);
  console.log(`A draft gallery group with ${images.length} photographs is in the admin panel. Check each picture, write its captions, then publish.`);
}
