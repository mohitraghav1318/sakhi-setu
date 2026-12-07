# Phase 3b: Public marketplace UI, contact, seller inbox (frontend only)

Date: 2026-12-06 · Branch `feat/marketplace` · Built from "Endpoint reference (for Phase 3b)" in `docs/reports/phase3a-marketplace-api.md`. No `Backend/` code changed.

## What was built

| Route | Behaviour |
|---|---|
| `/[locale]/marketplace` | Public. Title + one-line pitch, search (debounced 400 ms), category chips from `GET /categories` ("All" + count, sideways scroll on phones), state dropdown (`SearchableSelect`, "All states" option), district text (debounced), sort select. Filters live in the URL (`?q=&category=&state=&district=&sort=`; the default `sort=newest` and empty values are left out). Changing a filter loads page 1; **Load more** appends the next page (duplicates dropped by id). Grid has 2 columns on phones, 3 from 768px and 4 from 1100px. Skeleton cards while loading, an empty state with "Clear all filters", and an error state with retry. |
| `/[locale]/marketplace/[productId]` | Public. Gallery (main image + tappable thumbnails), category chip, title, big "₹price / unit", minimum order, stock line, description (`white-space: pre-line`), seller card (shop, district/state, bio, "View shop"), **ContactBlock**, "More from this shop" grid. A 404 or 400 shows "Product not available" + a link to the marketplace. |
| `/[locale]/shop/[sellerId]` | Public. Shop header (name, location, bio), a ContactBlock for the shop (`sellerId`, no product), and the product grid. A 404 shows "Shop not available". |
| `/[locale]/my-shop` | Shop manager now has **Products / Messages** tabs, with a red badge showing `newInquiryCount` on Messages, plus a "View my public shop" link in the header. |

**ContactBlock** (`features/Marketplace/components/ContactBlock/`, used on the product and shop pages):
- With a `whatsappNumber` it shows a big green WhatsApp link to `https://wa.me/91<n>?text=<encodeURIComponent(msg)>`, opened with `target="_blank" rel="noopener noreferrer"`. The message is locale-aware and contains the product title (or shop name) and the absolute page URL. A Call link goes to `tel:+91<n>`.
- Without a number it shows "This seller prefers to be contacted through messages" and the form only.
- The inquiry form is always shown: name, phone (`+91` prefix, `inputMode="numeric"`, `+91 98765-00099` → `9876500099`), and a message prefilled with a polite default that names the product. Client validation mirrors the backend (name 2–60, `^[6-9]\d{9}$`, message 5–500) with translated errors. A honeypot `website` input sits in an off-screen wrapper (`position:absolute; left:-10000px`, not `display:none`) with `tabIndex={-1}`, `autoComplete="off"` and `aria-hidden="true"`, and is always sent as `""`.
- On success the form is replaced by "Your message has been sent…". A 429 shows the translated "Too many messages…", a 404 shows a translated "no longer available", and other errors go through `FormMessage` (via `ApiErrorMessage`).

**Inbox** (Messages tab): status chips (All / New / Contacted / Closed → `?status=`). Each card shows the buyer name and phone, Call and "Reply on WhatsApp" links to the buyer (`wa.me/91<buyerPhone>` with a short greeting), the message (line breaks kept), the linked product (thumbnail + title → public product page) or "Message about your shop", and a relative date (`Intl.RelativeTimeFormat`, current locale). Actions: NEW → "Mark as contacted", CONTACTED → "Close", CLOSED → "Reopen" (→ NEW). Each action is optimistic: the list and badge change at once and roll back on error, then the badge re-syncs from `GET /profile/me`. In a filtered view a card that no longer matches the filter leaves the list. The empty inbox shows "No messages yet. Share your shop link with buyers!" and a "Copy shop link" button (`navigator.clipboard`, "Copied!"; if copying fails, the link is shown for manual copying).

**Entry points:** the Navbar has "बाज़ार" / "Marketplace" for everyone (desktop + mobile drawer). The Dashboard My Shop card shows "N new messages" when `newInquiryCount > 0`.

