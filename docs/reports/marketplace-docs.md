# Marketplace Phase 0 — docs report

Docs-only session. No files under `Backend/src`, `Backend/prisma` or `frontend/src` were changed. No migrations or installs were run, and `.gitignore` was not touched.

## 1. Files created or changed

| File | Change | Committable? |
|---|---|---|
| `docs/marketplace/PLAN.md` | **Created.** The single source of truth for the marketplace: roles, locked decisions, draft schema, API, routes, linking, phases and testing rules. | No: `docs/` is ignored by `.gitignore:1` |
| `docs/reports/marketplace-docs.md` | **Created.** This report. | No: ignored |
| `AGENTS.md` | **Changed.** Added the "Current work: Marketplace" section, the report convention, the Phase 2 Cloudinary env vars, and the confirmed gotchas. Corrected the inaccurate `tokenVersion` claim (see §3). | **Yes.** It is untracked (`?? AGENTS.md`), so the commit adds it. |

To commit the `docs/` files you would need `git add -f` or a `.gitignore` change. Both are Mohit's call.

## 2. Step 1 verification results

### 2.1 Duplicate mounts — CONFIRMED

`Backend/src/app.js:24-30`:

```js
24 app.use("/api/auth", authRoutes);
25 app.use("/api/users", userRoutes);
26 app.use("/api/interests", interestRoutes);
27
28 app.use("/api/auth", authRoutes);
29 app.use("/api/users", userRoutes);
30 app.use("/api/interests", interestRoutes);
```

The first mount handles every matched request, so the second set is dead weight. It only matters for unmatched paths, which Express walks through twice before falling through, and for middleware that would run twice. Remove lines 28-30 in Phase 1.

### 2.2 `prisma.interest` with no `Interest` model — CONFIRMED (runtime proof)

- `Backend/src/services/interest.service.js:4` has `return prisma.interest.findMany({`.
- `Backend/prisma/schema.prisma` has only these models: `User` (l.36), `Course` (l.58), `Lesson` (l.71), `Enrollment` (l.84), `Post` (l.96) and `Comment` (l.108). There is no `Interest` model.
- The route is `Backend/src/routes/interest.routes.js`: `router.get("/", listInterests)`. It is public.

Runtime proof: I imported the real `db.js` and service with `node`, with no DB query executed:

```
typeof prisma.interest = undefined
getAllInterests threw: TypeError - Cannot read properties of undefined (reading 'findMany') | statusCode: undefined
```

`asyncHandler` passes this error to `errorHandler`, which uses `err.statusCode || 500`. **`GET /api/interests` therefore returns HTTP 500** with the body `{ success: false, message: "Cannot read properties of undefined (reading 'findMany')", errors: [] }`. This also leaks an internal error message.

The frontend side:

- `frontend/src/lib/interestApi.js:5` calls `apiFetch("/api/interests")`.
- `frontend/src/hooks/useInterests.js:17` calls it and **swallows the error** (`catch → setInterests([])`).
- `InterestSelect.jsx:10` uses the hook. **But no file imports `InterestSelect`.** A grep across `frontend/src` finds it referenced only inside its own folder, so the request is never made at runtime today. It is dead code.
- `frontend/src/features/Dashboard/components/ProfileCard.jsx:16-27` renders an "Interests" row from `user.interests`. `SAFE_USER_SELECT` (`Backend/src/services/user.service.js:6-17`) never returns `interests`, so the row is always empty.

### 2.3 `User` has no `phone` — CONFIRMED

`Backend/prisma/schema.prisma:36-56` (User model) has no phone field; `grep -i phone schema.prisma` returns nothing. The fields are id, name, email, password, role, shgName, district, state, occupation, points, the reset-token fields, tokenVersion, and the timestamps.

### 2.4 Register requires shgName/district/state/occupation — CONFIRMED (via a hand-written validator, not zod)

- The schema requires them as non-null: `schema.prisma:42-45` (`shgName String`, `district String`, `state String`, `occupation Occupation`).
- The validator is `Backend/src/utils/validators.js:16-50` (`validateRegisterInput`):
  - l.36: `if (!shgName || shgName.trim().length < 2)`
  - l.39: requires `district`
  - l.42: requires `state`
  - l.45: `if (!occupation || !VALID_OCCUPATIONS.includes(occupation))`
- The controller is `Backend/src/controllers/auth.controller.js:14-17`. It runs `validateRegisterInput(req.body)`, then `throw new ApiError(400, "Validation failed", validationErrors)`, then `.trim()`s all four fields on l.25-28.
- In the service, `Backend/src/services/auth.service.js:15-32` (`createUser`) writes all four and hardcodes `role: "SHG_MEMBER"` (l.32).

