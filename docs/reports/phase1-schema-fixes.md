# Marketplace Phase 1 — lean plan, pre-existing fixes, marketplace schema

Date: 2026-12-06. Branch `feat/marketplace`. Not committed (see the commit message at the end).

## 1. Files changed

| File | Change |
|---|---|
| `docs/marketplace/PLAN.md` | Rewritten to the lean scope: phases 1 / 1b / 2-5, no seller approval (ACTIVE/SUSPENDED), no `BuyRequestResponse`, buyer phone visible only to SHG_MEMBERs, decisions D1-D8 logged, zod dropped, manual QA + runtime proof. Phase 1 ticked. (`docs/` is gitignored.) |
| `AGENTS.md` | Replaced the "known pre-existing issues" list (now fixed), corrected the `tokenVersion` note, Cloudinary env vars now "Phase 1b", zod "deliberately not used". |
| `Backend/src/app.js` | Removed the duplicate `/api/auth`, `/api/users`, `/api/interests` mounts and the interest mount/import entirely. |
| `Backend/src/routes/interest.routes.js`, `controllers/interest.controller.js`, `services/interest.service.js` | **Deleted** (D1). |
| `frontend/src/hooks/useInterests.js`, `frontend/src/lib/interestApi.js`, `frontend/src/features/Dashboard/components/EditProfileForm/components/InterestSelect/` (3 files) | **Deleted** (D1). No translation keys were used only by them (InterestSelect had hardcoded English strings). `frontend/src/hooks/` is now empty and gone. |
| `frontend/src/features/Dashboard/components/ProfileCard.jsx` | Removed the always-empty "Interests" row. (Note: `ProfileCard` itself is not imported anywhere; left in place.) |
| `Backend/src/middleware/auth.middleware.js` | `protect` also selects `tokenVersion`, rejects with 401 `"Session expired or invalid. Please log in again."` when `decoded.tokenVersion !== user.tokenVersion`, and strips `tokenVersion` before setting `req.user` (so `/api/auth/me` does not leak it). |
| `Backend/src/controllers/auth.controller.js` | `shgName.trim()` → `shgName?.trim()` (null-safe; validation still requires it). |
| `frontend/src/features/Dashboard/components/EditProfileForm/hooks/useEditProfileForm.js` | Omits empty `shgName` / `occupation` from the PATCH payload instead of sending `""` (which the API rejects). |
| `Backend/prisma/schema.prisma` | `Role.BUYER`; `User.phone String?`, `shgName String?`, `occupation Occupation?`, relations `sellerProfile`, `buyRequests`; enums `SellerStatus`, `ProductUnit`, `ProductStatus`, `InquiryStatus`, `BuyRequestStatus`; models `SellerProfile`, `Product`, `ProductImage`, `Inquiry`, `BuyRequest`. |
| `Backend/prisma/migrations/20261206055000_add_marketplace/migration.sql` | **New** migration (below). |

### Interest-code grep (before deletion)

`grep -rni "interest" --exclude-dir={node_modules,.next,generated,.git,docs} .` matched only: the interest route/controller/service themselves, `app.js:6,26,30` (import + two mounts), `useInterests.js` ↔ `interestApi.js` ↔ `InterestSelect/` (referencing each other only), `ProfileCard.jsx:14-27` (`user.interests`, never returned by the API), the two AGENTS.md lines describing the bug, and an unrelated sentence in `messages/en/home.json:19` ("Tell us about your interests…"). No other importer existed.

### Grep after deletion

```
$ grep -rniE "interestApi|useInterests|InterestSelect|interest\.(routes|controller|service)|/api/interests|interestRoutes|prisma\.interest" --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=generated --exclude-dir=.git --exclude-dir=docs .
AGENTS.md:50: ...   (the stale known-issue lines, since rewritten)
AGENTS.md:51: ...
```

## 2. tokenVersion (D6)

