# Phase 2a — Seller onboarding + "My Shop" product API (backend only)

Branch: `feat/marketplace` · Date: 2026-12-06 · Status: **VERIFIED** (all 11 proofs below passed)

## Scope change vs. PLAN.md

- Phase 2 is split into **2a (this backend)** and **2b (My Shop UI)**.
- All seller endpoints live under one router, **`/api/seller`**. This replaces PLAN.md's earlier `/api/seller/me`, `/api/products/...` paths; §2.4 is updated to match.
- Soft delete **keeps** images (and inquiries); it does not destroy Cloudinary assets. This replaces PLAN.md's earlier "destroy its images".
- A suspended seller is blocked from **every** mutation: product create/update/delete, image upload/delete and profile PATCH. Reads still work.

## Files

| File | Change |
|---|---|
| `Backend/src/routes/seller.routes.js` | New. `router.use(protect, restrictTo("SHG_MEMBER"))`, then 10 routes; `imageUploadLimiter` + `uploadImages` on the image upload only. |
| `Backend/src/controllers/seller.controller.js` | New, thin. `parseId` (positive integer or 400), `assertValid`, `assertNotEmpty` (400 "Nothing to update." on empty PATCH). |
| `Backend/src/services/seller.service.js` | New. `getSellerForUser(userId, { requireActive })`, `createSellerProfile`, `getMySellerProfile` (with `productCounts`), `updateMySellerProfile`. |
| `Backend/src/services/product.service.js` | New. Ownership-scoped CRUD, soft delete, `addProductImages` (cap check before upload, parallel upload, transactional re-check, cleanup on failure), `removeProductImage` (delete + re-number in a transaction, then `deleteImage`). |
| `Backend/src/utils/validators.js` | `+ PRODUCT_UNITS`, `SELLER_PRODUCT_STATUSES`, `normalizeWhatsappNumber`, `validateSellerProfileInput(body, { partial })`, `validateProductInput(body, { partial })`. |
| `Backend/src/middleware/rateLimiter.js` | `+ imageUploadLimiter` (30 per 15 min per IP). |
| `Backend/src/app.js` | Mounts `/api/seller` above the JSON 404. |

No new dependencies, no schema change, no migration.

## Endpoint reference (for Phase 2b)

Base: `/api/seller`. **Every route requires the `token` cookie (`protect`) and role `SHG_MEMBER`.**

- No cookie or invalid session: **401** `"Not authenticated. Please log in."`
- ADMIN / BUYER: **403** `"You do not have permission to perform this action."`
- "seller": the caller must have a SellerProfile, else **404** `"You have not set up your shop yet."`
- "active seller": as above, and a SUSPENDED profile gets **403** `"Your shop is suspended. You can view your shop but cannot add or change products right now."`
- Bad `:productId` / `:imageId` (not a positive integer): **400** `"Invalid product id."` / `"Invalid image id."`
- Someone else's product, a REMOVED product or a non-existent one: **404** `"Product not found."`
- Validation errors: **400** `{ success: false, message: "Validation failed", errors: ["...", ...] }`

| Method | Path | Requires | Request body | Success |
|---|---|---|---|---|
| POST | `/profile` | SHG_MEMBER | JSON `{ shopName, whatsappNumber, bio?, showPhone?, district?, state? }` | **201** `data: SellerProfile`. **409** `"You already have a shop."` |
| GET | `/profile/me` | SHG_MEMBER | — | **200** `data: SellerProfile & { productCounts: { ACTIVE, HIDDEN, total } }`, or `data: null` if not onboarded |
| PATCH | `/profile/me` | active seller | JSON, any subset of the POST fields (`status` is ignored) | **200** `data: SellerProfile` |
| GET | `/products` | seller | — | **200** `data: Product[]` (no REMOVED), newest first |
| GET | `/products/:productId` | seller (owner) | — | **200** `data: Product` |
| POST | `/products` | active seller | JSON `{ title, description, category, price, unit, minOrderQty?, isAvailable?, status? }` | **201** `data: Product` (`images: []`) |
| PATCH | `/products/:productId` | active seller (owner) | JSON, any subset of the POST fields | **200** `data: Product` |
| DELETE | `/products/:productId` | active seller (owner) | — | **200** `data: { id, status: "REMOVED" }` |
| POST | `/products/:productId/images` | active seller (owner) + `imageUploadLimiter` | `multipart/form-data`, 1–4 files in field **`images`** (jpg/jpeg/png/webp, ≤2 MB each); existing + new ≤ 4 | **201** `data: ProductImage[]` (all images of the product, by `order`) |
| DELETE | `/products/:productId/images/:imageId` | active seller (owner) | — | **200** `data: ProductImage[]` (remaining, re-numbered 0..n-1). **404** `"Image not found."` |