**Images:** `cldUrl(url, width)` inserts `f_auto,q_auto,w_<w>,c_limit` after `/upload/` (non-Cloudinary URLs are returned unchanged). Cards use 400, the main image 900, thumbnails and inbox thumbs 160. They are plain `<img>` with `width`/`height` attributes, an `aspect-ratio` box, `decoding="async"`, and `loading="lazy"` everywhere except the main gallery image.

## Files

Created:
- `frontend/src/lib/marketplaceApi.js`: `listProducts`, `getProduct`, `getShop`, `listCategories`, `sendInquiry`.
- `frontend/src/lib/cloudinaryImage.js` (`cldUrl`) + `cloudinaryImage.test.js` (3 tests).
- `frontend/src/app/[locale]/marketplace/page.js` (wraps the client feature in `<Suspense>`, needed for `useSearchParams` in a production build, per `next/dist/docs/.../use-search-params.md`), `marketplace/[productId]/page.js`, `shop/[sellerId]/page.js` (`await params`, mirrors `courses/[courseId]/page.js`).
- `frontend/src/features/Marketplace/`: `Marketplace.jsx`, `.module.scss`, `hooks/useMarketplace.js`, `data/marketplace.data.js`, and `components/`: `ProductCard/`, `ProductGrid/` (grid + skeletons), `CategoryChips/`, `FilterBar/` (+`hooks/useDebouncedText.js`), `ContactBlock/` (`ContactBlock.jsx`, `InquiryForm.jsx`, `hooks/useInquiryForm.js`), `InfoScreen/`.
- `frontend/src/features/ProductDetail/`: `ProductDetail.jsx`, `.module.scss`, `hooks/useProductDetail.js`, `components/Gallery/` (+`hooks/useGallery.js`), `components/SellerCard/`.
- `frontend/src/features/Shop/`: `Shop.jsx`, `.module.scss`, `hooks/useShop.js`.
- `frontend/src/features/MyShop/components/Inbox/` (+`hooks/useInbox.js`), `components/InquiryCard/`, `components/ShopManager/hooks/useInquiryCount.js`.
- `frontend/src/messages/{hi,en}/marketplace.json` (101 keys each, identical key sets).

Changed:
- `frontend/src/lib/sellerApi.js`: `listMyInquiries(status)`, `updateInquiryStatus(id, status)`.
- `frontend/src/features/MyShop/components/ShopManager/ShopManager.jsx` + `.module.scss`: tabs, badge, "View my public shop".
- `frontend/src/features/MyShop/data/myShop.data.js`: `INQUIRY_FILTERS`, `INQUIRY_ACTION`, `relativeTime()`.
- `frontend/src/components/Navbar/Navbar.jsx`: Marketplace link (desktop + drawer, all users).
- `frontend/src/features/Dashboard/components/MyShopCard/MyShopCard.jsx` + `.module.scss`: new-messages pill.
- `frontend/src/i18n/request.js`: `marketplace` added to `namespaces`.

Reused: `occupations`, `states`, `units` namespaces; `Input` (prefix/hint/inputMode), `Button`, `SearchableSelect`, `FormMessage`, `ApiErrorMessage`, `StatusScreen`, `STATE_KEYS`.

## Proof

### Static checks (from `frontend/`)
- `npx tsc --noEmit` → exit 0 (`TSC_OK`).
- `npm run build` → `✓ Compiled successfully`; the route table includes `ƒ /[locale]/marketplace`, `ƒ /[locale]/marketplace/[productId]`, `ƒ /[locale]/shop/[sellerId]`.
- `npm run lint` → `✖ 4 problems (4 errors, 0 warnings)`, the 4 known ones only: `components/Navbar/Navbar.jsx`, `components/SearchableSelect/useSearchableSelect.js`, `context/AuthContext.jsx`, `features/Home/hooks/useScrollReveal.js`. **No new warnings**: each `<img>` carries an `eslint-disable-next-line @next/next/no-img-element` with a reason, as in Phase 2b. Data effects only set state in `.then()`, and loading is derived from a result key, so there are no new `set-state-in-effect` errors.
- `node --test "src/**/*.test.js"` → `tests 36, pass 36, fail 0`.

