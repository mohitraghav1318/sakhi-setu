# Stage 0: 0.3 error logging + 0.4 tech-debt cleanup

> 8 Dec 2026, branch `dev`, not committed. DB: local Docker Postgres (`localhost:5433`, db `sakhi_setu`), checked before any migration. Neon was not touched.

## Step 0: files read

### `docs/design/stage0-hardening.md` (§0.3 / §0.4 only; §0.1, 0.2 and 0.5 are unrelated)
```md
## 0.3 Error logging
**Option A (chosen): `ErrorLog` table**, written from `middleware/errorHandler.js` for 5xx only.
model ErrorLog { id Int @id @default(autoincrement()); status Int; message String; path String;
  method String; userId Int?; stack String?; createdAt DateTime @default(now()); @@index([createdAt]) }
- Write is fire-and-forget with its own try/catch: logging must never cause a second error.
- 4xx are user mistakes, not bugs → not logged.
- Admin reads it in Prisma Studio for now.
- Frontend crashes: out of scope (Next `error.js` boundaries already show a fallback).
*Rejected:* Sentry — better tool, but a new account/SDK/source maps for a solo student project; revisit if users grow.

## 0.4 Tech-debt cleanup (one PR)
- Fix lint in `useSearchableSelect.js`, `AuthContext.jsx`.
- Move `InfoScreen` from `features/Marketplace` → `components/InfoScreen/`, update imports.
- `node scripts/cleanupTestData.js --confirm`; delete `Backend/_chk.mjs`.
- `SUPPORT_EMAIL` in footer config.
- Done when: `npm run lint` clean in `frontend/`, no behaviour change.
```

### `docs/HANDOFF.md` §2 (summary of the rules applied here)
- Backend: Express 5, Prisma 7 (`PrismaPg`, client in `Backend/src/generated/prisma`). Request flow is routes → controllers → services → Prisma, using `asyncHandler`/`ApiError` and the `{ success, data }` shape.
- Frontend: `reactCompiler: true`, so the `react-hooks/set-state-in-effect` lint is strict: no setState directly in an effect body (derive state instead). Use SCSS tokens only, all text via `useTranslations`, and `Link`/`useRouter` from `@/i18n/navigation`.
- Auth: `protect` / `restrictTo`; `protect` enforces `tokenVersion`. Frontend auth state is `AuthContext` (`user`, `isLoading`, `refreshUser`).

### `Backend/src/middleware/errorHandler.js` (before)
```js
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";
  if (process.env.NODE_ENV === "development") { console.error(err); }
  return res.status(statusCode).json({ success: false, message, errors: err.errors || [] });
};
export default errorHandler;
```
Problems: a 5xx in production was **silent** (only logged in development), and the raw `err.message` of unknown errors (Prisma or library internals) went to the client.

### `Backend/src/app.js` (relevant part)
Routers are mounted in this order: auth, users, courses, `/api` community, admin/ai, seller, marketplace, buy-requests and admin/marketplace. Then come the JSON 404 for `/api` and `app.use(errorHandler)` last. **No change to app.js.**

### `Backend/src/middleware/auth.middleware.js` (how `req.user` is set)
`protect` reads `req.cookies.token`. It throws `ApiError(401, …)` if the token is missing, invalid or expired, if the user is gone, or if the `tokenVersion` doesn't match. Otherwise it sets `req.user = { ...SAFE_USER_SELECT fields }` (which includes `id`). So `req.user?.id` exists only after `protect`; `logError` handles its absence.

### `Backend/package.json` (before)
`"main": "app.js"`, **no `"type"` field**. Scripts: `dev`, `start`, `prisma`. No test script.

### `Backend/prisma/schema.prisma`, model `User`
```prisma
model User {
  id Int @id @default(autoincrement())  name String  email String @unique  password String
  role Role @default(SHG_MEMBER)  phone String?  shgName String?  district String  state String
  occupation Occupation?  points Int @default(0)  resetTokenHash String?  resetTokenExpiry DateTime?
  tokenVersion Int @default(0)  createdAt DateTime @default(now())  updatedAt DateTime @updatedAt
  courses Course[]  enrollments Enrollment[]  posts Post[]  comments Comment[]
  sellerProfile SellerProfile?  buyRequests BuyRequest[]
}
```
`ErrorLog` has no relation to it (deliberately).

