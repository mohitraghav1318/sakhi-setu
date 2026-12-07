# AGENTS.md

Rural Women Helper: an Express/Prisma API and a Next.js frontend for rural SHG members. There is no root `package.json` or workspace; `Backend/` and `frontend/` are separate npm projects — run commands from the relevant directory.

## Current work: Marketplace

The SHG Marketplace (seller profiles, products, inquiries, BUYER role, buy requests) is being built phase by phase on `feat/marketplace`. **Read `docs/marketplace/PLAN.md` first**; it is the spec and phase tracker. Tick a phase's checkbox there only after it is verified with runtime proof (terminal output, a live DB check or a network payload), and link your report.

## Map

- `Backend/src/server.js` starts the API; `src/app.js` mounts routers and middleware. Request flow is routes → controllers → services → Prisma (`src/config/db.js`).
- `frontend/src/app/[locale]/...` is the App Router tree; feature UI and hooks live in `src/features/<Feature>/`.
- `docs/` is git-tracked (only `docs/**/*-screens/` screenshots are ignored). Some older reports are stale; verify claims against code/config, not docs.
- Reports: features → `docs/reports/<feature-name>.md`, bugs → `docs/debug/<issue-name>.md`.
- `frontend/AGENTS.md` is generated/rewritten by `next dev`. Its warning matters: Next.js 16.3.1 differs from older training data — consult `frontend/node_modules/next/dist/docs/` before frontend changes.

## Setup

- Backend `.env`: `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL` (CORS origin, default `http://localhost:3000`). Optional: `PORT` (5000), `JWT_EXPIRES_IN` (7d), `FRONTEND_URL` (password-reset link base), `SMTP_EMAIL`/`SMTP_APP_PASSWORD`, `GEMINI_API_KEY`, `AI_MODEL`, `AI_ENABLED`, `AI_TIMEOUT_MS`. Product images: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (active; without them `uploadImage` throws a 503 "Image upload is not configured."). Never print their values.
- `frontend/.env`: `NEXT_PUBLIC_API_URL` (local `http://localhost:5000`).
- Auth is an httpOnly `token` cookie. Use `frontend/src/lib/api.js` (`credentials: "include"`) instead of bespoke fetch calls.
- Prisma 7: the DB URL comes from `Backend/prisma.config.ts`, not `schema.prisma`. The generated client goes to `Backend/src/generated/prisma` (gitignored); run `npx prisma generate` after schema changes. There is no seed command: `Backend/prisma/seed.js` is a stale copy of the admin-promotion script.

## Commands

Backend, from `Backend/`:

