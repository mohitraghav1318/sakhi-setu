# Phase 4a — BUYER registration + Buy Requests API (backend only)

Branch: `feat/marketplace` · Date: 2026-12-06 · Status: **VERIFIED** (all 9 required proofs below passed, plus the open-request cap and the rate limit)

## Scope change vs. PLAN.md

- Phase 4 is split into **4a (this backend)** and **4b (register role choice + `/buy-requests` UI)**.
- **The board is SHG_MEMBER + ADMIN only.** The old plan said "`GET /api/buy-requests` protect, phone only if SHG_MEMBER". Now a BUYER gets **403** on the board, and the board always includes `buyer.{name, phone}`. A BUYER sees only their own requests (`/mine`, `GET /:id` of their own).
- **PATCH only changes `status`** (`OPEN` ↔ `CLOSED`). Editing the other fields is not supported (the old plan said "Edit or close"). To change details, close the request and post a new one.
- **Expired requests:** the board and SHG/ADMIN `GET /:id` hide OPEN requests whose `neededBy` is before today (the UTC day). Requests with `neededBy: null` never expire.
- **Abuse limits:** `buyRequestLimiter` allows 10 POSTs per hour per IP. A buyer can have at most **20 OPEN** requests; both create **and reopen** are refused at the cap.
- **D3 enforcement added:** before this phase, `POST /api/courses/:id/enroll` only rejected ADMIN, so a BUYER **could enroll**. It now returns 403 `"Buyer accounts cannot enroll in courses."`. The doubt bot (`/ask`) and community posts were already enrollment-gated, so a non-enrolled BUYER gets 403 there (verified below). No BUYER had any enrollments (DB check before the change: user 29 had `enrollments: 0`).
- **D8 changed:** SHG registration and the profile PATCH now accept an **optional** `phone`. It is not required, and sellers still give `whatsappNumber` in their shop profile.
- No schema change and no migration. No new dependencies. `frontend/` was not touched.

## Files

| File | Change |
|---|---|
| `Backend/src/utils/validators.js` | `validateRegisterInput` is now role-aware (`REGISTER_ROLES`, optional/required `phone`, `typeof` checks so non-string fields give a 400, not a 500). `validateProfileUpdateInput(fields, { role })` accepts `phone` and skips `shgName`/`occupation` for BUYER. New: `BUY_REQUEST_STATUSES`, `BUY_REQUEST_MAX_LIMIT` (24), `BUY_REQUEST_MAX_OPEN` (20), `startOfTodayUtc`, `parseNeededBy`, `validateBuyRequestInput`, `validateBuyRequestStatus`, `validateBuyRequestQuery`. |
| `Backend/src/controllers/auth.controller.js` | `registerUser` takes `role`/`phone`; for BUYER, `shgName`/`occupation` are forced to `null`. |
| `Backend/src/services/auth.service.js` | `createUser` stores `role`/`phone` and returns `SAFE_USER_SELECT`; the login `safeUser` includes `phone`. |
| `Backend/src/services/user.service.js` | `SAFE_USER_SELECT` + `phone` (used by `protect` → `/auth/me`); `updateUserProfile` accepts `phone`. |
| `Backend/src/controllers/user.controller.js` | `PATCH /api/users/me`: role-aware validation, phone normalisation, ignores `shgName`/`occupation` for BUYER. |
| `Backend/src/controllers/course.controller.js` | `enrollInCourse`: BUYER → 403 (D3). |
| `Backend/src/middleware/rateLimiter.js` | `+ buyRequestLimiter` (10/hour/IP). |
| `Backend/src/routes/buyRequest.routes.js` | New. `router.use(protect)`; role gates per route; the limiter runs after `restrictTo("BUYER")` on POST, so non-buyers' 403s don't use up the quota. |
| `Backend/src/controllers/buyRequest.controller.js` | New, thin: id parsing, validation, defaults. |
| `Backend/src/services/buyRequest.service.js` | New. `OWN_SELECT` / `BOARD_SELECT` (explicit; buyer block is `name` + `phone` only), `boardWhere()` (OPEN and not expired), the 20-OPEN cap, owner-scoped status update (404 otherwise). |
| `Backend/src/app.js` | Mounts `/api/buy-requests` above the JSON 404. |

The safe-user select now has `id, name, email, role, phone, points, shgName, district, state, occupation, createdAt`. It never includes `password`, `tokenVersion`, `resetTokenHash` or `resetTokenExpiry`. `protect` reads `tokenVersion` separately and strips it, as before. The login response is built by hand with the same fields plus `updatedAt`.

