# SHG Marketplace — Plan (single source of truth, LEAN scope)

> **Every marketplace agent session: read this file first.** Then read root `AGENTS.md`.
> When a phase is **verified with runtime proof** (see §2.8), tick its checkbox in §2.7, add a one-line "Verified:" note with the report path, and write the report to `docs/reports/<feature-name>.md`.
> If the code disagrees with this plan, trust the code, update this plan, and record the change in your phase report.

Branch: `feat/marketplace`. Last updated: 2026-12-06 (Phase 5b done — **all phases ticked**).

> **Marketplace v1 complete (2026-12-06).** SHG members learn from free courses, open a shop (`/my-shop`) with Cloudinary photos, and receive inquiries in an inbox; the public browses `/marketplace`, product and shop pages and contacts sellers by WhatsApp / call / inquiry form; BUYER accounts post buy requests that SHG members answer directly from the `/buy-requests` board; the ADMIN moderates sellers, products and buy requests at `/admin/marketplace` with live stats. Course pages show "Products made with this skill" and a start-selling CTA, the home page has a Learn → Make → Sell section, and known backend errors are shown in Hindi (`apiErrors`). Reports: `docs/reports/phase1-*` … `phase5b-polish.md`. Demo data for presentations: `Backend/scripts/seedDemoData.js` + admin "Demo data" card (`docs/reports/demo-data.md`). Before deploy: run `node Backend/scripts/cleanupTestData.js` (dry run) and, only when Mohit asks, `--confirm`.

The problem: SHG women have skills but can't sell their products. The platform becomes **upskilling (existing courses) + marketplace (new)**.

**Scope rule:** Mohit is the only developer and the whole marketplace ships **today**. Prefer the simplest working solution, reuse existing patterns and components, and add no new abstractions or libraries (Cloudinary SDK is the only planned new dependency).

---

## 2.1 Goal and user roles

| Role | Can do |
|---|---|
| **Public** (no login) | Browse `/marketplace`, product pages and shop pages. Contact a seller through WhatsApp or a call (only if the seller set `showPhone`), or through the inquiry form. |
| **SHG_MEMBER** | Everything the role does today (courses, doubt bot, community). Can **become a seller** by creating a `SellerProfile`; it is live immediately (`ACTIVE`). Lists products, receives inquiries, and browses the buy requests board, where she sees buyer phone numbers and contacts buyers directly (WhatsApp / call). |
| **BUYER** (new, Phase 4) | A lightweight account used **only** to post buy requests. Registration takes name, email, password, phone, district and state. There is **no** `shgName` or `occupation`. Buyers cannot enroll in courses (D3). |
| **ADMIN** | Can **suspend** a seller (and un-suspend), hide products, and close buy requests. Exactly one ADMIN can exist (DB partial unique index `one_admin_only`). |

## 2.2 Locked decisions

- **No payments, cart or orders.** The model is "discover + contact", because real SHG trade happens over phone and WhatsApp.
- **Contact methods**
  - WhatsApp click-to-chat: `https://wa.me/91XXXXXXXXXX?text=<prefilled, encodeURIComponent>`. Store the 10-digit number and add `91` when building the link.
  - Call: `tel:+91XXXXXXXXXX`.
  - Inquiry form: stored in the DB as `Inquiry`.
  - The seller sets `showPhone` (boolean). When it is `false`, the API **does not return** `whatsappNumber` in public payloads (server-side), and the UI shows only the inquiry form.