## Part A: 0.3 ErrorLog

### Migration `20261207192428_add_error_log`
Created with `npm run prisma -- migrate dev --create-only --name add_error_log`:
```sql
-- CreateTable
CREATE TABLE "ErrorLog" (
    "id" SERIAL NOT NULL,
    "status" INTEGER NOT NULL,
    "message" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "userId" INTEGER,
    "stack" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ErrorLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ErrorLog_createdAt_idx" ON "ErrorLog"("createdAt");
```
It contains only the CREATE TABLE and CREATE INDEX. There is no DROP, so `one_admin_only` is untouched and no FK points to `User`. It was applied with `npm run prisma -- migrate dev` against `localhost:5433`, followed by `npx prisma generate`. `migrate status` reports 8 migrations and "Database schema is up to date!". Production gets the table through `migrate deploy` in Render's build.

The timestamp is in UTC (7 Dec 19:24Z), so it reads one day behind local time. This is normal.

### `Backend/src/services/errorLog.service.js` (new)
- `logError({ err, req, statusCode })` calls `prisma.errorLog.create` and returns the promise with a `.catch` that only `console.error`s. The whole body is also wrapped in try/catch. It never throws and never rejects.
- `message` and `path` are cut to 500 characters and `stack` to 4000. `userId = req.user.id` only when it is an integer, otherwise null. Missing `err` or `req` falls back to `"Unknown error"`, `"unknown"` and `"UNKNOWN"`.

### `Backend/src/middleware/errorHandler.js` (rewritten)
- The status is taken from `err.statusCode || err.status` (Express and body-parser set both). Anything outside 400–599 becomes **500**.
- **5xx:** `console.error("[500] GET /path", err)` runs in **all** environments, then `logError(...)` is called **without await**.
- **4xx:** one line, `console.warn("[401] GET /api/users/me — <message>")`. It is not stored.
- **Production, 5xx, not an `ApiError`:** the message becomes `"Something went wrong. Please try again."`. `ApiError` messages, including 5xx ones like the Cloudinary 503, are kept. Stack traces never go into the response.
- Shape unchanged: `{ success: false, message, errors }`. `errors` comes from `ApiError` and is `[]` otherwise.

### Proof (temporary harness, now deleted)
The harness was a throwaway script in the session scratchpad, not in the repo. It mounted the **real** `protect` and `errorHandler` on an ephemeral port, with no change to `app.js` and nothing touching port 5000. It called a route that throws a plain `Error`, and `/api/users/me` with a bad `token` cookie.

`NODE_ENV=development`:
```
[500] GET /api/__proof/500 Error: proof: db exploded (internal detail)
    at file:///…/scratchpad/proof.mjs:14:43
    at Layer.handleRequest (…/node_modules/router/lib/layer.js:152:17)
    … (full stack)
RESPONSE /api/__proof/500 -> 500 {"success":false,"message":"proof: db exploded (internal detail)","errors":[]}
[401] GET /api/users/me — Session expired or invalid. Please log in again.
RESPONSE /api/users/me -> 401 {"success":false,"message":"Session expired or invalid. Please log in again.","errors":[]}
ErrorLog rows: [
  {
    id: 1, status: 500, message: 'proof: db exploded (internal detail)',
    path: '/api/__proof/500', method: 'GET', userId: null,
    stack: 'Error: proof: db exploded (internal detail) |     at file:///…/proof.mjs:14:43',
    createdAt: 2026-12-07T19:25:08.182Z
  }
]
```
The 401 produced only one line and **no ErrorLog row**.

`NODE_ENV=production` (responses only):
```
RESPONSE /api/__proof/500 -> 500 {"success":false,"message":"Something went wrong. Please try again.","errors":[]}
[401] GET /api/users/me — Session expired or invalid. Please log in again.
RESPONSE /api/users/me -> 401 {"success":false,"message":"Session expired or invalid. Please log in again.","errors":[]}
```

Proof that `logError` never throws, even when the insert itself fails (an invalid `status` forces a Prisma validation error):
```
[errorLog] failed to store error:
Invalid `prisma.errorLog.create()` invocation: … Argument `status`: Invalid value provided. Expected Int, provided String.
bad insert: resolved, no throw
null err/req: ok
```
Afterwards the proof rows were deleted from the local DB (`deleteMany` → `{ count: 3 }`, remaining 0). No temporary route was ever added to the repo.