## Endpoint reference (for Phase 4b)

Errors always use `{ success: false, message, errors: string[] }`. Validation errors are **400** `message: "Validation failed"`, with every problem listed in `errors`. Auth errors: 401 `"Not authenticated. Please log in."` / 403 `"You do not have permission to perform this action."`.

**Phone rule** (register, profile and the shared seller/inquiry rule): spaces/dashes are removed, then a leading `+91`, a 12-digit `91…` or an 11-digit `0…` is stripped. The result must match `^[6-9]\d{9}$`. It is stored as 10 digits. Build links as `https://wa.me/91<phone>?text=…` / `tel:+91<phone>`.

### Auth changes

**`POST /api/auth/register`** (public, `authLimiter` 10 per 15 min per IP shared with login)

| Field | SHG_MEMBER (default) | BUYER | Error message |
|---|---|---|---|
| `role` | optional; `"SHG_MEMBER"` or omitted/`""`/`null` | `"BUYER"` | Any other value (including `"ADMIN"`) → `"Role must be SHG_MEMBER or BUYER."` (returned alone) |
| `name` | required, ≥2 | same | "Name must be at least 2 characters long." |
| `email` | required | same | "A valid email is required." · 409 "An account with this email already exists." |
| `password` | required, ≥8 | same | "Password must be at least 8 characters long." |
| `shgName` | required, ≥2 | **ignored**, stored `null` | "SHG name is required." |
| `occupation` | required `Occupation` key | **ignored**, stored `null` | "A valid occupation must be selected." |
| `district`, `state` | required | required | "District is required." / "State is required." |
| `phone` | optional (`""`/`null` = none) | **required** | "Phone number is required." / "Enter a valid 10-digit Indian mobile number." |

Success **201** `{ success, message: "Account created successfully.", data: User }` and sets the `token` cookie (auto-login).

**`GET /api/auth/me`** → `data: User`. **`POST /api/auth/login`** → `data: User & { updatedAt }`.

```ts
User = {
  id: number; name: string; email: string;
  role: "SHG_MEMBER" | "BUYER" | "ADMIN";
  phone: string | null;            // 10 digits
  points: number;
  shgName: string | null;          // always null for a BUYER registered via 4a
  district: string; state: string; // state is a key, translate with `states`
  occupation: Occupation | null;   // always null for a BUYER registered via 4a
  createdAt: string;
}
```

**`PATCH /api/users/me`** (protect). Partial update: only the fields you send are checked/changed. Success **200** `data: User`.

| Field | SHG_MEMBER | BUYER |
|---|---|---|
| `name` | ≥2 | ≥2 |
| `district`, `state` | text | text |
| `phone` | valid number; `""`/`null` **clears** it | valid number; `""`/`null` → 400 "Phone number is required." |
| `shgName` (≥2), `occupation` | as before | **ignored** (not validated, not saved) |

**Course enrollment:** `POST /api/courses/:courseId/enroll` as BUYER → **403** `"Buyer accounts cannot enroll in courses."`. Hide enroll/ask/community UI for buyers.

### Buy requests — base `/api/buy-requests` (cookie required on every route)

| Method | Path | Who | Body / query | Success | Errors |
|---|---|---|---|---|---|
| POST | `/` | BUYER, `buyRequestLimiter` | `BuyRequestInput` | **201** `data: OwnBuyRequest` | 400 validation; 400 `"You already have 20 open requests. Close one before posting or reopening another."`; 403 non-buyer; 429 `"Too many buy requests. Please try again in an hour."` |
| GET | `/mine` | BUYER | — | **200** `data: OwnBuyRequest[]` (all statuses, newest first) | 403 non-buyer |
| PATCH | `/:requestId` | BUYER (owner) | `{ status: "OPEN" \| "CLOSED" }` | **200** `data: OwnBuyRequest` | 400 `"Invalid request id."`; 400 `"Status must be OPEN or CLOSED."`; 400 cap message on reopen; 404 `"Request not found."` (missing or not yours) |
| GET | `/` | SHG_MEMBER, ADMIN | `q`, `category`, `state`, `district`, `page`, `limit` | **200** `data: BoardPage` | 400 validation; **403 BUYER** |
| GET | `/:requestId` | SHG_MEMBER, ADMIN, BUYER | — | **200** SHG/ADMIN: `BoardBuyRequest`; BUYER: `OwnBuyRequest` | 400 `"Invalid request id."`; 404 `"Request not found."`: for SHG/ADMIN if CLOSED or expired, for a BUYER if not theirs |