- **Seller status — no approval flow.** A `SellerProfile` is `ACTIVE` on creation. The admin can only set `SUSPENDED` (or back to `ACTIVE`). Every public query filters on `seller.status = ACTIVE` **and** `product.status = ACTIVE`. A suspended seller cannot create/edit products.
- **Buy requests — direct contact, no responses model.** There is **no** `BuyRequestResponse`. The buyer's phone on a buy request is returned **only to logged-in SHG_MEMBERs** (server-side check), who contact the buyer by WhatsApp or call. Status is `OPEN` / `CLOSED` only; the buyer or the admin can close a request. No `REMOVED` status (D4).
- **Rate limits.** Add `inquiryLimiter` and `buyRequestLimiter` (plus `imageUploadLimiter`) through the existing `buildLimiter` in `Backend/src/middleware/rateLimiter.js`. `app.js` already sets `trust proxy 1`.
- **Category.** `Product.category` and `BuyRequest.category` reuse the existing `Occupation` enum.
- **Images.** Cloudinary (free tier) through multer `memoryStorage()` and `upload_stream`. **Never write images to Render disk.** Max 4 images per product, max 2 MB each, jpg/png/webp only (check extension and mimetype like `notes.controller.js`). Store `publicId`; call `destroy` on delete.
- **Existing conventions to keep**
  - Responses are `{ success: true, data }`. Errors are `throw new ApiError(status, message, errors[])` inside `asyncHandler`.
  - `protect` and `restrictTo(...roles)` from `middleware/auth.middleware.js`. `protect` now also enforces `tokenVersion` (Phase 1).
  - Request flow is routes → controllers → services → Prisma (`src/config/db.js`).
  - **Validation: hand-written functions in `src/utils/validators.js` returning string arrays → `ApiError(400, "Validation failed", errors)`. Zod is NOT used.**
  - Store enum **keys** in the DB and translate them at render time (like the `occupations` namespace).
  - All UI text through next-intl with both `hi` and `en` files; add new namespaces to `frontend/src/i18n/request.js`.
  - `Link` / `useRouter` from `@/i18n/navigation`; `apiFetch` from `@/lib/api`.
  - SCSS tokens from `frontend/src/styles/_variables.scss`; feature folders under `frontend/src/features/<Feature>/`.

## 2.3 Data model (FINAL — applied in Phase 1, migration `20261206055000_add_marketplace`)

```prisma
enum Role { ADMIN  SHG_MEMBER  BUYER }

model User {                      // changes only
  phone         String?
  shgName       String?           // register still requires it for SHG_MEMBER
  district      String            // still required
  state         String            // still required
  occupation    Occupation?       // register still requires it for SHG_MEMBER
  sellerProfile SellerProfile?
  buyRequests   BuyRequest[]
}

enum SellerStatus     { ACTIVE  SUSPENDED }
enum ProductUnit      { PIECE  KG  GRAM  LITRE  DOZEN  PACKET  METER }
enum ProductStatus    { ACTIVE  HIDDEN  REMOVED }   // REMOVED = seller soft delete
enum InquiryStatus    { NEW  CONTACTED  CLOSED }
enum BuyRequestStatus { OPEN  CLOSED }

model SellerProfile {
  id Int @id @default(autoincrement())
  userId Int @unique              // → User, onDelete Cascade
  shopName String
  bio String?
  whatsappNumber String           // 10 digits, no country code
  showPhone Boolean @default(true)
  district String
  state String
  status SellerStatus @default(ACTIVE)
  createdAt / updatedAt
  products Product[]
  inquiries Inquiry[]
}

model Product {
  id; sellerId (→ SellerProfile, Cascade); title; description
  category Occupation; price Int (whole rupees); unit ProductUnit
  minOrderQty Int @default(1); isAvailable Boolean @default(true)
  status ProductStatus @default(ACTIVE); createdAt / updatedAt
  images ProductImage[]; inquiries Inquiry[]
  @@index([category]) @@index([status]) @@index([sellerId])
}

model ProductImage { id; productId (→ Product, Cascade); url; publicId; order Int @default(0) }

model Inquiry {
  id; sellerId (→ SellerProfile, Cascade); productId Int? (→ Product, SetNull)
  buyerName; buyerPhone; message; status InquiryStatus @default(NEW); createdAt
  @@index([sellerId, status])
}

model BuyRequest {
  id; buyerId (→ User, Cascade); title; description; category Occupation
  quantity Int; unit ProductUnit; district; state; neededBy DateTime?
  status BuyRequestStatus @default(OPEN); createdAt / updatedAt
  @@index([status]) @@index([category])
}
```

