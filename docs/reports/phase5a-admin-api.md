# Phase 5a: admin marketplace moderation API + stats + IST expiry fix + test-data cleanup script

Date: 2026-12-06. Branch `feat/marketplace`. Backend only (no `frontend/` changes). **No schema change, no migration.**

## Summary

| Item | Result |
|---|---|
| `/api/admin/marketplace` router (7 routes, `protect` + `restrictTo("ADMIN")` via `router.use`) | Done. No cookie 401, SHG 403, BUYER 403 on all 7 (HTTP, below). |
| Admin logic (stats, lists, suspend/activate, hide/remove, close/reopen) | Proven by calling the service functions directly + public endpoints over HTTP. All rows restored (`RESTORED == INITIAL: true`). |
| Stats vs direct DB counts | `MATCH: true` (raw SQL). |
| Buy request expiry uses the **Asia/Kolkata** day | One helper `src/utils/dates.js` (`startOfTodayIndia`, `isNeededByExpired`), used by the board list **and** detail (shared `boardWhere`), and by the create validator's "not in the past" check. Unit test + live board check pass. |
| Admin course stats endpoint | `GET /api/courses/admin/stats` is ADMIN-only (401/403 proven). The frontend calls it for every user, so the fix is in 5b. |
| `scripts/cleanupTestData.js` | Dry run only (output below). **Never run with `--confirm`.** Documented in `AGENTS.md`. |
| Backend tests | `node --test "src/**/*.test.js"`: 20/20 pass (13 existing + 7 new). |

## Files

- New: `src/routes/adminMarketplace.routes.js`, `src/controllers/adminMarketplace.controller.js`, `src/services/adminMarketplace.service.js`, `src/utils/dates.js`, `src/utils/dates.test.js`, `scripts/cleanupTestData.js`.
- Changed: `src/app.js` (mount `/api/admin/marketplace` above the JSON 404), `src/services/buyRequest.service.js` (`boardWhere` uses `startOfTodayIndia`), `src/utils/validators.js` (`startOfTodayUtc` removed and replaced by the shared helper; new `validateAdminListQuery`, `validateStatusValue`, `SELLER_STATUSES`, `ADMIN_PRODUCT_STATUSES`, `ADMIN_PRODUCT_LIST_STATUSES`, `ADMIN_LIST_MAX_LIMIT`), root `AGENTS.md`.

## Endpoint reference (for Phase 5b)

All routes: `protect, restrictTo("ADMIN")`. No cookie → 401, any non-ADMIN → 403. Success: `{ success: true, data }`. Errors: `{ success: false, message, errors: string[] }`.
Lists are paginated: `?page` (≥1, default 1), `?limit` (1–50, default 20) → `data = { items, page, limit, total, totalPages }`, newest first (`createdAt desc, id desc`). Empty-string query params mean "no filter". Invalid query → 400 `"Validation failed"` + `errors`.
PATCH bodies are `{ status }` only (other keys ignored). Bad id (`abc`, `0`, `1.5`) → 400 `"Invalid seller id."` / `"Invalid product id."` / `"Invalid request id."`. Unknown id → 404. Bad/missing status → 400 `"Validation failed"` with e.g. `["Status must be ACTIVE or SUSPENDED."]`.

| Method | Path | Query / body | `data` |
|---|---|---|---|
| GET | `/api/admin/marketplace/stats` | — | `{ sellers: { active, suspended }, products: { active, hidden, outOfStock }, inquiries: { total, new, last7Days }, buyRequests: { open, closed }, buyers }` |
| GET | `/api/admin/marketplace/sellers` | `q` (shopName contains, case-insensitive), `status` (`ACTIVE`\|`SUSPENDED`), `page`, `limit` | page of `AdminSeller` |
| PATCH | `/api/admin/marketplace/sellers/:sellerId` | `{ status: "ACTIVE" \| "SUSPENDED" }` | `AdminSeller` |
| GET | `/api/admin/marketplace/products` | `q` (title contains), `status` (`ACTIVE`\|`HIDDEN`; `REMOVED` → 400), `category` (Occupation key), `page`, `limit` | page of `AdminProduct` (never REMOVED) |
| PATCH | `/api/admin/marketplace/products/:productId` | `{ status: "ACTIVE" \| "HIDDEN" \| "REMOVED" }` | `AdminProduct`. A REMOVED product → 404 (cannot be restored here, same as the seller side). |
| GET | `/api/admin/marketplace/buy-requests` | `q` (title or description contains), `status` (`OPEN`\|`CLOSED`), `page`, `limit` | page of `AdminBuyRequest` (all, including expired) |
| PATCH | `/api/admin/marketplace/buy-requests/:requestId` | `{ status: "OPEN" \| "CLOSED" }` | `AdminBuyRequest`. The buyer's 20-OPEN cap does not apply to the admin. |

