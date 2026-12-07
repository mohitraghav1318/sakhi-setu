# Demo data: seed script + "Delete all demo data" on the admin page

Branch `feat/marketplace` · Date: 2026-12-06 · Status: **VERIFIED** (runtime proof below). **No schema change, no migration.** Demo data = users whose email ends with `@demo-lms.in`; everything else hangs off them by cascade.

> **IMPORTANT — before the demo, Mohit:** the data in the DB right now was seeded with the test number `DEMO_PHONE=9999999999`, so WhatsApp/Call buttons go nowhere. Re-run with your own number:
> ```
> cd Backend
> DEMO_PHONE=<your 10-digit mobile> node scripts/seedDemoData.js --reset
> ```
> (about 1 minute; it deletes the old demo data and its Cloudinary photos first). The number is never printed.

## Credentials (password for all: `Demo@2026`)

| Email | Role | What to demo with this account |
|---|---|---|
| `sunita@demo-lms.in` | SHG_MEMBER | Seller "Sakhi Achaar Ghar" (Meerut): 4 pickle/papad products, inbox with **2 NEW** inquiries (red badge) + 1 contacted |
| `lakshmi@demo-lms.in` | SHG_MEMBER | Seller "Jaipur Kadhai Kala": kurti, cushion set, dupatta; enrolled in course 6 (tailoring) → CTA + "products made with this skill" |
| `meena@demo-lms.in` | SHG_MEMBER | Seller "Bansbari Bamboo Crafts" (Assam): storage basket **out of stock**; jute bag (category Handicrafts) appears on course 9 |
| `kavita@demo-lms.in` | SHG_MEMBER | Seller "Madhur Shahad" (honey): a CLOSED inquiry; community post with 2 comments on course 7 |
| `rekha@demo-lms.in` | SHG_MEMBER | Seller "Mitti ke Rang" with **phone hidden** (message-only); 1 **HIDDEN** product (हांडी); pottery course 8 |
| `geeta@demo-lms.in` | SHG_MEMBER | Learner, **no shop**: enrolled in courses 6, 7, 9 → "start selling" CTA → `/my-shop` onboarding |
| `rohit@demo-lms.in` | BUYER | Hotel owner, Meerut: 2 OPEN requests (50 kg mango pickle, 100 kulhads/week) |
| `anjali@demo-lms.in` | BUYER | NGO, New Delhi: OPEN request for 200 jute/cloth bags |
| `imran@demo-lms.in` | BUYER | Gift shop, Lucknow: 1 OPEN (30 honey bottles) + 1 CLOSED (old Diwali diya order) |

## Suggested 5-minute demo (learner → seller → buyer → admin)

1. **Public (0:00–1:00)** — `/hi/marketplace`: 17 products with real photos, category chips, filters. Open **आम का अचार** (WhatsApp + call + message form), then **मिट्टी के कुल्हड़** (Rekha hides her phone → "message only").
2. **Learner (1:00–2:00)** — log in as **geeta**. Dashboard → course 6 "Basic Stitching and Tailoring": lessons + the **"इस हुनर से बने सामान"** strip (Lakshmi's 3 products) + the **start-selling CTA** → `/my-shop` shows the onboarding form ("she can open her own shop").
3. **Seller (2:00–3:15)** — log in as **sunita** → `/my-shop`: 4 products, **संदेश 2** badge, inbox with Rohit's and Pooja's NEW messages; press "बात हो गई" on one. Then **खरीदारों की माँगें**: she sees Rohit's "50 किलो आम का अचार" with his phone and WhatsApp.
4. **Buyer (3:15–4:00)** — log in as **rohit** → `/buy-requests/mine`: his 2 open requests; show "post a new request".
5. **Admin (4:00–5:00)** — log in as the admin → `/admin/marketplace`: stats, sellers/products/buy requests tabs (suspend a shop → its products vanish from the marketplace; activate again). At the bottom, the **Demo data** card: counts + "सारा डेमो डेटा हटाएँ" (type `DELETE`). *Only press it after the presentation.*

Good course paths (courses are matched by category at seed time):
- Course **6** (TAILORING_EMBROIDERY) ↔ Lakshmi's 3 products.
- Course **8** (POTTERY) ↔ Rekha's 3 public products (the hidden हांडी is not shown).
- Course **9** (HANDICRAFTS) ↔ Meena's jute bag (I set that product's category to HANDICRAFTS on purpose so this course has a strip).
- Course 7 (WhatsApp Business, category TEACHING_TUTORING) has no products; sellers are enrolled there for the community posts.
- No course exists for PAPAD_PICKLE_MAKING, BASKET_MAKING, BEEKEEPING or DAIRY_FARMING, so Sunita/Kavita are enrolled only in course 7, and Geeta in 6, 7, 9.

