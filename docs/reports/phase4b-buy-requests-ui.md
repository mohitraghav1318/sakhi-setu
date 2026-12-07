# Phase 4b — BUYER registration UI + Buy Requests pages (frontend only)

Branch: `feat/marketplace` · Date: 2026-12-06 · Status: **VERIFIED** (Playwright 65/65 PASS against my own 3055/5055 servers, with DB rows and network payloads below). Built from "Endpoint reference (for Phase 4b)" in `phase4a-buy-requests-api.md`. **No `Backend/` file changed** (`git status` shows only `frontend/` paths).

## What was built

| Route / place | Behaviour |
|---|---|
| `/register` | Two big role cards on top (`role="radiogroup"`): **"मैं SHG सदस्य हूं"** (default) and **"मुझे सामान खरीदना है"**. `?role=BUYER` preselects the buyer card. SHG form is unchanged plus an **optional** phone (`+91` prefix). BUYER form: name, email, password, **required** phone, district, state; `shgName`/`occupation` are hidden and **not sent**. `role` is always sent. Client validation mirrors 4a (phone `^[6-9]\d{9}$` after the same normalisation as the inquiry form). `?redirect=` still works for both roles (and is carried over to the "Log in" link). A backend validation list is now shown in full instead of only "Validation failed". |
| After register / login | `landingPath(user, redirect)`: an explicit `?redirect=` wins; otherwise BUYER → `/buy-requests/mine`, everyone else → `/dashboard` (unchanged). |
| Navbar (desktop + drawer) | BUYER: Marketplace, **My Requests**, Dashboard, Logout (no Courses, My Shop or admin). SHG_MEMBER: adds **"खरीदारों की माँगें" / "Buyer Requests"** (board). ADMIN unchanged. |
| `/dashboard` (BUYER) | Hero pill "खरीदार", buyer subtitle, phone + location cards, **My Requests** card (open count from `/mine`, "View all", "Post a new request"). Enrolled courses, SHG stat cards and My Shop card are hidden, and `/users/me/enrollments` is not called. Edit profile modal shows **only name / phone (+91) / district / state** with client validation; PATCH sends only those 4 fields. SHG/ADMIN dashboard unchanged. |
| `/courses/[id]` (BUYER) | The enroll button is replaced by a note ("Courses are for SHG members…"); the enrollment status is never requested, so no 403 can surface. Community/doubt bot stay hidden (they need enrollment). |
| `/buy-requests/new` (BUYER) | Example hint, title, description with counter, category (`SearchableSelect` over `occupations`), quantity + unit side by side (even at 390px), district/state prefilled from the profile, neededBy date (`min` = today UTC, `max` = +365 days, optional). On 201 → `/buy-requests/mine?posted=1` with a success message. 429 → "बहुत सारी माँगें…", 20-open cap → translated message. |
| `/buy-requests/mine` (BUYER) | Cards with OPEN/CLOSED badge, quantity + category, location, needed-by (UTC date) or "No deadline", posted date. Close/Reopen is optimistic and rolls back on error (cap message translated). OPEN with past `neededBy` shows **"तारीख निकल गई। अब यह SHG को नहीं दिखती।"**. Empty state + "अपनी पहली माँग डालें". |
| `/buy-requests` (SHG_MEMBER, ADMIN) | Header "खरीदार ये सामान ढूंढ रहे हैं" + one line. Filters in the URL (`q`, `category`, `state`, `district`), search/district debounced (400 ms, `replace`), category dropdown/state `push`, "Load more" appends. Cards: category chip, relative time, title, big "मात्रा: 50 पीस", location, needed-by / no deadline, description clamped to 3 lines with "और पढ़ें", buyer name, **WhatsApp** (`wa.me/91…?text=` locale-aware, ICU `''{title}''` quoting) and **Call** (`tel:+91…`). Hidden buttons + note if `buyer.phone` is null. Empty, filtered-empty, error, and 403 states. |
| Gates | Not logged in → `/login?redirect=<page>`. Wrong role → friendly message + link (BUYER on board → "My Requests"; SHG on new/mine → board). The role is checked **before** any API call, so a BUYER never requests the board. |
| `/my-shop` header | New "खरीदारों की माँगें" link to the board. |
| `/marketplace` | Banner under the category chips. Logged out: "जो चाहिए वो नहीं मिला?" → `/register?role=BUYER&redirect=/buy-requests/new`. BUYER → `/buy-requests/new`. SHG member: "खरीदार क्या ढूंढ रहे हैं?" → the board. Hidden for ADMIN. |

