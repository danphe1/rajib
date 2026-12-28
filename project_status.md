# Project status

Updated 28 December 2026. Vercel was never completed. The owner chose Hostinger on 27 December 2026; see "Hosting" below.

## Implemented

- **Public site**: all seven pages read from the database. Clean addresses (`/agendas`), and old `#agendas` links still open. Approved layout, hero, fonts and colours kept.
- **Constituency page**: local ward maps (19 wards) with numbers, legend, enlarge, zoom, touch and keyboard; five tabs with sourced facts; gallery.
- **Admin panel**: content, images, messages, accounts, activity log. Draft, preview, publish, unpublish, archive.
- **Site protection** (28 December): only the home page is open to visitors; a shared password opens the rest for 7 days, switched on and off by an administrator. Covered by 3 new automated tests (30 in total pass on the built-in database) and checked in a browser.
- **Images**: checked uploads, resized copies, originals kept, manual illustrated version with approval, optional automatic conversion.
- **Chat**: five buttons, prepared answers, optional AI through the server, limits and fallback.
- **Contact**: messages are stored and shown in the admin inbox.
- **Security**: hashed passwords, protected cookies, role checks on the server, cross-site request protection, rate limits, security headers, no logging of message text or passwords. This lowers risk. It does not make a site impossible to attack.
- **Search**: own title and description per page, sharing image, sitemap, robots file.

### Corrected in the received project

- `vite` had a critical security notice, and the old `dev` command opened the server to the whole network. Updated; it now listens on this computer only.
- Story titles in the pop-up were dark blue on dark blue. Now white.
- The contact form only downloaded a file. It now stores the message.
- Record numbers such as "2083 / 1" had no source and were removed. Filters for passed and registered bills were removed because the profile lists none.
- Inactive social icons were removed. They return when an address is entered in the admin panel.
- "Deputy commissioner" became "co-chief commissioner", as in the parliament profile.

## Verified on 22 December 2026

| Check | Result |
|---|---|
| Type check, production build | pass |
| Automated tests (24) on the built-in database and on Postgres 16; 27 on the built-in database after the Hostinger change (27 December) | pass |
| Tests cover | access refused to visitors and editors, request forgery, login limits, draft to publish, gallery order, version conflicts, bad uploads, approval of illustrations, cleanup, contact, chat failures, backup and restore |
| Browser, 1440 and 390 pixels wide: seven pages load directly, no overflow, no broken images, no console errors | pass |
| Compared with screenshots of the received site | same layout, apart from the changes listed here |
| Menu, submenus, back and forward, old links, unknown page | pass |
| Language switch and Nepal clock | pass |
| Maps, tabs, gallery by mouse, touch-size screen and keyboard; no outside requests | pass |
| Chat: buttons, typed questions, cancel, retry, failure | pass, with a **stand-in** for the AI service |
| Contact: error, lost connection, stored | pass |
| Admin: create, upload three images, preview, publish, reorder, remove an image, archive, accounts, inbox | pass |
| Vercel entry file run as a local handler | pass |
| `npm audit` | 0 known problems |

## Hosting

Live since 27 December 2026 on Hostinger at a temporary address: https://diverse-orchid-horse-10.hostingersite.com

Checked there on 27 December 2026: all seven pages answer, all 10 images used by the content load, no console errors on the home page, sitemap, 404 page, contact form (refuses bad input, stores a good message), wrong login and wrong setup code refused, source files not downloadable, visitors counted separately for rate limits, data kept after a restart.

Checked with the administrator account on 27 December 2026: draft, image upload, edit, version conflict, preview, archive, delete, publishing an unchanged item, accounts, inbox, activity log. Drafts and their images stay hidden from visitors. All seven pages at 1440 and 375 pixels: no overflow, no broken images. The first visit after an idle period takes about one second.

Not checked there: publishing a new item to visitors, a second deployment over live data, heavy traffic, AI chat (no key set).

Added on 28 December 2026: **Forgot password?** on the sign-in page. The code is written to `rajib-khatry-data/reset-code.txt` on the hosting account, works once and for one hour. Tested locally (automatic tests, and in a browser at 1300 and 375 pixels). Live on Hostinger since the same day: creating a code and refusing a wrong one were checked there. A full reset was not, because it needs the administrator.

## Pending: needs a person

- **Final domain**: point it to the Hostinger site, then change `SITE_URL`.

- **Compare the figures once** with https://digital.parliament.gov.np/members/rajib-khatry. They were read through a page reader: House 56/71, committees 34/45, 7 speeches.
- **Proofread the Nepali** by a native reader, mainly new texts in the constituency tabs and the admin-edited chat answers.
- **Colour contrast**: the approved light blue (#0098ce) with white has a ratio of 3.29. The accessibility guideline asks for 4.5 for small text. It was kept because the palette is approved.
- **Real photographs** for the gallery. The gallery shows labelled illustrations now. `npm run photos:import` was tested with a stand-in, not with Wikimedia itself.
- **Privacy notice** for the contact form and chat.

## Blocked: needs an account, permission or decision

- **AI chat and automatic illustrations** have never run against the real service. They need `GEMINI_API_KEY`.
- **Ward map licence**: the source has no licence file. Ask its author before launch. See `public/maps/SOURCE.txt`.
- **Constituency boundary**: no usable data file from the Election Commission was found, so the maps show wards and municipalities only.
- **Hosting**: needs a Postgres database and the final domain. Vercel files are included but were never deployed.
- **Office email and other social accounts**: not published by the parliament profile, so left empty.
