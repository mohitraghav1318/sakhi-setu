# Phase 3a — Public marketplace + inquiries API (backend only)

Branch: `feat/marketplace` · Date: 2026-12-06 · Status: **VERIFIED** (all 10 proofs below passed)

## Scope change vs. PLAN.md

- Phase 3 is split into **3a (this backend)** and **3b (marketplace, product, shop and inbox UI)**.
- The public inquiry endpoint is **`POST /api/marketplace/inquiries`**, not `/api/inquiries`. All public routes live in one router.
- The inquiry body takes **exactly one** of `productId` / `sellerId`. The old plan required `sellerId`; when `productId` is sent, the server now derives the seller from it.
- New endpoint `GET /api/marketplace/categories` for filter chips.
- `GET /api/seller/profile/me` gains `newInquiryCount`.
- A SUSPENDED seller can still read and update inquiries (2a blocked every mutation for suspended sellers; inquiry status is the exception).
- **Test data correction:** seller B (user 28) is **SellerProfile 3**, not 2 as the 2a report says. Profile 2 no longer exists; profile 3 was created during 2b testing. There is also **SellerProfile 4** (user 30, "Ctrl Fc", Meerut, `showPhone: false`) with product 6 "Football". It is not one of the listed test users, so it was only read, never modified.

## Files

| File | Change |
|---|---|
| `Backend/src/routes/marketplace.routes.js` | New. Public router (no `protect`); `inquiryLimiter` on `POST /inquiries` only. |
| `Backend/src/controllers/marketplace.controller.js` | New, thin. Query validation + defaults, id parsing, honeypot short-circuit. |
| `Backend/src/services/marketplace.service.js` | New. `PUBLIC_PRODUCT_WHERE` (`status ACTIVE` + `seller.status ACTIVE`) used by **every** query; explicit `PUBLIC_SELLER_SELECT`; `toPublicSeller` nulls `whatsappNumber` when `showPhone` is false; list / detail / shop / category counts / `createInquiry`. |
| `Backend/src/services/inquiry.service.js` | New. Seller inbox list, status update scoped by `sellerId` (404 otherwise), `countNewInquiries`. |
| `Backend/src/controllers/seller.controller.js` | `+ listMyInquiries`, `updateMyInquiry` (use `getSellerForUser` **without** `requireActive`). |
| `Backend/src/routes/seller.routes.js` | `+ GET /inquiries`, `PATCH /inquiries/:inquiryId`. |
| `Backend/src/services/seller.service.js` | `getMySellerProfile` adds `newInquiryCount`. |
| `Backend/src/utils/validators.js` | `+ MARKETPLACE_SORTS`, `MARKETPLACE_MAX_LIMIT`, `INQUIRY_STATUSES`, `toPositiveInt`, `validateMarketplaceQuery`, `validateInquiryInput`, `validateInquiryStatus`. |
| `Backend/src/middleware/rateLimiter.js` | `+ inquiryLimiter` (5 per hour per IP, same `buildLimiter` JSON shape). |
| `Backend/src/app.js` | Mounts `/api/marketplace` above the JSON 404. |

No new dependencies, no schema change, no migration.

## Endpoint reference (for Phase 3b)

Errors always use `{ success: false, message, errors: string[] }`. Validation errors are **400** `message: "Validation failed"` with the list in `errors`. Unknown `/api/*` → 404 `{ success: false, message: "Route not found" }`.

### Public — base `/api/marketplace`, no cookie needed

**Visibility:** only products with `status ACTIVE` whose seller is `ACTIVE`. HIDDEN / REMOVED products, and every product of a SUSPENDED seller, behave as if they don't exist (404 / absent).