- Signing already included it: `loginUser` signs `{ userId, role, tokenVersion }` (from `validateUserCredentials`), `registerUser` signs `tokenVersion: 0` (schema default). No change needed there.
- `resetPassword` (forgot/reset flow, `auth.service.js`) already does `tokenVersion: { increment: 1 }`; `scripts/resetAdminPassword.js` does too. Both now take effect because `protect` compares it.
- Logout unchanged (only clears the cookie).
- Side effect: any cookie issued without a `tokenVersion` claim would be rejected. All existing sign sites include it, so none should exist.

## 3. Migration SQL

Created with `npm run prisma -- migrate dev --create-only --name add_marketplace`. Reviewed: **no statement touches `one_admin_only`**, no `DROP TABLE`/`DROP COLUMN`/`DROP INDEX`. The only `DROP`s are `ALTER COLUMN ... DROP NOT NULL` on `shgName` and `occupation`, which are intended and keep existing data. Nothing was removed from the generated file. `ALTER TYPE "Role" ADD VALUE 'BUYER'` is not used elsewhere in the same migration.

```sql
-- CreateEnum
CREATE TYPE "SellerStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "ProductUnit" AS ENUM ('PIECE', 'KG', 'GRAM', 'LITRE', 'DOZEN', 'PACKET', 'METER');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('ACTIVE', 'HIDDEN', 'REMOVED');

-- CreateEnum
CREATE TYPE "InquiryStatus" AS ENUM ('NEW', 'CONTACTED', 'CLOSED');

-- CreateEnum
CREATE TYPE "BuyRequestStatus" AS ENUM ('OPEN', 'CLOSED');

-- AlterEnum
ALTER TYPE "Role" ADD VALUE 'BUYER';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "phone" TEXT,
ALTER COLUMN "shgName" DROP NOT NULL,
ALTER COLUMN "occupation" DROP NOT NULL;

-- CreateTable
CREATE TABLE "SellerProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "shopName" TEXT NOT NULL,
    "bio" TEXT,
    "whatsappNumber" TEXT NOT NULL,
    "showPhone" BOOLEAN NOT NULL DEFAULT true,
    "district" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "status" "SellerStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SellerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" SERIAL NOT NULL,
    "sellerId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "Occupation" NOT NULL,
    "price" INTEGER NOT NULL,
    "unit" "ProductUnit" NOT NULL,
    "minOrderQty" INTEGER NOT NULL DEFAULT 1,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "status" "ProductStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductImage" (
    "id" SERIAL NOT NULL,
    "productId" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inquiry" (
    "id" SERIAL NOT NULL,
    "sellerId" INTEGER NOT NULL,
    "productId" INTEGER,
    "buyerName" TEXT NOT NULL,
    "buyerPhone" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "InquiryStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Inquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuyRequest" (
    "id" SERIAL NOT NULL,
    "buyerId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "Occupation" NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit" "ProductUnit" NOT NULL,
    "district" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "neededBy" TIMESTAMP(3),
    "status" "BuyRequestStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BuyRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SellerProfile_userId_key" ON "SellerProfile"("userId");

-- CreateIndex
CREATE INDEX "Product_category_idx" ON "Product"("category");

-- CreateIndex
CREATE INDEX "Product_status_idx" ON "Product"("status");

-- CreateIndex
CREATE INDEX "Product_sellerId_idx" ON "Product"("sellerId");

-- CreateIndex
CREATE INDEX "Inquiry_sellerId_status_idx" ON "Inquiry"("sellerId", "status");

-- CreateIndex
CREATE INDEX "BuyRequest_status_idx" ON "BuyRequest"("status");

-- CreateIndex
CREATE INDEX "BuyRequest_category_idx" ON "BuyRequest"("category");

-- AddForeignKey
ALTER TABLE "SellerProfile" ADD CONSTRAINT "SellerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "SellerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "SellerProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuyRequest" ADD CONSTRAINT "BuyRequest_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

Applied with `npm run prisma -- migrate dev` ("Applying migration `20261206055000_add_marketplace` … Your database is now in sync with your schema."), then `npx prisma generate`. No partial apply, no `resolve`, no `reset`.

## 4. Null-safety audit (`shgName`, `occupation`)

| Location | Status |
|---|---|
| `Backend/src/utils/validators.js` `validateRegisterInput` | Unchanged: still requires both (role-based register is Phase 4). |
| `Backend/src/controllers/auth.controller.js:25` | Was `shgName.trim()`; now `shgName?.trim()`. |
| `Backend/src/services/auth.service.js`, `user.service.js` (selects / passes values through) | Already safe: no string ops on the values. |
| `validateProfileUpdateInput` / `updateUserProfile` | Already safe: only validate when the field is present. |
| `frontend/.../Dashboard/Dashboard.jsx:52,245-246` | Already safe: `user?.occupation ? … : t("profile.notSet")`, `user.shgName \|\| t("profile.notSet")`. |
| `frontend/.../Community/Community.jsx:234,262` | Already safe (`?.` / ternary). |
| `frontend/.../Courses/hooks/useCourses.js:42` | Already safe: `if (user?.occupation)` else sorts by enrollment count. |
| `frontend/.../EditProfileForm/hooks/useEditProfileForm.js` | Initial values used `?? ""` already; **submit now drops empty `shgName`/`occupation`** so a null-field user can save. Identical payload for SHG members (their values are non-empty). |
| `frontend/.../Auth/Register/*` | Unchanged; still requires both. |
| `ProfileCard.jsx` | Does not read shgName/occupation; unused component. |

## 5. Runtime proof

Test server started on port 5055 (`PORT=5055 node src/server.js`) to avoid clashing with a dev server. Test user: **`mkt-test-seller+20261206@example.com`** (id 27, SHG_MEMBER, password `TestPass123`) — clean up later. One registration attempt with `mkt-test-noshg+20261206@example.com` was rejected (400), so no row exists for it.

### 5.1 `migrate status`
```
7 migrations found in prisma/migrations

Database schema is up to date!
```

### 5.2 Backend boot
```
(node:49285) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///…/Backend/src/server.js is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to …/Backend/package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
Server running on port 5055
```
(The MODULE_TYPELESS warning is pre-existing, not an error.)

### 5.3 `GET /api/interests` → 404
```
404
<pre>Cannot GET /api/interests</pre>
```
Note: Express's default HTML 404, since there is no JSON 404 handler in `app.js` (pre-existing behaviour for every unknown route).

### 5.4 Register / login / me
```
## register
{"success":true,"message":"Account created successfully.","data":{"id":27,"name":"Mkt Test Seller","email":"mkt-test-seller+20261206@example.com","role":"SHG_MEMBER","shgName":"Test SHG","district":"Test District","state":"RAJASTHAN","occupation":"HANDICRAFTS","points":0,"createdAt":"2026-12-06T05:51:02.828Z"}}
HTTP 201
## register missing shgName (still required)
{"success":false,"message":"Validation failed","errors":["SHG name is required."]}
HTTP 400
## login
{"success":true,"message":"Logged in successfully.","data":{"id":27,…,"role":"SHG_MEMBER",…}}
HTTP 200
## me   (GET /api/auth/me — tokenVersion not in payload)
{"success":true,"data":{"id":27,"name":"Mkt Test Seller","email":"mkt-test-seller+20261206@example.com","role":"SHG_MEMBER","points":0,"shgName":"Test SHG","district":"Test District","state":"RAJASTHAN","occupation":"HANDICRAFTS","createdAt":"2026-12-06T05:51:02.828Z"}}
HTTP 200
```

### 5.5 tokenVersion revocation
Saved the login cookie, bumped `tokenVersion` with a direct DB update (`prisma.user.update({ where: { email }, data: { tokenVersion: { increment: 1 } } })`), reused the old cookie:
```
## before bump (old cookie)
HTTP 200
bumped: { id: 27, email: 'mkt-test-seller+20261206@example.com', tokenVersion: 1 }
## after bump (same old cookie)   GET /api/auth/me
{"success":false,"message":"Session expired or invalid. Please log in again.","errors":[]}
HTTP 401
## after bump (same old cookie)   GET /api/users/me/enrollments
{"success":false,"message":"Session expired or invalid. Please log in again.","errors":[]}
HTTP 401
## fresh login after bump
HTTP 200
```
(A first attempt of the bump script failed to connect because it did not load `.env`; the old cookie correctly still returned 200 then. Rerun with `node --env-file=.env` succeeded as shown.)

### 5.6 DB check (node + Prisma `$queryRaw`)
```
tables: [ { table_name: 'BuyRequest' }, { table_name: 'Inquiry' }, { table_name: 'Product' }, { table_name: 'ProductImage' }, { table_name: 'SellerProfile' } ]
one_admin_only: [
  { indexname: 'one_admin_only',
    indexdef: `CREATE UNIQUE INDEX one_admin_only ON public."User" USING btree (role) WHERE (role = 'ADMIN'::"Role")` }
]
Role enum: [ { values: '{ADMIN,SHG_MEMBER,BUYER}' } ]
User cols: [
  { column_name: 'district', is_nullable: 'NO' },
  { column_name: 'occupation', is_nullable: 'YES' },
  { column_name: 'phone', is_nullable: 'YES' },
  { column_name: 'shgName', is_nullable: 'YES' },
  { column_name: 'state', is_nullable: 'NO' }
]
counts: { sellerProfiles: 0, products: 0, buyRequests: 0, inquiries: 0, productImages: 0 }
```

### 5.7 Backend tests
```
$ node --test "src/**/*.test.js"
# tests 13
# pass 13
# fail 0
```

### 5.8 Frontend
```
$ npx tsc --noEmit
tsc OK