### Browser run (Playwright 1.64.1, headless Google Chrome)
Ports 3000 and 5000 were already in use by the developer's own `next dev` and backend, so they were left alone. For the run:
- Backend: `NODE_OPTIONS=--dns-result-order=ipv4first PORT=5055 CLIENT_URL=http://localhost:3055 node src/server.js` from `Backend/` → `Server running on port 5055`.
- Frontend: `NEXT_PUBLIC_API_URL=http://localhost:5055 npm run build`, then `next start -p 3055`.

Both servers were stopped at the end (ports 3055/5055 closed). `.next` was then rebuilt with the normal `.env` (bundle points at `localhost:5000` again). The script was kept out of the repo. Full step log: `phase3b-screens/steps.txt`. The final run was **44/44 PASS**. The backend log for the run has only 4xx (401 `auth/me` while logged out, the intended 404s for product 7 / shop 9999), and no 5xx.

Asserted values (from `steps.txt`):

```
PASS filter: category chip updates URL /hi/marketplace?category=PAPAD_PICKLE_MAKING   (chip "पापड़ और अचार बनाना 3" → 3 cards)
PASS filter: sort updates URL (and keeps category) ?category=PAPAD_PICKLE_MAKING&sort=price_asc
PASS back button: returns to category-only URL ?category=PAPAD_PICKLE_MAKING
PASS filter: search is debounced into URL (category kept) {"search":"?q=zzqx-no-such-item&category=PAPAD_PICKLE_MAKING","msAfterTyping":426}
PASS empty state shown → "clear filters" → /hi/marketplace, search box cleared
PASS filter: district updates URL {"search":"?district=meer","cards":1}
PASS load more appends {"before":4,"after":6,"firstIds":["6","5","4","2"],"allIds":["6","5","4","2","1","8"],"loadMoreButtonLeft":0}
  network: /api/marketplace/products?sort=newest&page=1&limit=4 → page 1, 4 items, total 6, totalPages 2
           /api/marketplace/products?sort=newest&page=2&limit=4 → page 2, 2 items
PASS card image uses cldUrl w_400 https://res.cloudinary.com/<cloud_name>/image/upload/f_auto,q_auto,w_400,c_limit/v1796539675/lms/products/vixl8cqmvr7bqho58az5.png
     card <img> attrs {"loading":"lazy","decoding":"async","width":"400","height":"300"}
PASS gallery: main w_900, thumbs w_160 {"thumbs":2};  tapping a thumbnail switches the main image

decoded WhatsApp text: नमस्ते, मैंने आपका सामान 'Handwoven Bamboo Basket' देखा: http://localhost:3055/hi/marketplace/1 . मुझे इसके बारे में जानकारी चाहिए।
PASS whatsapp href starts with https://wa.me/91           (https://wa.me/919876543210?text=%E0%A4%A8...)
PASS whatsapp href contains url-encoded product URL http%3A%2F%2Flocalhost%3A3055%2Fhi%2Fmarketplace%2F1
PASS whatsapp opens new tab safely {"target":"_blank","rel":"noopener noreferrer"}
PASS tel href is tel:+91<same 10 digits> tel:+919876543210
PASS honeypot exists, off-screen, not display:none {"boundingBox":{"x":-10000,"y":694.56,"width":181,"height":19},"tabIndex":-1,"autocomplete":"off","ariaHidden":"true","wrapperDisplay":"block","wrapperPosition":"absolute","wrapperLeft":"-10000px","value":""}
PASS client validation blocks bad form (no POST sent) {"name":"नाम 2 से 60 अक्षर का होना चाहिए।","phone":"सही 10 अंक का मोबाइल नंबर डालें (6, 7, 8 या 9 से शुरू)।"}
PASS phone input normalises +91 98765-00099 → 9876500099
POST /api/marketplace/inquiries payload {"productId":1,"buyerName":"Playwright Test Buyer","buyerPhone":"9876500099","message":"नमस्ते, मुझे 'Handwoven Bamboo Basket' खरीदना है। कृपया कीमत और डिलीवरी के बारे में बताएं।","website":""}
response 201 {"success":true,"data":{"id":10,"createdAt":"2026-12-06T08:00:18.616Z"}}
PASS honeypot `website` sent empty
PASS inquiry row created (count +1) {"before":{"inquiryCount":9},"after":{"inquiryCount":10},"row":{"id":10,"sellerId":1,"productId":1,"buyerName":"Playwright Test Buyer","buyerPhone":"9876500099","status":"NEW",...}}
PASS 429 shows translated 'too many messages' (mocked response)
DB showPhone=false: {"id":3,"userId":28,"showPhone":false}
PASS showPhone=false: no WhatsApp/Call, form + note shown {"payloadSeller":{"id":3,"showPhone":false,"whatsappNumber":null},"waCount":0,"telCount":0}
DB showPhone restored: {"id":3,"userId":28,"showPhone":true}
PASS shop page: header, contact, product grid {"cards":4,"waText":"नमस्ते, मैंने आपकी दुकान 'Asha Handicrafts' देखी: http://localhost:3055/hi/shop/1 . ..."}
PASS hidden product 7 → "यह सामान अभी उपलब्ध नहीं है";  shop 9999 → "यह दुकान अभी उपलब्ध नहीं है"
PASS /en WhatsApp text is English with /en URL: Hello, I saw your product 'Handwoven Bamboo Basket': http://localhost:3055/en/marketplace/1 . I would like to know more about it.
PASS 390px: 2-column grid, no horizontal scroll {"columns":2,"overflowPx":0};  product detail {"overflowPx":0}
PASS navbar Marketplace link: logged out (2 header links), logged in, mobile drawer (1)
PASS My Shop: Messages badge = DB NEW count {"badge":"6","db":{"sellerId":1,"NEW":6}}
PASS inbox card: {"tel":"tel:+919876500099","wa":"https://wa.me/919876500099?text=...","productLink":"/hi/marketplace/1","time":"अब"}
PASS status action "बात हो गई" → CONTACTED {"patch":200,"dbStatus":"CONTACTED","badgeBefore":6,"badgeAfter":5,"dbNew":5}
PASS status action "बंद करें"   → CLOSED    {"patch":200,"dbStatus":"CLOSED","badgeBefore":5,"badgeAfter":5,"dbNew":5}
PASS status action "फिर से खोलें" → NEW      {"patch":200,"dbStatus":"NEW","badgeBefore":5,"badgeAfter":6,"dbNew":6}
PASS filter chip New → /api/seller/inquiries?status=NEW, only NEW cards (6× "नया")
PASS empty inbox: copy shop link → clipboard http://localhost:3055/hi/shop/1 + 'Copied!' (list mocked empty)
PASS dashboard My Shop card shows new messages "6 नए संदेश"
SUMMARY: 44/44 passed
```