`requestId` must be a positive integer (`0`, `abc`, `1.5` → 400).

**`BuyRequestInput`**

| Field | Rule | Error message |
|---|---|---|
| `title` | trimmed, 5–100 | "Title is required." / "Title must be between 5 and 100 characters." |
| `description` | trimmed, 10–1000 | "Description is required." / "Description must be between 10 and 1000 characters." |
| `category` | `Occupation` key | "A valid category must be selected." |
| `quantity` | JSON **integer** 1–1,000,000 (not a string) | "Quantity is required." / "Quantity must be a whole number between 1 and 1000000." |
| `unit` | `ProductUnit` (`PIECE KG GRAM LITRE DOZEN PACKET METER`) | "A valid unit must be selected." |
| `district`, `state` | optional, 1–100; omitted or blank → the buyer's own profile values | "District must be between 1 and 100 characters." (same for State) |
| `neededBy` | optional; `"YYYY-MM-DD"` (or an ISO datetime, whose date part is used); stored as UTC midnight of that date; must be today (UTC day) or later and ≤ today + 365 days. `""`/`null` = no date | "Needed-by date must be a valid date (YYYY-MM-DD)." / "Needed-by date cannot be in the past." / "Needed-by date must be within one year." |

Every POST by a BUYER counts toward the 10/hour/IP limit, including 400s, so validate on the client first.

**Board query params** (empty string = not sent; a repeated key is rejected as "… must be text."):

| Param | Rule | Error message |
|---|---|---|
| `q` | case-insensitive *contains* on title **or** description; ≤100 | "Search text must be at most 100 characters." |
| `category` | `Occupation` key | "A valid category must be selected." |
| `state` | case-insensitive **exact** match on the request's state key (e.g. `RAJASTHAN`, `uttar_pradesh`); ≤100 | "State must be at most 100 characters." |
| `district` | case-insensitive *contains*; ≤100 | "District must be at most 100 characters." |
| `page` | integer ≥1, default 1 | "Page must be a whole number of at least 1." |
| `limit` | integer 1–24, default 12 | "Limit must be a whole number between 1 and 24." |

Order: newest first (`createdAt` desc, then id desc).

**Shapes**

```ts
OwnBuyRequest = {
  id: number; title: string; description: string;
  category: Occupation; quantity: number; unit: ProductUnit;
  district: string; state: string;          // state is a key
  neededBy: string | null;                  // ISO, UTC midnight of the chosen date
  status: "OPEN" | "CLOSED";
  createdAt: string;
}
BoardBuyRequest = OwnBuyRequest & {
  buyer: { name: string; phone: string | null };  // never email / id / any other User field
}
BoardPage = { items: BoardBuyRequest[]; page: number; limit: number; total: number; totalPages: number }  // totalPages 0 when total 0
```

`buyer.phone` can be `null` only for an old BUYER without a phone. Every BUYER registered through 4a has one. Hide the WhatsApp/call buttons when it is null.

UI notes: a request in `/mine` can be OPEN but expired (`neededBy` before today). It is then off the board, and reopening does not bring it back. Show it as "Expired". The date is a calendar date, so render it with `timeZone: "UTC"` to avoid showing the day before in some timezones.

## Runtime proof

Setup: from `Backend/`, `NODE_OPTIONS=--dns-result-order=ipv4first PORT=5055 node --env-file=.env src/server.js` → `Server running on port 5055`. DB checks ran from `Backend/` with `node --env-file=.env` and ipv4first. `A=http://localhost:5055/api`. Cookie jars: `nb.jar` = new BUYER (user 31), `b29.jar` = existing BUYER user 29 (login 200), `shg.jar` = new SHG_MEMBER (user 32). Dates: today is 2026-12-06 (UTC).

Before the change (DB): user 29 `role BUYER, phone null, enrollments 0`; `buyRequest.count() = 0`.

### 1. Registration