- `npm run dev` / `npm start`
- `npx prisma migrate dev`, `npx prisma generate`
- `node --test "src/**/*.test.js"` (no `npm test` script)
- `node scripts/promoteToAdmin.js <email>` after registering that user. The DB has a partial unique index allowing exactly one ADMIN, despite the script's `>= 4` guard; promoting a second one fails.
- `node scripts/resetAdminPassword.js` with `NEW_ADMIN_EMAIL` and `NEW_ADMIN_PASSWORD`; it increments `tokenVersion`, and `protect` rejects any JWT whose `tokenVersion` no longer matches (401), so existing sessions end. The forgot/reset-password flow does the same.
- `node scripts/addDoubtDemoContent.js [courseId]` writes demo lesson `content` (default course 6) for the doubt bot.
- `node scripts/cleanupTestData.js` is a **dry run** that lists the marketplace test users (`mkt-test-<name>+<yyyymmdd>@example.com`) and the rows that cascade from them (shops, products, images, inquiries, buy requests, enrollments, posts/comments), plus per-table counts. Add `--confirm` to delete Cloudinary images first and then the users. It never touches the ADMIN, user 30 (Mohit's "Ctrl Fc" shop) or any non-matching user. Never run `--confirm` unless Mohit asks.
- `DEMO_PHONE=<10-digit mobile> node scripts/seedDemoData.js [--reset]` seeds presentation data: 9 users with `@demo-lms.in` emails (6 SHG members, 5 of them with shops; 3 buyers; password `Demo@2026`), 17 products with real photos from `scripts/demo-data/images/` (credits: `scripts/demo-data/CREDITS.md`) uploaded to Cloudinary `lms/demo`, inquiries, buy requests, enrollments (courses matched by category) and community posts. Every demo phone/WhatsApp number is `DEMO_PHONE` (never printed). It refuses if demo data exists; `--reset` deletes it first. Demo data is identified **only** by the email domain (no schema flag). Delete it all from `/admin/marketplace` → "Demo data" card (type `DELETE`), i.e. `GET`/`DELETE /api/admin/marketplace/demo-data`; both that and `--reset` use `src/services/demoData.service.js` (Cloudinary images first, then the users; cascade). It never matches the ADMIN or a non-demo user.
- `node scripts/testCloudinaryUpload.js` uploads a 1x1 PNG to Cloudinary folder `lms/test`, prints its url/publicId, then deletes it (expects `Delete result: ok`).

Frontend, from `frontend/`:

- `npm run dev` / `npm run build` / `npm start`
- `npm run lint` is clean (0 errors) since 8 Dec. Any lint error is a regression.
- `npx tsc --noEmit` passes.
- `node --test "src/**/*.test.js"` (no `npm test` script)

## Conventions / gotchas

- API responses use `{ success: true, data }`; errors throw `ApiError` inside `asyncHandler`, and `errorHandler` returns `{ success: false, message, errors }`. Preserve this shape.
- Auth is cookie JWT via `protect` / `restrictTo`; admin routes include `/api/admin/ai`, `/api/admin/marketplace` (Phase 5a moderation + stats, plus `demo-data` counts/delete) and course mutations/`GET /api/courses/admin/stats`. `POST /api/courses/:courseId/ask` is enrollment-gated (ADMIN bypasses).
- Doubt-bot grounding is `Lesson.content` — manually supplied or admin-uploaded notes, max 5000 chars — **not** YouTube transcripts. `src/services/aiCourse.service.js` is the shared Gemini client; keep PII out of prompts and preserve the `AI_ENABLED` kill switch.
- i18n: locales are `hi` (default) and `en`. Messages are split by namespace under `src/messages/{hi,en}/`; every new namespace must be added to the `namespaces` array in `src/i18n/request.js`, and both locales need the file. Use `Link` / `useRouter` from `@/i18n/navigation`, not `next/link` / `next/navigation`, for locale-aware routing.
- Validation is hand-written in `Backend/src/utils/validators.js` (it returns string arrays). `zod` is a dependency but is deliberately not used; follow the hand-written pattern for marketplace code too.
- Marketplace Phase 1 (done) removed the duplicate mounts and the dead interest code, added `User.phone`, made `shgName`/`occupation` nullable (register still requires them until Phase 4), added the `BUYER` role and the marketplace models. Code reading `user.shgName`/`user.occupation` must handle `null`.
- Uploads never touch disk (multer `memoryStorage`). Notes upload keeps only the extracted text. Product images go to Cloudinary: `src/middleware/uploadImages.js` (`uploadImages` middleware / `parseImageUpload`; field `images`, max 4 files, 2 MB each, jpg/jpeg/png/webp checked by extension **and** mimetype) → `src/services/upload.service.js` (`uploadImage(buffer, { folder = "lms/products" })` → `{ url, publicId }`, resized to max 1200px with `quality: auto`; `deleteImage(publicId)` logs and never throws). Store `publicId` in `ProductImage`.
- Unknown `/api/*` routes return JSON 404 `{ success: false, message: "Route not found" }`; mount new routers in `app.js` above that handler.
- The `one_admin_only` partial unique index exists only in migration SQL (`20260905163436_one_admin_only`), not in `schema.prisma`. Check every new migration's SQL to make sure it doesn't drop that index.

## Commits

- Never commit; Mohit commits. End reports with a conventional commit message.
- Commit messages must NOT include any `Co-Authored-By:` line or other AI attribution.
