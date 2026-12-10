# Sakhi Setu — Engineering Roadmap

> Created 7 Dec 2026. Task-based, not time-based: pick the next unchecked task whenever you have time.
> Rule: finish a whole chain before starting the next one. Half-built five features < one fully working loop.

## How to work on any task (engineer habits)

1. **Design doc first** for anything bigger than a bug: `docs/design/<feature>.md` covering the problem, data model, API, what could break, and how we measure success.
2. **Decision record** for every real choice (e.g. "why Gemini", "why match at write time"): add it under `## Decisions` at the bottom of this file.
3. **Success metric decided before building**, not after.
4. UI polish happens **with** the feature that touches that page, so each page is reworked once.
5. Work on `dev`, merge to `main` only to deploy. Report in `docs/reports/`.

---

## Stage 0: Hardening (app is live, protect it first)

- [x] **0.1 Change placeholder admin password** (`node scripts/resetAdminPassword.js`). *Why:* weak admin on a live app = anyone can wipe the marketplace.
- [x] **0.2 Env audit** (done 8 Dec).
- [x] **0.2b Split dev/prod DB** (8 Dec): local Docker Postgres (`Backend/docker-compose.yml`), Neon only for production. Local DB migrated + seeded.
- [x] **0.2c Render build command** (8 Dec): `npm install --include=dev && npx prisma generate && npx prisma migrate deploy` (`--include=dev` because the prisma CLI is a devDependency and Render runs with NODE_ENV=production). Verify in logs on the next deploy.
- ~~0.2 old:~~ Render (`NODE_ENV=production`, `CLIENT_URL`, Cloudinary, `DATABASE_URL` = correct Neon DB), Vercel `NEXT_PUBLIC_API_URL`. Checklist: `docs/reports/phase5a-admin-api.md`.
- [x] **0.3 Error logging** (8 Dec, ErrorLog table; report `docs/reports/stage0-errorlog-cleanup.md`) (Sentry free tier, or an `ErrorLog` table written by the error handler). *Why:* see production bugs before users report them.
- [x] **0.4 Clean tech debt** (8 Dec; also `"type": "module"` in Backend. Still open: `SUPPORT_EMAIL`, `cleanupTestData.js` on prod): lint errors (`useSearchableSelect.js`, `AuthContext.jsx`), move `InfoScreen` to `components/`, run `node scripts/cleanupTestData.js --confirm`, delete `Backend/_chk.mjs`, set `SUPPORT_EMAIL`.
- [x] **0.5 PWA manifest** (8 Dec; `src/app/manifest.js` + icons from `scripts/generate-pwa-icons.mjs`; report `docs/reports/stage0-pwa.md`. Still to check: "Install app" on Android Chrome) (`manifest.json` + icons). *Why:* "install app" on phones with no mobile app to maintain.

## Stage 1: AI foundation (infrastructure, not a feature)

Build one AI layer that every AI feature uses.

```
Backend/src/services/ai/
  aiClient.js   → single Gemini wrapper: model name, timeout, retry in one place
  prompts/      → one file per feature, versioned
  schemas.js    → validate AI JSON output (AI can return a bad format)
  usage.js      → log every call: user, feature, tokens, latency, success/fail
```

- [x] **1.1 Design doc** `docs/design/ai-layer.md` (accepted 8 Dec).
- [x] **1.2 `aiClient.js` wrapper**; DoubtBot moved onto it (8 Dec, report `docs/reports/stage1-ai-client.md`).
- [x] **1.2b Fix AI client bugs found in 1.2:** timeout doesn't abort the Gemini request (keeps burning quota) and the timer is never cleared; daily-quota 429 is retried (wasted call); duplicate branches in `mapGeminiError`.
- [x] **1.3 `AiUsage` Prisma model** + logging. *Why:* cost/quota visibility and a real metric ("AI helped create N listings").
- [x] **1.4 Per-user AI abuse limits** (8 Dec, report `docs/reports/stage1-ai-usage-limits.md`): 1 request/sec burst guard (in-memory) + N requests per rolling 10-minute window (DB-based, survives restarts). No daily caps, no paid tier. *Why:* stop abuse of the shared free Gemini quota without rationing real users.
- [x] **1.5 Output validation + fallbacks** (bad JSON → friendly Hindi error, never a crash).

**Design principle:** AI only *suggests*; the user reviews and saves. AI never writes to the DB on its own.

## Stage 2: The core loop (Seller lists → Buyer matched → Seller notified)

These three chain together. Do them in order and don't start Stage 3 until all three work end to end.

### 2.0 Onboarding first (added 10 Dec, faculty feedback)

The loop needs real sellers and buyers. Plan: `docs/business/onboarding-plan.md` (seller + buyer channels, pilot metric, payment phases). Do 2.0 before 2.2.

- [x] **2.0a Onboarding plan** `docs/business/onboarding-plan.md` (draft for faculty review).
- [ ] **2.0b Assisted onboarding:** admin / field partner creates a seller + shop + first products on an SHG's behalf (mobile-friendly). Design doc first.
- [ ] **2.0c Seller invite link + simple Hindi onboarding steps** (self-onboarding, shareable on WhatsApp).
- [ ] **2.0d For-buyers page:** bulk/B2B pitch → register / post a Buy Request. Shareable link.
- [ ] **2.0e UPI ID / QR on shop + product page** (Payment Phase 1: buyer pays seller directly; platform never holds money).
- [ ] **2.0f Pilot metrics** on the admin dashboard: weekly new shops, products, buyers, inquiries, buy requests.
  *Metric (pilot, 3 months):* 10 real SHG shops (≥3 products), 20 real buyers, 5 completed deals.