```
POST /auth/register {"role":"BUYER",...,"phone":"+91 98100 12345","shgName":"Should Be Ignored","occupation":"POTTERY"}
{"success":true,"message":"Account created successfully.","data":{"id":31,"name":"Mkt Test Buyer Two","email":"mkt-test-buyer2+20261206@example.com","role":"BUYER","phone":"9810012345","points":0,"shgName":null,"district":"Meerut","state":"UTTAR_PRADESH","occupation":null,"createdAt":"2026-12-06T09:07:05.094Z"}}  [HTTP 201]
GET /auth/me
{"success":true,"data":{"id":31,"name":"Mkt Test Buyer Two","email":"mkt-test-buyer2+20261206@example.com","role":"BUYER","phone":"9810012345","points":0,"shgName":null,"district":"Meerut","state":"UTTAR_PRADESH","occupation":null,"createdAt":"2026-12-06T09:07:05.094Z"}}  [HTTP 200]
BUYER without phone
{"success":false,"message":"Validation failed","errors":["Phone number is required."]}  [HTTP 400]
role "ADMIN"
{"success":false,"message":"Validation failed","errors":["Role must be SHG_MEMBER or BUYER."]}  [HTTP 400]
SHG_MEMBER, no role field (unchanged flow)
{"success":true,"message":"Account created successfully.","data":{"id":32,"name":"Mkt Test Member","email":"mkt-test-member+20261206@example.com","role":"SHG_MEMBER","phone":null,"points":0,"shgName":"Test SHG","district":"Agra","state":"UTTAR_PRADESH","occupation":"TAILORING_EMBROIDERY","createdAt":"2026-12-06T09:07:06.691Z"}}  [HTTP 201]
SHG_MEMBER missing shgName
{"success":false,"message":"Validation failed","errors":["SHG name is required."]}  [HTTP 400]
```

No `password` / `tokenVersion` / `reset*` keys in any of these payloads, or in the login payload below.

### 2. Profile update

```
BUYER 31 PATCH /users/me {"name":"Sharma General Store","phone":"09810012346","district":"Meerut City"}
{"success":true,"message":"Profile updated successfully.","data":{"id":31,"name":"Sharma General Store",...,"role":"BUYER","phone":"9810012346","shgName":null,"district":"Meerut City","state":"UTTAR_PRADESH","occupation":null,...}}  [HTTP 200]
BUYER 29 PATCH {"phone":"9876500029"}                       → 200, phone "9876500029"
BUYER 31 PATCH {"phone":""}                                 → 400 ["Phone number is required."]
SHG 32 PATCH {"phone":"91 9876512345"}                      → 200, phone "9876512345"
SHG 32 PATCH {"phone":"12345"}                              → 400 ["Enter a valid 10-digit Indian mobile number."]
```

(Login of user 29 before the PATCH: 200, `"phone":null`. It has the legacy `shgName: "Test SHG"`, `occupation: "POTTERY"` from Phase 2a, when it was registered as SHG_MEMBER and switched to BUYER in the DB. Those values were left as they are.)

### 3. BUYER on SHG-only features

```
POST /courses/6/enroll        {"success":false,"message":"Buyer accounts cannot enroll in courses.","errors":[]}  [HTTP 403]
POST /courses/6/ask           {"success":false,"message":"You must be enrolled in this course to ask questions.","errors":[]}  [HTTP 403]
POST /courses/6/posts         {"success":false,"message":"You must be enrolled in this course to create posts.","errors":[]}  [HTTP 403]
POST /seller/profile          {"success":false,"message":"You do not have permission to perform this action.","errors":[]}  [HTTP 403]
GET  /seller/profile/me       {"success":false,"message":"You do not have permission to perform this action.","errors":[]}  [HTTP 403]
```

### 4. Create

```
BUYER 31: {"title":"Need 200 cloth bags for my shop",...,"category":"TAILORING_EMBROIDERY","quantity":200,"unit":"PIECE","neededBy":"2026-12-20"}
{"success":true,"data":{"id":1,...,"district":"Meerut City","state":"UTTAR_PRADESH","neededBy":"2026-12-20T00:00:00.000Z","status":"OPEN",...}}  [HTTP 201]
BUYER 31: {"title":"Mango pickle 50 kg for hotel",...,"category":"PAPAD_PICKLE_MAKING","quantity":50,"unit":"KG"}
{"success":true,"data":{"id":2,...,"district":"Meerut City","state":"UTTAR_PRADESH","neededBy":null,"status":"OPEN",...}}  [HTTP 201]
quantity 0
{"success":false,"message":"Validation failed","errors":["Quantity must be a whole number between 1 and 1000000."]}  [HTTP 400]
category JEWELLERY, quantity 1.5, unit BOX, neededBy 2026-12-05
{"success":false,"message":"Validation failed","errors":["A valid category must be selected.","Quantity must be a whole number between 1 and 1000000.","A valid unit must be selected.","Needed-by date cannot be in the past."]}  [HTTP 400]
neededBy +400 days
{"success":false,"message":"Validation failed","errors":["Needed-by date must be within one year."]}  [HTTP 400]
SHG_MEMBER 32 POST
{"success":false,"message":"You do not have permission to perform this action.","errors":[]}  [HTTP 403]
```

