# Phase 2b — My Shop UI (frontend only)

Date: 2026-12-06 · Branch `feat/marketplace` · Built from the endpoint table in `docs/reports/phase2a-seller-api.md`. No `Backend/` code changed.

## What was built

| Route | Behaviour |
|---|---|
| `/[locale]/my-shop` | Not logged in → `/login?redirect=/my-shop` (existing redirect support). Role ≠ SHG_MEMBER → "Only SHG members can open a shop" + link to the dashboard. `GET /profile/me` → `null` → onboarding form; otherwise the shop manager. |
| `/[locale]/my-shop/products/new` | Product form (create). No shop yet → redirected to `/my-shop`. |
| `/[locale]/my-shop/products/[productId]/edit` | Product form (edit) + manage images. `?photosFailed=1` shows "Product saved, but photos failed. Please try again." `params`/`searchParams` are awaited (Next 16: both are Promises; checked in `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/dynamic-routes.md`). |

- **Onboarding / Edit shop** (one `ShopForm`, POST `/profile` or PATCH `/profile/me`): shopName, WhatsApp with a visible `+91` prefix and `inputMode="numeric"` (pasted `+91 98290-12345` is normalised to `9829012345`), optional bio with a counter, showPhone switch with the one-line explanation, district + state prefilled from the user (state uses the existing states dropdown).
- **Shop manager:** a header with the name, district/state, ACTIVE/SUSPENDED badge, product counts (computed from the loaded list so they stay right after optimistic changes) and "Edit shop details"; a SUSPENDED banner, with Add/Edit/toggles/Delete disabled; a big "+ Add product" button; product cards (first image or a placeholder icon, title, "₹price / unit", category chip, HIDDEN and "Out of stock" badges); per-card Edit, Show/Hide, In stock/Out of stock (optimistic PATCH with rollback on error), and Delete with an **inline** confirm; an empty state.
- **Product form** (one `ProductForm` for create/edit): title, description with a counter, category (occupations), price with a `₹` prefix (digits only), unit, minOrderQty, isAvailable. The image picker is on the same screen: ≤4 including existing ones, `blob:` previews revoked on remove/clear/unmount, client checks for extension **and** MIME (jpg/jpeg/png/webp), ≤2 MB and the total count, each with a translated error. The submit is disabled with "Saving..." / "Uploading photos..." text while it works.
  - Create: POST product → POST images (field `images`) → `/my-shop`. If only the photos fail → `/my-shop/products/:id/edit?photosFailed=1`.
  - Edit: PATCH → POST any new images → `/my-shop`. Each existing image has × (DELETE right away).
- **Entry points:** a Dashboard "My Shop" card for SHG_MEMBER (shop name + product count, or "Start selling your products"), and a Navbar "My Shop" link (desktop + mobile drawer) for SHG_MEMBER only.
- **Errors:** backend messages are shown through `FormMessage`; a `Validation failed` response lists each item of `errors[]`.

## Files

Created:
- `frontend/src/lib/sellerApi.js` — every seller endpoint, via `apiFetch` / `apiFetchForm`.
- `frontend/src/app/[locale]/my-shop/page.js`, `my-shop/products/new/page.js`, `my-shop/products/[productId]/edit/page.js`
- `frontend/src/features/MyShop/` — `MyShop.jsx`, `MyShop.module.scss`, `hooks/useSellerGate.js`, `data/myShop.data.js`, and `components/`:
  `ShopForm/` (+`hooks/useShopForm.js`), `ShopManager/` (+`hooks/useShopManager.js`), `ProductCard/` (+`hooks/useProductCard.js`), `ProductForm/` (+`hooks/useProductForm.js`), `ImagePicker/` (+`hooks/useImagePicker.js`), `ProductEditor/` (+`hooks/useProductEditor.js`), `ToggleSwitch/`, `ApiErrorMessage/`, `StatusScreen/`
- `frontend/src/features/Dashboard/components/MyShopCard/` (`MyShopCard.jsx`, `.module.scss`, `hooks/useMyShopCard.js`)
- `frontend/src/messages/{hi,en}/myShop.json`, `frontend/src/messages/{hi,en}/units.json` (unit names + `per.<UNIT>` = "₹{price} / किलो")

Changed:
- `frontend/src/lib/api.js` — errors still throw `Error(message)`; now also carry `error.status` and `error.errors` (array, `[]` if none). Backward compatible.
- `frontend/src/components/Input/Input.jsx` + `.module.scss` — new **optional** props `prefix`, `hint`, `inputMode`, `maxLength`, `min`, `step`, `disabled`; existing callers render as before.
- `frontend/src/components/Navbar/Navbar.jsx` — My Shop link (SHG_MEMBER) in desktop nav + drawer.
- `frontend/src/features/Dashboard/Dashboard.jsx` — renders `MyShopCard` for SHG_MEMBER.
- `frontend/src/i18n/request.js` — `myShop`, `units` added to `namespaces`.
- `docs/marketplace/PLAN.md` — Phase 3 inbox paths `/api/seller/me/inquiries` → `/api/seller/inquiries`; Phase 2b ticked.

## Proof

### Static checks (from `frontend/`)
- `npx tsc --noEmit` → exit 0.
- `npm run build` → "✓ Compiled successfully"; the route table includes `/[locale]/my-shop`, `/[locale]/my-shop/products/new`, `/[locale]/my-shop/products/[productId]/edit`.
- `npm run lint` → `✖ 4 problems (4 errors, 0 warnings)`, all pre-existing `react-hooks/set-state-in-effect`:
  `components/Navbar/Navbar.jsx:19`, `components/SearchableSelect/useSearchableSelect.js:43`, `context/AuthContext.jsx:41`, `features/Home/hooks/useScrollReveal.js:18`. No new file is reported. (The new data-loading effects use a `.then()` + `reloadKey` pattern for this reason.)

