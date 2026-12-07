# Dashboard redesign v1 (SHG member) — report

Spec: `docs/design/dashboard-v1.md` (LOCKED 7 Dec 2026). Branch: `feat/ui-polish`.

## What changed
- `Dashboard.jsx`: SHG_MEMBER now renders `components/Member/MemberDashboard` full width; ADMIN and BUYER keep the old blocks. Edit Profile modal shared by both paths. Loading skeleton / error state unchanged.
- New: `components/Member/` → `MemberDashboard`, `WelcomeSection`, `ShopCard` (+ `hooks/useShopCard`), `MyCourses`, `BuyerNeeds` (+ `hooks/useBuyerNeeds`), `Shortcuts` — each with its own `.module.scss`, all on tokens + `Home/styles/_home.scss` mixins.
- Removed: `components/EnrolledCourses/`, `components/MyShopCard/`, member stat-card and shortcut SCSS, message keys `stats`, `quickActions`, `courses`, `community`. Added `dashboard.member.*` in hi + en.
- Token: `--color-alta-tint: #f6e3e3`.
- Backend (additive): `GET /api/users/me/enrollments` items now also carry `category` and `thumbnailUrl` (first lesson's thumbnail, else YouTube hqdefault). Old fields unchanged.

## Data mapping
- Pills: `user.shgName`, `district, state`, `occupation` (null → "Not specified").
- Shop card: `GET /api/seller/profile/me` (status, shopName, productCounts.total, newInquiryCount) + first product photo from `GET /api/seller/products` (cldUrl 720). No profile → "Open your shop" state.
- My courses: enrollments endpoint above.
- Buyers need right now: `GET /api/buy-requests?district=<user.district>&limit=12` + `?limit=12`, merged, occupation-matching category first, first 2. "Contact buyer" → `/buy-requests` (there is no request detail page).
- Shortcuts: /courses, /my-shop, /buy-requests, /community. "Ask the AI helper" → first enrolled course, else /courses.

## Checks
- `npx tsc --noEmit` → exit 0.
- `npx eslint src/features/Dashboard` → no output (clean).
- `node --check Backend/src/controllers/user.controller.js` → OK.
- `npm run build` → fails only on the known Google Fonts fetch (Baloo 2 / Mukta, no network in the build sandbox). No other errors. Needs a build on Mohit's machine.
- Visual/browser check: pending (Mohit).

## Commit
```
feat(dashboard): redesign SHG member dashboard in Sakhi Setu theme

- Add Member dashboard: welcome hero with indigo panel and My shop card, My courses grid, Buyers need right now, Shortcuts + help card
- Keep ADMIN and BUYER dashboard views as they were
- Return course category and first-lesson thumbnail from GET /api/users/me/enrollments
- Add dashboard.member messages (hi, en); drop unused stats/quickActions/courses/community keys
- Remove old EnrolledCourses and MyShopCard components and unused SCSS
- Add --color-alta-tint token
```


---

# Part 2 — ADMIN dashboard (spec §5)

## What changed
- `Dashboard.jsx` rewritten: SHG_MEMBER → `MemberDashboard`, ADMIN → `components/Admin/AdminDashboard`, BUYER → old hero + `BuyerOverview` (only role still on the old look).
- New: `components/Admin/` → `AdminDashboard`, `AdminWelcome` (hero + Needs attention card; reuses the member WelcomeSection hero styles), `CourseOverview` (3 tiles + top-6 enrollment bars), `MarketOverview` (4 link cards), shared `overview.module.scss`.
- Removed: `components/AdminMarketStats/`, all old admin/breakdown/progressBar/manageCoursesBtn SCSS, admin bits of the old hero, unused keys `dashboard.subtitle`, `dashboard.activeMember`. Added `dashboard.admin.*` (hi, en).
- Data: `useAdminStats` + `useMarketplaceStats` (no backend change). Needs-attention rows and market cards link to `/admin/marketplace` (its tabs are React state, so no deep link).

## Checks
- `npx tsc --noEmit` → exit 0. `npx eslint src/features/Dashboard` → exit 0.
- Every `src/features/Dashboard/**/*.scss` compiled with `sass` (with an `@/` importer) → "all compiled".
- `npm run build` not re-run here (sandbox has no Google Fonts access). Visual check: Mohit.

## Commit
```
feat(dashboard): redesign admin dashboard in Sakhi Setu theme

- Add Admin dashboard: platform overview hero with Needs attention card, courses and learners (tiles + enrollment bars), marketplace stat cards
- Route ADMIN to the new view; BUYER keeps the old hero for now
- Add dashboard.admin messages (hi, en); drop unused dashboard keys
- Remove AdminMarketStats and old admin dashboard SCSS
```