District/state default to the buyer's **current** profile (request 1 got "Meerut City", set by the PATCH in proof 2). User 29 then created requests 3 (Jaipur/RAJASTHAN given, `neededBy` 2027-01-05) and 4 (`district: "Ajmer"`, state defaulted to `RAJASTHAN`): both 201.

### 5. `/mine`, close / reopen, other buyer

```
GET /buy-requests/mine (31)  → [{"id":2,"status":"OPEN","hasBuyer":false},{"id":1,"status":"OPEN","hasBuyer":false}]
board ids (SHG)              → [4,3,2,1]
PATCH /1 {"status":"CLOSED"} → 200 {"id":1,...,"status":"CLOSED"}
board ids                    → [4,3,2]
SHG GET /1                   → 404 "Request not found."
owner GET /1                 → 200 {"id":1,"status":"CLOSED","hasBuyer":false}
PATCH /1 {"status":"OPEN"}   → 200 {"id":1,"status":"OPEN"}
board ids                    → [4,3,2,1]
BUYER 29 PATCH /1            → {"success":false,"message":"Request not found.","errors":[]}  [HTTP 404]
BUYER 29 GET /1              → 404 "Request not found."
PATCH /9999                  → 404 "Request not found."
PATCH /abc                   → 400 "Invalid request id."
PATCH /1 {"status":"REMOVED"}→ 400 ["Status must be OPEN or CLOSED."]
```

### 6. Board as SHG_MEMBER + filters

Full payload (`GET /buy-requests`, SHG 32):

```json
{"success":true,"data":{"items":[
 {"id":4,"title":"Fresh paneer 20 kg every week","description":"Need fresh paneer for our dhaba, 20 kg delivered every Monday. Long-term order.","category":"DAIRY_FARMING","quantity":20,"unit":"KG","district":"Ajmer","state":"RAJASTHAN","neededBy":null,"status":"OPEN","createdAt":"2026-12-06T09:07:39.753Z","buyer":{"name":"Mkt Test buyer","phone":"9876500029"}},
 {"id":3,"title":"Bamboo baskets for gift hampers",...,"neededBy":"2027-01-05T00:00:00.000Z",...,"buyer":{"name":"Mkt Test buyer","phone":"9876500029"}},
 {"id":2,"title":"Mango pickle 50 kg for hotel",...,"buyer":{"name":"Sharma General Store","phone":"9810012346"}},
 {"id":1,"title":"Need 200 cloth bags for my shop",...,"buyer":{"name":"Sharma General Store","phone":"9810012346"}}],
 "page":1,"limit":12,"total":4,"totalPages":1}}
```

```
grep board.json   → "email": 0  userId: 0  buyerId: 0
GET /3 (SHG)      → buyer {"name":"Mkt Test buyer","phone":"9876500029"}; "email"|userId|buyerId: 0
```

```
GET /?q=%20%20PICKLE%20                     → total 1 [2]
GET /?q=dhaba                               → total 1 [4]      (description only)
GET /?category=BASKET_MAKING                → total 1 [3]
GET /?state=rajasthan                       → total 2 [4,3]
GET /?state=RAJ                             → total 0 []       (exact, not contains)
GET /?district=meerut                       → total 2 [2,1]
GET /?district=ajm&state=RAJASTHAN          → total 1 [4]
GET /?q=bags&category=TAILORING_EMBROIDERY&state=uttar_pradesh&district=Meerut → total 1 [1]
GET /?limit=3                               → {"total":4,"page":1,"limit":3,"totalPages":2,"ids":[4,3,2]}
GET /?limit=3&page=2                        → {"total":4,"page":2,"limit":3,"totalPages":2,"ids":[1]}
GET /?page=5                                → {"total":4,"page":5,"limit":12,"totalPages":1,"ids":[]}
GET /?category=JEWELLERY&limit=25&page=0&q=<101 chars>
  → 400 ["Search text must be at most 100 characters.","A valid category must be selected.","Page must be a whole number of at least 1.","Limit must be a whole number between 1 and 24."]
GET /?q=a&q=b                               → 400 ["Search text must be text."]
```

### 7. Expired `neededBy` (direct DB update, then restored)