## Part B: 0.4 cleanup

### B.1 `"type": "module"`
CommonJS grep over `src/` and `scripts/` (excluding `src/generated`):
```
grep -rnE "\brequire\(|module\.exports|exports\.[a-zA-Z]+ *=" src scripts --include='*.js' --include='*.mjs' --include='*.cjs' | grep -v src/generated
→ (no matches)
```
There is no CommonJS to convert. `src/generated/prisma` (the `prisma-client-js` output) **is** CommonJS, but it ships its own `package.json` with no `type`, so Node keeps treating it as CJS. It works under the new setting, as the checks below show.

After adding `"type": "module"`:
```
node --check (every .js/.mjs in src/ + scripts/, excluding src/generated): 60 files, 0 failed
import("./src/app.js") → "app.js imports OK" (the MODULE_TYPELESS_PACKAGE_JSON warning is gone; it appeared in the proof run before the change)
node --test "src/**/*.test.js" → tests 20, pass 20, fail 0
npm run prisma -- migrate status → loads prisma.config.ts fine, "Database schema is up to date!"
```

### B.2 Frontend lint
Before:
```
src/components/SearchableSelect/useSearchableSelect.js 43:5  error  react-hooks/set-state-in-effect
src/context/AuthContext.jsx                           41:5  error  react-hooks/set-state-in-effect
✖ 2 problems (2 errors, 0 warnings)
```
Fixes, with no behaviour change:
- **`useSearchableSelect.js`:** the highlight is now stored as `{ list, index }`, and `highlightedIndex` is derived during render. If `list !== filteredOptions`, the index falls back to the default (0, or -1 when the list is empty). This is the same reset the effect used to do, minus one stale render.
  - `setHighlightedIndex` is kept as a wrapper with the useState API (value or updater), so `SearchableSelect.jsx` (`onMouseEnter`) is unchanged.
  - I deliberately did **not** use the "compare the previous value during render" pattern: `options = []` creates a new array on every render, which would make that pattern loop.
- **`AuthContext.jsx`:** `refreshUser` is unchanged. The mount effect no longer calls it. Instead it calls `getCurrentUser()` and sets state only inside `.then`, `.catch` and `.finally` callbacks.
  - This is equivalent, because initial state is already `isLoading: true, error: null`, which are exactly the two values `refreshUser` sets first.
  - My first try was an async helper that only set state after `await`. The lint still flagged it, because the rule follows the call into the function.

After:
```
> frontend@0.1.0 lint
> eslint

(exit 0, no problems)
```
`npx tsc --noEmit` passes and `node --test "src/**/*.test.js"` gives 44 passed, 0 failed.

### B.3 InfoScreen move
The component actually lived in `src/features/Marketplace/components/InfoScreen/` (one level deeper than the prompt said). It moved to `src/components/InfoScreen/` (`InfoScreen.jsx` and `InfoScreen.module.scss`, contents unchanged). Its imports are all aliases (`@/components/Button/Button`, `@/i18n/navigation`) plus its own `./InfoScreen.module.scss`, so nothing inside it needed changing.

All 9 imports now use `@/components/InfoScreen/InfoScreen`:
`AdminMarketplace/components/AdminListView.jsx`, `Auth/Login/Login.jsx`, `Auth/Register/Register.jsx`, `BuyRequests/BuyRequests.jsx`, `BuyRequests/components/Board/Board.jsx`, `BuyRequests/components/MyRequests/MyRequests.jsx`, `Marketplace/Marketplace.jsx` (was the relative `./components/InfoScreen/InfoScreen`), `ProductDetail/ProductDetail.jsx` and `Shop/Shop.jsx`.

A grep for `Marketplace/components/InfoScreen` now finds nothing.

i18n is unaffected: InfoScreen has no `useTranslations`, and callers pass text already translated in their own namespace. Lint and tsc stay clean after the move.

### B.4 `Backend/_chk.mjs`
It did not exist, so there was nothing to delete.

### B.5 `cleanupTestData.js`
Not run, as instructed.

