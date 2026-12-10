# HANDOFF: Sakhi Setu (formerly LMS / Rural Women Helper) — as of 10 Dec 2026, 19:30

Read this first in a new thread. Repo: `~/Desktop/mini-project/Rular-Women-Helper` (no root package.json; `Backend/` and `frontend/` are separate npm projects). Mohit (call him **Zero**) is the **only developer**: teammates exist on paper but don't code, so keep everything solo-manageable.

**Token rule (Mohit, 7 Dec):** do NOT run tests, browser checks or screenshots yourself. Mohit tests himself. Write the code, run at most a quick lint, and stop. Save tokens everywhere.

**Roadmap (7 Dec):** the plan lives in `docs/ROADMAP.md` — task-based, no weekly timeline (Mohit works irregularly). Always pick the first unchecked task there. `docs/` is git-tracked since 8 Dec (only `docs/**/*-screens/` screenshots are ignored).

---

## 1. What the product is

UI brand name: **सखी सेतु / Sakhi Setu** (renamed 6 Dec; never use "Rural Women Helper" in UI). Repo/DB/package names unchanged.

A bilingual (Hindi default, English) platform for rural women in Self Help Groups (SHGs).
- **Learn:** free YouTube-based courses, enrollment, per-course community forum, AI doubt bot (Gemini, grounded on `Lesson.content`).
- **Sell:** SHG marketplace. Members open a shop and list products. Buyers browse and contact sellers via WhatsApp/call/inquiry form. Buyers post **Buy Requests** that SHG members see on a board. Admin moderates.
- Story for the teacher: **Learn → Make → Sell.**

## 2. Stack and conventions (must follow)

- **Frontend:** Next.js 16.3 (App Router, Turbopack), JS, SCSS Modules, next-intl, lucide-react. Check Next 16 docs in `frontend/node_modules/next/dist/docs/` before frontend changes (params are async, etc.). `reactCompiler: true` → eslint `react-hooks/set-state-in-effect` is strict: no setState directly in an effect body (derive state instead).
- **Backend:** Express 5, Prisma 7 (`PrismaPg`, client in `Backend/src/generated/prisma`), Postgres on **Neon**, JWT in httpOnly `token` cookie. routes → controllers → services → Prisma; `asyncHandler`/`ApiError`; `{ success, data }`; hand-written validators in `Backend/src/utils/validators.js` (Zod unused).
- **Auth:** `protect` / `restrictTo`; `protect` enforces `tokenVersion`. Frontend auth state = `AuthContext` (`user`, `isLoading`, `refreshUser`). The auth cookie lives on the Render domain, so Next middleware CANNOT see it — auth guards must be client-side (hooks).
- **Frontend rules:** feature folders `src/features/<Feature>/` (`Feature.jsx`, `.module.scss`, `hooks/`, `data/`); SCSS tokens only (no hex in components); all text via `useTranslations` (`src/messages/{hi,en}/<ns>.json`, new namespaces must be added to `namespaces` in `src/i18n/request.js`); `Link`/`useRouter` from `@/i18n/navigation`; `apiFetch`/`apiFetchForm` from `src/lib/api.js`; `translateApiError` for Hindi backend errors; Cloudinary images via `cldUrl(url, width)`. Shared SCSS mixins (container, section-head, h2, lead, card, btn-primary, `$mobile`) live in `features/Home/styles/_home.scss` — reuse them on new pages.
- **Design system (6 Dec):** locked spec at `docs/design/landing-v1.md` (tokens, fonts, every section with hi/en copy). Landing canvas: https://claude.ai/artifact/UjXd7D5BWD2SVoTRsbR3H9 (all artboards locked). Course pages canvas: https://claude.ai/artifact/Eg9FaCJDoY1FvdPH3YrYA8. Login design: `docs/design/login-v1.md`.
  - Fonts: **Baloo 2** (600/700) = `--font-display` for h1–h3 and big numbers (still in use — keep the import); **Mukta** = `--font-body`. The logo letter is now Mukta 800 (see Logo).
  - Colours: bg `#faf3e6`, surface `#fff`, surface-warm `#fffdf8`, ink `#2b2620`, indigo `#24446b` / deep `#16283f`, marigold `#e2a33d`, alta `#a13d3d`, leaf `#5c7a52` + tints (all in `_variables.scss`).
  - Rules: no italics, no eyebrow labels, no gradients/animations, no emoji; radius 8 buttons / 14 cards / 999 chips; touch targets ≥44px; one breakpoint at **860px**; container 1200px; one marigold-highlighted phrase per heading.
- **Logo (FINAL, 7 Dec):** "स monogram" — indigo rounded square (rx 28 on 120 viewBox), marigold स in Mukta 800, small cream bridge arc below. Component `src/components/LogoMark/LogoMark.jsx` (`size`, `variant="default"|"onDark"`; colours from CSS vars in its stylesheet). Navbar uses default, Footer uses `onDark` (marigold tile, indigo letter). Favicon: `src/app/icon.svg` (hex colours; स falls back to system Noto Sans Devanagari — convert to an outline path if a pixel-exact favicon is ever needed). Logo canvas (B locked as FINAL): https://claude.ai/artifact/1GtDQkxAn6s95LTkxpexc1