## What was built

| Item | Result |
|---|---|
| `Backend/scripts/seedDemoData.js` | Loads env like `cleanupTestData.js` (ipv4first + dotenv). Requires `DEMO_PHONE` (normalized, `^[6-9]\d{9}$`), else exits 1 with a clear message; the number is never printed. Checks Cloudinary is configured. **Validates every shop/product/inquiry/buy request with the real validators from `utils/validators.js` before writing anything.** Refuses if any demo user exists ("Demo data already exists. Delete it from the admin page or run with --reset."); `--reset` calls the shared delete service first. Passwords: `bcryptjs`, 12 rounds (same as `auth.service.js`). If seeding fails midway, it rolls back with the same delete service (images are recorded in the DB right after each upload, so none are orphaned). Prints a credentials table. |
| Data | 9 users (states `UTTAR_PRADESH`, `RAJASTHAN`, `ASSAM`, `MAHARASHTRA`, `BIHAR`, `DELHI` — keys checked against `messages/en/states.json`; occupations checked against the `Occupation` enum). 5 ACTIVE shops with Hindi bios (Rekha `showPhone: false`). **17 products** (Sunita 4, Lakshmi 3, Meena 3, Kavita 3, Rekha 4), Hindi titles, 3-line descriptions, ₹ prices, units KG/PACKET/PIECE/DOZEN, `minOrderQty`; 1 out of stock (Meena's storage basket), 1 HIDDEN (Rekha's हांडी); `createdAt` spread over 2–20 days ago. **27 photos** in Cloudinary `lms/demo`. **8 inquiries** (5 NEW, 2 CONTACTED, 1 CLOSED; 7 product-linked + 1 shop-level to Rekha; Sunita has 2 NEW). **5 buy requests** (4 OPEN with future `neededBy` in the India calendar day encoding + 1 CLOSED old one). **10 enrollments**, **3 posts**, **3 comments**. Every phone / WhatsApp / inquiry buyer phone = `DEMO_PHONE`. |
| `Backend/src/services/demoData.service.js` | `DEMO_EMAIL_DOMAIN`, `DEMO_IMAGE_FOLDER`, `getDemoDataCounts()`, `deleteDemoData()`. The where clause is `email endsWith "@demo-lms.in" AND role != ADMIN`. Delete: each demo `ProductImage.publicId` → `deleteImage` (logs, never throws; refuses with 503 if Cloudinary is not configured, so images are never orphaned), then `user.deleteMany` (cascade). Returns the counts it deleted. Used by the admin route **and** `--reset`. |
| Admin API | `GET /api/admin/marketplace/demo-data` → `{ users, shops, products, images, inquiries, buyRequests, enrollments, posts, comments }`. `DELETE /api/admin/marketplace/demo-data` → `{ deleted: <same counts> }`. Both behind the router's existing `protect, restrictTo("ADMIN")`. |
| Admin UI | `/admin/marketplace` → **Demo data** card below the tabs (`DemoDataCard.jsx` + `useDemoData.js`, same fetch pattern as `useMarketplaceStats`). With data: 8 count tiles + red "Delete all demo data" → inline confirm with a warning; the submit button is enabled **only** when the input is exactly `DELETE`. After delete: green result message with the counts, the card refetches, the stats and the open tab are refetched. With 0: "No demo data" + hint `node scripts/seedDemoData.js` in Backend/. Errors go through `ApiErrorMessage` (the 503 message is already translated). i18n: `adminMarketplace.demo.*` in hi + en (same keys). |
| Photos | 27 Wikimedia Commons photos (CC0 / PD / CC BY / CC BY-SA), ≤1200px, ≤300 KB (largest 298 KB, 5.2 MB total), in `Backend/scripts/demo-data/images/`, credits in `Backend/scripts/demo-data/CREDITS.md`. Every downloaded photo was viewed; rejected: a basket photo with a person's face, a kurta photo with a face, jute bags with an embassy print / a "#Baghashtag" brand tag / plastic "Sonali Bag" text, honey jars with brand labels or engraved text, kulhad photo with Nescafé cups, a restaurant-sign handi, abstract/duplicate pickle shots. |
| Docs | `AGENTS.md`: seed + delete documented under Backend commands; `/api/admin/marketplace` conventions line mentions `demo-data`. |