| Method | Path | Query / body | Success | Errors |
|---|---|---|---|---|
| GET | `/products` | `q`, `category`, `state`, `district`, `sort`, `page`, `limit` (all optional, see below) | **200** `data: ProductPage` | 400 validation |
| GET | `/products/:productId` | — | **200** `data: ProductDetail` | 400 `"Invalid product id."`; 404 `"Product not found."` |
| GET | `/shops/:sellerId` | — | **200** `data: Shop` | 400 `"Invalid shop id."`; 404 `"Shop not found."` (missing or SUSPENDED) |
| GET | `/categories` | — | **200** `data: { category, count }[]` (count > 0 only, highest count first) | — |
| POST | `/inquiries` | JSON `InquiryInput` (see below) | **201** `data: { id, createdAt }` | 400 validation; 404 `"Product not found."` / `"Shop not found."`; 429 `"Too many inquiries. Please try again in an hour."` |

**List query params** (empty string = not sent):

| Param | Rule | Error message |
|---|---|---|
| `q` | trimmed; case-insensitive *contains* on title **or** description; ≤100 chars | "Search text must be at most 100 characters." |
| `category` | an `Occupation` key | "A valid category must be selected." |
| `state` | case-insensitive **exact** match on the seller's state key (e.g. `RAJASTHAN`, `uttar_pradesh`); ≤100 | "State must be at most 100 characters." |
| `district` | case-insensitive *contains* on the seller's district; ≤100 | "District must be at most 100 characters." |
| `sort` | `newest` (default) / `price_asc` / `price_desc` | "Sort must be newest, price_asc or price_desc." |
| `page` | integer ≥1, default 1 | "Page must be a whole number of at least 1." |
| `limit` | integer 1–24, default 12 | "Limit must be a whole number between 1 and 24." |

A repeated param (`?q=a&q=b`) is rejected as "… must be text.". Several errors are returned together.

**Ordering:** `newest` = available (`isAvailable: true`) first, then newest, then id desc. `price_asc` / `price_desc` sort by price only (out-of-stock items are mixed in), tie-break id desc. The shop page and `moreFromShop` use the `newest` order.

**Inquiry input:**

| Field | Rule | Error message |
|---|---|---|
| `productId` / `sellerId` | **exactly one**; positive integer (JSON number or digit string). With `productId` the seller is derived from the product. | "Send exactly one of productId or sellerId." / "Invalid product id." / "Invalid seller id." |
| `buyerName` | trimmed, 2–60 | "Name is required." / "Name must be between 2 and 60 characters." |
| `buyerPhone` | spaces/dashes and a leading `+91`, `91` (12 digits) or `0` (11 digits) stripped, then `^[6-9]\d{9}$`; stored as 10 digits | "Enter a valid 10-digit Indian mobile number." |
| `message` | trimmed, 5–500 | "Message is required." / "Message must be between 5 and 500 characters." |
| `website` | **honeypot**: render it as a hidden input and always send `""`. If non-empty, the API returns a normal-looking 201 with a random id and saves nothing. | — |

Every POST counts toward the limit (5 per hour per IP), including 400s and 404s, so validate on the client first.

### Seller inbox — base `/api/seller` (cookie, `SHG_MEMBER`, must have a profile)

Same auth errors as Phase 2a: 401 `"Not authenticated. Please log in."`, 403 `"You do not have permission to perform this action."`, 404 `"You have not set up your shop yet."`. **SUSPENDED sellers are allowed** on both routes.