### 2.5 No file/image persistence — CONFIRMED

`Backend/src/controllers/notes.controller.js`:

- l.22-24: `multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_NOTES_FILE_BYTES, files: 1 } })`
- l.92-147 (`extractLessonNotes`): parses the buffer to text and returns `{ text, charCount, fileType }`. The file is never saved; the text reaches the DB only when the admin then saves the lesson.

No other `multer`, Cloudinary or storage code exists in `Backend/src`.

## 3. Conflicts between the prompt and the real code

1. **"zod validation" is not an existing convention.** `zod ^4.4.3` is in `Backend/package.json`, but `grep -rn zod Backend/src` (excluding `generated/`) returns nothing. All validation is hand-written in `src/utils/validators.js` and returns string arrays. PLAN.md keeps zod for new marketplace code, as the prompt asks, and maps its issues into the existing `ApiError(400, "Validation failed", [msgs])` shape. See decision D2.
2. **The existing AGENTS.md claimed `resetAdminPassword.js` "invalidates existing sessions". That is false.**
   - `protect` (`Backend/src/middleware/auth.middleware.js:7-31`) verifies the JWT and loads the user, but never compares `decoded.tokenVersion` with the DB.
   - The same gap affects `resetPassword` in `auth.service.js`, which increments `tokenVersion` to no effect.
   - I corrected AGENTS.md. This is a security bug outside the marketplace scope (decision D6).
3. **"Never use the real admin account" conflicts with admin approval.** The DB allows exactly one ADMIN (`CREATE UNIQUE INDEX one_admin_only ON "User" (role) WHERE role = 'ADMIN'`), and approval and moderation endpoints need ADMIN. PLAN §2.8 has an interim rule (test only 401/403 on admin endpoints, and simulate approval with a direct DB update). Decision D5.
4. **The `one_admin_only` index exists only in migration SQL** (`Backend/prisma/migrations/20260905163436_one_admin_only/migration.sql`), not in `schema.prisma`. Phase 1's `migrate dev` may generate a `DROP INDEX` for it. PLAN.md tells Phase 1 to use `--create-only` and review the SQL.
5. **Minor details**
   - `promoteToAdmin.js:28` guards `existingAdminCount >= 4`, which matches the existing AGENTS.md note.
   - The prompt's "4-layer feature folder pattern" is, in practice, `<Feature>.jsx` + `.module.scss` + `data/` + `hooks/`, with `components/` when needed. PLAN.md describes it that way.
   - Admin stats currently live at `GET /api/courses/admin/stats`, not under `/api/admin`.
   - No `/admin` index page exists; only `/admin/courses` does.

## 4. Open decisions for Mohit

- **D1 — Interest model.**
  - (A) Add an `Interest` model, a User↔Interest relation and a seed list, then wire `InterestSelect` into `EditProfileForm` and `PATCH /users/me`.
  - (B) Delete the dead route, controller, service, `interestApi.js`, `useInterests.js` and `InterestSelect/`, and the always-empty `ProfileCard` "Interests" row.
  - Recommendation: **B**. It is unused today, and marketplace categories already come from `Occupation`.
- **D2 — Validation library.** Use zod only for new marketplace code (plan default), migrate the register validator to zod in Phase 6 when it becomes role-aware, or stay with hand-written validators throughout.
- **D3 — BUYER and courses.** Can BUYER accounts enroll in courses and use community and the doubt bot? The plan assumes **no**, since BUYER is "buy requests only", which means adding role checks to enroll, ask and posts.
- **D4 — Buy request moderation state.** The prompt has only `OPEN`/`CLOSED`. Should admins get a `REMOVED` value so spam can be hidden without looking like the buyer closed it?
- **D5 — Admin testing.** For approval testing, either let agents use the real admin through the UI, or accept direct DB status updates on the test sellers (the interim rule).
- **D6 — `tokenVersion` not enforced.** Fix `protect` to reject tokens whose `tokenVersion` no longer matches. This is a separate bug fix, outside the marketplace phases.
- **D7 — Buyer contact privacy.** The plan never shows a buyer's phone on the board. The buyer contacts sellers through the responses, using the seller's shop and allowed contact details. Should approved sellers who respond see the buyer's phone instead?
- **D8 — Optional phone for SHG members.** Should SHG registration ask for (optional) phone now, or should only the seller profile's `whatsappNumber` be collected?