The DB counts and rows were read with Prisma from `Backend/` (`node --env-file=.env`). The `showPhone` toggle was `prisma.sellerProfile.update({ where: { id: 3, userId: 28 }, data: { showPhone: false } })`, restored to `true` in a `finally`.

**Inquiry rate limit:** the test backend was a fresh process (in-memory limiter), and the whole session made **3 real** `POST /inquiries` across 3 runs (rows 8, 9, 10), under the limit of 5. The 429 state was shown by fulfilling that request with a 429 **in the browser (mocked)**; the real 429 was already proven in Phase 3a.

**Load more:** there are only 6 public products. The test page rewrote `limit=12` to `limit=4` in the browser (Playwright `route.continue`), so the real API returned 2 pages; the app code always asks for 12.

### Bugs found and fixed during the run
1. **ICU quotes:** messages written as `'{title}'` printed a literal `{title}`, because `'` is ICU's escape character. They now use `''{title}''`. A script ran every `marketplace` key in both locales through `use-intl`'s `createTranslator`: no unformatted `{…}` remained, and the key sets are identical (101/101). Inquiry **8**, saved before the fix, has the literal text "नमस्ते, मुझे {title} खरीदना है…" (test data; visible in screenshot 19).
2. **Mobile overflow:** at 390px the state dropdown and sort select stuck out past the filter card, because the `1fr` grid tracks would not shrink below their content. Fixed with `minmax(0, 1fr)` + `min-width: 0`. The first overflow check (`scrollWidth`) had missed it; the final check uses the right edge of every element in `main` (horizontal scrollers excluded).