| Method | Path | Query / body | Success | Errors |
|---|---|---|---|---|
| GET | `/inquiries` | optional `?status=NEW\|CONTACTED\|CLOSED` | **200** `data: InboxInquiry[]`, newest first | 400 "Status must be NEW, CONTACTED or CLOSED." |
| PATCH | `/inquiries/:inquiryId` | JSON `{ status: "NEW" \| "CONTACTED" \| "CLOSED" }` | **200** `data: InboxInquiry` | 400 `"Invalid inquiry id."` / status message; 404 `"Inquiry not found."` (missing or another seller's) |
| GET | `/profile/me` | — | as 2a, plus `newInquiryCount: number` (status NEW) | — |

### Shapes

```ts
PublicSeller = {
  id: number; shopName: string; bio: string | null;
  district: string; state: string;            // state is a key, translate with `states`
  showPhone: boolean;
  whatsappNumber: string | null;              // 10 digits; null whenever showPhone is false
  createdAt: string;
}
Image = { id: number; url: string; order: number }   // never publicId

ProductCard = {                                // list items, shop products, moreFromShop
  id: number; title: string; description: string;
  category: Occupation; price: number; unit: ProductUnit;
  minOrderQty: number; isAvailable: boolean; createdAt: string;
  images: Image[];                             // 0 or 1 item: the first image (lowest order)
}
ProductPage = {
  items: (ProductCard & { seller: PublicSeller })[];
  page: number; limit: number; total: number; totalPages: number;  // totalPages 0 when total 0
}
ProductDetail = ProductCard & {
  images: Image[];                             // ALL images, ordered by `order`
  seller: PublicSeller;
  moreFromShop: ProductCard[];                 // ≤4 other public products of the same seller, no `seller` key
}
Shop = PublicSeller & { products: ProductCard[] }   // all public products, no `seller` key

InboxInquiry = {
  id: number; buyerName: string; buyerPhone: string;   // 10 digits
  message: string; status: "NEW" | "CONTACTED" | "CLOSED"; createdAt: string;
  product: { id: number; title: string; firstImageUrl: string | null } | null;  // null for shop-level inquiries
}
```

Note: `product` in `InboxInquiry` is returned even if that product is now HIDDEN/REMOVED (it's the seller's own data). Link to `/my-shop/products/:id/edit`, not the public page, or handle the public 404.

## Runtime proof

Setup: from `Backend/`, `NODE_OPTIONS=--dns-result-order=ipv4first PORT=5055 node src/server.js` against the Neon DB → `Server running on port 5055`. DB checks ran from `Backend/` with `node --env-file=.env`. (The first DB check was run without dotenv, because `src/config/db.js` doesn't load `.env` itself, and hit `127.0.0.1:5432`; it was rerun correctly.) `M=http://localhost:5055/api/marketplace`. `a.jar` = seller A (user 27, profile 1) and `b.jar` = seller B (user 28, profile 3), both logged in via `/api/auth/login` (200). The Cloudinary cloud name is shown as `<cloud_name>`.

Extra test data created through the seller API for these proofs (seller A): **product 7** "Test Jute Bag (hidden)" `HANDICRAFTS` `status: HIDDEN`, and **product 8** "Test Clay Pot (out of stock)" `POTTERY` `isAvailable: false`, no images. Product 3 is the existing REMOVED one.

### 1. Default list: only public products

```
$ curl $M/products          [HTTP 200]
{"total":6,"page":1,"limit":12,"totalPages":1,"items":[
  {"id":6,"title":"Football","isAvailable":true,"images":1,"seller":4},
  {"id":5,"title":"नींबू का अचार","isAvailable":true,"images":1,"seller":3},
  {"id":4,"title":"घर का आम का अचार","isAvailable":true,"images":1,"seller":1},
  {"id":2,"title":"Mango Pickle","isAvailable":true,"images":1,"seller":1},
  {"id":1,"title":"Handwoven Bamboo Basket","isAvailable":true,"images":1,"seller":1},
  {"id":8,"title":"Test Clay Pot (out of stock)","isAvailable":false,"images":0,"seller":1}]}
ids 3 (REMOVED) / 7 (HIDDEN) present?  {"has3":false,"has7":false}
```

(The item list is reduced by `jq`; `images` is the array length.) Product 8 is the newest but is listed last because it is out of stock. Product 1 has 2 images, and the list returns only 1.

### 2. Filters, sort, pagination, invalid params

```
GET /products?q=%20%20PICKLE%20   → total 1: [2 "Mango Pickle"]                              [HTTP 200]
GET /products?q=mustard           → total 1: [2 "Mango Pickle"]  (matched description only)   [HTTP 200]
GET /products?category=POTTERY    → total 1: [8]                                              [HTTP 200]
GET /products?state=uttar_pradesh → total 1: [6, state "UTTAR_PRADESH"]                       [HTTP 200]
GET /products?district=meer       → total 1: [6, district "Meerut"]                           [HTTP 200]
GET /products?sort=price_asc      → [[8,60,false],[5,90,true],[4,120,true],[2,180,true],[1,350,true],[6,499,true]]  [HTTP 200]
GET /products?sort=price_desc     → [[6,499],[1,350],[2,180],[4,120],[5,90],[8,60]]           [HTTP 200]
GET /products?limit=1&page=2      → {"page":2,"limit":1,"total":6,"totalPages":6,"ids":[5]}   [HTTP 200]
GET /products?category=JEWELLERY_X → {"success":false,"message":"Validation failed","errors":["A valid category must be selected."]}  [HTTP 400]
GET /products?limit=100           → {"success":false,"message":"Validation failed","errors":["Limit must be a whole number between 1 and 24."]}  [HTTP 400]
GET /products?sort=cheap&page=0   → {...,"errors":["Sort must be newest, price_asc or price_desc.","Page must be a whole number of at least 1."]}  [HTTP 400]
GET /products?q=<101 × "a">       → {...,"errors":["Search text must be at most 100 characters."]}  [HTTP 400]
```

The `price_asc` result shows that out-of-stock product 8 is first by price, so a price sort ignores availability. Page 2 at limit 1 is id 5, the second item of the default order.

### 3. `showPhone=false` → `whatsappNumber: null` (seller B via their own PATCH)

```
-- before:  GET /products/5 → {"product":5,"seller":{"id":3,"showPhone":true,"whatsappNumber":"9829012345"}}
$ curl -b b.jar -X PATCH -d '{"showPhone":false}' /api/seller/profile/me   → {"id":3,"showPhone":false}  [HTTP 200]
$ curl $M/products/5  → {"product":5,"seller":{"id":3,"showPhone":false,"whatsappNumber":null}}      [HTTP 200]
$ curl $M/shops/3     → {"id":3,"shopName":"गीता अचार और पापड़ घर","showPhone":false,"whatsappNumber":null,"products":[5]}  [HTTP 200]
$ curl "$M/products?state=RAJASTHAN"  (seller 3's item) → [{"id":3,"showPhone":false,"whatsappNumber":null}]
$ curl -b b.jar -X PATCH -d '{"showPhone":true}' /api/seller/profile/me    → [HTTP 200]   (restored)
-- after:   GET /shops/3 → {"id":3,"showPhone":true,"whatsappNumberPresent":true,"digits":10}
```

### 4. Detail + `moreFromShop`; no `email` / `userId` / `publicId` anywhere

```
$ curl $M/products/1
{"id":1,"title":"Handwoven Bamboo Basket","status_present":false,
 "images":[{"id":1,"url":"https://res.cloudinary.com/<cloud_name>/.../jysjzkhmlb2kjtgngmra.png","order":0},
           {"id":3,"url":"https://res.cloudinary.com/<cloud_name>/.../t5ukur6ydf09la2tio0q.png","order":1}],
 "seller":["bio","createdAt","district","id","shopName","showPhone","state","whatsappNumber"],
 "moreFromShop":[{"id":4,...,"isAvailable":true,"images":1,"hasSeller":false},
                 {"id":2,"title":"Mango Pickle","isAvailable":true,"images":1,"hasSeller":false},
                 {"id":8,"title":"Test Clay Pot (out of stock)","isAvailable":false,"images":0,"hasSeller":false}]}
top-level keys: ["category","createdAt","description","id","images","isAvailable","minOrderQty","moreFromShop","price","seller","title","unit"]

$ grep -o -i -E 'email|userId|publicId' <file> | wc -l      (11 saved public payloads)
d1.json: 0   det2.json: 0   det4.json: 0   det5.json: 0   det6.json: 0   det8.json: 0
all1.json (/products): 0   all2.json (/shops/1): 0   all3.json (/shops/3): 0
all4.json (/categories): 0   all5.json (/products?limit=24&sort=price_asc): 0
```

`moreFromShop` excludes product 1 itself and HIDDEN product 7.

### 5. Suspend seller A (D5, direct DB update) → everything of theirs disappears

```
-- prisma.sellerProfile.update({ where: { id: 1, userId: 27 }, data: { status: "SUSPENDED" } })
{"id":1,"userId":27,"status":"SUSPENDED"}
$ curl $M/products       → {"total":2,"ids":[6,5],"sellers":[3,4]}
$ curl $M/products/1     → {"success":false,"message":"Product not found.","errors":[]}  [HTTP 404]
$ curl $M/shops/1        → {"success":false,"message":"Shop not found.","errors":[]}  [HTTP 404]
$ POST $M/inquiries {"productId":1,...} → {"success":false,"message":"Product not found.","errors":[]}  [HTTP 404]
$ POST $M/inquiries {"sellerId":1,...}  → {"success":false,"message":"Shop not found.","errors":[]}  [HTTP 404]
$ curl $M/categories     → [{"category":"PAPAD_PICKLE_MAKING","count":1},{"category":"RETAIL_SHOP","count":1}]
-- prisma.sellerProfile.update({ where: { id: 1, userId: 27 }, data: { status: "ACTIVE" } })
{"id":1,"userId":27,"status":"ACTIVE"}
$ curl $M/products → {"total":6};  GET /products/1 [HTTP 200]
```

### 6. Inquiries: create, validation, honeypot

Each group used its own `X-Forwarded-For` test IP (`203.0.113.x`) so the 5/hour limit wouldn't mix the proofs. `trust proxy 1` makes `req.ip` come from that header.

```
-- inquiry.count(): 0
POST {"productId":5,"buyerName":"  Ravi Kumar ","buyerPhone":"+91 98765 00001","message":"Do you deliver to Jaipur? Need 5 kg."}
  → {"success":true,"data":{"id":1,"createdAt":"2026-12-06T07:14:00.288Z"}}  [HTTP 201]
POST {"sellerId":1,"buyerName":"Sunita Devi","buyerPhone":"09876500002","message":"Can you make 20 baskets for a wedding?"}
  → {"success":true,"data":{"id":2,"createdAt":"2026-12-06T07:14:00.512Z"}}  [HTTP 201]
POST {"productId":1,"sellerId":1,...} → {"success":false,"message":"Validation failed","errors":["Send exactly one of productId or sellerId."]}  [HTTP 400]
POST {no ids,...}                     → same message  [HTTP 400]
POST {"productId":2,...,"buyerPhone":"12345"} → {...,"errors":["Enter a valid 10-digit Indian mobile number."]}  [HTTP 400]
POST {"productId":"abc","buyerName":"R",...,"message":"hi"} → {...,"errors":["Invalid product id.","Name must be between 2 and 60 characters.","Message must be between 5 and 500 characters."]}  [HTTP 400]
-- inquiry.count(): 2
POST {"productId":2,"buyerName":"Spam Bot",...,"website":"http://spam.example"}
  → {"success":true,"data":{"id":20017,"createdAt":"2026-12-06T07:14:01.917Z"}}  [HTTP 201]
-- inquiry.count(): 2            <- honeypot: nothing saved
DB: [{"id":1,"sellerId":3,"productId":5,"buyerName":"Ravi Kumar","buyerPhone":"9876500001","status":"NEW"},
     {"id":2,"sellerId":1,"productId":null,"buyerName":"Sunita Devi","buyerPhone":"9876500002","status":"NEW"}]
```

Inquiry 1 sent only `productId: 5`, and the row has `sellerId: 3`, the seller derived from the product. The name and phone were trimmed and normalised. The response is only `{ id, createdAt }`.

### 7. Rate limit: 6th inquiry in an hour from one IP → 429

All six from `X-Forwarded-For: 203.0.113.20`. The test loop used a 0-indexed array in zsh, which is 1-indexed. So request #1 went out with an **empty body** (400, still counted by the limiter), and the sixth prepared message was never sent. The proof still holds: the 6th request was refused.

```
#1 {"success":false,"message":"Validation failed","errors":["Send exactly one of productId or sellerId.","Name is required.","Enter a valid 10-digit Indian mobile number.","Message is required."]}  [HTTP 400]
#2 {"success":true,"data":{"id":3,...}}  [HTTP 201]
#3 {"success":true,"data":{"id":4,...}}  [HTTP 201]
#4 {"success":true,"data":{"id":5,...}}  [HTTP 201]
#5 {"success":true,"data":{"id":6,...}}  [HTTP 201]
#6 {"success":false,"message":"Too many inquiries. Please try again in an hour.","errors":[]}  [HTTP 429]
RateLimit-Policy: 5;w=3600   RateLimit-Limit: 5   RateLimit-Remaining: 0   RateLimit-Reset: 3599
-- other IP (203.0.113.21) still allowed: {"success":true,"data":{"id":7,...}}  [HTTP 201]
-- inquiry.count(): 7
```

The limiter is in memory, so a server restart resets it. The server was stopped after the proofs.

### 8. Seller inbox

```
$ curl -b a.jar /api/seller/profile/me → {"id":1,"productCounts":{"ACTIVE":4,"HIDDEN":1,"total":5},"newInquiryCount":5}
$ curl -b a.jar /api/seller/inquiries
[{"id":6,"status":"NEW","buyerName":"Pooja Verma","buyerPhone":"9876500014","product":{"id":8,"title":"Test Clay Pot (out of stock)","firstImageUrl":null}},
 {"id":5,"status":"NEW","buyerName":"Kavita",...,"product":{"id":4,"title":"घर का आम का अचार","firstImageUrl":"https://res.cloudinary.com/<cloud_name>/.../bshxzgrn2gooo4gbf6we.png"}},
 {"id":4,"status":"NEW","buyerName":"Arjun Singh",...,"product":{"id":2,"title":"Mango Pickle","firstImageUrl":".../kfws2nzwta7xwhttqdzj.png"}},
 {"id":3,"status":"NEW","buyerName":"Meena Sharma",...,"product":{"id":1,"title":"Handwoven Bamboo Basket","firstImageUrl":".../jysjzkhmlb2kjtgngmra.png"}},
 {"id":2,"status":"NEW","buyerName":"Sunita Devi","buyerPhone":"9876500002","product":null}]
$ curl -b b.jar /api/seller/inquiries → [{"id":7,"status":"NEW","product":5},{"id":1,"status":"NEW","product":5}]    <- only B's own
$ curl -b a.jar -X PATCH -d '{"status":"CONTACTED"}' /api/seller/inquiries/3
{"success":true,"data":{"id":3,"buyerName":"Meena Sharma","buyerPhone":"9876500011","message":"Need 10 baskets, what is the bulk price?","status":"CONTACTED","createdAt":"2026-12-06T07:14:16.171Z","product":{"id":1,"title":"Handwoven Bamboo Basket","firstImageUrl":"..."}}}  [HTTP 200]
$ ?status=NEW       → [{"id":6},{"id":5},{"id":4},{"id":2}] (all NEW)
$ ?status=CONTACTED → [{"id":3,"status":"CONTACTED"}]
$ profile/me        → {"newInquiryCount":4}
$ curl -b b.jar -X PATCH -d '{"status":"CLOSED"}' /api/seller/inquiries/3 → {"success":false,"message":"Inquiry not found.","errors":[]}  [HTTP 404]
$ PATCH /inquiries/9999 (A)            → "Inquiry not found."  [HTTP 404]
$ PATCH /inquiries/3 {"status":"DONE"} → {"success":false,"message":"Validation failed","errors":["Status must be NEW, CONTACTED or CLOSED."]}  [HTTP 400]
$ PATCH /inquiries/abc                 → {"success":false,"message":"Invalid inquiry id.","errors":[]}  [HTTP 400]
$ GET /inquiries?status=OPEN           → "Validation failed" ["Status must be NEW, CONTACTED or CLOSED."]  [HTTP 400]
$ GET /inquiries (no cookie)           → {"success":false,"message":"Not authenticated. Please log in.","errors":[]}  [HTTP 401]
-- suspended seller can still use the inbox:
-- prisma.sellerProfile.update({ where: { id: 1, userId: 27 }, data: { status: "SUSPENDED" } }) → {"id":1,"userId":27,"status":"SUSPENDED"}
GET /seller/inquiries [HTTP 200];  PATCH /seller/inquiries/4 {"status":"CLOSED"} → {"id":4,"status":"CLOSED"} [HTTP 200]
-- prisma.sellerProfile.update({ where: { id: 1, userId: 27 }, data: { status: "ACTIVE" } }) → {"id":1,"userId":27,"status":"ACTIVE"}
$ profile/me → {"status":"ACTIVE","newInquiryCount":3}
```

### 9. `/categories` matches the list totals

```
$ curl $M/categories
[{"category":"PAPAD_PICKLE_MAKING","count":3},{"category":"BASKET_MAKING","count":1},{"category":"POTTERY","count":1},{"category":"RETAIL_SHOP","count":1}]
PAPAD_PICKLE_MAKING: categories=3  list total=3  MATCH
BASKET_MAKING: categories=1  list total=1  MATCH
POTTERY: categories=1  list total=1  MATCH
RETAIL_SHOP: categories=1  list total=1  MATCH
sum of category counts=6  GET /products total=6
```

HANDICRAFTS (only the HIDDEN product 7) is absent. Also checked: `GET $M/nope` → 404 "Route not found"; `/products/0` → 400 "Invalid product id."; `/shops/abc` → 400 "Invalid shop id."; `/shops/9999` → 404 "Shop not found."; `/products/7` (HIDDEN) → 404 "Product not found.".

### 10. Tests and boot

- `node --test "src/**/*.test.js"` (Backend): `tests 13, pass 13, fail 0`, run both before and after the proofs.
- Boot: `Server running on port 5055`. The rest of the log was the known typeless-module and `pg` sslmode warnings, plus `errorHandler`'s dev-mode stack traces for the intentional 4xx calls. No 5xx was logged. The server was stopped afterwards (port 5055 closed).

## Test data left for Phase 3b

| What | Id / value |
|---|---|
| Seller A | user 27, SellerProfile **1** "Asha Handicrafts", ACTIVE, `showPhone: true` |
| Seller B | user 28, SellerProfile **3** "गीता अचार और पापड़ घर", ACTIVE, `showPhone: true` (restored) |
| Products (A) | 1, 2, 4 ACTIVE with images; **7 HIDDEN** (new); **8 ACTIVE, out of stock, no image** (new); 3 REMOVED |
| Product (B) | 5 ACTIVE |
| Inquiries → seller A | 2 (shop-level, NEW), 3 (product 1, **CONTACTED**), 4 (product 2, **CLOSED**), 5 (product 4, NEW), 6 (product 8, NEW). Badge `newInquiryCount` = 3 |
| Inquiries → seller B | 1 and 7 (product 5, NEW) |

Buyer names/phones on inquiries are fake test values (`98765000xx`). Cleanup at the end of the marketplace work is unchanged: deleting users 27 and 28 cascades to their profiles, products, images and inquiries. Products 7 and 8 have no Cloudinary assets. No new Cloudinary assets were created in this phase.