**Migration cautions (still apply to every future migration)**

- `one_admin_only` lives only in migration SQL. Always `npm run prisma -- migrate dev --create-only`, read the SQL, remove any `DROP INDEX "one_admin_only"`, then apply. Never `migrate reset`.

## 2.4 API surface

Auth abbreviations: `public` (no login), `protect` (any logged-in user), `SHG` (`protect, restrictTo("SHG_MEMBER")`), `seller` (SHG + loads `req.seller`, requires it to exist and be `ACTIVE`), `ADMIN` (`protect, restrictTo("ADMIN")`).

**Phase 1b — uploads:** no endpoints. Reusable pieces only: `src/config/cloudinary.js`, `src/services/upload.service.js` (`uploadImage`, `deleteImage`), `src/middleware/uploadImages.js` (`uploadImages` / `parseImageUpload`).

**Phase 2a — seller onboarding + My Shop API** (done; exact request/response contract in `docs/reports/phase2a-seller-api.md`)

One router at `/api/seller`; every route is `protect, restrictTo("SHG_MEMBER")`. "seller" = has a profile (else 404); "active" = also not SUSPENDED (else 403). Someone else's or a REMOVED product is a 404.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/seller/profile` | SHG | Create profile (status `ACTIVE`). 409 if one exists. |
| GET | `/api/seller/profile/me` | SHG | My profile + `productCounts`, or `data: null`. |
| PATCH | `/api/seller/profile/me` | active seller | Edit profile (cannot change `status`). |
| GET | `/api/seller/products` | seller | My products, every status except `REMOVED`, newest first. |
| GET | `/api/seller/products/:productId` | seller (owner) | One product with images. |
| POST | `/api/seller/products` | active seller | Create a product (JSON, no images). |
| PATCH | `/api/seller/products/:productId` | active seller (owner) | Edit fields, `isAvailable`, or `ACTIVE`↔`HIDDEN`. |
| DELETE | `/api/seller/products/:productId` | active seller (owner) | Soft delete (`REMOVED`); images and inquiries are kept. |
| POST | `/api/seller/products/:productId/images` | active seller (owner) + `imageUploadLimiter` | Multipart field `images` via `uploadImages`; existing + new ≤ 4 (checked before any Cloudinary upload). |
| DELETE | `/api/seller/products/:productId/images/:imageId` | active seller (owner) | Delete row, re-number `order`, `deleteImage(publicId)`. |

