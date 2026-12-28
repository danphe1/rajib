import { PAGES, pagePath, type PageView, type SiteContent } from '../shared/types.ts';
import { imageSources } from '../shared/images.ts';
import { config } from './config.ts';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const pageFor = (path: string): PageView | undefined => PAGES.find((p) => pagePath(p) === (path.replace(/\/+$/, '') || '/'));

export function renderHtml(template: string, options: { page?: PageView; content?: SiteContent; admin?: boolean }) {
  const { page, content, admin } = options;
  const tags: string[] = [];
  const seo = content?.settings.seo;
  const meta = seo?.pages.find((p) => p.page === (page ?? 'home'));
  if (admin || !page) {
    tags.push(`<title>${admin ? 'Admin' : 'Page not found · पृष्ठ फेला परेन'}</title>`, '<meta name="robots" content="noindex, nofollow">');
  } else if (meta && seo) {
    const title = esc(`${meta.title.ne} | ${meta.title.en}`);
    const description = esc(`${meta.description.ne} ${meta.description.en}`);
    const image = config.siteUrl && `${config.siteUrl}${seo.ogImage}`;
    tags.push(`<title>${title}</title>`, `<meta name="description" content="${description}">`,
      `<meta property="og:title" content="${title}">`, `<meta property="og:description" content="${description}">`,
      '<meta property="og:type" content="website">', '<meta property="og:locale" content="ne_NP">', '<meta property="og:locale:alternate" content="en_US">',
      '<meta name="twitter:card" content="summary_large_image">');
    if (config.siteUrl) {
      const url = esc(config.siteUrl + pagePath(page));
      tags.push(`<link rel="canonical" href="${url}">`, `<meta property="og:url" content="${url}">`, `<meta property="og:image" content="${esc(image)}">`);
    }
    if (page === 'home') {
      const hero = imageSources(content!.settings.hero.image);
      tags.push(`<link rel="preload" as="image" href="${esc(hero.src)}"${hero.srcSet ? ` imagesrcset="${esc(hero.srcSet)}" imagesizes="100vw"` : ''} fetchpriority="high">`);
    }
  }
  // Data block, not code. "<" is escaped so content can never close the tag.
  const data = content ? `<script id="site-content" type="application/json">${JSON.stringify(content).replace(/</g, '\\u003c')}</script>` : '';
  return template.replace('<!--app-head-->', () => tags.join('\n    ')).replace('<!--app-data-->', () => data);
}

export const robots = () =>
  `User-agent: *\nDisallow: /admin\nDisallow: /api/\n${config.siteUrl ? `\nSitemap: ${config.siteUrl}/sitemap.xml\n` : ''}`;

export const sitemap = (updated: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map((p) => `  <url><loc>${esc(config.siteUrl + pagePath(p))}</loc><lastmod>${updated}</lastmod></url>`).join('\n')}\n</urlset>\n`;
