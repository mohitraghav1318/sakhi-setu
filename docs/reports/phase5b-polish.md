# Phase 5b — Admin marketplace page, Hindi API errors, course ↔ product linking, polish

Branch: `feat/marketplace` · Date: 2026-12-06 · Status: **VERIFIED** (Playwright 25/26 on the first run, and the one failure was the test's own measurement. A corrected re-check passed, and an admin-only re-run passed 10/10. Runs used my own 3055/5055 servers). **Frontend only:** `git status -- Backend` is empty.

## What was built

| Area | Result |
|---|---|
| `/[locale]/admin/marketplace` | ADMIN only, behind the same guard as `/admin/courses` (`useAdminCourses`: non-admins go to `/dashboard`). It has 5 stat cards (sellers active/suspended, products active/hidden/out of stock, inquiries total/new/7 days, open/closed requests, buyers). Tabs: **Sellers / Products / Buy requests**. Each tab has a debounced search, a status filter, a result count and "Load more" (20 per page). |
| Sellers tab | Shop name, status badge, owner name/email/phone (falls back to the WhatsApp number), location, product count, "since" date, and a View link to the public shop when it is ACTIVE. **Suspend** needs an inline confirm; **Activate** has none. |
| Products tab | `cldUrl` thumbnail (160px), title, status, out-of-stock and seller-suspended badges, shop, price/unit, category, View link (only when the product is public), and **Hide/Show**. **Remove** needs an inline confirm and takes the row off the list. |
| Buy requests tab | Title, status, an "Expired" badge (`isExpired`), buyer name/email/phone, quantity + unit, location, neededBy, **Close/Reopen**. |
| After any action | The row is replaced with the PATCH answer, and the stats are fetched again. Errors show through `ApiErrorMessage` (translated). |
| Links to it | Admin dashboard: a "बाज़ार / Marketplace" button in the hero, plus a new **Marketplace stats row** (sellers, products, open requests, new inquiries). Each card links to the page. Also a link in the `/admin/courses` header, a "बाज़ार एडमिन / Market admin" badge next to "Admin Panel" in the navbar, and a link in the mobile drawer. |
| Fix 1 | `useAdminStats({ enabled })` (default `true`). The Dashboard passes `enabled: user?.role === "ADMIN"`. The marketplace stats row renders only for ADMIN. |
| Fix 2 | `[locale]/layout.js`: removed the `console.log(params)` that read `params` before `await` (the Next 16 docs say `params` is a Promise; `const { locale } = await params` was already there), and the messages dump. |
| Fix 3 | `i18n/request.js`: every `console.log` is removed; the one `console.error` for a failed namespace load is kept. The loading logic is unchanged; the namespace list gains `adminMarketplace` and `apiErrors`. |
| Fix 4 | `SearchableSelect`: `common.search` ("खोजें..." / "Search...") and `common.noOptions` ("कोई विकल्प नहीं मिला" / "No options found"); the aria-label uses the same word. |
| Fix 5 | Inbox WhatsApp button: `marketplace.inbox.whatsapp` is now "व्हाट्सऐप" / "WhatsApp" (the icon stays). That key is used only by `InquiryCard`. |
| Hindi API errors | `src/lib/translateApiError.js`: `API_ERROR_KEYS` (exact English message → key), one regex for the numbered image-limit message, `translateApiMessage`, `translateApiError` (message + every `errors[]` item) and `apiErrorText`. Unknown messages and missing keys fall back to the original text. The `apiErrors` namespace has 100 keys (hi + en). |
| Where it is used | `ApiErrorMessage` (used by the My Shop forms/inbox/manager, marketplace inquiry form + load-more, buy-request form/mine/board and the admin page), `useRegister`, `useLogin`, `useEditProfileForm` (buyer/SHG profile) and `useProductForm` (the photo-failed/delete-failed messages embed the translated reason). Course and community features were not touched. |
| How the messages were collected | Grep of `Backend/src` for `ApiError(` in auth/seller/marketplace/inquiry/buy-request/product/upload/admin-marketplace code, `rateLimiter.js` and `uploadImages.js`. Templated validator messages were collected by **running every validator** in `utils/validators.js` with bad inputs (scratch script). Result: `validator messages: 62 unmapped: []`. Also mapped: the `apiFetch` fallback text, `Failed to fetch` and `Route not found`. |
| Course detail | **"इस हुनर से बने सामान"** section: `GET /api/marketplace/products?category=<course.category>&limit=4` with the existing `ProductGrid`/`ProductCard`, plus "सब देखें" → `/marketplace?category=<cat>`. It is hidden when there are 0 items, on any fetch error, or for a category that is not an occupation. **Start-selling CTA** ("यह हुनर सीख लिया? अपना बनाया सामान बेचना शुरू करें" → `/my-shop`) shows only for `SHG_MEMBER && isEnrolled`. |
| Home | **"सीखें → बनाएँ → बेचें"** section after "How to join". It reuses `HowToJoin.module.scss` (same 3-card layout, icons, numbers) on the page background color, and the buttons copy the `Cta` pill style. The `/register` button is hidden for logged-in users (they already have an account). |

## Files

- New: `app/[locale]/admin/marketplace/page.js`; `features/AdminMarketplace/` (`AdminMarketplace.jsx` + `.module.scss`, `data/adminMarketplace.data.js`, `hooks/useAdminList.js`, `hooks/useMarketplaceStats.js`, `components/{AdminListView,ListToolbar,ConfirmAction,StatsCards,SellersTab,ProductsTab,BuyRequestsTab}.jsx`); `features/Dashboard/components/AdminMarketStats/`; `features/CourseDetail/components/SkillMarket/` (`SkillProducts`, `StartSellingCta`, `hooks/useSkillProducts.js`, scss); `features/Home/components/LearnMakeSell/`; `lib/adminMarketplaceApi.js`; `lib/translateApiError.js` + `.test.js`; `messages/{hi,en}/adminMarketplace.json`, `messages/{hi,en}/apiErrors.json`.
- Changed: `app/[locale]/layout.js`, `i18n/request.js`, `components/Navbar/Navbar.jsx`, `components/SearchableSelect/SearchableSelect.jsx`, `features/AdminCourses/{AdminCourses.jsx,AdminCourses.module.scss,hooks/useAdminStats.js}`, `features/Dashboard/Dashboard.jsx`, `features/CourseDetail/CourseDetail.jsx`, `features/Home/Home.jsx`, `features/MyShop/components/ApiErrorMessage/ApiErrorMessage.jsx`, `features/MyShop/components/ProductForm/hooks/useProductForm.js`, `features/Auth/{Login,Register}/hooks/*`, `features/Dashboard/components/EditProfileForm/hooks/useEditProfileForm.js`, `messages/{hi,en}/{common,courses,home,marketplace}.json` (keys added only; the JSON layout is kept).

## Proof

### Server hygiene
- At the start, nothing was listening on 3000/5000/3055/5055. Mohit's `frontend/.next` was never written.
- Frontend: an isolated copy in my scratchpad (`rsync` of `frontend/` without `.next`/`node_modules`, a real copy of `node_modules`, and `.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:5055`), run with `next dev -p 3055` (Turbopack). Backend: `NODE_OPTIONS=--dns-result-order=ipv4first PORT=5055 CLIENT_URL=http://localhost:3055 node --env-file=.env src/server.js` from `Backend/`.
- After the browser runs, both were stopped (by task id): `ss -ltnp | grep -E ':3055|:5055'` → **no output** (exit 1).

### Static checks
- `npx tsc --noEmit` → `TSC_OK`.
- `npm run lint` → `✖ 4 problems (4 errors, 0 warnings)`, only the 4 known files: `Navbar.jsx`, `useSearchableSelect.js`, `AuthContext.jsx`, `useScrollReveal.js`.
- `node --test "src/**/*.test.js"` → `tests 40, pass 40, fail 0` (36 before + 4 new in `translateApiError.test.js`: every mapped key exists in both locales and its `en` text equals the backend message; exact match and fallback; the numbered message keeps its numbers; `errors[]` is translated item by item).
- `npm run build` (from the isolated copy, after `diff -r src` against the repo reported `SRC_IDENTICAL`) → exit 0, `✓ Compiled successfully`, TypeScript OK, route `ƒ /[locale]/admin/marketplace` listed.
- hi/en key parity is identical for every namespace file (scripted check).

### Browser runs (playwright-core 1.64.1, system Chrome headless)
Logs: `docs/reports/phase5b-screens/steps.txt` (full run + the inbox re-check) and `steps-admin-rerun.txt` (admin section after the last two message fixes). The scripts stayed in the scratchpad.

**1. Admin page — MOCKED.** I cannot log in as the real admin (testing rule §2.8). In the browser I fulfilled `/api/auth/me` (an ADMIN user), `/api/courses/admin/stats` and every `/api/admin/marketplace/**` call with `route.fulfill`. **None of these requests reached the server.** The real admin endpoints and their effects were proven in Phase 5a. The page sent the right requests:
```
GET /api/admin/marketplace/stats
GET /api/admin/marketplace/sellers?page=1&limit=20
PATCH /api/admin/marketplace/sellers/3 {"status":"SUSPENDED"}       (after the inline "हाँ")
PATCH /api/admin/marketplace/products/5 {"status":"REMOVED"}        (after the inline "हाँ"; row left the list)
GET /api/admin/marketplace/buy-requests?status=OPEN&page=1&limit=20
GET /api/admin/marketplace/buy-requests?q=jute&page=1&limit=20      (debounced search)
PATCH /api/admin/marketplace/buy-requests/69 {"status":"CLOSED"}
PASS admin stats cards render (mocked) … SUMMARY: 10/10 passed
```

**2. SHG dashboard has no admin request** (real login, user 32):
```
SHG dashboard API calls: ["GET /api/auth/me 200","GET /api/auth/me 200","GET /api/seller/profile/me 200","GET /api/users/me/enrollments 200","GET /api/seller/profile/me 200"]
PASS SHG dashboard makes NO /admin request
PASS SHG dashboard has no 403
```

**3. Real backend errors in Hindi on `/hi`:**
```
POST /api/auth/register → 409 {"success":false,"message":"An account with this email already exists.","errors":[]}
PASS real backend 409 shown in Hindi on /hi/register          → "इस ईमेल से पहले से एक खाता बना हुआ है।"
POST /api/marketplace/inquiries (phone rewritten to 12345, name to "M") → 400 {"success":false,"message":"Validation failed","errors":["Name must be between 2 and 60 characters.","Enter a valid 10-digit Indian mobile number."]}
PASS real backend 400 errors[] shown in Hindi on product page → "नाम 2 से 60 अक्षरों के बीच हो।" / "सही 10 अंकों का मोबाइल नंबर डालें।"
```
The inquiry body passed the client checks and was then rewritten in flight (`route.continue({ postData })`) to act like a direct form submit. The real server answered 400, and nothing was saved. The register attempt used an existing test email, so nothing was created.

**4. Course ↔ marketplace** (course 8 "Pottery Business for Beginners", category POTTERY, which has 1 public product: product 8):
```
PASS enrolled SHG member sees the start-selling CTA + products section     (enrolled through the UI button)
course products call: ["/api/marketplace/products?category=POTTERY&limit=4 200", …]
PASS See all → /marketplace?category=POTTERY /hi/marketplace?category=POTTERY
PASS CTA hidden again after unenroll (restored)                             (unenrolled through the UI; API: {"enrolled":false})
PASS course 6 (TAILORING_EMBROIDERY, 0 products) hides the section
PASS products 500 (mocked) → section hidden, course page intact
PASS BUYER: CTA hidden                                                       (user 41; products section still shown)
```

**5. Polish:**
```
PASS SearchableSelect placeholder "खोजें..."
PASS SearchableSelect "कोई विकल्प नहीं मिला"
PASS inbox WhatsApp label on one line at 390px {"text":"व्हाट्सऐप","lines":1,"height":48,"minHeight":"48px"}
PASS home section buttons (hi) ["/hi/marketplace","/hi/register"]
PASS home section buttons (en) ["/en/marketplace","/en/register"]
```
The first inbox check compared the button box (48px tap-target `min-height`) with 2× line-height and reported a false FAIL. The screenshot shows one line. The re-check counts the label's rendered text lines with `Range.getClientRects()` → 1.

**6. Dev server log** (`next dev` on 3055 during all runs): **0** lines match `request.js`, `LocaleLayout` or a `params` warning. Only route lines and the existing `middleware → proxy` deprecation notice appear. One `MISSING_MESSAGE: adminMarketplace.status.REMOVED` showed up in the first run, because my mock kept listing a product after it was marked REMOVED, which the real API never does. I added the key anyway (Removed / हटाया गया) and fixed the mock. The admin re-run then logged no new non-route lines.

## Screenshots (`docs/reports/phase5b-screens/`)

| File | Shows |
|---|---|
| `01-admin-sellers-mocked-hi.png`, `02-admin-suspend-confirm-mocked-hi.png` | Stats + Sellers tab; inline suspend confirm (**mocked API**) |
| `03-admin-products-mocked-hi.png` | Products tab: thumbnails, HIDDEN / out-of-stock / seller-suspended badges (**mocked**) |
| `04-admin-buy-requests-mocked-hi.png` | Buy requests tab with the Expired badge (**mocked**) |
| `05-admin-sellers-mocked-en.png`, `06-admin-products-mocked-en-390.png` | English, desktop and 390px (**mocked**) |
| `07-admin-dashboard-market-row-mocked-hi.png`, `08-admin-courses-header-link-mocked-hi.png` | Dashboard Marketplace row + hero button; `/admin/courses` header link (**mocked**) |
| `09-shg-dashboard-hi.png` | SHG dashboard (no admin request) |
| `10-course-cta-products-enrolled-shg-hi.png`, `11-course-cta-enrolled-shg-hi-390.png` | Course 8: CTA + products as an enrolled SHG member |
| `12-course-buyer-no-cta-hi.png` | Course 8 as BUYER: products, no CTA |
| `13-inbox-whatsapp-one-line-hi-390.png` | Inbox "व्हाट्सऐप" on one line at 390px |
| `14-searchable-select-hi.png`, `15-searchable-select-no-options-hi.png` | SearchableSelect in Hindi |
| `16-register-409-hindi-error.png`, `17-inquiry-400-hindi-errors.png` | Real backend errors shown in Hindi |
| `18-home-learn-make-sell-{hi,en}-{desktop,390}.png` | Home section, 4 variants |

(The full-page course screenshot shows the sticky navbar partway down the page; that is a full-page capture artifact.)

## Test data

No new rows are left behind. User 32's enrollment in course 8 was created and then removed through the UI (API afterwards: `{"enrolled":false}`). The 409 register and the 400 inquiry saved nothing. The admin PATCH calls were mocked in the browser. No Cloudinary assets were created. Logins used existing `mkt-test-*` users 32, 41 and 27 only.

## Remaining known gaps

- The admin page could not be run against the real ADMIN session (rule §2.8), so its happy path is proven with mocked responses plus the 5a backend proof.
- The admin Dashboard's older course-stats panel is still hard-coded English ("Platform Overview", "Manage Courses", …). This is pre-existing; the new Marketplace row is translated.
- `apiErrors` covers the marketplace / my-shop / buy-request / register / login / profile messages. Course, community, AI and password-reset messages still show in English, and so does any new backend message until it is added to `API_ERROR_KEYS` (the test enforces that the `en` text matches exactly).
- Load errors in the admin lists show the translated API message plus a generic retry box. There is no per-row retry.
- The pre-existing `middleware` → `proxy` deprecation notice from Next 16 is unchanged.