### Shapes

```ts
SellerProfile = {
  id: number; userId: number; shopName: string; bio: string | null;
  whatsappNumber: string;           // always 10 digits, e.g. "9876543210"
  showPhone: boolean; district: string; state: string;
  status: "ACTIVE" | "SUSPENDED"; createdAt: string; updatedAt: string;
}
Product = {
  id: number; sellerId: number; title: string; description: string;
  category: Occupation;             // key, translate with the `occupations` namespace
  price: number;                    // whole rupees
  unit: "PIECE" | "KG" | "GRAM" | "LITRE" | "DOZEN" | "PACKET" | "METER";
  minOrderQty: number; isAvailable: boolean;
  status: "ACTIVE" | "HIDDEN";      // REMOVED never returned
  createdAt: string; updatedAt: string;
  images: ProductImage[];           // ordered by `order` asc
}
ProductImage = { id: number; url: string; order: number }   // publicId is never returned
```

### Validation rules (all strings are trimmed before checks and storage)

| Field | Rule | Message |
|---|---|---|
| `shopName` | required on POST, 2–60 chars | "Shop name is required." / "Shop name must be between 2 and 60 characters." |
| `bio` | optional, ≤300 chars; `""` or `null` clears it | "Bio must be at most 300 characters." |
| `whatsappNumber` | required on POST; spaces/dashes and a leading `+91`, `91` (12 digits) or `0` (11 digits) are stripped, then `^[6-9]\d{9}$`; stored as the 10 digits | "Enter a valid 10-digit Indian mobile number for WhatsApp." |
| `showPhone` | JSON boolean, default `true` | "Show phone must be true or false." |
| `district`, `state` | optional on POST (default to the user's own); if sent, 1–100 chars | "District is required." etc. |
| `title` | 3–100 | "Title must be between 3 and 100 characters." |
| `description` | 10–2000 | "Description must be between 10 and 2000 characters." |
| `category` | an `Occupation` key | "A valid category must be selected." |
| `price` | JSON integer 1–1,000,000 (strings are rejected) | "Price must be a whole number between 1 and 1000000." |
| `unit` | a `ProductUnit` key | "A valid unit must be selected." |
| `minOrderQty` | JSON integer ≥1, default 1 | "Minimum order quantity must be a whole number of at least 1." |
| `isAvailable` | JSON boolean, default `true` | "Available must be true or false." |
| `status` | `ACTIVE` or `HIDDEN`; `REMOVED` → use DELETE | "To remove a product, delete it instead." / "Status must be ACTIVE or HIDDEN." |

PATCH validates only the fields present; an empty body is **400** "Nothing to update.".

Image upload errors (all 400): "Unsupported image type. Upload JPG, PNG or WEBP images.", "Image is too large. Maximum size is 2 MB per image.", "Too many images. You can upload at most 4 images.", "Select at least one image to upload.", and "A product can have at most 4 images. This product has N, so you can add M more." Cloudinary failure: 502 "Image upload failed. Please try again."; 429 "Too many image uploads. Please try again in 15 minutes." from the limiter.

## Implementation notes

- **Cap before upload:** `addProductImages` loads the owned product with its images and throws 400 if `existing + files > 4` *before* `uploadImage` is called (`product.service.js`, the `files.length > remaining` check). The DB insert runs in a transaction that re-counts, so two concurrent uploads can't exceed 4.
- **No orphans:** uploads run in parallel with `Promise.allSettled`. If any upload fails, the successful ones are deleted with `deleteImage`. If the DB transaction fails, every uploaded `publicId` is deleted before rethrowing. *This rollback path was reviewed in code but not fault-injected at runtime.*
- **Order:** new images get `max(order) + 1` onward. Deleting an image re-numbers the rest 0..n-1 in the same transaction, then calls `deleteImage` after the row is gone.

## Runtime proof

Server: `PORT=5055 node src/server.js` → `Server running on port 5055`. Its only other output: the existing typeless-module and `pg` sslmode warnings, plus `errorHandler`'s dev-mode stack traces for the intentional 4xx calls. There were **no** Cloudinary warnings. `deleteImage` logs one when a destroy returns anything but `ok`.

Users: `a.jar` = seller A `mkt-test-seller+20261206@example.com` (id 27, logged in with the Phase 1 password). `sellerb.jar` = `mkt-test-sellerb+20261206@example.com` (id 28, registered now as SHG_MEMBER). `buyer.jar` = `mkt-test-buyer+20261206@example.com` (id 29, registered as SHG_MEMBER, then made BUYER by a DB update). `B=http://localhost:5055/api/seller`. The Cloudinary cloud name is shown as `<cloud_name>`.

```
-- DB: prisma.user.update({ where: { id: 29, email: "mkt-test-buyer+20261206@example.com" }, data: { role: "BUYER" } })
{ "id": 29, "email": "mkt-test-buyer+20261206@example.com", "role": "BUYER" }
```

### 1. GET /profile/me before onboarding

```
$ curl -b a.jar $B/profile/me
{"success":true,"data":null}  [HTTP 200]
```

### 2. Create profile: invalid number, valid "+91 98765 43210", duplicate

```
$ curl -b a.jar -d '{"shopName":"Asha Handicrafts","whatsappNumber":"12345"}' $B/profile
{"success":false,"message":"Validation failed","errors":["Enter a valid 10-digit Indian mobile number for WhatsApp."]}  [HTTP 400]
$ curl -b a.jar -d '{"shopName":"Asha Handicrafts","bio":"Handmade baskets and pottery from our SHG.","whatsappNumber":"+91 98765 43210"}' $B/profile
{"success":true,"data":{"id":1,"userId":27,"shopName":"Asha Handicrafts","bio":"Handmade baskets and pottery from our SHG.","whatsappNumber":"9876543210","showPhone":true,"district":"Test District","state":"RAJASTHAN","status":"ACTIVE",...}}  [HTTP 201]
$ curl -b a.jar -d '{"shopName":"Asha Handicrafts","whatsappNumber":"+91 98765 43210"}' $B/profile
{"success":false,"message":"You already have a shop.","errors":[]}  [HTTP 409]
```

District/state defaulted to the user's own. Seller B onboarded with `"whatsappNumber":"09123456789","showPhone":false` → 201, stored `"9123456789"` (seller id 2).

Profile PATCH: `{"bio":"Updated bio","status":"SUSPENDED","whatsappNumber":"919876543210"}` → 200, `bio` updated, number `9876543210`, **status still `ACTIVE`** (ignored). `{}` → 400 "Nothing to update.".

### 3. BUYER → 403

```
$ curl -b buyer.jar -d '{"shopName":"Buyer Shop","whatsappNumber":"9876543211"}' $B/profile
{"success":false,"message":"You do not have permission to perform this action.","errors":[]}  [HTTP 403]
```

### 4. Products

```
$ curl -b a.jar -d '{"title":"  Handwoven Bamboo Basket  ","description":"Sturdy bamboo basket woven by hand by our SHG members.","category":"BASKET_MAKING","price":350,"unit":"PIECE","minOrderQty":2}' $B/products
{"success":true,"data":{"id":1,"sellerId":1,"title":"Handwoven Bamboo Basket",...,"minOrderQty":2,"isAvailable":true,"status":"ACTIVE",...,"images":[]}}  [HTTP 201]
$ curl -b a.jar -d '{"title":"Mango Pickle","description":"Homemade raw mango pickle in mustard oil.","category":"PAPAD_PICKLE_MAKING","price":180,"unit":"KG","isAvailable":true}' $B/products
{"success":true,"data":{"id":2,...,"minOrderQty":1,...}}  [HTTP 201]
$ curl -b a.jar -d '{"title":"Bad","description":"short","category":"JEWELLERY","price":0,"unit":"BOX","minOrderQty":0}' $B/products
{"success":false,"message":"Validation failed","errors":["Description must be between 10 and 2000 characters.","A valid category must be selected.","Price must be a whole number between 1 and 1000000.","A valid unit must be selected.","Minimum order quantity must be a whole number of at least 1."]}  [HTTP 400]
$ curl -b a.jar $B/products/abc   →  {"success":false,"message":"Invalid product id.","errors":[]}  [HTTP 400]
$ curl -b a.jar $B/products/0     →  {"success":false,"message":"Invalid product id.","errors":[]}  [HTTP 400]
```

### 5. Images: 3 OK, +2 rejected without calling Cloudinary, .txt rejected

`cld.mjs list` lists Cloudinary assets under `lms/products` through the Admin API. Before the test: `lms/products assets: 0`.

```
$ curl -b a.jar -F images=@img1.png -F images=@img2.png -F images=@img3.png $B/products/1/images
{"success":true,"data":[{"id":1,"url":"https://res.cloudinary.com/<cloud_name>/image/upload/v1796537207/lms/products/jysjzkhmlb2kjtgngmra.png","order":0},{"id":2,...umvhiuafxufjp6cd9cm4.png","order":1},{"id":3,...t5ukur6ydf09la2tio0q.png","order":2}]}  [HTTP 201]
lms/products assets: 3
$ curl -b a.jar -F images=@img4.png -F images=@img5.png $B/products/1/images
{"success":false,"message":"A product can have at most 4 images. This product has 3, so you can add 1 more.","errors":[]}  [HTTP 400]
lms/products assets: 3          <- unchanged: Cloudinary was not called
$ curl -b a.jar -F images=@notes.txt $B/products/1/images
{"success":false,"message":"Unsupported image type. Upload JPG, PNG or WEBP images.","errors":[]}  [HTTP 400]
$ curl -b a.jar -X POST $B/products/1/images      (no files)
{"success":false,"message":"Select at least one image to upload.","errors":[]}  [HTTP 400]
$ curl -b a.jar -F images=@img4.png $B/products/2/images
{"success":true,"data":[{"id":4,"url":"...kfws2nzwta7xwhttqdzj.png","order":0}]}  [HTTP 201]
```

Uploaded URL loads: `curl -o /dev/null -w '%{http_code} %{content_type}'` → `200 image/png`. Limiter headers on the route: `RateLimit-Policy: 30;w=900`.

### 6. Delete image 2 (the middle one): re-numbered, Cloudinary asset gone

```
DB before: [{id:1,order:0,publicId:".../jysjzkhmlb2kjtgngmra"},{id:2,order:1,publicId:".../umvhiuafxufjp6cd9cm4"},{id:3,order:2,publicId:".../t5ukur6ydf09la2tio0q"}]
$ curl -b a.jar -X DELETE $B/products/1/images/2
{"success":true,"data":[{"id":1,"url":"...jysjzkhmlb2kjtgngmra.png","order":0},{"id":3,"url":"...t5ukur6ydf09la2tio0q.png","order":1}]}  [HTTP 200]
DB after:  [{id:1,order:0,...},{id:3,order:1,...}]
cld.mjs exists: lms/products/umvhiuafxufjp6cd9cm4 -> not found 404
                lms/products/jysjzkhmlb2kjtgngmra -> exists
$ curl -b a.jar -X DELETE $B/products/1/images/4     (image of another product)
{"success":false,"message":"Image not found.","errors":[]}  [HTTP 404]
```

No `Cloudinary destroy ... returned`/`failed` line in the server log, so destroy returned `ok`.

### 7. Status changes and soft delete (on a disposable product 3)

```
$ curl -b a.jar -d '{"title":"Clay Diya Set",...,"category":"POTTERY","price":120,"unit":"DOZEN"}' $B/products   → 201 id 3
$ curl -b a.jar -F images=@img5.png $B/products/3/images                                       → 201 image id 5
$ curl -b a.jar -X PATCH -d '{"status":"HIDDEN","price":99,"isAvailable":false}' $B/products/3
{"success":true,"data":{"id":3,...,"price":99,...,"isAvailable":false,"status":"HIDDEN",...}}  [HTTP 200]
$ curl -b a.jar -X PATCH -d '{"status":"REMOVED"}' $B/products/3
{"success":false,"message":"Validation failed","errors":["To remove a product, delete it instead."]}  [HTTP 400]
$ curl -b a.jar -X PATCH -d '{"price":"abc","title":""}' $B/products/3
{"success":false,"message":"Validation failed","errors":["Title is required.","Price must be a whole number between 1 and 1000000."]}  [HTTP 400]
$ curl -b a.jar $B/profile/me
{...,"productCounts":{"ACTIVE":2,"HIDDEN":1,"total":3}}  [HTTP 200]
$ curl -b a.jar -X DELETE $B/products/3
{"success":true,"data":{"id":3,"status":"REMOVED"}}  [HTTP 200]
$ curl -b a.jar $B/products
{"success":true,"data":[{"id":2,"title":"Mango Pickle",...},{"id":1,"title":"Handwoven Bamboo Basket",...}]}  [HTTP 200]   <- 3 absent, newest first
$ curl -b a.jar $B/products/3            → {"success":false,"message":"Product not found.","errors":[]}  [HTTP 404]
$ curl -b a.jar -X DELETE $B/products/3  → {"success":false,"message":"Product not found.","errors":[]}  [HTTP 404]
DB: {"id":3,"status":"REMOVED","images":[{"id":5,"publicId":"lms/products/veouoyzuxvthptm0smfp"}]}   <- image kept
```

### 8. Seller B on seller A's product 1 → 404 each

```
GET    $B/products/1              → {"success":false,"message":"Product not found.","errors":[]}  [HTTP 404]
PATCH  $B/products/1 {"price":1}  → {"success":false,"message":"Product not found.","errors":[]}  [HTTP 404]
DELETE $B/products/1              → {"success":false,"message":"Product not found.","errors":[]}  [HTTP 404]
POST   $B/products/1/images       → {"success":false,"message":"Product not found.","errors":[]}  [HTTP 404]
DELETE $B/products/1/images/1     → {"success":false,"message":"Product not found.","errors":[]}  [HTTP 404]
GET    $B/products                → {"success":true,"data":[]}  [HTTP 200]
```

### 9. Suspension (D5, direct DB update)

```
-- prisma.sellerProfile.update({ where: { id: 1, userId: 27 }, data: { status: "SUSPENDED" } })
{"id":1,"userId":27,"status":"SUSPENDED"}
POST   $B/products         → {"success":false,"message":"Your shop is suspended. You can view your shop but cannot add or change products right now.","errors":[]}  [HTTP 403]
PATCH  $B/products/1       → same 403
POST   $B/products/1/images→ same 403
PATCH  $B/profile/me       → same 403
GET    $B/products         → [HTTP 200]
GET    $B/profile/me       → {"success":true,"data":{...,"status":"SUSPENDED",...,"productCounts":{"ACTIVE":2,"HIDDEN":0,"total":2}}}  [HTTP 200]
-- prisma.sellerProfile.update({ where: { id: 1, userId: 27 }, data: { status: "ACTIVE" } })
{"id":1,"userId":27,"status":"ACTIVE"}
```

### 10. No cookie → 401

```
GET  $B/products    → {"success":false,"message":"Not authenticated. Please log in.","errors":[]}  [HTTP 401]
POST $B/profile     → same 401
GET  $B/profile/me  → same 401
```

### 11. Tests and boot

- `node --test "src/**/*.test.js"` (Backend): `tests 13, pass 13, fail 0`, run both before and after the proofs.
- The server booted cleanly (see the top of this section).

## Test data left for Phase 2b

| What | Id / value |
|---|---|
| Seller A user | `mkt-test-seller+20261206@example.com`, user id **27**, password `TestPass123` |
| Seller A profile | SellerProfile id **1**, "Asha Handicrafts", `ACTIVE` |
| Product | id **1** "Handwoven Bamboo Basket", ACTIVE, images id 1 (order 0), id 3 (order 1) |
| Product | id **2** "Mango Pickle", ACTIVE, image id 4 (order 0) |
| Product | id 3 "Clay Diya Set", **REMOVED** (its image row and asset were deleted in cleanup) |
| Seller B | `mkt-test-sellerb+20261206@example.com`, user id 28, SellerProfile id 2 (`showPhone: false`), no products |
| Buyer | `mkt-test-buyer+20261206@example.com`, user id 29, role BUYER |

All test users use password `TestPass123`. Delete users 27, 28 and 29 at the end of the marketplace work; the cascade removes their profiles, products and image rows. First delete the 3 Cloudinary assets below.

**Cloudinary:** the disposable image `lms/products/veouoyzuxvthptm0smfp` was deleted (`deleteImage` → `ok`) and its row removed (`prisma.productImage.delete({ where: { id: 5, productId: 3 } })`). The deleted test image `umvhiuafxufjp6cd9cm4` is gone (step 6). Remaining under `lms/products`: `jysjzkhmlb2kjtgngmra`, `t5ukur6ydf09la2tio0q`, `kfws2nzwta7xwhttqdzj`. They are kept on purpose for the Phase 2b UI, and that is exactly the set the DB references.