```ts
type AdminSeller = {
  id: number; shopName: string; bio: string | null; whatsappNumber: string; showPhone: boolean;
  district: string; state: string; status: "ACTIVE" | "SUSPENDED"; createdAt: string; updatedAt: string;
  owner: { id: number; name: string; email: string; phone: string | null };
  productCount: number;               // products not REMOVED (ACTIVE + HIDDEN)
};
type AdminProduct = {
  id: number; title: string; category: string; price: number; unit: string; minOrderQty: number;
  isAvailable: boolean; status: "ACTIVE" | "HIDDEN"; createdAt: string; updatedAt: string;
  seller: { id: number; shopName: string; status: "ACTIVE" | "SUSPENDED" };
  image: { id: number; url: string } | null;   // first image by order; never publicId
};
type AdminBuyRequest = {
  id: number; title: string; description: string; category: string; quantity: number; unit: string;
  district: string; state: string; neededBy: string | null; status: "OPEN" | "CLOSED";
  createdAt: string; updatedAt: string;
  buyer: { name: string; email: string; phone: string | null };
  isExpired: boolean;                 // neededBy before today (Asia/Kolkata) -> not on the public board even if OPEN
};
```

Stats definitions: `products.active`/`hidden` count product status regardless of the seller's status. `products.outOfStock` = `status ACTIVE AND isAvailable = false`. `inquiries.last7Days` = `createdAt >= now - 7×24h`. `buyRequests.open` counts every OPEN request, including expired ones. `buyers` = users with role BUYER.

Effects (proven below): suspending a seller removes all of their products from `/api/marketplace/products`, and both product detail and `/api/marketplace/shops/:id` then return 404 (existing `PUBLIC_PRODUCT_WHERE`). HIDDEN or REMOVED → public product detail 404. CLOSED → off the board, and board detail returns 404.

## Admin course stats endpoint (finding for 5b)

- Endpoint: **`GET /api/courses/admin/stats`** → `Backend/src/routes/course.routes.js` `router.get("/admin/stats", protect, restrictTo("ADMIN"), getAdminStats)`. It **is** admin-only (HTTP: no cookie 401, SHG 403, BUYER 403; table below).
- The problem is on the frontend: `frontend/src/features/Dashboard/Dashboard.jsx` calls `useAdminStats()` (`features/AdminCourses/hooks/useAdminStats.js` → `getAdminStats` in `lib/courseApi`) **unconditionally**, so every SHG/BUYER dashboard load makes a request that gets a 403. **5b fix:** call it only when `user.role === "ADMIN"` (for example, give the hook an `enabled` flag like `useDashboardEnrollments`).

## Runtime proof

Test server: `PORT=5055 NODE_OPTIONS=--dns-result-order=ipv4first node src/server.js` from `Backend/` (log: `Server running on port 5055`; the only error lines are the expected ApiError 401/403/404 logs from these probes). Mohit's ports 3000/5000 were not touched. Logins: SHG `mkt-test-member+20261206@example.com` (user 32), BUYER `mkt-test-buyer3+20261206@example.com` (user 41). The real admin was never used.

### 1. Route protection (HTTP)

```
METHOD PATH                                     NO-COOKIE SHG  BUYER
GET    /admin/marketplace/stats                 401       403  403
GET    /admin/marketplace/sellers               401       403  403
PATCH  /admin/marketplace/sellers/1             401       403  403
GET    /admin/marketplace/products              401       403  403
PATCH  /admin/marketplace/products/1            401       403  403
GET    /admin/marketplace/buy-requests          401       403  403
PATCH  /admin/marketplace/buy-requests/1        401       403  403
GET    /courses/admin/stats                     401       403  403

SHG body:       {"success":false,"message":"You do not have permission to perform this action.","errors":[]}
no-cookie body: {"success":false,"message":"Not authenticated. Please log in.","errors":[]}
```