$ npm run lint      (only the 4 known pre-existing errors)
src/components/Navbar/Navbar.jsx                       18:5  react-hooks/set-state-in-effect
src/components/SearchableSelect/useSearchableSelect.js 43:5  react-hooks/set-state-in-effect
src/context/AuthContext.jsx                            41:5  react-hooks/set-state-in-effect
src/features/Home/hooks/useScrollReveal.js             18:7  react-hooks/set-state-in-effect
✖ 4 problems (4 errors, 0 warnings)

$ npm run build
✓ Generating static pages using 11 workers (2/2) in 179ms
Route (app)
┌ ○ /_not-found
├ ƒ /[locale]
├ ƒ /[locale]/admin/courses … /[locale]/reset-password
ƒ Proxy (Middleware)
```

## 6. Needs Mohit's decision / notes

1. **Every logged-in user will stay logged in** (all existing cookies carry a matching `tokenVersion`), except anyone who previously did a password reset: their pre-reset cookies are now correctly rejected.
2. **Test user cleanup:** `mkt-test-seller+20261206@example.com` (id 27). Keep it for Phase 2 testing, or delete it at the end of the marketplace work.
3. **`ProfileCard.jsx` is unused** anywhere; deleting it is a one-line follow-up if you want.
4. D7 and D8 were "decided: simplest" in PLAN.md §2.9 (buyer phone only to SHG members; no SHG phone at registration). Override there if you disagree.
5. Unknown API routes return Express's HTML 404 instead of the `{ success:false }` JSON shape. Pre-existing; out of scope.

## 7. Suggested commit message (not committed)

```
feat(marketplace): add marketplace schema, enforce tokenVersion, remove dead interest code

- Add BUYER role, User.phone; make User.shgName/occupation nullable
- Add SellerProfile, Product, ProductImage, Inquiry, BuyRequest models and
  SellerStatus/ProductUnit/ProductStatus/InquiryStatus/BuyRequestStatus enums
  (migration 20261206055000_add_marketplace; one_admin_only index untouched)
- Enforce tokenVersion in protect so password resets revoke old sessions
- Remove duplicate /api/auth, /api/users and /api/interests mounts
- Delete dead interest route/controller/service and frontend
  useInterests/interestApi/InterestSelect; drop empty Interests row
- Null-safe shgName trim on register; skip empty shgName/occupation on
  profile edit
- Update AGENTS.md for the fixed issues and lean marketplace scope

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```