```
prisma.buyRequest.update({ where: { id: 1 }, data: { neededBy: <UTC midnight 2026-12-05> } })
→ { id: 1, buyerId: 31, status: 'OPEN', neededBy: 2026-12-05T00:00:00.000Z }
board ids (SHG) → [4,3,2]
SHG GET /1      → {"success":false,"message":"Request not found.","errors":[]}  [HTTP 404]
prisma.buyRequest.update({ where: { id: 1 }, data: { neededBy: new Date("2026-12-20T00:00:00.000Z") } })
→ { id: 1, buyerId: 31, status: 'OPEN', neededBy: 2026-12-20T00:00:00.000Z }
board ids       → [4,3,2,1]
SHG GET /1      → {"id":1,"neededBy":"2026-12-20T00:00:00.000Z"}
```

### 8. Role gates

```
BUYER GET /buy-requests        → 403 "You do not have permission to perform this action."
BUYER GET /buy-requests/3      → 404 "Request not found."   (not theirs)
SHG   GET /buy-requests/mine   → 403
no cookie GET / , GET /mine, POST /  → 401 "Not authenticated. Please log in." (×3)
SHG   GET /buy-requests/0      → 400 "Invalid request id."
```

### Extra: 20-OPEN cap (DB setup, then removed)

Request 2 closed via PATCH. Then 18 rows `"CAP TEST n"` were inserted with `createMany` and 1 more with `create` for buyer 31, giving 20 OPEN:

```
POST /buy-requests (31)        → {"success":false,"message":"You already have 20 open requests. Close one before posting or reopening another.","errors":[]}  [HTTP 400]
PATCH /2 {"status":"OPEN"}     → same message  [HTTP 400]
prisma.buyRequest.deleteMany({ where: { buyerId: 31, title: { startsWith: "CAP TEST" } } }) → deleted 19, open for 31: 1
PATCH /2 {"status":"OPEN"}     → 200 {"id":2,"status":"OPEN"}
```

A first attempt at this check was invalid because of a scripting mistake (my script deleted the cap rows before the requests). During it, one stray request (id 42, "Over the cap") was created legitimately with a 201. It was deleted by `deleteMany({ where: { id: 42, buyerId: 31, title: "Over the cap" } })` → 1, and the check was rerun as above.

### Extra: rate limit

This IP had already made 9 buyer POSTs on this server process:

```
#10 POST {"title":"x"} → 400 Validation failed  [HTTP 400]
#11 POST {"title":"x"} → {"success":false,"message":"Too many buy requests. Please try again in an hour.","errors":[]}  [HTTP 429]
```

### 9. Tests, boot, shutdown

```
$ node --test "src/**/*.test.js"   → # tests 13  # pass 13  # fail 0   (before and after the runtime checks)
Server running on port 5055        (clean boot; log contains only the expected ApiError lines for the 4xx above, no 500s)
kill <pid>; curl localhost:5055/   → connection refused (server stopped)
```

Final DB state (`buyRequest.findMany`): ids 1–4, all `OPEN`, `buyerId` 31, 31, 29, 29. Users: 29 `BUYER phone 9876500029`, 31 `BUYER phone 9810012346 shgName null occupation null`, 32 `SHG_MEMBER phone 9876512345`.

## Test data left for Phase 4b

| What | Details |
|---|---|
| BUYER (new) | `mkt-test-buyer2+20261206@example.com`, user **31**, name "Sharma General Store", phone 9810012346, Meerut City / UTTAR_PRADESH |
| BUYER (old) | `mkt-test-buyer+20261206@example.com`, user **29**, phone 9876500029 (still has legacy `shgName`/`occupation` values) |
| SHG_MEMBER | `mkt-test-member+20261206@example.com`, user **32**, phone 9876512345, no shop. Seller A/B (users 27/28) also work for the board |
| Buy requests (all OPEN) | **1** "Need 200 cloth bags for my shop" (31, TAILORING_EMBROIDERY, 200 PIECE, neededBy 2026-12-20) · **2** "Mango pickle 50 kg for hotel" (31, PAPAD_PICKLE_MAKING, 50 KG) · **3** "Bamboo baskets for gift hampers" (29, BASKET_MAKING, 100 PIECE, Jaipur, 2027-01-05) · **4** "Fresh paneer 20 kg every week" (29, DAIRY_FARMING, 20 KG, Ajmer) |

All test users use password `TestPass123`. For cleanup, delete users 29, 31 and 32 together with the earlier ones (27, 28); the cascade removes their buy requests. No Cloudinary assets were created in this phase.