### 2–3. Admin logic + stats (temporary script, service functions called directly)

The script lived in the session scratchpad (outside the repo), imported `src/services/adminMarketplace.service.js` and called it directly against the dev DB. It read the public endpoints over HTTP on :5055 (the board with the SHG cookie). Section 7 mounts the **controllers** in a throwaway Express app with a stubbed ADMIN `req.user` and the real `errorHandler`, to prove validation and the error shape; route protection is proven over HTTP above. A `finally` block restores every touched row. Targets: seller 1 (test seller A), product 5 (test seller B), requests 2 and 4. Mohit's shop (seller 4 / product 6) was not touched. Stack traces printed by `errorHandler` in development mode are stripped below.

```
=== Initial DB state ===
{"seller":{"id":1,"status":"ACTIVE"},"product":{"id":5,"status":"ACTIVE"},"request":{"id":2,"status":"OPEN"},"dateReq":{"id":4,"status":"OPEN","neededBy":null}}
=== 1. getMarketplaceStats() vs raw SQL ===
service: {"sellers":{"active":3,"suspended":0},"products":{"active":6,"hidden":1,"outOfStock":1},"inquiries":{"total":11,"new":8,"last7Days":11},"buyRequests":{"open":5,"closed":0},"buyers":3}
raw SQL: {"sa":3,"ss":0,"pa":6,"ph":1,"po":1,"it":11,"inew":8,"i7":11,"bo":5,"bc":0,"buyers":3}
MATCH: true
=== 2. listSellers / listProducts / listBuyRequests ===
sellers total 3 ids 4,3,1
seller item keys: id,shopName,bio,whatsappNumber,showPhone,district,state,status,createdAt,updatedAt,owner,productCount
seller #1: {"id":1,"shopName":"Asha Handicrafts","status":"ACTIVE","owner":{"id":27,"name":"Mkt Test Seller","email":"mkt-test…@example.com","phone":null},"productCount":5}
q='asha' -> [ 'Asha Handicrafts' ]
status=SUSPENDED -> 0
products total 7 ids 8:ACTIVE,7:HIDDEN,6:ACTIVE,5:ACTIVE,4:ACTIVE,2:ACTIVE,1:ACTIVE (3 is REMOVED -> absent)
product item: {"id":5,"title":"नींबू का अचार","category":"PAPAD_PICKLE_MAKING","price":90,"unit":"KG","minOrderQty":1,"isAvailable":true,"status":"ACTIVE","createdAt":"2026-12-06T06:23:34.379Z","updatedAt":"2026-12-06T15:07:24.801Z","seller":{"id":3,"shopName":"गीता अचार और पापड़ घर","status":"ACTIVE"},"image":{"id":9,"url":"https://res.cloudinary.com/dnjpcikwn/image/upload/v1796538218/lms/products/eilrxrmkctrjpyrk9oii.png"}}
status=HIDDEN -> [ 7 ]
category=PAPAD_PICKLE_MAKING -> [ 5, 4, 2 ]
page 2 limit 3 -> {"page":2,"limit":3,"total":7,"totalPages":3,"ids":[5,4,2]}
buy requests total 5 ids 69,4,3,2,1
request item buyer keys: name,email,phone | isExpired present: true
q='paneer' -> [ 4 ]
=== 3. Suspend seller 1 -> public effect ===
public /marketplace/products total 6 | seller 1 products: 4,2,1,8
public /marketplace/shops/1: 200
setSellerStatus -> SUSPENDED | DB: SUSPENDED
public /marketplace/products total 2 | seller 1 products: (none)
public /marketplace/shops/1: 404 | /marketplace/products/1: 404
stats.sellers: {"active":2,"suspended":1}
reactivated -> public total 6 | seller 1 products: 4,2,1,8 | shop: 200
=== 4. Hide then remove product 5 ===
public /marketplace/products/5: 200
setProductStatus HIDDEN -> HIDDEN | public: 404
setProductStatus ACTIVE -> ACTIVE | public: 200
setProductStatus REMOVED -> REMOVED | public: 404
admin list contains 5: false
setProductStatus on REMOVED -> 404 Product not found.
restored (direct DB) -> public: 200
=== 5. Close buy request 2 ===
board (SHG cookie): 69,4,3,2,1 | detail: 200
setBuyRequestStatus CLOSED -> CLOSED
board: 69,4,3,1 | detail: 404
setBuyRequestStatus OPEN -> OPEN | board: 69,4,3,2,1
=== 6. IST expiry: request 4 neededBy = today / yesterday (Asia/Kolkata) ===
now: 2026-12-06T15:08:03.788Z | startOfTodayIndia: 2026-12-06T00:00:00.000Z
neededBy=today -> on board: true | detail: 200
neededBy=yesterday -> on board: false | detail: 404 | admin isExpired: true
=== 7. Controllers via mini app (req.user = ADMIN stub; route protection itself is proven over HTTP) ===
GET   /stats                                     -> 200 {"success":true,"keys":["sellers","products","inquiries","buyRequests","buyers"]}
GET   /sellers?status=ACTIVE&q=a&page=1&limit=5  -> 200 {"success":true,"keys":["items","page","limit","total","totalPages"]}
GET   /sellers?status=BANNED                     -> 400 {"success":false,"message":"Validation failed","errors":["Status must be ACTIVE or SUSPENDED."]}
GET   /products?limit=51                         -> 400 {"success":false,"message":"Validation failed","errors":["Limit must be a whole number between 1 and 50."]}
GET   /products?status=REMOVED                   -> 400 {"success":false,"message":"Validation failed","errors":["Status must be ACTIVE or HIDDEN."]}
GET   /products?category=NOPE&page=0             -> 400 {"success":false,"message":"Validation failed","errors":["A valid category must be selected.","Page must be a whole number of at least 1."]}
GET   /buy-requests?status=EXPIRED               -> 400 {"success":false,"message":"Validation failed","errors":["Status must be OPEN or CLOSED."]}
PATCH /sellers/abc                               -> 400 {"success":false,"message":"Invalid seller id.","errors":[]}
PATCH /sellers/999999                            -> 404 {"success":false,"message":"Seller not found.","errors":[]}
PATCH /sellers/1                                 -> 400 {"success":false,"message":"Validation failed","errors":["Status must be ACTIVE or SUSPENDED."]}
PATCH /sellers/1                                 -> 400 {"success":false,"message":"Validation failed","errors":["Status must be ACTIVE or SUSPENDED."]}
PATCH /products/0                                -> 400 {"success":false,"message":"Invalid product id.","errors":[]}
PATCH /products/999999                           -> 404 {"success":false,"message":"Product not found.","errors":[]}
PATCH /products/3                                -> 404 {"success":false,"message":"Product not found.","errors":[]}
PATCH /products/5                                -> 400 {"success":false,"message":"Validation failed","errors":["Status must be ACTIVE, HIDDEN or REMOVED."]}
PATCH /buy-requests/1.5                          -> 400 {"success":false,"message":"Invalid request id.","errors":[]}
PATCH /buy-requests/999999                       -> 404 {"success":false,"message":"Request not found.","errors":[]}
PATCH /buy-requests/2                            -> 400 {"success":false,"message":"Validation failed","errors":["Status must be OPEN or CLOSED."]}
=== Final DB state (restored) ===
{"seller":{"id":1,"status":"ACTIVE"},"product":{"id":5,"status":"ACTIVE"},"request":{"id":2,"status":"OPEN"},"dateReq":{"id":4,"status":"OPEN","neededBy":null}}
RESTORED == INITIAL: true
```

