# Dashboard design v1 (LOCKED) — SHG member view

Source of truth for the dashboard UI-polish phase. Designed and locked on 7 Dec 2026 in Claude Design
(canvas: https://claude.ai/artifact/GS7c9vyoYUbkBKsP3W3B7j, artboard "Desktop — SHG member dashboard").
Do not copy design-tool HTML; rebuild with our components, SCSS tokens (`_variables.scss`), the shared
mixins in `features/Home/styles/_home.scss` and next-intl. Every visible string goes into
`src/messages/{hi,en}/dashboard.json`. Same global rules as `landing-v1.md` §0 (fonts, no italics/
eyebrows/gradients/animations/emoji, hover = colour change only, one breakpoint 860px, touch targets ≥ 44px).

Scope of v1: **SHG_MEMBER** dashboard only. ADMIN and BUYER keep their current blocks for now (a later
version will restyle them); they must still render and must not break. Loading skeleton, error state
and the Edit Profile modal keep their behaviour, restyled with the new tokens.

The site navbar/footer are already done in the landing phase — the dashboard page only renders its body.

## 1. Welcome section (hero style)

Same structure as landing Hero: section `position: relative; overflow: hidden`, an **indigo panel**
absolutely positioned top/right/bottom 0, width 36% (desktop only). Inner container (1200px, 32px
gutter), 2-column grid 1fr / 1fr, gap 56px, align centre, padding 48px top / 64px bottom.

Left column (flex column, gap 22px):
- h1 (landing h1 size, Baloo 2 700, indigo-deep): "नमस्ते, **[{name}]**" / "Namaste, **[{name}]**" —
  the first name sits on the marigold highlight (reuse `Home/components/Highlight`).
- Lead (landing lead style, max-width 30em): "जहाँ छोड़ा था वहीं से कोर्स शुरू कीजिए, खरीदारों के संदेश देखिए, और देखिए अभी खरीदारों को क्या चाहिए।" /
  "Pick up your course where you left it, check messages from buyers, and see what buyers need right now."
- Profile pills row (wrap, gap 10px): white pill, 40px tall, 1px border-soft, radius 999, padding 0 16px,
  16px text, 18px leaf-coloured lucide icon: `Users` + shgName · `MapPin` + "district, state" ·
  `Briefcase` + occupation (enum translation). Missing value → pill shows "नहीं भरा" / "Not specified".
- Actions row (wrap, gap 20px): primary indigo button (btn-primary mixin, 56px) **कोर्स जारी रखें /
  Continue learning** + arrow icon → scrolls to / links to the "My courses" section (`#my-courses`);
  if no enrollments it reads **कोर्स देखें / Explore courses** → /courses. Then a text button: 44px white
  circle (1.5px border-strong) with `Pencil` icon + **प्रोफ़ाइल बदलें / Edit profile** (opens the existing modal).

Right column (padding-left 32px): **My shop card** (white, radius 14, shadow-photo, overflow hidden):
- Photo strip 200px tall, cover: first image of the seller's first product (`cldUrl`). No product image →
  indigo-tint block with a centred 40px `Store` icon (indigo).
- Status chip bottom-left of the photo (32px, radius 999, 14px 700, dot 8px): ACTIVE → leaf-tint bg,
  leaf-ink text "दुकान चालू है / Shop is live"; SUSPENDED → `#f6e3e3`-style alta tint (add token
  `--color-alta-tint` if missing), alta text "दुकान रोकी गई / Shop suspended".
- Body padding 22px 24px 24px, gap 16px: label "मेरी दुकान / My shop" (15px ink-soft), shop name (Baloo 2
  700 26px indigo-deep).
- 2-col stat grid (gap 12px), each box radius 8, padding 12px 14px: products — cream bg, number Baloo 28px
  indigo-deep, label "सामान / products listed"; new messages — marigold-tint bg, number alta, label
  marigold-ink "नए संदेश / new messages" (= `newInquiryCount`).
- Buttons (2 equal, 48px, radius 8, gap 12px): **दुकान खोलें / Open my shop** (marigold bg, indigo-deep
  700) → /my-shop; **सामान जोड़ें / Add product** (outline 1.5px indigo, `Plus` icon) → the existing
  add-product route under /my-shop.
- **No shop yet**: same card, photo strip = indigo-tint + Store icon, no chip, name line =
  "अपनी दुकान खोलिए / Open your shop", one line ink-soft "दुकान खोलते ही आपका सामान बाज़ार में दिखने लगता है।" /
  "Your products show in the marketplace as soon as you open a shop.", one full-width marigold button
  **दुकान खोलें / Open a shop** → /my-shop.
- Data: existing `useMyShopCard` (seller profile) + the seller's product list endpoint for the photo.

Mobile (<860px): single column, text first; the shop card sits on a full-bleed indigo band
(padding 32px 20px 56px), exactly like the landing hero photo column. Buttons stack full width.

## 2. My courses (`id="my-courses"`)

Container, padding 72px top (56px mobile). Header row = landing `section-head`:
- h2 (landing h2, may use 42px max): "मेरे **[कोर्स]**" / "My **[courses]**" + lead 19px ink-muted
  "{count} कोर्स चल रहे हैं। अपने फ़ोन पर, अपने समय पर देखिए।" / "{count} courses active. Watch on your phone, at your own time." (ICU plural).
- Right link (underline-link mixin): **और कोर्स देखें → / Explore more courses →** → /courses.

Cards: grid `repeat(auto-fill, minmax(260px, 1fr))`, gap 24px. Card = landing Popular-courses card:
white, 1px border-soft, radius 14, overflow hidden, whole card is a link to the course.
- Thumbnail 16:10 cover — same `thumbnailOf(course)` logic as PopularCourses (first lesson thumbnailUrl,
  else YouTube hqdefault); category tag top-left (cream bg, 14px 700, radius 6, enum translation);
  44px alta play circle bottom-right.
- Body padding 18px, gap 8px: title Baloo 21px 700 indigo-deep; meta "मुफ़्त · हिंदी · AI से सवाल पूछें" /
  "Free · Hindi · Ask AI" (15px leaf 600); footer row (margin-top auto, 12px top padding, 1px subtle
  top border): "पढ़ाई जारी रखें / Continue learning" + "→", 17px 700 indigo.
- No progress bar (we do not track lesson progress).
- Empty state: white card, radius 14, padding 32px, centred: existing empty text + primary button
  **कोर्स देखें / Explore courses**. Loading: 3 skeleton cards same size. Error: existing error text.
- Mobile: same grid (one column) — no horizontal scroll here.

## 3. Bottom row: Buyers need right now + Shortcuts

Container, padding 72px top / 96px bottom. Flex row, wrap, gap 32px: left `flex: 999 1 560px`,
right aside `flex: 1 1 320px` (stacks on mobile).

Left — **Buyers need right now**:
- Header row (section-head): h2 36px "खरीदारों को **[अभी]** चाहिए" / "Buyers need **[right now]**",
  lead 18px "आपके ज़िले और काम से मिलते अनुरोध।" / "Requests that match your district and work."; right
  underline-link **सभी अनुरोध → / All requests →** → /buy-requests.
- Up to 2 cards (grid `repeat(auto-fill, minmax(260px, 1fr))`, gap 20px) — same card as landing §6:
  white, radius 14, padding 20px, gap 12px: top row = category tag (marigold-tint / marigold-ink, radius 6)
  + clock icon "{n} दिन में / In {n} days" (alta 15px 600); title Baloo 20px; MapPin + buyer type /
  district line (15px ink-soft); 1px subtle divider; bottom row: "मात्रा / Quantity" label 14px +
  quantity 20px 700, and an outline button **संपर्क करें / Contact buyer** (44px) → the request's detail page.
- Data: existing SHG board endpoint (`listBuyRequestBoard`), OPEN + not expired. Prefer requests in the
  user's district; if the endpoint can filter by category/occupation use the user's occupation too; if
  fewer than 2 match, fill with the newest. **No backend change in this phase** — if a filter isn't
  supported, sort/filter client-side on what the endpoint returns.
- Empty: one white card "अभी कोई नया अनुरोध नहीं है। / No new requests right now." + link to board.

Right aside (gap 16px):
- h2 28px "शॉर्टकट / Shortcuts".
- White list card (radius 14, overflow hidden), 4 rows, each a link: min-height 72px, padding 12px 18px,
  1px subtle bottom divider (none on last), 44px round icon circle + title (18px 700 indigo-deep) +
  description (15px ink-soft) + "→". Rows and circle colours:
  1. `BookOpen` on indigo-tint/indigo — कोर्स देखें / Explore courses — "हिंदी में नए मुफ़्त कोर्स" / "New free skill courses in Hindi" → /courses
  2. `MessageSquare` on marigold-tint/marigold-ink — दुकान के संदेश / My shop messages — "{n} खरीदारों ने लिखा है" / "{n} buyers wrote to you" (0 → "कोई नया संदेश नहीं / No new messages") → /my-shop inquiries
  3. `ClipboardList` on leaf-tint/leaf-ink — खरीद अनुरोध बोर्ड / Buy requests board — "खरीदारों के बड़े ऑर्डर" / "Bulk orders from buyers" → /buy-requests
  4. `Users` on subtle/indigo-deep — समुदाय / Community — "दूसरी SHG बहनों से बात करें" / "Talk to other SHG members" → existing community route (if none, link to /courses).
- Help card: indigo-deep bg, radius 14, padding 22px, text `--color-footer-text`: title Baloo 22px white
  "मदद चाहिए? / Need help?", 16px text "किसी भी कोर्स की चर्चा में सवाल पूछिए या AI सहायक से। जवाब हिंदी में मिलेगा।" /
  "Ask any doubt inside a course discussion, or ask the AI helper. Replies come in Hindi.", white
  44px button **AI सहायक से पूछें / Ask the AI helper** → the first enrolled course page (else /courses).

## 4. Removed from the old dashboard (member view)

Old hero banner with avatar + status pill, the 4 stat cards (replaced by pills + shop card), the old
MyShopCard row (replaced by the shop card in §1) and the old Quick Shortcuts copy. Delete unused SCSS
and unused message keys only after both locales are updated.

---

## 5. ADMIN dashboard (LOCKED 7 Dec 2026, artboard "Desktop — Admin dashboard")

Replaces the old admin hero + "Platform Overview" + marketplace stats row. Same tokens/mixins as §1–3.

- **Welcome (hero style, indigo panel 36% right):** small white pill with `ShieldCheck` icon "प्रशासक / Administrator"
  (alta text); h1 "प्लेटफ़ॉर्म का **[हाल]**" / "Platform **[overview]**"; lead "देखिए कोर्स और बाज़ार कैसे चल रहे हैं, और पहले क्या देखना है।" /
  "See how courses and the marketplace are doing, and act on what needs you first."; actions: primary
  **कोर्स संभालें / Manage courses** (`BookOpen`) → /admin/courses; text button with 44px alta circle (`Store`)
  **बाज़ार प्रबंधन / Marketplace admin** → /admin/marketplace; text button **प्रोफ़ाइल बदलें / Edit profile** (modal).
- **Needs attention card** (right, white, radius 14, shadow-photo, padding 24): title Baloo 26px; 4 link rows (64px,
  subtle top divider): count badge (min 52×44, radius 8, Baloo 24px) + title 18px 700 + 15px description + "→". Rows:
  new inquiries (`inquiries.new`, marigold-tint), suspended shops (`sellers.suspended`, alta-tint), hidden products
  (`products.hidden`, indigo-tint), out of stock (`products.outOfStock`, subtle). All → /admin/marketplace
  (its tab lives in state, no deep link yet).
- **Courses and learners:** section-head h2 "कोर्स और **[सीखने वाली]**" / "Courses and **[learners]**", lead,
  underline-link → /admin/courses. Row: left column of 3 stat cards (52px round icon + Baloo 36px value + label):
  totalCourses, totalEnrollments, totalUniqueEnrolledUsers. Right card "Enrollments by course": top 6 courses by
  enrollmentCount desc — category tag + title (ellipsis) + "{n} learners", 10px marigold bar on subtle track
  (width relative to the max).
- **The marketplace:** h2 "**[बाज़ार]** का हाल" / "The **[marketplace]**", lead, underline-link → /admin/marketplace.
  4 link cards (auto-fill 260px): label + 40px round icon, Baloo 40px value, divider + sub line:
  sellers.active ("{n} suspended"), products.active ("{hidden} hidden · {outOfStock} out of stock"),
  buyRequests.open ("{buyers} buyers registered"), inquiries.total ("{n} in the last 7 days").
- Data: existing `useAdminStats` (GET /api/courses/admin/stats) and `useMarketplaceStats` (GET /api/admin/marketplace/stats).
  No backend change.