## Files

- New: `Backend/scripts/seedDemoData.js`, `Backend/scripts/demo-data/images/*.jpg` (27), `Backend/scripts/demo-data/CREDITS.md`, `Backend/src/services/demoData.service.js`, `frontend/src/features/AdminMarketplace/components/DemoDataCard.jsx`, `frontend/src/features/AdminMarketplace/hooks/useDemoData.js`, `docs/reports/demo-data.md`, `docs/reports/demo-data-screens/`.
- Changed: `Backend/src/controllers/adminMarketplace.controller.js` (`getDemoData`, `removeDemoData`), `Backend/src/routes/adminMarketplace.routes.js` (2 routes), `frontend/src/lib/adminMarketplaceApi.js` (`getDemoDataCounts`, `deleteDemoData`), `frontend/src/features/AdminMarketplace/AdminMarketplace.jsx` (card + remount tab panel after delete), `AdminMarketplace.module.scss` (demo card styles), `frontend/src/messages/{hi,en}/adminMarketplace.json` (`demo` block only), `AGENTS.md`.

## Proof

Server hygiene: Mohit's 3000/5000 were running throughout and were never touched; his `frontend/.next` was never written. My servers: backend `PORT=5055 CLIENT_URL=http://localhost:3055 node --env-file=.env src/server.js`, frontend `next dev -p 3055` from an rsync copy in my scratchpad (`.env.local` → 5055; `diff -rq src` → `SRC_IDENTICAL`). Both stopped at the end: `ss -ltnp | grep -E ':3055|:5055'` → no output (exit 1). The real admin was **never** logged in.

### 1. Seed runs (`DEMO_PHONE=9999999999`)
Full output: `demo-data-screens/seed-first-run.txt`, `seed-final-run.txt` (`grep 9999999999` over the saved logs → not found).
```
$ node scripts/seedDemoData.js                 → DEMO_PHONE is missing or invalid. ... exit=1
$ DEMO_PHONE=12345 node scripts/seedDemoData.js → DEMO_PHONE is missing or invalid. ... exit=1
$ DEMO_PHONE=9999999999 node scripts/seedDemoData.js   (≈63 s)
Users: 9 / Shops: 5 / Products: 17, images: 27 (Cloudinary folder lms/demo) / Inquiries: 8 / Buy requests: 5
Enrollments: 10 / Community posts: 3, comments: 3
Demo data counts: {"users":9,"shops":5,"products":17,"images":27,"inquiries":8,"buyRequests":5,"enrollments":10,"posts":3,"comments":3}
$ (again, no --reset) → Demo data already exists. Delete it from the admin page or run with --reset.  exit=1
$ ... --reset → --reset: deleted existing demo data: {"users":9,...,"images":27,...}  → re-seeded, same counts, exit=0
Cloudinary vs DB after --reset: {"cloudinary_lms_demo":27,"db_images_in_lms_demo":27,"all_cloudinary_match_db":true}
```
DB totals: before seeding `user 16, sellerProfile 1, product 1, productImage 1, inquiry 1, buyRequest 0, enrollment 7, post 3, comment 1` → after `user 25, sellerProfile 6, product 18, productImage 28, inquiry 9, buyRequest 5, enrollment 17, post 6, comment 4` (exactly +9/+5/+17/+27/+8/+5/+10/+3/+3).