### Browser run (Playwright 1.64.1, headless Google Chrome)
Against `npm start` (production build, :3000) + `node src/server.js` (:5000). Scripts were kept out of the repo. Step log: `phase2b-screens/steps.txt`; every `/api/seller` request/response: `phase2b-screens/network-log.json` (Cloudinary cloud name masked).

Data setup: seller B (user 28) already had an empty SellerProfile (id 2, **0 products incl. REMOVED**) from Phase 2a. It was deleted so onboarding could be exercised; the UI then created **SellerProfile 3** for user 28. To screenshot the SUSPENDED state, profile 3 was set to `SUSPENDED` by a DB update and then **restored to `ACTIVE`**.

Observed:
- Logged-out `/hi/my-shop` → `/hi/login?redirect=/my-shop` → after login back on `/hi/my-shop` with the onboarding form.
- Onboarding: `POST /api/seller/profile → 201`; the manager shows the empty state.
- Seller A: `POST /api/seller/products → 201 (id 4)`, then `POST /api/seller/products/4/images → 201` (multipart, 2 images); a `.gif` was rejected client-side with the translated error and only 2 `blob:` previews were shown. Hide + out-of-stock: 2× `PATCH /products/4 → 200` (badges shown), inline confirm shown, "No" kept the product, then both were restored (2× PATCH 200).
- Seller B: `PATCH /profile/me → 200` (renamed), `POST /products → 201 (id 5)` without photos, edit-mode upload `POST /products/5/images → 201`, × `DELETE /products/5/images/8 → 200` (2 → 1 image).
- SUSPENDED: banner shown; Edit shop, Add, Edit, Hide, Stock and Delete are all disabled.
- BUYER (user 29): the not-member screen; 0 "My Shop" links in the header.
- Mobile 390px: `documentElement.scrollWidth - innerWidth = 0` (no horizontal scroll).

DB check (Prisma, after the run) — product created through the UI, with its images:
```
Product 4  sellerId 1  "घर का आम का अचार"  PAPAD_PICKLE_MAKING  price 120  unit PACKET  minOrderQty 2  isAvailable true  status ACTIVE
  ProductImage 6  order 0  https://res.cloudinary.com/<cloud_name>/image/upload/v1796538049/lms/products/bshxzgrn2gooo4gbf6we.png
  ProductImage 7  order 1  https://res.cloudinary.com/<cloud_name>/image/upload/v1796538049/lms/products/ml5zg6umtzyxq1zu3lyf.png
SellerProfile 3  userId 28  "गीता अचार घर"  whatsapp 9829012345  showPhone true  RAJASTHAN  ACTIVE   (renamed later via UI to "गीता अचार और पापड़ घर")
```

### Screenshots (`docs/reports/phase2b-screens/`)
| File | Shows |
|---|---|
| `01-onboarding-form-hi.png` | Onboarding form (seller B), +91 prefix, showPhone explanation, prefilled district/state |
| `02-onboarding-validation-hi.png` | Translated client validation (bad number) |
| `03-onboarded-empty-shop-hi.png` | Manager after onboarding, empty state |
| `04-shop-manager-hi.png`, `07-shop-manager-after-create-hi.png` | Shop manager (seller A) with the new product |
| `05-product-form-validation-hi.png` | Empty product form errors |
| `06-product-form-with-previews-hi.png` | Product form, 2 image previews + rejected .gif error |
| `08-hidden-outofstock-and-inline-delete-confirm-hi.png` | HIDDEN + Out of stock badges, inline delete confirm |
| `09-edit-product-existing-images-hi.png` | Edit page with existing Cloudinary images (×) |
| `10-edit-photos-failed-banner-hi.png` | The `?photosFailed=1` banner |
| `11-dashboard-my-shop-card-hi.png` | Dashboard My Shop card |
| `12-mobile-390-shop-manager-hi.png`, `13-mobile-390-drawer-my-shop-link-hi.png`, `14-mobile-390-product-form-hi.png` | 390px width |
| `15-en-shop-manager.png`, `16-en-edit-product.png` | `/en` |
| `17-not-shg-member-hi.png` | BUYER sees the not-member screen |
| `18-edit-after-image-delete-hi.png` | Edit page after deleting one image |
| `20-suspended-shop-hi.png` | SUSPENDED banner + disabled actions |

Note: in some full-page screenshots the sticky navbar is slightly offset from the top. That comes from how Playwright stitches full-page captures, not from the layout.

## Known gaps
- **The create-flow "photos failed" redirect was not fault-injected.** The redirect target and its banner were verified by opening `?photosFailed=1` directly (screenshot 10); a real upload failure was not forced.
- Backend error messages (e.g. "Validation failed" items, 429, "Your shop is suspended…") come from the API in **English**, even on `/hi`. Client-side validation catches the common cases first, with translated text.
- `SearchableSelect` keeps its hard-coded English "Search..." / "No options found" (pre-existing component, not changed).
- After a "photos failed" redirect the picked photos are not carried over; the seller picks them again on the edit page.
- The edit form sends all fields on PATCH (not only the changed ones); that is harmless for this API.
- The Dashboard card's product count comes from `productCounts.total` (ACTIVE + HIDDEN), loaded once per visit.
- Test data left: product 4 (seller A, 2 images), SellerProfile 3 (user 28, ACTIVE) with product 5 (1 image).