## Files

Created:
- `frontend/src/lib/buyRequestApi.js`: `createBuyRequest`, `listMyBuyRequests`, `updateBuyRequestStatus`, `listBuyRequestBoard`.
- `frontend/src/app/[locale]/buy-requests/page.js`, `buy-requests/mine/page.js` (both wrap in `<Suspense>` for `useSearchParams`, as in 3b), `buy-requests/new/page.js`.
- `frontend/src/features/BuyRequests/`: `BuyRequests.jsx` (+ `.module.scss`; gate + view switch), `hooks/useRoleGate.js`, `data/buyRequests.data.js` (limits, paths, URL filter helpers, UTC date helpers, `isExpired`, `isOpenCapError`), `components/RequestForm/` (+ `hooks/useRequestForm.js`), `components/MyRequests/` (+ `hooks/useMyRequests.js`), `components/Board/` (`Board.jsx`, `BoardFilters.jsx`, `RequestCard.jsx`, `hooks/useBoard.js`, one `.module.scss`).
- `frontend/src/features/Auth/data/landing.js` (`landingPath`).
- `frontend/src/features/Dashboard/components/BuyerOverview/` (+ `hooks/useOpenRequestCount.js`).
- `frontend/src/features/Marketplace/components/BuyerBanner/`.
- `frontend/src/messages/{hi,en}/buyRequests.json` (113 keys each, identical key sets).

Changed:
- `lib/authApi.js` (`registerUser` role-aware body), `features/Auth/Register/*` (cards, phone, per-role validation), `features/Auth/Login/hooks/useLogin.js` (`landingPath`), `messages/{hi,en}/register.json` (+11 keys each).
- `components/Navbar/Navbar.jsx`, `components/Input/Input.jsx` (optional `max` prop, for the date input).
- `features/Dashboard/Dashboard.jsx`, `components/EditProfileForm/EditProfileForm.jsx` + `hooks/useEditProfileForm.js`.
- `features/CourseDetail/CourseDetail.jsx`, `features/Marketplace/Marketplace.jsx`, `features/MyShop/components/ShopManager/ShopManager.jsx`.
- `i18n/request.js`: `buyRequests` added to `namespaces`.

Reused: `occupations`, `states`, `units` namespaces; `Input` (+91 prefix), `Button`, `SearchableSelect`, `FormMessage`, `ApiErrorMessage`, `InfoScreen`, `useDebouncedText`, `normalizePhone`/`PHONE_PATTERN`/`whatsappUrl`/`telUrl` (marketplace data), `relativeTime`/`UNIT_KEYS` (My Shop data), `STATE_KEYS`/`OCCUPATION_KEYS`.

## Proof

### Server hygiene