### 2. Logins (curl on :5055)
```
login sunita@demo-lms.in SHG_MEMBER ok / rohit@demo-lms.in BUYER ok / geeta@demo-lms.in SHG_MEMBER ok
Sunita /seller/profile/me: {'shopName': 'Sakhi Achaar Ghar', 'status': 'ACTIVE', 'showPhone': True, 'productCounts': {'ACTIVE': 4, 'HIDDEN': 0, 'total': 4}, 'newInquiryCount': 2}
Sunita inbox: NEW Rohit Sharma | आम का अचार … / NEW Pooja Agarwal | उड़द दाल पापड़ … / CONTACTED Suresh Tyagi | नींबू का …
Rohit /buy-requests/mine: OPEN होटल के लिए 50 किलो आम का अचार चाहिए 50 KG 2026-12-20 / OPEN 100 कुल्हड़ हर हफ्ते 100 PIECE 2026-12-16
Geeta (SHG) board: total 4 (the CLOSED one is absent), buyer phone visible to SHG: True
```

### 3. Public marketplace API + browser
```
GET /api/marketplace/products?limit=24 → total 17 = 16 demo (17 minus HIDDEN) + Mohit's 1 "Football"; all 16 first images are https://res.cloudinary.com/…/lms/demo/…jpg; storage basket isAvailable=false
GET /api/marketplace/products/<हांडी> → 404 (HIDDEN)
kulhad (Rekha): showPhone False, whatsappNumber None | mango (Sunita): whatsappNumber present
course strips: TAILORING_EMBROIDERY 3, POTTERY 3, HANDICRAFTS 1
```
Playwright (`playwright-core` 1.64.1, system Chrome, against the **final** seed) — `demo-data-screens/playwright-steps.txt`: **13/13 PASS** (grid 12 cards: 11 demo photos + Football, "17 सामान मिले", no broken images; WhatsApp link on mango, none on kulhad; Sunita "संदेश 2" badge; inbox shows the demo inquiries; admin card checks below). Two earlier runs each had one false FAIL from the test itself: it expected 16 photos on a 12-per-page grid, and it took a 1.5 s screenshot before the remote DB answered. I fixed the checks, not the app.

I looked at every screenshot. Each photo matches its product: pickle in clay pots/jars, lemon pickle, mixed pickle jars, papad stack, chikan kurta, embroidered cushion covers, phulkari dupatta, bamboo baskets, jute bag, honey jars, rolled beeswax candle, kulhad, diyas, matka. After the first look I swapped the 1 kg honey photo order (landscape first), because a 557×1200 portrait made that grid card very tall. Note: `ProductCard` keeps each photo's own aspect ratio (existing UI), so card heights vary a little.

| Screenshot | Shows |
|---|---|
| `01-marketplace-grid-hi.png` | Marketplace grid (hi), real photos |
| `02-product-mango-pickle-hi.png` | Product page: gallery, WhatsApp + call, message form, "more from this shop" |
| `03-product-kulhad-message-only-hi.png` | Rekha's product: "this shop prefers messages", no phone |
| `04-sunita-my-shop-hi.png`, `05-sunita-inbox-hi.png` | Sunita's My Shop + inbox (real login) |
| `06-…-with-data-mocked-hi.png`, `09-…-with-data-mocked-en.png` | Admin Demo data card with counts (**mocked**) |
| `07-admin-demo-confirm-mocked-hi.png` | Inline confirm with `DELETE` typed (**mocked**) |
| `08-admin-demo-deleted-no-data-mocked-hi.png` | After delete: result message + "No demo data" + seed hint (**mocked**) |

### 4. Admin delete
Route protection (HTTP, :5055):
```
METHOD  PATH                               NO-COOKIE SHG  BUYER
GET     /api/admin/marketplace/demo-data   401       403  403
DELETE  /api/admin/marketplace/demo-data   401       403  403
SHG DELETE body: {"success":false,"message":"You do not have permission to perform this action.","errors":[]}
```
Counts were unchanged after the probes (25 users, 16 non-demo). The service was then called directly from a scratch script (the same function the DELETE route and `--reset` call):
```
BEFORE-DELETE all: {"user":25,"sellerProfile":6,"product":18,"productImage":28,"inquiry":9,"buyRequest":5,"enrollment":17,"post":6,"comment":4} nonDemoUsers 16
Cloudinary BEFORE: {"cloudinary_lms_demo":27,"db_images_in_lms_demo":27,"all_cloudinary_match_db":true}
deleteDemoData() returned: {"users":9,"shops":5,"products":17,"images":27,"inquiries":8,"buyRequests":5,"enrollments":10,"posts":3,"comments":3}
demo counts after:  all 0
AFTER-DELETE all: {"user":16,"sellerProfile":1,"product":1,"productImage":1,"inquiry":1,"buyRequest":0,"enrollment":7,"post":3,"comment":1} nonDemoUsers 16
Cloudinary AFTER:  {"cloudinary_lms_demo":0,"db_images_in_lms_demo":0,"all_cloudinary_match_db":true}
all / nonDemoUsers / admin / user30   BEFORE-SEED == AFTER-DELETE: True / True / True / True
ADMIN: {"id":8,"role":"ADMIN","tokenVersion":3,"updatedAt":"2026-09-30T03:09:28.452Z"} (unchanged)
user 30: shop #4 (now named "Sports Materails", not "Ctrl Fc"), 1 product, 1 inquiry (unchanged)
```
Then I re-seeded (final run, `DEMO_PHONE=9999999999`): same counts; Cloudinary 27 = DB 27.