## 3. Workflow

- Mohit wants to work as the **engineer**, not just the developer: design doc first (`docs/design/<feature>.md`), decision records (bottom of `docs/ROADMAP.md`), success metric decided before building.
- Claude writes ONE agent prompt per reply; the agent pastes Step 0 file contents first, gives runtime proof, writes `docs/reports/<name>.md` (features) or `docs/debug/<name>.md` (bugs), and ends with a conventional commit message. Mohit pastes the report back; Claude reviews (reads the real diff via the connected folder) before the next prompt. Claude can also implement directly when Mohit asks.
- Agents/Claude **never commit**. Commit messages must have no `Co-Authored-By` / AI attribution line. Mohit commits — tell him to stage only the relevant paths (not `git add .`) when there are stray files.
- **Branches:** work on `dev` (current branch); merge to `main` only to deploy. `main` = production (Vercel auto-deploys frontend, Render backend). `dev` is ahead of `main` (not deployed since 7 Dec; see §8).
- Server hygiene: Mohit's servers run on 3000/5000 — never kill them, never `npm run build` in his `frontend/.next`.
- Reply style: casual Hinglish, friendly banter, call him Zero. Terminal commands one at a time with explanation.

## 4. Done so far

**Marketplace (committed):** phases 0–5 + demo data (see `docs/reports/`). Key rules: sellers go live instantly (admin can SUSPEND); product public only if product ACTIVE + seller ACTIVE; soft delete (REMOVED); `whatsappNumber` null publicly when `showPhone` false; no payment/cart ("discover + contact").

**UI polish (committed, live):**
- Landing page (`docs/reports/ui-landing.md`): brand rename, Baloo 2 headings, new Navbar (role-aware, हिं/EN toggle), new Home sections, site-wide Footer, `/credits` page, public `GET /api/buy-requests/latest`.
- Courses list + course detail (`docs/reports/ui-courses.md`).
- Login/Register redesign (`AuthSplit`, `PasswordInput`, `features/Auth/styles/authForm.module.scss`; `docs/reports/login-redesign.md`).
- Dashboard: `BuyerNeeds` component; Admin dashboard refactor (`AdminDashboard`, `AdminWelcome`, `CourseOverview`, `MarketOverview`).

**7 Dec — production bug fix + brand (committed to `main`, deployed):**
- `fix(auth)`: logged-in users opening `/login` or `/register` now redirect via `router.replace(landingPath(...))`; `landingPath` only accepts safe same-site `?redirect=` + `landing.test.js`. Report: `docs/debug/login-page-after-auth.md`.
- `fix(cors)`: `CLIENT_URL` trailing slash stripped in `Backend/src/app.js`.
- `feat(brand)`: LogoMark + favicon. Report: `docs/reports/brand-logo.md`.

## 5. Demo data