- Before starting: `ss -ltnp | grep -E ':3000|:5000'` → `*:3000 next-server pid 166407` and `*:5000 node pid 161946` (**Mohit's servers; never touched**, still listening at the end).
- **`npm run build` was NOT run**, because port 3000 was in use. I relied on `tsc`, lint and the dev server.
- Next 16 has a lockfile that blocks a second `next dev` in the same project, and sharing `.next` was the thing to avoid. So my frontend ran from an **isolated copy** of `frontend/` in my session scratchpad (`rsync` of the source, its own `.next`, `NEXT_PUBLIC_API_URL=http://localhost:5055`) with `next dev -p 3055` (Turbopack). Mohit's `frontend/.next` was never written. (A first attempt with a symlinked `node_modules` was refused by Turbopack: "Symlink … points out of the filesystem root". The `--webpack` fallback then failed on the course page with `Selector ":root" is not pure` from the pre-existing `@use "@/styles/variables"` in CSS modules, which Turbopack accepts. Final runs used a real copy of `node_modules` and Turbopack, the same bundler Mohit uses.)
- Backend: from `Backend/`, `NODE_OPTIONS=--dns-result-order=ipv4first PORT=5055 CLIENT_URL=http://localhost:3055 node --env-file=.env src/server.js`. It was restarted twice during the session to reset the in-memory auth limiter after my repeated runs (see "Run notes").
- At the end every process I started was stopped (by task id / own pid only):

```
$ ss -ltnp | grep -E ':3055|:5055'
(no output)
$ ss -ltnp | grep -E ':3000|:5000'
LISTEN 0 511 *:3000 *:* users:(("next-server (v1",pid=166407,fd=24))
LISTEN 0 511 *:5000 *:* users:(("node",pid=161946,fd=24))
```

### Static checks (from `frontend/`)

- `npx tsc --noEmit` → exit 0 (`TSC_OK`), re-run after the last change.
- `npm run lint` → `✖ 4 problems (4 errors, 0 warnings)`, only the 4 known files (`Navbar.jsx`, `useSearchableSelect.js`, `AuthContext.jsx`, `useScrollReveal.js`). The Navbar error is the pre-existing `setIsMenuOpen` effect, not my change.
- `node --test "src/**/*.test.js"` → `tests 36, pass 36, fail 0`.
- ICU check: every `buyRequests` and `register` key in both locales formatted with `use-intl`'s `createTranslator`; no unformatted `{…}`, key sets identical (113/113, 44/44). The Hindi WhatsApp template renders `…आपकी माँग 'Need 200 cloth bags' देखी।…`.

### Browser run (playwright-core 1.64.1, system Google Chrome headless)

Full log: `docs/reports/phase4b-screens/steps.txt` → **SUMMARY: 65/65 passed**. The script stayed in the scratchpad, out of the repo. Key evidence from the log:

**1. Buyer registers through the UI (DB row: role BUYER, phone normalised, SHG fields null)**
```
PASS phone input normalises +91 98100-12347
POST /api/auth/register payload {"role":"BUYER","name":"Mkt Test Buyer Three","email":"mkt-test-buyer3+20261206@example.com","password":"<hidden>","phone":"9810012347","district":"Meerut","state":"UTTAR_PRADESH"} → 201
PASS buyer with no ?redirect= lands on /buy-requests/mine
DB user row {"id":41,"email":"mkt-test-buyer3+20261206@example.com","role":"BUYER","phone":"9810012347","shgName":null,"occupation":null,"district":"Meerut","state":"UTTAR_PRADESH"}
```
No `shgName`/`occupation` key in the payload. Client validation sent nothing for an empty / bad-phone form (translated errors).

**2. Buyer posts a request**
```
PASS form: district/state prefilled from profile
PASS form: neededBy min = today (UTC), max = +365 days {"dateMin":"2026-12-06","dateMax":"2027-12-06"}
PASS form: client validation blocks (no POST) [4 translated errors]
POST /api/buy-requests payload {"title":"Need 50 jute bags for my kirana shop",…,"category":"HANDICRAFTS","quantity":50,"unit":"PIECE","district":"Meerut","state":"UTTAR_PRADESH","neededBy":"2026-12-16"} → 201
DB buyRequest {"id":69,"buyerId":41,…,"quantity":50,"unit":"PIECE","district":"Meerut","state":"UTTAR_PRADESH","neededBy":"2026-12-16T00:00:00.000Z","status":"OPEN"}
```
`quantity` is a JSON integer. The 429 and 20-open-cap messages were checked with responses **mocked in the browser** (`route.fulfill`); the real ones are proven in 4a. (They appear in the network list below as `POST 429` / `POST 400` because Playwright records fulfilled requests too; they never reached the server.)

**3. My Requests: close / reopen (optimistic), expired**
```
PASS close is optimistic (badge 'बंद' before the PATCH returns)    ← PATCH held back by the test, badge already changed
PASS close: PATCH {status:CLOSED} 200 + DB CLOSED
PASS reopen: PATCH {status:OPEN} 200 + DB OPEN
PASS failed PATCH rolls back the badge (mocked error)
DB update (expire) {"id":69,"status":"OPEN","neededBy":"2026-12-05T00:00:00.000Z"}
PASS mine: OPEN + past neededBy shows 'तारीख निकल गई। अब यह SHG को नहीं दिखती।'
PASS expired request is not on the SHG board
DB update (restore) {"id":69,"neededBy":"2026-12-16T00:00:00.000Z"}
```
Expire/restore query: `prisma.buyRequest.update({ where: { id: 69 }, data: { neededBy: new Date("<yesterday>T00:00:00.000Z") } })`, then back to `2026-12-16`.

**4. SHG member sees the board with WhatsApp / Call**
```
PASS SHG navbar has 'Buyer Requests' + My Shop + Courses
board request /api/buy-requests?page=1&limit=12 → 200; total 5; DB OPEN+not expired 5; cards 5
PASS board payload buyer block is name + phone only
decoded WhatsApp text: नमस्ते, मैंने ग्रामीण महिला सहायक पर आपकी माँग 'Need 50 jute bags for my kirana shop' देखी। हमारा स्वयं सहायता समूह यह बना सकता है।
PASS WhatsApp link wa.me/91<buyer phone>?text=<encoded>   (https://wa.me/919810012347?text=%E0%A4%A8…)
PASS Call link tel:+91<buyer phone> tel:+919810012347
PASS long description is clamped, 'और पढ़ें' expands it
PASS search is debounced into the URL, 1 card {"url":"/hi/buy-requests?q=pickle","msAfterTyping":497}
PASS category filter → URL + API ?category= /api/buy-requests?category=BASKET_MAKING&page=1&limit=12
PASS state + district filters /hi/buy-requests?state=RAJASTHAN&district=ajm
PASS back button restores the previous filters /hi/buy-requests?category=BASKET_MAKING&state=RAJASTHAN
PASS Load more appends the next page {"before":2,"after":4}
PASS /en WhatsApp text is English: Hello, I saw your request 'Need 50 jute bags for my kirana shop' on Rural Women Helper. Our self-help group can make this.
```
Load more: there are only 5 open requests, so the test rewrote `limit=12` → `limit=2` in the browser (`route.continue`, as in 3b). The log shows the app's original URLs; the API received `limit=2`. The fully empty board and the API-403 state used mocked responses.

**5. A BUYER never loads the board (network payload)**
```
PASS BUYER on /buy-requests: friendly message, board API never called
  {"boardRequests":0,"allBuyRequestCalls":["GET /api/buy-requests/mine 200","GET /api/buy-requests/mine 200","POST /api/buy-requests 429"(mocked),"POST /api/buy-requests 400"(mocked),"POST /api/buy-requests 201","GET /api/buy-requests/mine 200","GET /api/buy-requests/mine 200","PATCH /api/buy-requests/69 200","PATCH /api/buy-requests/69 200","PATCH /api/buy-requests/69 400"(mocked)]}
```
Every `/api/buy-requests*` call the buyer's browser made in the whole session is listed: no `GET /api/buy-requests?…`.

**6. Buyers don't see enroll / ask / community; buyer dashboard**
```
PASS BUYER course page: note instead of enroll, no enroll/enrollment-status calls, no community/ask UI []
PASS buyer navbar: … बाज़ार | मेरी माँगें | डैशबोर्ड | … | लॉग आउट   (no पाठ्यक्रम / मेरी दुकान / board / admin)
PASS buyer dashboard: open count matches DB, phone + location, no courses / My Shop / SHG cards {"countText":"1 खुली माँग","dbOpen":1}
PASS buyer edit form has only name / phone / district / state
PATCH /api/users/me payload {"name":"Mkt Test Buyer Three","phone":"9810012349","district":"Meerut City","state":"UTTAR_PRADESH"} → 200
DB user after edit {…,"phone":"9810012349","district":"Meerut City",…,"shgName":null,"occupation":null}
PASS buyer login without ?redirect= → /buy-requests/mine
PASS buyer login with ?redirect= keeps the redirect /hi/buy-requests/new
PASS SHG login without redirect still lands on /dashboard
```

**7. Funnel, My Shop link, mobile**
```
PASS marketplace banner (logged out) → /hi/register?role=BUYER&redirect=%2Fbuy-requests%2Fnew
PASS marketplace banner (BUYER) → /buy-requests/new ;  (SHG) → the board
PASS logged out /buy-requests → /hi/login?redirect=%2Fbuy-requests (no board API call)
PASS SHG on /buy-requests/new: friendly message + link to the board
PASS My Shop header has a 'Buyer requests' link to the board
PASS board / new-request form / mine at 390px: no horizontal overflow {"overflowPx":0}
PASS SHG and BUYER mobile drawers show the right links
```

Backend log of the final run: only 401 (`auth/me` in logged-out contexts) and 4 × 403, with **no 5xx**. The 403s are pre-existing: `Dashboard` calls `useAdminStats()` for every role. Two non-admin dashboard visits, doubled by dev Strict Mode, make four.

### Screenshots (`docs/reports/phase4b-screens/`)

| File | Shows |
|---|---|
| `01-register-role-cards-hi.png` | Role cards, SHG card selected (default), SHG form with optional phone |
| `02-register-buyer-form-hi.png` | `?role=BUYER`: buyer card selected, buyer form |
| `03-register-buyer-validation-hi.png` | Buyer form client errors |
| `04-marketplace-buyer-banner-loggedout-hi.png` | Marketplace banner, logged out |
| `05-mine-empty-hi.png` | New buyer lands on My Requests (empty state) |
| `06-new-request-form-hi.png`, `07-new-request-validation-hi.png` | New request form, translated validation |
| `08-new-request-429-mocked-hi.png`, `09-new-request-open-cap-mocked-hi.png` | 429 and 20-open-cap messages (mocked) |
| `10-mine-after-post-hi.png`, `11-mine-closed-hi.png` | After posting (success message); after Close |
| `12-buyer-on-board-wrong-role-hi.png` | BUYER on the board → friendly message |
| `13-course-buyer-note-hi.png` | BUYER on a course: note instead of enroll |
| `14-board-shg-hi.png`, `15-board-card-expanded-hi.png` | Board as SHG member; card with "Read more" expanded |
| `16-board-filters-hi.png`, `17-board-load-more-hi.png`, `18-board-empty-mocked-hi.png` | Filters, Load more, empty board (mocked) |
| `19-shg-on-new-wrong-role-hi.png` | SHG member on `/buy-requests/new` |
| `20-mine-expired-badge-hi.png` | Expired request on My Requests |
| `21-dashboard-buyer-hi.png`, `22-dashboard-buyer-edit-hi.png` | Buyer dashboard; buyer edit-profile modal |
| `23-my-shop-header-buyer-link-hi.png` | My Shop header with the board link |
| `24-board-mobile-390-hi.png`, `25-drawer-shg-390-hi.png` | Board and SHG drawer at 390px |
| `26-board-en.png`, `29-register-buyer-en.png` | `/en` |
| `27-new-request-mobile-390-hi.png`, `28-drawer-buyer-390-hi.png` | New-request form and buyer drawer at 390px |

`27` was re-captured after the last change (unit `<select>` height aligned with the quantity input: both 48px).

## Run notes (honest record)

- **Runs before the final one failed for test or environment reasons, not app bugs:** (1) the symlink/webpack issues above; (2) Playwright's `selectOption(sel, "")` is a no-op, so `{ value: "" }` is needed; (3) `page.waitForURL` waits for a "load" and never resolved on Next's client-side `replaceState`, so the script polls `location.href` instead; (4) my back-button expectation was wrong, because district uses `replace` like the marketplace; (5) a one-shot mock was consumed by the first of React Strict Mode's two effect runs; (6) one run hit a slow remote DB (`P2028`: "A commit cannot be executed on an expired transaction… 8926 ms passed", 1.5–3 s per query at the time), so the real POST got a 500 and the form correctly stayed put with the error; (7) my repeated runs used up the 10-per-15-min auth limit (`429 Too many attempts`), so I restarted **my** 5055 backend to reset its in-memory limiter.
- Each run starts by deleting the script's own buyer (`prisma.user.deleteMany({ where: { email: "mkt-test-buyer3+20261206@example.com", role: "BUYER" } })`); the cascade removes its requests. That is why the final user id is 41 and the request id 69 (earlier attempts created and removed users 33–40 and requests 62–68).

## Known gaps / notes

- **No production build was run** (port 3000 was busy, per the rule). Run `npm run build` when your `next dev` is stopped. Building from the isolated copy would also be safe, if you want me to do that instead.
- Pre-existing, not changed: `[locale]/layout.js:24` logs the `params` Promise, which prints a `sync-dynamic-apis` error on every route in dev; `Dashboard` calls the admin stats endpoint for every role (403 for non-admins, harmless).
- The funnel banner for logged-out users carries `redirect=/buy-requests/new`. If the person switches to the SHG card on that register page, they land on the friendly "this page is for buyers" screen (with a link to the board).
- The buyer navbar has no Courses link (per spec); buyers can still open `/courses` directly and browse.
- The board's relative time is computed when the list loads and does not tick.
- Backend messages that are not mapped (e.g. a 400 list that slips past client checks) still show in English on `/hi`, as in earlier phases.
- The `/[locale]/buy-requests/[id]` detail page was not built (not in the spec; the board card shows everything).
- `SearchableSelect` still has its hard-coded English "Search..." text (pre-existing).

## Test data left

| What | Details |
|---|---|
| BUYER (new, via UI) | `mkt-test-buyer3+20261206@example.com`, user **41**, phone 9810012349, Meerut City / UTTAR_PRADESH, password `TestPass123` |
| Buy request | **69** "Need 50 jute bags for my kirana shop" (41, HANDICRAFTS, 50 PIECE, neededBy 2026-12-16, OPEN) |
| Unchanged | Requests 1–4 (OPEN), users 27/28/29/31/32 |

Cleanup: delete user 41 along with 27, 28, 29, 31 and 32; the cascade removes their requests. No Cloudinary assets were created.