**Phase 3a — public marketplace + inquiries API** (done; exact request/response contract in `docs/reports/phase3a-marketplace-api.md`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/marketplace/products` | public | Paginated `{ items, page, limit, total, totalPages }`; `q`, `category`, `state`, `district`, `sort` (`newest`/`price_asc`/`price_desc`), `page`, `limit` (≤24). ACTIVE products of ACTIVE sellers only; first image only. |
| GET | `/api/marketplace/products/:productId` | public | Detail + all images + public seller + `moreFromShop` (≤4). `whatsappNumber: null` when `showPhone` is false. |
| GET | `/api/marketplace/shops/:sellerId` | public | Public seller + public products. 404 if suspended. |
| GET | `/api/marketplace/categories` | public | `[{ category, count }]` for filter chips. |
| POST | `/api/marketplace/inquiries` | public + `inquiryLimiter` (5/h/IP) | `{ productId \| sellerId (exactly one), buyerName, buyerPhone, message, website (honeypot) }` → 201 `{ id, createdAt }`. 404 if not public. |
| GET | `/api/seller/inquiries` | seller (SUSPENDED allowed) | Inbox, `?status=` filter. |
| PATCH | `/api/seller/inquiries/:inquiryId` | seller (SUSPENDED allowed, owner) | `{ status: NEW \| CONTACTED \| CLOSED }`. |

`GET /api/seller/profile/me` also returns `newInquiryCount`.

**Phase 4a — BUYER + buy requests API** (done; exact request/response contract in `docs/reports/phase4a-buy-requests-api.md`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public + `authLimiter` | Accepts `role: "SHG_MEMBER" \| "BUYER"` (default SHG_MEMBER) with per-role validation; anything else (incl. ADMIN) → 400. BUYER requires `phone`; its `shgName`/`occupation` are stored null. SHG may send an optional `phone`. |
| PATCH | `/api/users/me` | protect | Also takes `phone`. A BUYER's `shgName`/`occupation` are ignored. |
| POST | `/api/buy-requests` | BUYER + `buyRequestLimiter` (10/h/IP) | Create; max 20 OPEN per buyer. |
| GET | `/api/buy-requests/mine` | BUYER | My requests, all statuses. |
| PATCH | `/api/buy-requests/:requestId` | BUYER (owner) | `{ status: OPEN \| CLOSED }` only (no field edits). |
| GET | `/api/buy-requests` | SHG_MEMBER, ADMIN (BUYER → 403) | Board: OPEN and not expired (`neededBy` null or ≥ today); `q`, `category`, `state`, `district`, `page`, `limit` (≤24). Items include `buyer: { name, phone }` only. |
| GET | `/api/buy-requests/:requestId` | SHG_MEMBER/ADMIN (board rules) or owning BUYER | One request. |

`/auth/me` and the register/login payloads include `phone`. `POST /api/courses/:id/enroll` → 403 for BUYER (D3).

**Phase 5a — admin moderation API** (done; exact request/response contract in `docs/reports/phase5a-admin-api.md`)

One router at `/api/admin/marketplace`, every route `protect, restrictTo("ADMIN")`. Lists: `page`, `limit` (≤50, default 20) → `{ items, page, limit, total, totalPages }`, newest first.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | `/api/admin/marketplace/stats` | ADMIN | `{ sellers: { active, suspended }, products: { active, hidden, outOfStock }, inquiries: { total, new, last7Days }, buyRequests: { open, closed }, buyers }`. |
| GET | `/api/admin/marketplace/sellers` | ADMIN | `q` (shopName), `status`; items include `owner { id, name, email, phone }` + `productCount`. |
| PATCH | `/api/admin/marketplace/sellers/:sellerId` | ADMIN | `{ status: "SUSPENDED" \| "ACTIVE" }`. |
| GET | `/api/admin/marketplace/products` | ADMIN | Not REMOVED; `q`, `status` (ACTIVE/HIDDEN), `category`; shop name + first image. |
| PATCH | `/api/admin/marketplace/products/:productId` | ADMIN | `ACTIVE` / `HIDDEN` / `REMOVED` (a REMOVED product → 404). |
| GET | `/api/admin/marketplace/buy-requests` | ADMIN | All; `q`, `status`; buyer `{ name, email, phone }` + `isExpired`. |
| PATCH | `/api/admin/marketplace/buy-requests/:requestId` | ADMIN | `{ status: "OPEN" \| "CLOSED" }` (no 20-open cap for the admin). |

Buy request expiry (board list + detail + create validation) uses the **Asia/Kolkata** calendar day (`src/utils/dates.js`) since 5a. The admin course stats endpoint `GET /api/courses/admin/stats` is ADMIN-only; the Dashboard calls it for every role (fix in 5b).

Mount each new router once in `Backend/src/app.js`.

## 2.5 Frontend routes

| Route | Who | Phase | Notes |
|---|---|---|---|
| `/dashboard` → "My Shop" section | SHG_MEMBER | 2b | Onboarding form when no profile; then product list + form with image upload. Shows a notice if SUSPENDED. |
| `/marketplace` | public | 3b | Product grid with category / state / search filters. |
| `/marketplace/[productId]` | public | 3b | Gallery, price/unit, WhatsApp / call / inquiry form, shop link. |
| `/shop/[sellerId]` | public | 3b | Shop header + product grid. |
| `/my-shop` → "Messages" tab | seller | 3b | Inbox with status buttons (built as a tab of the shop manager; the Dashboard card shows the new count). |
| `/buy-requests` | SHG_MEMBER, ADMIN | 4b | Board with buyer phone + WhatsApp/call buttons. Buyers use `/buy-requests/mine` and `/buy-requests/new` (as built; a BUYER on the board gets a friendly message). |
| `/register` | public | 4b | Role choice: SHG member (current form) or Buyer (name, email, password, phone, district, state). |
| `/admin/marketplace` | ADMIN | 5b | Sellers (suspend), products (hide), buy requests (close). Reuse the `/admin/courses` guard. |

Navbar: "Marketplace" for everyone, "Buy requests" for logged-in users, "Marketplace" admin link next to `/admin/courses`.

New i18n namespaces as needed (both locales + `request.js`): e.g. `marketplace`, `buyRequests`, `adminMarketplace`, `productUnits`. Category labels reuse `occupations`.

## 2.6 Skill ↔ market linking (Phase 5)

- **Course detail page:** a "Products made with this skill" strip (same-category ACTIVE products) linking to `/marketplace?category=X`.
- **Course badges on the shop page:** *optional, only if time remains.* If done, label them "Learning / Enrolled", never "Completed".

## 2.7 Phases

- [x] **Phase 0 — Docs.** Verified: `docs/reports/marketplace-docs.md`.
- [x] **Phase 1 — Lean plan update + pre-existing fixes + marketplace schema.**
  - Scope: this plan rewrite; remove duplicate mounts; delete dead interest code (D1); enforce `tokenVersion` (D6); §2.3 schema + migration + generate; null-safety for `shgName`/`occupation`.
  - Verified: `docs/reports/phase1-schema-fixes.md`.
- [x] **Phase 1b — Cloudinary upload service.**
  - Scope (rescoped 2026-12-06): `cloudinary` dependency, `src/config/cloudinary.js`, `src/services/upload.service.js` (`uploadImage`, `deleteImage`), `src/middleware/uploadImages.js`, `scripts/testCloudinaryUpload.js`, JSON 404 for unknown `/api/*`, dead `ProfileCard` removed. `imageUploadLimiter` and the two image endpoints moved to Phase 2.
  - Verified: `docs/reports/phase1b-cloudinary.md`.
- [x] **Phase 2a — Seller onboarding + My Shop API (backend only).**
  - Scope: `/api/seller` router (profile + product CRUD + the two image endpoints), hand-written validators, `imageUploadLimiter`, a product's total images capped at 4.
  - Verified: `docs/reports/phase2a-seller-api.md` (upload URL loads, delete removes the Cloudinary asset, shop created `ACTIVE`, create/edit/hide/delete, other seller gets 404, BUYER gets 403, SUSPENDED refuses create). Test data kept for 2b: seller A (user 27, SellerProfile 1), products 1 and 2 with images.
- [x] **Phase 2b — My Shop UI** (dashboard section: onboarding form, product list/form, image upload, SUSPENDED notice), built from the 2a report's endpoint table.
  - Scope as built: `/my-shop` (onboarding or shop manager), `/my-shop/products/new`, `/my-shop/products/[productId]/edit`, Dashboard "My Shop" card and Navbar link for SHG_MEMBER, `myShop` + `units` namespaces.
  - Verified: `docs/reports/phase2b-my-shop-ui.md` (Playwright screenshots in `docs/reports/phase2b-screens/`, network log, DB check: product 4 created through the UI with 2 Cloudinary images). Not fault-injected: the create-flow "photos failed" redirect.
- [x] **Phase 3a — Public marketplace + inquiries API (backend only).**
  - Scope: `/api/marketplace` router (list/detail/shop/categories/inquiries), seller inbox on `/api/seller`, `newInquiryCount`, `inquiryLimiter`, hand-written query/inquiry validators.
  - Verified: `docs/reports/phase3a-marketplace-api.md` (HIDDEN/REMOVED and SUSPENDED-seller products absent; `showPhone=false` → `whatsappNumber: null`; no email/userId/publicId in 11 payloads; inquiry → inbox → status change; honeypot saves nothing; 6th inquiry → 429; category counts match list totals). Seller B is SellerProfile **3** (not 2). Test products 7 (HIDDEN) and 8 (out of stock) and inquiries 1–7 kept for 3b.
- [x] **Phase 3b — Public marketplace UI**: `/marketplace`, `/marketplace/[productId]`, `/shop/[sellerId]`, WhatsApp/call/inquiry form, seller inquiries inbox, built from the 3a report's endpoint reference.
  - Done when: the `wa.me` link has encoded text; WhatsApp/call buttons are hidden when `whatsappNumber` is null; an inquiry sent from the UI reaches the inbox and its status changes there; the hidden `website` honeypot field is sent empty.
  - Scope as built: the inbox lives in `/my-shop` as a "Messages" tab (not on `/dashboard`); the Dashboard My Shop card shows the new-message count; Navbar "Marketplace" for everyone; `marketplace` namespace; `lib/marketplaceApi.js`, `lib/cloudinaryImage.js` (`cldUrl`).
  - Verified: `docs/reports/phase3b-marketplace-ui.md` (Playwright 44/44 PASS, screenshots in `docs/reports/phase3b-screens/`; `wa.me/91…?text=` contains the encoded product URL; `showPhone=false` → form only; UI inquiry → DB count 9→10 → inbox → CONTACTED/CLOSED/NEW in the DB; honeypot sent as `""`). Mocked in the browser: the 429 UI and the empty-inbox state.
- [x] **Phase 4a — BUYER registration + Buy Requests API (backend only).**
  - Scope: role-aware register (`SHG_MEMBER`/`BUYER`, never ADMIN), `phone` on register/profile/`me`, BUYER enroll → 403 (D3 was not enforced before), `/api/buy-requests` router (create/mine/close-reopen/board/detail), `buyRequestLimiter`, 20-OPEN cap, expiry by `neededBy`.
  - Verified: `docs/reports/phase4a-buy-requests-api.md` (buyer registers with phone and null SHG fields; `role: "ADMIN"` 400; SHG register unchanged; buyer 403 on enroll/ask/posts/seller; close → off board, reopen → back, other buyer 404; board shows `buyer.{name,phone}` with 0 `email`/`userId` matches; filters + pagination; DB-expired request hidden; BUYER on board 403, no cookie 401; cap and 429 checked; 13/13 tests). Requests 1–4 (OPEN) and users 29/31/32 kept for 4b.
- [x] **Phase 4b — Register role choice + `/buy-requests` UI**, built from the 4a report's endpoint reference.
  - Done when: a buyer registers through the UI (phone, no SHG fields) and posts a request; "My requests" can close/reopen; an SHG member sees the board with WhatsApp/call buttons (`wa.me/91…`); a BUYER never loads the board (network payload); buyers don't see enroll/ask/community actions.
  - Scope as built: `/register` role cards (`?role=BUYER`), BUYER landing `/buy-requests/mine` after register/login, role-aware Navbar (BUYER: Marketplace, My Requests, Dashboard; SHG: + Buyer Requests), BUYER dashboard + 4-field profile edit, course note instead of enroll, `/buy-requests` (SHG/ADMIN board), `/buy-requests/new`, `/buy-requests/mine`, My Shop header link, marketplace buyer banner, `buyRequests` namespace, `lib/buyRequestApi.js`. No production build (port 3000 busy).
  - Verified: `docs/reports/phase4b-buy-requests-ui.md` (Playwright 65/65 PASS, screenshots in `docs/reports/phase4b-screens/`; DB row user 41 BUYER / phone 9810012347 / shgName+occupation null; request 69 created, closed/reopened in the DB; board payload + `wa.me/919810012347?text=` decoded; BUYER's full `/api/buy-requests*` call list has no board GET). Mocked in the browser: 429, 20-open cap, empty board, board 403.
- [x] **Phase 5a — Admin moderation API + stats + IST expiry fix + test-data cleanup script (backend only).**
  - Scope: `/api/admin/marketplace` router (stats, sellers/products/buy-requests list + status PATCH), hand-written admin validators, `src/utils/dates.js` (`startOfTodayIndia`, `isNeededByExpired`) + `dates.test.js`, `scripts/cleanupTestData.js` (dry run by default, `--confirm` deletes; documented in `AGENTS.md`), deploy checklist. No schema change.
  - Verified: `docs/reports/phase5a-admin-api.md` (7 routes × no cookie 401 / SHG 403 / BUYER 403; service functions called directly: stats `MATCH: true` vs raw SQL, suspend seller 1 → its products leave `/api/marketplace/products` and shop 404 → reactivated back, hide/remove product 5 → public 404, close request 2 → off the board; controller 400/404 paths; IST live check (neededBy yesterday → off board); all rows restored; 20/20 tests; cleanup dry run lists ADMIN #8 and user 30 as protected and targets users 27/28/29/31/32/41). The cleanup has **not** been run with `--confirm`.
- [x] **Phase 5b — Admin marketplace UI, course↔product linking, Dashboard admin-stats fix, hi/en i18n sweep, end-to-end QA.**
  - Build `/admin/marketplace` from the 5a report's endpoint reference; Dashboard calls `useAdminStats` only for ADMIN.
  - Done when: course page shows same-category products; admin suspend hides the seller's products from public endpoints; full journey works in both locales with no `MISSING_MESSAGE`; `npm run build` and `npx tsc --noEmit` pass; lint shows only the 4 known errors.
  - Scope as built (frontend only): `/admin/marketplace` (stats + Sellers/Products/Buy requests tabs with search, status filter, Load more, inline confirms), admin Dashboard Marketplace row + navbar/admin-courses links, `useAdminStats({ enabled })`, layout `params` log + `request.js` log spam removed, `SearchableSelect` and inbox WhatsApp label translated/shortened, `apiErrors` namespace + `lib/translateApiError.js` (exact backend messages → hi/en), course "Products made with this skill" + enrolled-SHG start-selling CTA, home "Learn → Make → Sell" section, `adminMarketplace` namespace.
  - Verified: `docs/reports/phase5b-polish.md` (tsc OK, lint = the 4 known errors, 40/40 tests, `npm run build` OK from an isolated copy; Playwright screenshots in `docs/reports/phase5b-screens/`; SHG dashboard network log has no `/admin` call; real 409 and 400 shown in Hindi; course 8 CTA + products for an enrolled SHG member, CTA hidden for BUYER; dev log free of `params`/`request.js` noise). **Mocked in the browser:** the admin session and every `/api/admin/marketplace` response (the real admin API and the suspend → public effect were proven in 5a).

## 2.8 Testing rules

- **Manual QA plus runtime proof. No new unit tests are required.** Existing `node --test` suites must keep passing.
- **Never use the real admin account**, never reset its password, never promote another user. Test admin endpoints only for 401/403 with test users; simulate suspension with a direct DB update (D5) and record the query in the report.
- Disposable test users use a recognisable prefix, e.g. `mkt-test-seller+<date>@example.com` / `mkt-test-buyer+<date>@example.com`. List them in the report for cleanup.
- A **VERIFIED** claim needs proof: pasted terminal output, a live DB query result, or a captured network payload.
- Clean up Cloudinary test assets you create.

## 2.9 Decisions log

| ID | Decision |
|---|---|
| D1 | Delete the dead interest code (done in Phase 1). |
| D2 | No zod. Hand-written validators only. |
| D3 | BUYER accounts cannot enroll in courses (and therefore cannot use the enrollment-gated doubt bot or community). Enforce in Phase 4. |
| D4 | No `REMOVED` status for buy requests; admin closes spam. |
| D5 | Test suspension via a direct DB update on test sellers. |
| D6 | `tokenVersion` enforced in `protect` (done in Phase 1). |
| D7 | Buyer phone visible to logged-in SHG_MEMBERs (and the ADMIN) only; no response model. The board itself is SHG_MEMBER/ADMIN only, so a BUYER gets 403 (Phase 4a). *(decided: simplest)* |
| D8 | SHG registration does not require a phone (optional since Phase 4a); sellers give `whatsappNumber` in their shop profile. `User.phone` is required for BUYER registration. *(decided: simplest)* |