### 5. Admin card — **MOCKED**
I did not log in as the real admin. In the browser, `/api/auth/me` (ADMIN user), `/api/courses/admin/stats` and every `/api/admin/marketplace/**` call were answered with `route.fulfill`, and **all other API calls were aborted**, so none of these requests reached the server. The real endpoints are proven in §4. Requests the page made:
```
GET /api/admin/marketplace/demo-data   (counts → card with 8 tiles)
DELETE /api/admin/marketplace/demo-data (after typing DELETE; lowercase "delete" leaves the button disabled)
GET /api/admin/marketplace/demo-data, GET /stats, GET /sellers?page=1&limit=20   (refetch after delete)
```
(The first load shows each GET twice; that is React dev StrictMode.)

### 6. Static checks
- Backend `node --test "src/**/*.test.js"` → 20/20 pass.
- Frontend `npx tsc --noEmit` → `TSC_OK`; `npm run lint` → `✖ 4 problems (4 errors)`, only the known `Navbar.jsx`, `useSearchableSelect.js`, `AuthContext.jsx`, `useScrollReveal.js`; `node --test "src/**/*.test.js"` → 40/40 pass.
- `npm run build` in the isolated copy (`SRC_IDENTICAL`) → exit 0, `✓ Compiled successfully`, TypeScript OK, `ƒ /[locale]/admin/marketplace` listed.
- Dev server log on 3055: no `MISSING_MESSAGE` or errors.

### Observation (not changed)
Once, after the 5055 backend sat idle while I seeded, the first `GET /api/marketplace/products` failed with Prisma `P2028 "Unable to start a transaction in the given time"`, and the next request worked. That comes from the existing `$transaction` in the marketplace list against the hosted DB, not from this change. If it shows up during the demo, reload the page.

## Image credits

All from Wikimedia Commons (also in `Backend/scripts/demo-data/CREDITS.md`, which must stay with the images for the CC BY / CC BY-SA attribution).