- Demo users `@demo-lms.in`, password `Demo@2026`. Sellers: sunita (Sakhi Achaar Ghar, Meerut), lakshmi (Jaipur Kadhai Kala), meena (Bansbari Bamboo Crafts, Jorhat), kavita (Madhur Shahad, Satara), rekha (Mitti ke Rang, Gaya; phone hidden). Learner: geeta. Buyers: rohit, anjali, imran.
- 17 products, 27 photos (`Backend/scripts/demo-data/images`, Cloudinary `lms/demo`), 8 inquiries, 5 buy requests.
- Re-seed with Mohit's number: `cd Backend && DEMO_PHONE=<number> node scripts/seedDemoData.js --reset`.
- Protected: ADMIN (user 8) and user 30 (Mohit's shop).
- Test users for agents: always disposable `mkt-test-…@example.com`; never the admin account.

## 6. Gotchas

- **Databases (8 Dec):** Neon = production (Render only). Local = Docker Postgres (`Backend/docker-compose.yml`, `localhost:5433`). Seeds, test users, cleanup scripts and `migrate dev` only ever run locally. Prod schema changes go via `prisma migrate deploy`.

- Neon/IPv6: run backend with `NODE_OPTIONS=--dns-result-order=ipv4first` (npm scripts do). Scripts importing `src/config/db.js` must load `.env`.
- Neon/Render cold start: first request after idle can fail or be slow; warm up before a demo.
- Stale servers on 3000/5000: `ss -ltnp | grep 3000`, then `kill <pid>`.
- `npm run build` while `next dev` runs in the same folder breaks dev routes.
- next-intl ICU: single quote is an escape char.
- Prisma: `--create-only`, read SQL, then apply; never `migrate reset`.
- Rate limiters are in-memory (reset on Render restart) — AI window limits must be DB-based (Roadmap 1.4).
- The desktop app's built-in browser pane blocks the frontend's cross-origin calls to :5000 — not an app bug.
- next-intl `router.push/replace` adds the locale itself: pass locale-less paths.

## 7. Open items

All open items (hardening, cleanup, admin password, env audit, lint, InfoScreen move, SUPPORT_EMAIL) are now tracked as **Stage 0** tasks in `docs/ROADMAP.md`. Also still open: Mohit to confirm the register flow in the browser; favicon स as outline path (optional); pages fetch client-side (no SEO); middleware → proxy deprecation warning.

## 8. State on 10 Dec 2026 and NEXT STEP

**Done 10 Dec (all committed on `dev`, not deployed):**
- `8da8013` feat(marketplace): 2.1 AI Listing Assistant (+ ai `prompts/`, `schemas.js`, migration `add_product_ai_assisted`).
- `9e1e30f` style(my-shop): 2.1b My Shop restyle — UI only, 13 SCSS files + eyebrow removed from `MyShop.jsx`. Design `docs/design/my-shop-v1.md`, report `docs/reports/stage2-my-shop-restyle.md`. Shared `Button` is still a pill, so MyShop forces radius 8 via `.actions button {}`; cleanup tracked in ROADMAP "Remaining UI polish". `myShop.onboarding.eyebrow` i18n key is now unused (cleanup later).
- `317e0af` docs: onboarding plan + ROADMAP **Stage 2.0 Onboarding** (before 2.2) + 3 decision records.

**Faculty feedback (10 Dec) → direction change:** Ma'am said that to make this a business we must first onboard sellers (SHGs) and buyers ("how will you find buyers?"), and think about payments but focus on onboarding now. Response:
- Plan: `docs/business/onboarding-plan.md` — supply first; Meerut pilot (5–10 SHGs); assisted onboarding; bulk/B2B buyers first (college canteen/hostels, office gifting, event planners/caterers, local shops/PGs/RWAs); positioning vs eSARAS (local + bulk + Buy Request board + Hindi/AI + Learn→Make→Sell); payments in phases (today direct contact → next seller UPI QR, platform never holds money → later licensed gateway with split + commission).
- A short PDF of this plan ("Sakhi Setu Onboarding Plan.pdf") was made for Mohit to send to Ma'am, asking for her suggestions. **Awaiting her feedback.**
- **Roles:** Mohit = product + tech only; he does not do field work. Field onboarding lead = one of the 3 teammates, **not decided yet** (Mohit is asking them). Never plan tasks that need Mohit to visit SHGs or buyers.
- **Timeline:** pilot timeline to be fixed after the upcoming exams. The PDF has no timeframe, but `onboarding-plan.md` §5 still says "3 months" — align it if Mohit agrees.

**Earlier (8 Dec):** Stage 0 complete (Docker Postgres local on `localhost:5433`, Neon prod only; Render build command with `prisma migrate deploy`; `ErrorLog`; Backend ESM; lint 0; PWA). Stage 1 complete (`Backend/src/services/ai/`: `aiClient.js` is the only `@google/genai` importer; `usage.js` with `AiUsage` + DB-time 10-min windows DOUBT_BOT 10 / LISTING_DRAFT 5 / COURSE_OUTLINE 10; `aiBurstLimiter` 1 req/sec). Reports in `docs/reports/stage0-*`, `stage1-*`, `stage2-*`.

**Not deployed yet:** `main` is behind `dev`. Migrations `add_error_log`, `add_ai_usage`, `add_product_ai_assisted` reach Neon on the next deploy via `migrate deploy`. Before deploying, Mohit should batch the ROADMAP "Pending manual tests" (incl. a quick eyeball of My Shop on desktop + mobile).

**NEXT:** ROADMAP **2.0b Assisted onboarding** (admin / field partner creates a seller + shop + first products on an SHG's behalf, mobile-friendly) — **design doc first** (`docs/design/assisted-onboarding.md`; check whether `User` requires email/password and how an SHG later takes over the account). Then 2.0c invite link → 2.0d for-buyers page → 2.0e UPI QR → 2.0f pilot metrics → 2.2 matching → 2.3 notifications. Adjust if Ma'am's suggestions change priorities.

**Open decisions (ask Mohit when relevant):** `aiAssisted` on edits too or only new products; AI 502s also land in `ErrorLog`; production test users `mkt-test-…` still on Neon (needs a safe prod cleanup path); `SUPPORT_EMAIL` skipped; who leads field onboarding; pilot timeline.

**Working style:** Mohit wants to be the engineer — explain *why* before *what*; task-based roadmap (no dates); one roadmap task = one fresh agent session with a self-contained prompt (Step 0 reads, proof, report, commit message with NO AI attribution); Claude reviews the real diff before he commits; refactor and new behaviour never in the same task. Messages to faculty: short, simple Hinglish/English, no promises on timelines.

UI polish is done together with the feature that touches each page. No self-testing by Claude (see token rule at top).
