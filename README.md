# Rajib Khatry website

Public site in Nepali and English, with an admin panel, message inbox, image library and site assistant.
One Node.js server runs everything. Content, uploads, accounts and messages live in one Postgres database.

## Run it on your computer

You need Node.js 22.12 or newer. Nothing else has to be installed: without `DATABASE_URL` the site uses a small built-in Postgres stored in `.data/`.

```sh
npm ci
npm run db:setup
npm run admin:create
npm run dev
```

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin

`db:setup` creates the tables and the starting content. It is safe to run again: existing content is never overwritten.
`admin:create` asks for an email and a password of at least 12 characters. The password is not shown or stored in readable form. There is no default account.
Stop the server before you run `db:` or `admin:` commands on the built-in database. Only one program can open it at a time.

## Check it

```sh
npm run lint
npm test
npm run build
```

The tests use a temporary database in memory. To run them on a real Postgres, set `TEST_DATABASE_URL` to an **empty test database** and add `--test-concurrency=1`. The tests erase that database.

## Production

```sh
npm ci
npm run build
node --env-file=.env dist-server/cli.js setup
node --env-file=.env dist-server/cli.js admin
npm start
```

`npm start` stops with a clear message if `SITE_URL` is missing. It also creates missing tables and starting content. If you leave out `DATABASE_URL` it uses the built-in database, which is only suitable for a server with a permanent disk.

| Variable | Needed | Meaning |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection address. The server's certificate is checked. |
| `APP_SECRET` | no | At least 32 random characters. Without it the server makes one and keeps it in the database. |
| `SITE_URL` | yes | Public address, such as `https://example.com`. Used for canonical links, sitemap and sharing. |
| `TRUST_PROXY` | behind a proxy | Number of proxies in front of the server, usually `1`. If it is wrong, rate limits count the proxy instead of the visitor. |
| `PORT`, `HOST` | no | Default `3000` and all interfaces. |
| `DATABASE_SSL` | no | `off` turns off encryption to the database. Use only inside a private network. |
| `LOCAL_DATA_DIR` | no | Folder of the built-in database. Default `.data/db`. |
| `MAX_UPLOAD_MB` | no | Default `10`. |
| `GEMINI_API_KEY` | for AI chat | Without it the chat uses the prepared answers and says so. |
| `CHAT_MODEL` | no | Default `gemini-3.5-flash-lite`. |
| `CHAT_DAILY_LIMIT` | no | AI answers per day for the whole site, default `300`. After that, prepared answers. |
| `ILLUSTRATION_MODEL` | for automatic illustrations | Gemini image model name. Without it, illustrated images are uploaded by hand. |

Secrets belong in the host's settings or in `.env`, which Git ignores. They never reach the browser.

Use HTTPS. The admin sign-in cookie is sent only over HTTPS, except on `localhost`.

### Vercel

`vercel.json` and `api/index.js` are included.

1. In the Vercel project, open Storage and connect a Postgres database (for example Neon). It must set `DATABASE_URL`.
2. Deploy. The first visit creates the tables, the starting content and a random signing secret. Set `APP_SECRET` only if you want to choose the secret yourself.
3. Create your administrator from your computer: put the same `DATABASE_URL` in `.env`, then run `npm run admin:create`.

`SITE_URL` defaults to the project's main Vercel address. Set it when you use your own domain. Uploads are limited to 4 MB, because Vercel limits the size of a request. Use separate databases for preview and production if you test with previews.

### Hostinger

For a Web or Cloud plan with Node.js hosting. No separate database is needed: the entry file `hostinger.cjs` keeps the built-in database in `domains/<site address>/rajib-khatry-data/db`, next to `public_html` and the build folder, so a new deployment does not touch it. Deleting the website in hPanel deletes it too.

1. Create a Node.js website with these settings: Node.js 22, app type `express`, build script `build`, entry file `hostinger.cjs`.
2. Set the environment variable `SITE_URL` to the public address. Do not set `NODE_ENV`, because the build needs the development packages.
3. Deploy. The first start creates the tables, the starting content and a random signing secret.
4. Open `/admin`. While no account exists it asks for the setup code, which is in `domains/<site address>/rajib-khatry-data/setup-code.txt`. Read it in hPanel's File Manager. The code stops working after the first administrator is created.

Forgotten administrator password: press **Forgot password?** on the sign-in page. The site writes a code to `rajib-khatry-data/reset-code.txt`, which works for one hour and once. This exists only with the built-in database.

Back up the whole `rajib-khatry-data` folder. It holds the content, uploads, accounts and messages. Never put it inside `public_html`. Only one server can use the built-in database at a time, and a restarted server waits for the old one to stop.

## Daily use of the admin panel

- **Site protection** (administrators) leaves only the home page open to everyone. Every other page and the chat ask for the trial password, which opens the site for 7 days. A new password ends earlier trial views. Pictures can still be opened by someone who knows their exact address.
- **Save draft** keeps your work private. **Preview** opens the real page with drafts. **Publish** makes it public. **Unpublish** and **Archive** take it off the site.
- Editors manage content, images and messages. Administrators also manage accounts, delete items and read the activity log.
- Every item needs Nepali and English text, a source address and the date you checked the source.
- Arrows in the lists set the order on the site.
- Images: JPEG, PNG or WebP. The original is kept, camera and location data is removed from the public copies. Only images used by published content are public.
- **Messages**: the site sends no email or SMS. Someone has to check this page.

### Illustrated images

Open an image in the library and upload an illustrated version, or press Convert if a service is connected. The original stays. The new version cannot be published until someone approves it.

### Photographs of the constituency

`npm run photos:import` copies five listed photographs from Wikimedia Commons with author and licence into a **draft** gallery group. It skips pictures without a free licence. Check each picture, write the captions, then publish. To choose others, add their Commons file names in quotes after `--`.

## Backup and restore

```sh
npm run db:backup
npm run db:restore -- backups/<file>.json.gz
```

A backup holds all content, original images, accounts and messages in one file. It contains private messages and password hashes, so store it safely and away from the server. Make one before every update, and on a schedule in production.

Restore works only on an **empty** database, so it cannot overwrite live data. For the built-in database, stop the server, rename `.data`, then restore. For Postgres, create a new database, point `DATABASE_URL` to it and restore. In production use `node --env-file=.env dist-server/cli.js backup` or `restore <file>`. Everyone has to sign in again after a restore.

Hosted Postgres services also offer their own backups. Use both.

## AI chat and privacy

The assistant may use published content only, and an AI answer without a source is not shown. If AI is off, slow, over the limit or fails, visitors get the prepared answers, marked as such.
With AI on, visitors' questions are sent to Google. New paid Gemini projects can store requests by default; review the logging setting in Google AI Studio before you turn it on, and mention it in a privacy notice.

## Where things are

| Path | Content |
|---|---|
| `src/pages`, `src/components` | Public site |
| `src/admin` | Admin panel |
| `shared/schema.ts` | Every editable field. The forms and the server checks both come from this file. |
| `server/` | API, login, uploads, chat, search tags |
| `server/migrations/` | Database tables, applied in order by `db:setup` |
| `server/seed.ts`, `server/seed-data.ts` | Starting content, used once |
| `public/maps/SOURCE.txt` | Map source, licence and limits |
| `project_status.md` | What is done, tested, pending and blocked |