| File | Source (Commons) | Author | License |
|---|---|---|---|
| `mango-pickle-1.jpg` | [Mango Pickle in pot.jpg](https://commons.wikimedia.org/wiki/File:Mango_Pickle_in_pot.jpg) | Saileshpat | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `mango-pickle-2.jpg` | [Homemade Mango pickle North Indian style.jpg](https://commons.wikimedia.org/wiki/File:Homemade_Mango_pickle_North_Indian_style.jpg) | Cloud2225 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `lemon-pickle-1.jpg` | [Lemon Pickle in Oil.JPG](https://commons.wikimedia.org/wiki/File:Lemon_Pickle_in_Oil.JPG) | Miansari66 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `lemon-pickle-2.jpg` | [Lemon Pickle (Assamese Nemur Aachar).jpg](https://commons.wikimedia.org/wiki/File:Lemon_Pickle_(Assamese_Nemur_Aachar).jpg) | Kandarpajit Kallol | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `mixed-pickle-1.jpg` | [Three glass jars filled with homemade Indian pickles.jpg](https://commons.wikimedia.org/wiki/File:Three_glass_jars_filled_with_homemade_Indian_pickles.jpg) | পাপৰি বৰা | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `urad-papad-1.jpg` | [Stack of papadums.jpg](https://commons.wikimedia.org/wiki/File:Stack_of_papadums.jpg) | Windell H. Oskay | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5) |
| `kurti-1.jpg` | [Chikan embroidery pink and green.jpg](https://commons.wikimedia.org/wiki/File:Chikan_embroidery_pink_and_green.jpg) | Parineetaji123 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `kurti-2.jpg` | [Pink women's kurta (top).jpg](https://commons.wikimedia.org/wiki/File:Pink_women%27s_kurta_(top).jpg) | AmanAgrahari01 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `cushion-set-1.jpg` | [Six cushions from Palestine.jpg](https://commons.wikimedia.org/wiki/File:Six_cushions_from_Palestine.jpg) | Padres Hana | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `cushion-set-2.jpg` | [Mirror-embroidered-pillow4.jpg](https://commons.wikimedia.org/wiki/File:Mirror-embroidered-pillow4.jpg) | Sr3207 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `dupatta-1.jpg` | [Contemporary Phulkari design.jpg](https://commons.wikimedia.org/wiki/File:Contemporary_Phulkari_design.jpg) | Sheebamadanloewinger | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `dupatta-2.jpg` | [Cotton Embroidered Dupatta.jpg](https://commons.wikimedia.org/wiki/File:Cotton_Embroidered_Dupatta.jpg) | Pratha Bopche | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
| `bamboo-fruit-basket-1.jpg` | [Bamboo Basket.jpg](https://commons.wikimedia.org/wiki/File:Bamboo_Basket.jpg) | Maina Tudu | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `bamboo-storage-basket-1.jpg` | [Chhabda or tokri (bamboo basket).jpg](https://commons.wikimedia.org/wiki/File:Chhabda_or_tokri_(bamboo_basket).jpg) | Kavittaa | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `bamboo-storage-basket-2.jpg` | [Chhabda or tokri (Bamboo basket) 2.jpg](https://commons.wikimedia.org/wiki/File:Chhabda_or_tokri_(Bamboo_basket)_2.jpg) | Kavittaa | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `jute-bag-1.jpg` | [Jute Bag.JPG](https://commons.wikimedia.org/wiki/File:Jute_Bag.JPG) | Fahad Faisal | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `honey-500g-1.jpg` | [Honey miele.jpg](https://commons.wikimedia.org/wiki/File:Honey_miele.jpg) | Marcobeltrametti | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `honey-1kg-1.jpg` | [Jar and honey stick.jpg](https://commons.wikimedia.org/wiki/File:Jar_and_honey_stick.jpg) | Tasmanianbeekeepers | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `honey-1kg-2.jpg` | [Honey spoon.jpg](https://commons.wikimedia.org/wiki/File:Honey_spoon.jpg) | Fæ | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `beeswax-candle-1.jpg` | [Wax candles lit.jpg](https://commons.wikimedia.org/wiki/File:Wax_candles_lit.jpg) | Titus Tscharntke | Public domain |
| `beeswax-candle-2.jpg` | [Beeswax for jewellery.jpg](https://commons.wikimedia.org/wiki/File:Beeswax_for_jewellery.jpg) | Mauro Cateb | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `kulhad-1.jpg` | [Kulhad Chai 3.jpg](https://commons.wikimedia.org/wiki/File:Kulhad_Chai_3.jpg) | Gannu03 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `kulhad-2.jpg` | [Kulhar-manufacturing.JPG](https://commons.wikimedia.org/wiki/File:Kulhar-manufacturing.JPG) | Shantanu.parc | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `diya-1.jpg` | [Earthen Glow.jpg](https://commons.wikimedia.org/wiki/File:Earthen_Glow.jpg) | Anushka10patel | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `diya-2.jpg` | [Diwali Lamp village.jpg](https://commons.wikimedia.org/wiki/File:Diwali_Lamp_village.jpg) | Nilimajhapate | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `matka-1.jpg` | [Mitti ka matka.jpg](https://commons.wikimedia.org/wiki/File:Mitti_ka_matka.jpg) | PSatyalakshmi | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `handi-1.jpg` | [Handi 1.JPG](https://commons.wikimedia.org/wiki/File:Handi_1.JPG) | Miansari66 | [CC0](http://creativecommons.org/publicdomain/zero/1.0/deed.en) |