### Screenshots (`docs/reports/phase3b-screens/`)
| File | Shows |
|---|---|
| `01-marketplace-desktop-hi.png` | Browse, desktop 1280, 4-column grid, chips with counts, out-of-stock badge, no-photo placeholder |
| `02-marketplace-category-filter-hi.png` | Category chip "पापड़ और अचार बनाना" applied |
| `03-marketplace-empty-state-hi.png` | Empty state + "Clear all filters" |
| `04-marketplace-load-more-hi.png` | After Load more (4 + 2) |
| `05-product-detail-whatsapp-call-hi.png` | Detail with gallery, WhatsApp + Call, form, seller card, more from shop |
| `06-inquiry-validation-hi.png` | Translated client validation |
| `07-inquiry-success-hi.png` | Thank-you state |
| `08-inquiry-429-mocked-hi.png` | Translated 429 message (mocked response) |
| `09-product-detail-no-phone-form-only-hi.png` | Seller B with `showPhone=false`: note + form only |
| `10-shop-page-hi.png` | Shop page |
| `11-product-not-available-hi.png` | Hidden product 7 → friendly 404 |
| `12-marketplace-en.png`, `13-product-detail-en.png` | `/en` |
| `14-marketplace-mobile-390-hi.png`, `15-marketplace-mobile-390-category-hi.png`, `16-product-detail-mobile-390-hi.png` | 390px |
| `17-mobile-drawer-marketplace-link-hi.png` | Drawer "बाज़ार" link (logged out) |
| `18-my-shop-products-tab-badge-hi.png` | Shop manager tabs, Messages badge, "View my public shop" |
| `19-my-shop-messages-tab-hi.png` | Inbox cards |
| `20-inbox-after-mark-contacted-hi.png` | After "Mark as contacted" |
| `21-inbox-filter-new-hi.png` | Filter "नए" |
| `22-inbox-empty-copied-mocked-hi.png` | Empty inbox + "Copied!" (list mocked empty) |
| `23-dashboard-new-messages-hi.png` | Dashboard card "6 नए संदेश" |

As in Phase 2b, in some full-page captures (e.g. 16) the sticky navbar appears partway down the page. That comes from how Playwright stitches full-page captures, not from the layout.

## Known gaps
- **Mocked, not real:** the 429 UI and the empty-inbox/copy-link state used browser-side mocked responses, because every test seller has messages and the real limit is shared. The real 429 is proven in the 3a report.
- **Inbox product link** goes to the **public** product page, as the spec asked. If that product is now HIDDEN/REMOVED, the seller lands on the friendly "Product not available" page. The 3a note suggested linking to `/my-shop/products/:id/edit` instead; that is a one-line change if preferred.
- The marketplace pages fetch on the client, so the first HTML has no product content (no SEO/OG tags) and the `Suspense` fallback is empty. Fine for the "share on WhatsApp" use; server rendering + metadata would be a later improvement.
- The relative date is computed when the inbox list loads and does not tick while the page stays open.
- Backend error text that is not mapped (e.g. validation lists that slip past client checks) is still English on `/hi`, as in Phase 2b.
- In the en locale the minimum order reads "Minimum order: 2 Piece", because it reuses the `units` names; the `per.*` strings are lower-case.
- `SearchableSelect` keeps its hard-coded English "Search..." text (pre-existing).
- The Messages tab is component state, not in the URL, so the Dashboard card links to `/my-shop` (Products tab).

## Test data left
| What | Value |
|---|---|
| Inquiries 8, 9, 10 | Seller A (profile 1), product 1, buyer "Playwright Test Buyer" / `9876500099`, all `NEW` (10 went NEW→CONTACTED→CLOSED→NEW). 8 has the literal `{title}` message. |
| Seller A `newInquiryCount` | 6 |
| Seller B (profile 3) | `showPhone` toggled false → **restored to true** |

Cleanup is unchanged: deleting users 27 and 28 cascades to their profiles, products, images and inquiries. No Cloudinary assets were created in this phase.