Side effect: `updatedAt` changed on SellerProfile 1, Product 5 and BuyRequests 2 and 4. Status and `neededBy` were restored exactly.

### 4. IST expiry unit test + all backend tests

```
$ node --test "src/**/*.test.js"
ok 1 - sanitizeHistory
ok 2 - buildCourseContext
ok 3 - selectLessonContext
ok 4 - buildTutorPrompt
ok 5 - startOfTodayIndia      (4 cases: noon IST; 18:29:59Z vs 18:30Z rollover; 01:30 IST while UTC is still the previous day; year rollover)
ok 6 - isNeededByExpired      (on its day until 23:59 IST; expired at 00:30 IST although UTC is still the same day; null never expires)
# tests 20
# pass 20
# fail 0
```

Why the encoding works: `neededBy` is stored as UTC midnight of the picked calendar date (`parseNeededBy`). `startOfTodayIndia()` returns UTC midnight of **today's Asia/Kolkata date** (via `Intl.DateTimeFormat` with `timeZone: "Asia/Kolkata"`), so `neededBy >= startOfTodayIndia()` compares calendar days. Before this change, between 00:00 and 05:30 IST the board still showed yesterday's requests. The create validator's "cannot be in the past" check uses the same helper, so a buyer can't post a request that is already expired by board rules.

