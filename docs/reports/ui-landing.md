# UI polish — Landing page v1 (navbar, home sections, footer)

Branch: `feat/ui-polish`. Spec: `docs/design/landing-v1.md` (locked design, canvas https://claude.ai/artifact/UjXd7D5BWD2SVoTRsbR3H9).
Implemented directly by Claude (not an agent run). Nothing committed.

## What changed

**Brand + global**
- UI brand renamed to "सखी सेतु / Sakhi Setu" (`common.appName`, root metadata title). Repo/DB/package names untouched.
- `common.courses` is now "कोर्स" (was "पाठ्यक्रम"), so every page that uses it changes label.
- Fonts: Baloo 2 (600/700, devanagari+latin) loaded via `next/font` as `--font-display`; Mukta stays `--font-body`. The old `--font-display: var(--font-body)` alias on `<body>` is removed.
- `globals.scss`: h1–h3 use `--font-display`, weight 700, line-height 1.2; `em, i, cite, address` are `font-style: normal` (no-italics rule). **This affects headings on every page.**
- `_variables.scss`: new tokens appended (surface-warm, border-soft/strong, subtle, ink-muted/soft, leaf/indigo/marigold tints, footer colours, shadows, `--container-max`, `--gutter`).

**Navbar** (`components/Navbar`) — rebuilt per spec §1
- Desktop: logo mark "स" + name, links (guest: होम/कोर्स/बाज़ार/खरीद अनुरोध), हिं/EN segmented control, लॉग इन (outline), मुफ़्त जुड़ें (marigold).
- Logged in: role links kept (BUYER: marketplace + मेरी माँगें; SHG: courses, marketplace, buyer board, my shop; ADMIN: courses, marketplace, admin panel, market admin) + avatar/"Dashboard" link + logout.
- Mobile (<860px): compact language button + hamburger; menu panel drops down under the bar (no slide animation). Menu closes on route change without an effect (`menuPath` state) — this removed the old Navbar lint error.
- Active link: `aria-current="page"` + marigold underline.

**Home** (`features/Home`) — old sections (AboutUs, Cta, HowToJoin, LearnMakeSell, Quote, WhyJoin, useScrollReveal) deleted with `git rm` (already staged).
- `Hero` — static, images from `public/images/home/`.
- `HowToUse` (`#how-to-use`) — Learn/Sell/Buy tabs, client state.
- `PopularCourses` — live `GET /api/courses`, first 4; thumbnail = first lesson's `thumbnailUrl`, else YouTube `hqdefault`. Horizontal scroll on mobile.
- `MarketShowcase` — live `GET /api/marketplace/categories` (top 5 chips) + `GET /api/marketplace/products?limit=8&category=`; chip filters reload products. "WhatsApp" chip when `whatsappNumber` is present, else "संदेश भेजें".
- `BuyerRequests` — live `GET /api/buy-requests/latest` (new, see backend). "संपर्क करें" goes to the board (`/buy-requests`), which handles login/role.
- `HomeCta`, then the site-wide footer.
- Loading skeletons + empty/error messages for all three live sections. Shared SCSS mixins in `features/Home/styles/_home.scss`; `useHomeList` hook (no setState in the effect body).

**Footer** (`components/Footer`) — SaaS layout: brand + tagline + हिंदी/English toggle, 3 link columns (only routes that exist), help card. The mail button shows only when `SUPPORT_EMAIL` in `features/Home/data/home.data.js` is set (currently empty).

**Photo credits** — new `/credits` page (`features/Credits`) listing all 27 Wikimedia photos with author + licence, generated from `Backend/scripts/demo-data/CREDITS.md` into `features/Credits/data/credits.data.js`. Linked from the footer.

**Backend** — new public endpoint `GET /api/buy-requests/latest?limit=4` (max 8), registered above `protect`. Same board visibility rule (OPEN, not expired). Select is an allow-list: id, title, category, quantity, unit, district, state, neededBy, createdAt — **no buyer name/phone**.

**Images** — 10 resized JPEGs (≤1000px, q80) in `frontend/public/images/home/`, copies of demo-data photos.

**Site-wide footer (follow-up)** — `<Footer />` now renders in `app/[locale]/layout.js` after every page. `body` is a flex column with `min-height: 100vh` and the footer has `margin-top: auto`, so on short pages it sits at the bottom. Checked on /hi/login and /hi/courses: one footer, no horizontal overflow, page content unchanged.

## Verification (runtime)

- `npx eslint` (full frontend): **2 errors, both pre-existing** (`SearchableSelect/useSearchableSelect.js`, `context/AuthContext.jsx`). The Navbar and useScrollReveal errors are gone.
- `node --check` on the 3 backend files: OK.
- `GET http://localhost:5000/api/buy-requests/latest` on Mohit's running backend returned 4 requests (ids 83, 80, 82, 81) with only the allow-listed fields; no `buyer` key.
- Visual check in the desktop app's browser pane on Mohit's dev server (localhost:3000): hero, how-to-use tabs, courses, marketplace (chips + 8 cards), buyer requests, CTA, footer at ~1024px; mobile 390px: hero, tabs, menu open, 2-col products, stacked footer; no horizontal overflow (scrollWidth 390); `/en` switch keeps the route; `/hi/credits` renders all rows.
- **Caveat:** the browser pane blocks the page's cross-origin calls to :5000 (the existing `/marketplace` page also shows its error there), so the live sections were checked with the API responses mocked in the browser (real buy-request data, product/course shapes from the API). **Please open http://localhost:3000 in your normal browser once to confirm the live data loads.**
- Not run: `npm run build` (your dev server is running in this folder).

## Open items
- Support email for the footer (`SUPPORT_EMAIL`).
- Global heading font/weight change: glance at other pages (courses, marketplace, dashboard, admin) for headings that look too heavy.
- Next pages in the plan: courses list/detail → marketplace browse → product → shop → dashboard → …

## Commit message

```
feat(ui): new landing page, navbar and footer (Sakhi Setu)

- rename UI brand to सखी सेतु / Sakhi Setu, add Baloo 2 display font and landing tokens
- rebuild navbar: role-aware links, हिं/EN toggle, dropdown mobile menu without effects
- replace home sections with hero, learn/sell/buy tabs, popular courses, marketplace showcase, buyer requests, CTA
- add site-wide SaaS-style footer and /credits page for Wikimedia photo attribution
- add public GET /api/buy-requests/latest teaser endpoint (no buyer name/phone)
- remove old home sections and useScrollReveal
```
