import { siteAccess } from './access.ts';
import express, { type NextFunction, type Request, type Response } from 'express';
import { authRoutes, loadUser, sameOrigin, userRoutes } from './auth.ts';
import { chatRoutes } from './chat.ts';
import { chatConfigured, checkConfig, config, illustrationConfigured, production } from './config.ts';
import { contentRoutes, homeOnly, publicContent } from './content.ts';
import type { Db } from './db.ts';
import { HttpError, wrap } from './http.ts';
import { mediaRoutes, serveUpload } from './media.ts';
import { contactRoute, inboxRoutes } from './messages.ts';
import { pageFor, renderHtml, robots, sitemap } from './seo.ts';

export type Pages = { template(url: string): Promise<string>; assets?: express.RequestHandler };

export function createApp(db: Db, pages: Pages) {
  checkConfig();
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.set('query parser', 'simple');

  app.use((_req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
      'Cross-Origin-Opener-Policy': 'same-origin',
    });
    if (production) {
      res.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
      if (config.siteUrl.startsWith('https:')) res.set('Strict-Transport-Security', 'max-age=15552000');
    }
    next();
  });

  app.get('/api/health', wrap(async (_req, res) => {
    await db.query('SELECT 1');
    res.set('Cache-Control', 'no-store').json({ ok: true, chat: chatConfigured() ? 'ai' : 'site', illustration: illustrationConfigured() ? 'service' : 'manual' });
  }));

  const access = siteAccess(db);
  app.use(loadUser(db), access.gate);

  const api = express.Router();
  api.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  api.use(sameOrigin);
  api.use('/site-access', access.enter);
  // Uploads read raw image bytes, so this route comes before the JSON parser.
  api.use('/admin/media', express.json({ limit: '50kb' }), mediaRoutes(db));
  api.use(express.json({ limit: '500kb' }));
  api.get('/content', wrap(async (_req, res) => res.json(await publicContent(db))));
  api.use('/contact', contactRoute(db));
  api.use('/chat', chatRoutes(db));
  api.use('/auth', authRoutes(db));
  api.use('/admin/users', userRoutes(db));
  api.use('/admin/messages', inboxRoutes(db));
  api.use('/admin/site-access', access.admin);
  api.use('/admin', contentRoutes(db));
  api.use((_req, _res, next) => next(new HttpError(404, 'Not found.')));
  app.use('/api', api);

  app.get('/uploads/:id', serveUpload(db));
  app.get('/robots.txt', (_req, res) => res.type('text/plain').send(robots()));
  app.get('/sitemap.xml', wrap(async (_req, res) => {
    if (!config.siteUrl) throw new HttpError(404, 'Set SITE_URL to enable the sitemap.');
    const [{ at }] = await db.query("SELECT COALESCE(max(published_at), now()) AS at FROM entries WHERE status = 'published'");
    res.type('application/xml').send(sitemap(new Date(at).toISOString().slice(0, 10)));
  }));
  if (pages.assets) app.use(pages.assets);

  app.get('/{*path}', wrap(async (req, res) => {
    // A missing file must be a 404, not a web page.
    if (/\.[a-z0-9]{2,5}$/i.test(req.path)) throw new HttpError(404, 'Not found.');
    const template = await pages.template(req.originalUrl);
    const admin = req.path === '/admin' || req.path.startsWith('/admin/');
    const page = pageFor(req.path);
    res.set('Cache-Control', admin ? 'no-store' : 'no-cache').type('html');
    if (admin) return res.send(renderHtml(template, { admin }));
    const content = await publicContent(db);
    res.status(page ? 200 : 404).send(renderHtml(template, { page, content: res.locals.locked ? homeOnly(content) : content }));
  }));

  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) return next(err);
    let status = err instanceof HttpError ? err.status : Number(err?.status) || 500;
    let message = err instanceof HttpError ? err.message : 'Something went wrong. Please try again.';
    if (err?.type === 'entity.too.large') message = `This is too large. The limit for an image is ${config.maxUploadMb} MB.`;
    else if (err?.type === 'entity.parse.failed') message = 'The request could not be read.';
    if (status < 400 || status > 599) status = 500;
    // Only the route and error name are logged: bodies can hold passwords or private messages.
    if (status >= 500) console.error(`${req.method} ${req.path}:`, err instanceof HttpError ? err.message : `${err?.name}: ${err?.code ?? ''} ${production ? '' : err?.stack ?? ''}`);
    if (req.path.startsWith('/api/')) res.status(status).json({ error: message, errors: err instanceof HttpError ? err.errors : undefined });
    else res.status(status).type('text/plain').send(message);
  });
  return app;
}