### 5. Cleanup script dry run

Target pattern: the only one used in the Phase 1–4 reports, `mkt-test-<name>+20261206@example.com` (seller, sellerb, buyer, buyer2, buyer3 = the Playwright buyer of 4b, member; `mkt-test-noshg` was never created). Other `@example.com` users (1, 3, 4, 9, 10) are from August/September, before the marketplace work. They are **not** targeted and are shown as protected; delete them by hand if wanted.

```
$ node scripts/cleanupTestData.js
cleanupTestData: DRY RUN (nothing is deleted; pass --confirm to delete)
Target pattern: /^mkt-test-[a-z0-9-]*\+\d{8}@example\.com$/i
PROTECTED (never touched): 16 users
  #1 SHG_MEMBER testuser1@example.com  [no pattern match]
  #2 SHG_MEMBER testuser2@gmail.com  [no pattern match]
  #3 SHG_MEMBER test@example.com  [no pattern match]
  #4 SHG_MEMBER test2@example.com  [no pattern match]
  #5 SHG_MEMBER mohitraghav1318@gmail.com  [no pattern match]
  #6 SHG_MEMBER mohitraghav@gmail.com  [no pattern match]
  #7 SHG_MEMBER mohitragh@gmail.com  [no pattern match]
  #8 ADMIN mohitraghav911@gmail.com  [ADMIN]
  #9 SHG_MEMBER navbartest1@example.com  [no pattern match]
  #10 SHG_MEMBER random12345@example.com  [no pattern match]
  #22 SHG_MEMBER mohit@gmail.com  [no pattern match]
  #23 SHG_MEMBER test@test.com  [no pattern match]
  #24 SHG_MEMBER mohit.raghav.cseaiml.2025@miet.ac.in  [no pattern match]
  #25 SHG_MEMBER hii@gmail.com  [no pattern match]
  #26 SHG_MEMBER mohini.singh@miet.ac.in  [no pattern match]
  #30 SHG_MEMBER mohitraghav1318+lms@gmail.com  [protected id (Ctrl Fc)]
TARGETED test users: 6
  #27 SHG_MEMBER mkt-test-seller+20261206@example.com  (shop #1 "Asha Handicrafts")
  #28 SHG_MEMBER mkt-test-sellerb+20261206@example.com  (shop #3 "गीता अचार और पापड़ घर")
  #29 BUYER mkt-test-buyer+20261206@example.com
  #31 BUYER mkt-test-buyer2+20261206@example.com
  #32 SHG_MEMBER mkt-test-member+20261206@example.com
  #41 BUYER mkt-test-buyer3+20261206@example.com
WOULD DELETE (cascade from those users):
  sellerProfile  2  ids: 1, 3
  product        7  ids: 1, 2, 3, 4, 5, 7, 8
  productImage   6  (each also deleted from Cloudinary first)
      image #4 (product 2) lms/products/kfws2nzwta7xwhttqdzj
      image #1 (product 1) lms/products/jysjzkhmlb2kjtgngmra
      image #3 (product 1) lms/products/t5ukur6ydf09la2tio0q
      image #6 (product 4) lms/products/bshxzgrn2gooo4gbf6we
      image #7 (product 4) lms/products/ml5zg6umtzyxq1zu3lyf
      image #9 (product 5) lms/products/eilrxrmkctrjpyrk9oii
  inquiry        10  (sent to the test shops)
  buyRequest     5  ids: 3, 4, 1, 69, 2
  enrollment     0
  post           0
  comment        0 by test users + 0 by others on test users' posts
Counts BEFORE:
  user           22
  sellerProfile  3
  product        8
  productImage   7
  inquiry        11
  buyRequest     5
  enrollment     7
  post           3
  comment        1
DRY RUN: nothing was deleted. Re-run with --confirm to delete.
```