## Files changed
| Path | Why |
|---|---|
| `Backend/prisma/schema.prisma` | `ErrorLog` model |
| `Backend/prisma/migrations/20261207192428_add_error_log/migration.sql` | new table + createdAt index |
| `Backend/src/services/errorLog.service.js` (new) | fire-and-forget `logError` |
| `Backend/src/middleware/errorHandler.js` | 5xx log + store, 4xx one line, generic prod message |
| `Backend/package.json` | `"type": "module"` |
| `frontend/src/components/SearchableSelect/useSearchableSelect.js` | lint: derive the highlight reset |
| `frontend/src/context/AuthContext.jsx` | lint: mount fetch sets state only in callbacks |
| `frontend/src/components/InfoScreen/{InfoScreen.jsx,InfoScreen.module.scss}` (moved) | shared component, not Marketplace-only |
| `frontend/src/features/Marketplace/components/InfoScreen/*` (deleted) | old location |
| 9 importers listed in B.3 | import path |

## Unsure / notes for Mohit
1. **4xx uses `console.warn`, not `console.log`.** It is still one line. On Render both go to the same log stream; say if you want `log`.
2. **`errors` is now `[]` for non-ApiError errors.** Before, it was `err.errors || []`. I changed it so a library error can't leak internal `errors` arrays. No current code relies on the old behaviour (every `errors` payload comes from `ApiError`).
3. **`err.status` is now read too**, not only `err.statusCode`. body-parser sets both, so there is no difference today. It only matters for libraries that set `status` alone.
4. **Not done (outside this prompt, though listed in the design doc §0.4):** `SUPPORT_EMAIL` in the footer config, and `cleanupTestData.js --confirm` (yours).
5. **`AGENTS.md` is stale.** It says frontend lint "fails on 4 pre-existing errors (Navbar, SearchableSelect, AuthContext, useScrollReveal)". It is now **0** (Navbar and useScrollReveal must have been fixed earlier). Worth updating that line, and the InfoScreen path if docs mention it.
6. **`Backend/.env` still contains a `NEW_ADMIN_PASSWORD` line.** I checked only that it exists, not its value. The design doc §0.2b says to remove it.
7. **ErrorLog has no retention or cleanup.** That's fine at current traffic; revisit if it grows (there is an index on `createdAt` for a future `deleteMany({ createdAt: { lt } })`).
8. You committed `413046a` (docker + docs) while this ran. My changes sit on top of it, with no overlap.

## Commit
Stage exactly:
```
git add Backend/package.json Backend/prisma/schema.prisma \
  Backend/prisma/migrations/20261207192428_add_error_log \
  Backend/src/services/errorLog.service.js Backend/src/middleware/errorHandler.js \
  frontend/src/components/SearchableSelect/useSearchableSelect.js frontend/src/context/AuthContext.jsx \
  frontend/src/components/InfoScreen \
  frontend/src/features/Marketplace/components/InfoScreen \
  frontend/src/features/AdminMarketplace/components/AdminListView.jsx \
  frontend/src/features/Auth/Login/Login.jsx frontend/src/features/Auth/Register/Register.jsx \
  frontend/src/features/BuyRequests/BuyRequests.jsx \
  frontend/src/features/BuyRequests/components/Board/Board.jsx \
  frontend/src/features/BuyRequests/components/MyRequests/MyRequests.jsx \
  frontend/src/features/Marketplace/Marketplace.jsx \
  frontend/src/features/ProductDetail/ProductDetail.jsx frontend/src/features/Shop/Shop.jsx \
  docs/reports/stage0-errorlog-cleanup.md
```
(`git add` on the old InfoScreen folder stages its deletion.)

```
feat(backend): log 5xx errors to ErrorLog table; chore: stage 0 cleanup

- ErrorLog model + migration (no User relation, createdAt index)
- errorLog.service: fire-and-forget logError, never throws, truncates message/stack
- errorHandler: 5xx console.error in all envs + stored; 4xx one line;
  generic message for non-ApiError 5xx in production
- Backend package.json: "type": "module" (no CommonJS found)
- frontend: fix set-state-in-effect lint in useSearchableSelect and AuthContext
  (no behaviour change); lint is clean
- move InfoScreen to src/components/InfoScreen and update 9 imports

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
```