- [x] **2.1 AI Listing Assistant** (8 Dec, report `docs/reports/stage2-listing-assistant.md`). `POST /api/ai/listing-draft` (active sellers only, 5 per 10 min) → `{title, description, category|null, unit|null, priceRange|null, photoTips}` in the seller's locale (one language; Product has a single title/description) → pre-fills the MyShop form with "AI सुझाव" chips; seller saves. `Product.aiAssisted` tracks usage. Text only in v1 (`imageUrl` → 400; no pre-product upload exists).
  - [x] **2.1b My Shop restyle** (10 Dec, report `docs/reports/stage2-my-shop-restyle.md`, design `docs/design/my-shop-v1.md`). UI only, no logic changes.
  - Open decisions: count `aiAssisted` on edits too, or only new products? AI 502s also land in `ErrorLog` (watch volume).
- [ ] **2.2 Buy Request ↔ Seller matching** + restyle *Buy Requests*.
  When a buy request is created, AI extracts `{category, keywords}` **once, at write time** and stores them. Matching = a plain Prisma query. Seller dashboard shows "Requests for you".
  *Why write time:* one AI call per request instead of one per page view.
- [ ] **2.3 Notifications.** `Notification` model + dashboard bell (email/WhatsApp later).
  *Why:* a match the seller never sees is worthless.

## Stage 3: Retention and growth

- [ ] **3.1 Seller Insights** + restyle *Marketplace browse / Product detail*. `ProductView` event table → "this week: 40 views, 3 inquiries".
- [ ] **3.2 Costing / Price Helper.** Plain formula first (cost + labour + margin) — **no AI needed**. AI tips later, optional.
- [ ] **3.3 Lesson progress + Learning Path.** `LessonProgress` model + occupation-based "next lessons for you". Restyle DoubtBot / CourseDescription / community here.
- [ ] **3.4 Voice input** (Web Speech API, `hi-IN`) on the Listing Assistant and search. Frontend only.

## Pending manual tests (Mohit, batch later)

Mohit tests in batches when it's really needed; agents prove with unit tests + local checks meanwhile.
- [ ] Stage 1 limits: ask DoubtBot 11 quick questions → 11th shows Hindi "X मिनट बाद"; `AiUsage` has 10 rows (Prisma Studio).
- [ ] Admin course outline still works through the new AI client.
- [ ] PWA: after next deploy, Android Chrome shows "Install app".
- [ ] Render deploy log shows `add_error_log` + `add_ai_usage` migrations applied.
- [ ] Register flow after the auth guard (from 7 Dec).
- [ ] Listing Assistant with REAL Gemini: draft quality for a few Hindi inputs (category/unit/price sane, no invented claims); "AI सुझाव" chips clear on edit; price never auto-filled; 6th draft in 10 min shows the limit message; product saved with `aiAssisted=true`. Full list: `docs/reports/stage2-listing-assistant.md`.

## Remaining UI polish (pick up alongside nearby tasks)

- [ ] Shop page
- [ ] **Shared `Button` / `Input` → design system** (radius 8, heights), then remove per-page overrides (e.g. `.actions button {}` in MyShop). Proposed in the 2.1b report.
- [ ] Remaining admin pages

## Not now (and why)

- **Payments / cart (Phase 2):** GST, refunds, trust, escrow. Stay "discover + contact" (+ direct UPI in 2.0e) until there are real users. Phases: `docs/business/onboarding-plan.md` §6.
- **Phone-number (OTP) login:** SMS costs money; assisted onboarding covers the pilot.
- **Embeddings / vector DB:** overkill for ~20 products; revisit at ~1000+.
- **Native mobile app:** the PWA is enough.
- **Microservices:** solo developer, so the monolith stays.
- **AI news-matching agent:** parked; the features above are more useful.

## Decisions

- *(add records here: date — decision — why — alternatives rejected)*
- **10 Dec 2026 — Onboarding (2.0) before matching (2.2).** Why: faculty feedback; matching/notifications are worthless without real sellers and buyers, and a business plan needs users. Rejected: finishing 2.2–2.3 first.
- **10 Dec 2026 — Supply first, bulk buyers first.** Why: an empty shelf loses buyers; B2B buyers repeat and fit the Buy Request board. Rejected: B2C-first marketing.
- **10 Dec 2026 — Payment Phase 1 = direct UPI to the seller; platform never holds money.** Why: zero compliance burden, money reaches the SHG instantly. Rejected for now: platform checkout / split payments (eligibility, GST, refunds).

## Design docs index
- 2.0: `docs/business/onboarding-plan.md`
- Stage 0: `docs/design/stage0-hardening.md`
- Stage 1: `docs/design/ai-layer.md`
- 2.1: `docs/design/listing-assistant.md`
- 2.2: `docs/design/buy-request-matching.md`
- 2.3: `docs/design/notifications.md`