Confirmed: ADMIN #8 and user #30 ("Ctrl Fc") are listed as protected. After a `--confirm` run, these rows would remain: Ctrl Fc's shop, product 6 with its 1 image, and 1 inquiry. Safety: the target list excludes ADMIN and id 30 even if a pattern ever matched them, and `deleteMany` repeats both guards (`role: { not: "ADMIN" }`, `id notIn [30]`). With images and no Cloudinary env, `--confirm` aborts before deleting rows, so no images are orphaned. With `--confirm` it also prints "Counts AFTER". Inquiries are covered by the cascade (they belong to the test shops). There are no posts, comments or enrollments by test users.

### 6. Boot + shutdown

```
Server running on port 5055
LISTEN 0 511 *:5055 *:* users:(("node",pid=95296,fd=21))
$ kill 95296; ss -ltnp | grep :5055
(no output)
```

## Deploy checklist (Render backend + Vercel frontend)

Nothing was changed; this only lists what must be true. There is **no `render.yaml` or `vercel.json` in the repo**, so Render/Vercel build and start commands live in the dashboards, and I could not read them. **Check them by hand.**

**Render (Backend, root `Backend/`)**
1. **Build command must run `prisma generate`.** The client is generated to `src/generated/prisma`, which is **gitignored**. `package.json` has **no `postinstall`/`build` script**, so a plain `npm install` leaves `src/config/db.js` importing a missing file. Suggested: `npm install && npx prisma generate && npx prisma migrate deploy`.
2. **`prisma migrate deploy` must run** (build command or pre-deploy), otherwise production lacks `20261206055000_add_marketplace` (all marketplace tables, `BUYER` role, `User.phone`). Nothing in the repo runs it. 5a adds no migration. Use `migrate deploy`, **never** `migrate dev`/`reset` (they would drop the `one_admin_only` index, which lives only in migration SQL).
3. **`prisma` is a devDependency** (`@prisma/client`, `@prisma/adapter-pg` and `pg` are dependencies). If `NODE_ENV=production` is set **at build time**, `npm install` skips devDependencies and `npx prisma generate` fails. Either keep devDependencies installed during the build (`npm install --include=dev`) or move `prisma` to dependencies. `prisma.config.ts` also imports `dotenv` (a dependency, fine).
4. **`cloudinary` is in `dependencies`** (`^2.11.0`). OK.
5. **Start command:** `npm start` (`node src/server.js`). `server.js` already sets `ipv4first`. `PORT` comes from Render.
6. **Env vars (Render):** `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL` = the exact Vercel origin (CORS uses a single origin with credentials, so a wrong value breaks every cookie request), `NODE_ENV=production` (needed: cookies become `secure` + `sameSite=none` for cross-site Vercel→Render; without it, login won't stick in production), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (without them, image upload → 503), `FRONTEND_URL` (password-reset links), `SMTP_EMAIL`/`SMTP_APP_PASSWORD`, `GEMINI_API_KEY` (+ optional `AI_MODEL`, `AI_ENABLED`, `AI_TIMEOUT_MS`), optional `JWT_EXPIRES_IN`.
7. **Rate limiters** rely on `trust proxy 1` (already set in `app.js`), which is correct behind Render's single proxy.

**Vercel (frontend, root `frontend/`)**
8. `NEXT_PUBLIC_API_URL` = the Render URL (build-time variable; redeploy after changing it). Build `next build`, Next 16.3.1.
9. Product images use plain `<img>` with Cloudinary URLs (`cldUrl`), so no `images.remotePatterns` is needed in `next.config.mjs`.

**Before production / the demo**
10. **Open item: the admin password is still the placeholder.** Change it with `NEW_ADMIN_EMAIL=… NEW_ADMIN_PASSWORD=… node scripts/resetAdminPassword.js` against the **production** DB. This bumps `tokenVersion`, so admin sessions end.
11. If the production DB is the same as the dev DB, run `node scripts/cleanupTestData.js` (dry run) and decide on `--confirm` before presenting. Test sellers A/B are currently public on `/marketplace`.

## Notes / not done

- No unit tests for the admin service (PLAN §2.8: none required). Proof is runtime.
- The admin cannot un-remove a REMOVED product (404). This matches the seller side; restoring one needs a direct DB update.
- The route-level 400/404 paths for an ADMIN cookie were exercised through the controllers in a mini app, not through the real router, because the one-ADMIN rule rules out a test admin. The real router adds only `protect` + `restrictTo("ADMIN")`, which is proven separately.
