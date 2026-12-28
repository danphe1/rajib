> Superseded on 22 December 2026. See `README.md` and `project_status.md`. Kept as a record.

# Local Codex task for VS Code

Work in this existing folder. Keep Rajib Khatry's current content, images and verified source links. The visual reference is https://ganeshkarki.com.np/.

Match the reference homepage and inner pages: pale contact strip, sticky logo/navigation, dropdowns and mobile menu, full-width blue portrait hero on paper texture, introduction beside an overview card, tabbed parliamentary statistics, initiative carousel, tall photo story carousel, dark parliamentary record panel, tabbed media cards, interview cards, contact panel, pale four-column footer, illustrated inner-page headers with breadcrumbs, and timeline photo collages.

The implementation is in `src/reference-layout.css`, `src/pages/HomePage.tsx`, and the shared header/footer. Content is `src/data/siteData.ts`.

Run `npm ci`, `npm run lint`, `npm run build`, then `npm run dev`. Open http://localhost:3000.

Verify visually at 1440px, 1024px, 768px and 390px. Check every page in Nepali and English, dropdowns, mobile menu, tabs, carousels, search/filter, detail modals, source links, contact draft download, browser back/forward, and refresh on a page hash. Check console errors, missing images and horizontal overflow. Do not claim a pixel-perfect match unless desktop and mobile screenshots actually support it. Do not deploy or push during this local task.

The contact form downloads a local draft; it is not connected to an office submission service. Unconfirmed social icons are inactive. Parliamentary cards are verified committee responsibilities, not invented bills.
