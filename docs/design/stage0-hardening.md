# Design: Stage 0 — Hardening

> Status: IN PROGRESS, 8 Dec 2026. Tasks: ROADMAP 0.1–0.5. Small tasks, so one shared doc.

## Why
The app is live. Before adding AI, make sure (1) nobody can take over admin, (2) production is configured correctly, (3) we *see* errors instead of hearing about them from users.

## 0.1 Admin password — DONE (8 Dec)

## 0.2 Env audit — DONE (8 Dec, Mohit: Render + Vercel env verified)

### 0.2b Separate dev and prod databases (found during audit)
Problem: local `.env`, Render and every test script used the **same Neon DB**. Test accounts, `--reset` seeds and new migrations hit production directly.

Fix — **local Postgres in Docker** (`Backend/docker-compose.yml`):
- **Production = Neon.** Only Render's `DATABASE_URL` points there.
- **Local = Docker Postgres 17** on `localhost:5433` (db `sakhi_setu`, user `sakhi`, password `sakhi_local_dev` — local only, not a secret).
  `Backend/.env`: `DATABASE_URL="postgresql://sakhi:sakhi_local_dev@localhost:5433/sakhi_setu"`
- All fake accounts, seeds, cleanup scripts and `migrate dev` run on Docker only.
- Fresh local DB: `npm run prisma -- migrate deploy` → register a user in the app → `node scripts/promoteToAdmin.js` → `DEMO_PHONE=… node scripts/seedDemoData.js`.
- Wipe and start over: `docker compose down -v`, then the steps above.
- Schema changes reach prod only via `prisma migrate deploy` in Render's build command, never `migrate dev` against Neon.
- Remove `NEW_ADMIN_PASSWORD` from `Backend/.env` (plaintext secret no longer needed).

Decision (8 Dec, Mohit): Docker Postgres. Rejected: SQLite (schema is Postgres-only: enums, Json, arrays, `PrismaPg` adapter; dev/prod mismatch), Neon dev branch (Mohit didn't want another DB), `prisma dev`.

### Original checklist
| Where | Check |
|---|---|
| Render | `NODE_ENV=production`, `CLIENT_URL` = Vercel URL (no trailing slash), `JWT_SECRET` long + random and different from local, Cloudinary 3 keys, `GEMINI_API_KEY`, `AI_MODEL`, SMTP vars |
| Render | `DATABASE_URL` points to the intended Neon branch (prod vs dev — decide and write it down here) |
| Vercel | `NEXT_PUBLIC_API_URL` = Render URL |
| Both | no secret is committed (`git log -p -- '*.env*'` should be empty) |
Result: write "verified on <date>" here. Don't paste values.

## 0.3 Error logging
**Option A (chosen): `ErrorLog` table**, written from `middleware/errorHandler.js` for 5xx only.
```prisma
model ErrorLog {
  id        Int      @id @default(autoincrement())
  status    Int
  message   String
  path      String
  method    String
  userId    Int?
  stack     String?
  createdAt DateTime @default(now())
  @@index([createdAt])
}
```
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

## 0.5 PWA manifest
- `frontend/src/app/manifest.js` (Next built-in): name "सखी सेतु", `short_name` "Sakhi Setu", `start_url` "/hi", `display` "standalone", theme indigo `#24446b`, background `#faf3e6`.
- Icons 192/512 PNG exported from the LogoMark.
- No service worker / offline mode (not needed yet).
- Done when: Chrome on Android shows "Install app".
