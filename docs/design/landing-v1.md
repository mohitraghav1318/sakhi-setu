# Landing page design v1 (LOCKED) — "Sakhi Setu / सखी सेतु"

Source of truth for the UI-polish phases. Designed and locked on 6 Dec 2026 in Claude Design
(canvas: https://claude.ai/artifact/UjXd7D5BWD2SVoTRsbR3H9). Do not copy design-tool HTML; rebuild
with our components, SCSS tokens and next-intl. Every visible string below goes into
`src/messages/{hi,en}/<namespace>.json`.

## 0. Global rules

- **Brand name:** "सखी सेतु" (hi) / "Sakhi Setu" (en). Replaces "Rural Women Helper" / "LMS" everywhere in the UI (navbar, footer, `<title>`, metadata).
- **No** italics, eyebrow labels above headings, gradients, scroll/entrance animations, emoji. Hover = colour change only.
- **Fonts:** headings (h1–h3, logo, big numbers) = **Baloo 2** 600/700 (Devanagari + Latin). Body/UI = **Mukta** 400–700. Load Baloo 2 exactly the same way Mukta is loaded today (next/font), expose it as `--font-display`.
- **Layout:** content container max-width 1200px, side padding 32px desktop / 20px mobile (16px in marketplace grid). One breakpoint: **860px** (below = mobile layout). Sections: 96px vertical padding desktop, 56px mobile.
- **Touch targets** ≥ 44px. Primary buttons 56px tall in sections, 44px in navbar.
- **Headline highlight:** one word/phrase per heading sits on a marigold block: `background: marigold; padding: 0 .2em; border-radius: 10px; box-decoration-break: clone`.
- **Heading sizes:** h1 `clamp(38px, 4.6vw, 62px)` / line-height 1.18; section h2 `clamp(32px, 3.6vw, 48px)` / 1.2; body lead `clamp(17px, 1.4vw, 20px)` / 1.6.

### Tokens (add any missing ones to `_variables.scss`)

| Token | Value | Use |
|---|---|---|
| bg | `#faf3e6` | page background (cream) |
| surface | `#ffffff` | cards |
| surface-warm | `#fffdf8` | alternate section bg (marketplace) |
| border | `#eadfca` | card borders |
| border-strong | `#d9c9aa` | inputs, chips, secondary buttons |
| subtle | `#f1e6d2` | dividers inside cards |
| ink | `#2b2620` | body text |
| ink-muted | `#4a4036` | lead paragraphs |
| ink-soft | `#5a5046` | secondary text |
| indigo | `#24446b` | primary buttons, panels |
| indigo-deep | `#16283f` | headings, footer bg, chip active |
| marigold | `#e2a33d` | highlight block, Join button, underlines |
| alta | `#a13d3d` | play buttons, deadline text, nav hover |
| leaf | `#5c7a52` | meta text, success |
| leaf-tint | `#e9f0e5` / text `#3f5a37` | WhatsApp chip |
| indigo-tint | `#e8eef5` | "Message" chip |
| marigold-tint | `#fbefd9` / text `#7a4f0f` | category tag on buy requests |
| radius | 8 (buttons, inputs, photos in panels) / 14 (cards, big panels) / 999 (chips, avatars, play button) |

### Images

Use the demo photos already in `Backend/scripts/demo-data/images/` (Wikimedia Commons; credits in `CREDITS.md`). For static landing images copy resized versions (≤1000px wide, JPEG q80) to `frontend/public/images/home/`. Sections that show products/courses should use **live API data + `cldUrl()`** where an endpoint exists; the photo files are the fallback/static parts only.

---

## 1. Navbar (guest view; logged-in role menus come later)

Desktop (≥860px), height 80px, bg = page cream, no border:
- Left: logo = 36×36 indigo square (radius 10) with marigold "स" in Baloo 2 22px, then brand name Baloo 2 700 26px indigo-deep.
- Centre links (gap 32px, 18px Mukta): होम / कोर्स / बाज़ार / खरीद अनुरोध. Active link: indigo-deep 600 + 2px marigold bottom border. Hover: alta.
- Right (gap 12px): language segmented control (white, 1px border-strong, radius 8, padding 3px) with two 36px buttons "हिं" / "EN" — active = indigo bg + white text; then **लॉगिन** (outline 1.5px indigo, 44px, radius 8); then **मुफ़्त जुड़ें** (marigold bg, indigo-deep text, 700).

Mobile (<860px), height 64px: logo + name left; right = compact language button (shows the *other* language: "EN" or "हिं", white, border-strong) + 44×44 hamburger (indigo bg, white icon, radius 8, X when open). Open menu = full-width panel under the bar: links as 56px rows with bottom dividers (20px text), then full-width **मुफ़्त जुड़ें** (marigold) and **लॉगिन** (outline) buttons, 52px tall.

Language switching must keep using `@/i18n/navigation` (same route, other locale).

Copy (hi / en): होम/Home, कोर्स/Courses, बाज़ार/Marketplace, खरीद अनुरोध/Buy requests, लॉगिन/Log in, मुफ़्त जुड़ें/Join free, मेनू/Menu (aria), भाषा चुनें/Choose language (aria).

## 2. Hero

Two-column grid (1fr 1fr, gap 64px, vertically centred), padding 48px top / 72px bottom. Behind the right column, an **indigo panel** absolutely positioned: top 0, bottom 0, right 0, width 36% of the viewport (desktop only).

Left column (gap 24px):
- h1: "हुनर सीखिए, सामान बनाइए, **[घर बैठे]** बेचिए" / "Learn a skill, make it, and sell it **[from home]**" ([] = marigold highlight).
- Lead: "स्वयं सहायता समूह की बहनों के लिए हिंदी में मुफ़्त वीडियो कोर्स, और अपनी दुकान, जहाँ खरीदार सीधे फ़ोन या WhatsApp करते हैं।" / "Free video courses in Hindi for Self Help Group members, and your own shop where buyers call or WhatsApp you directly."
- Buttons row (gap 20px): primary indigo **कोर्स शुरू करें / Start a course** (56px, radius 8) → /courses; then a text button with a 44px alta circle containing a store icon + **बाज़ार देखें / Browse marketplace** → /marketplace.
- Proof row: 4 overlapping round photos (48px, 3px cream border, −14px overlap: mango pickle, honey, bamboo basket, kulhad) + text "मेरठ, जयपुर, जोरहाट, सातारा और गया की बहनों का बनाया सामान" / "Made by women from Meerut, Jaipur, Jorhat, Satara and Gaya".

Right column (padding-left 40px, relative): photo `dupatta-1.jpg`, width 100%, height 520px, cover, radius 14, shadow `0 24px 48px rgba(10,20,35,.28)`. Floating white card (radius 14, shadow) at left −8px / bottom 36px: 60px pickle thumbnail (radius 8) + "आम का अचार" (17px 700) / "सखी अचार घर, मेरठ" (15px ink-soft) + small leaf-tint chip "WhatsApp".

Mobile: single column; text first; the photo column becomes a full-bleed indigo band (padding 32px 20px 56px), photo height 340px, floating card inset 32px left/right, bottom 24px. Buttons stack full width.

## 3. "How to use" — Learn / Sell / Buy

- h2: "आप **[क्या करना]** चाहते हैं?" / "What would you **[like to do]** today?" + lead "अपना रास्ता चुनिए। हर काम बस तीन आसान कदम में।" / "Pick your path. Each one takes just three simple steps."
- 3 tab buttons in a 3-col grid (gap 12px), min-height 64px, radius 14: label (Baloo 2 22px 700) + description (16px). Active = indigo bg/white text; inactive = white, 1.5px border-strong. Tabs: सीखें · मुफ़्त वीडियो कोर्स / बेचें · अपनी ऑनलाइन दुकान / खरीदें · सीधे बहनों से (en: Learn · Free video courses / Sell · Your own online shop / Buy · Direct from the makers).
- Panel below (white, 1px border, radius 14, padding 24px 40px 24px 24px): 2 columns — left photo (height 460, radius 8, dark caption chip bottom-left), right: h3 (Baloo 26px), 3 numbered steps (40px indigo circle with number, title 19px 700, text 17px ink-soft, 1px subtle divider between), a leaf-coloured note line, and a 56px indigo CTA with arrow.
- Mobile: tabs keep 3 columns but show labels only; panel stacks (photo 220px).

| Tab | Photo / caption | Title | Steps (title — text) | Note | CTA |
|---|---|---|---|---|---|
| Learn | kulhad-2 / मिट्टी के कुल्हड़ बनाना | नया हुनर सीखिए, मुफ़्त में | मुफ़्त खाता बनाएं — नाम और ईमेल डालें, एक मिनट में खाता तैयार। · कोर्स चुनें और वीडियो देखें — अपनी पसंद का हुनर चुनें, हिंदी में आसान वीडियो। · सवाल पूछें — हर कोर्स की चर्चा में या AI सहायक से तुरंत जवाब पाएं। | सभी कोर्स हमेशा मुफ़्त हैं। | कोर्स देखें |
| Sell | mango-pickle-1 / सखी अचार घर, मेरठ | अपनी दुकान खोलिए, घर बैठे बेचिए | दुकान खोलें — दुकान का नाम, शहर और WhatsApp नंबर डालें। · सामान जोड़ें — हर सामान की 4 तक फ़ोटो, दाम और जानकारी डालें। · खरीदार से बात करें — खरीदार आपको फ़ोन, WhatsApp या संदेश भेजते हैं। खरीद अनुरोध बोर्ड पर नए ऑर्डर भी देखें। | दुकान खोलते ही आपका सामान बाज़ार में दिखने लगता है। | दुकान खोलें |
| Buy | dupatta-2 / जयपुर कढ़ाई कला | हाथ का बना सामान, सीधे बनाने वाली से | बाज़ार में खोजें — श्रेणी और शहर से सामान छाँटें। · सीधे संपर्क करें — WhatsApp, कॉल या संदेश से बात करें। कोई बिचौलिया नहीं। · अपनी ज़रूरत बताएं — जो नहीं मिला, उसका खरीद अनुरोध डालें। SHG बहनें आपसे संपर्क करेंगी। | भुगतान और डिलीवरी आप और विक्रेता आपस में तय करते हैं। | बाज़ार देखें |

English copy for this table: see the design canvas (artboard "Desktop — Learn / Sell / Buy", switch `lang` to `en`), or translate faithfully.

## 4. Popular courses

- Header row (space-between, align end): h2 "लोकप्रिय कोर्स" / "Popular courses", lead "हिंदी वीडियो में, बिल्कुल मुफ़्त। अपने समय पर, अपने फ़ोन पर सीखिए।"; right link "सभी कोर्स →" (indigo 700, marigold 2px underline, offset 6px).
- 4 course cards (4-col grid, gap 24px). Card: white, 1px border, radius 14, overflow hidden. Thumbnail 16:10 cover (**use the course's real YouTube thumbnail** from the first lesson if available), category tag top-left (cream bg, 14px 700, radius 6), 44px alta play circle bottom-right. Body padding 18px: title Baloo 21px 700 indigo-deep, 2-line description 16px ink-soft, bottom meta "मुफ़्त · हिंदी · AI से सवाल पूछें" 15px leaf 600. Whole card links to the course.
- Data: **real courses from the existing courses API** (first 4). Category label via existing enum translations.
- Mobile: horizontal scroll row, cards 272px wide, scroll-snap.

## 5. Marketplace showcase

- Section bg = surface-warm. h2 "बाज़ार से **[ताज़ा सामान]**" / "Fresh from the **[marketplace]**", lead "सीधे बनाने वाली बहनों से खरीदिए। फ़ोन या WhatsApp पर बात कीजिए, कोई बिचौलिया नहीं।", right link "पूरा बाज़ार देखें →".
- Category chips (44px, radius 999, 1.5px border-strong; active = indigo-deep bg + white): सभी + the marketplace categories that have products. Clicking filters the 8 cards (client-side or via API query).
- 4-col grid, 8 product cards. Card: 4:3 photo (`cldUrl`), body: title 18px 700 (2 lines max), "Shop · Town" 15px ink-soft, bottom row: price "₹160" 20px bold + unit "/ किलो" 14px, and a chip: leaf-tint "WhatsApp" when the seller shows phone, indigo-tint "संदेश भेजें" when `whatsappNumber` is null.
- Data: **existing public marketplace list API**, newest 8 ACTIVE products.
- Mobile: chips scroll horizontally; grid 2 columns (gap 12px), contact chip hidden.

## 6. Buyer requests teaser

- Grid 4fr / 8fr. Left: h2 "खरीदारों को **[अभी]** चाहिए" / "What buyers need **[right now]**", lead "होटल, दुकानें और संस्थाएँ बड़े ऑर्डर ढूँढ रही हैं। SHG सदस्य सीधे संपर्क करके ऑर्डर ले सकती हैं।", primary **सभी अनुरोध देखें** → /buy-requests, text link **खरीदार हैं? अपनी ज़रूरत बताएं** → /buy-requests/new, lock-icon note "खरीदार का फ़ोन नंबर सिर्फ़ लॉगिन की हुई SHG सदस्यों को दिखता है।"
- Right: 2×2 cards (white, radius 14, padding 20): top row = category tag (marigold-tint) + clock icon "14 दिन में" (alta); title Baloo 20px; map-pin + "होटल · मेरठ" style line (buyer type/occupation if available, else district); divider; "मात्रा" label + quantity bold 20px; outline button **संपर्क करें**.
- Data: 4 newest OPEN, non-expired requests. **Never expose buyer phone/name on the public home page.** If no public endpoint exists, add a public, phone-free teaser endpoint first (separate backend phase).
- Mobile: single column.

## 7. CTA band

Inside the cream page: indigo box (radius 14, padding 48px 48px 48px 56px), grid 7fr/5fr. Left: h2 white "आज ही **[शुरुआत कीजिए]**" / "Get **[started today]**", lead (#dbe3ee) "खाता बिल्कुल मुफ़्त है। सीखना, बेचना और खरीदना, सब एक ही जगह, आपकी अपनी भाषा में।", buttons: marigold **मुफ़्त खाता बनाएं** → /register, outline-white **पहले बाज़ार देखें**. Right: 2×2 photo mosaic (150px tall, radius 8: cushion, kulhad, fruit basket, lemon pickle). Mobile: mosaic hidden, buttons stack.

## 8. Footer (SaaS style)

bg indigo-deep, text `#c9d3df`, links hover white + underline. Top grid: brand (1.6fr) | 3 link columns | help card (1.3fr), gap 40px.
- Brand: logo (marigold square, indigo-deep "स") + name, tagline "स्वयं सहायता समूह की बहनों के लिए सीखने और बेचने का मंच।", language toggle (हिंदी / English; active = white bg, indigo-deep text).
- Columns: **प्लेटफ़ॉर्म** — कोर्स, बाज़ार, खरीद अनुरोध, अपनी दुकान खोलें · **सहायता** — कैसे इस्तेमाल करें, अक्सर पूछे सवाल, विक्रेता गाइड, खरीदार गाइड · **जानकारी** — हमारे बारे में, गोपनीयता नीति, उपयोग की शर्तें, फ़ोटो क्रेडिट. (Links to pages that don't exist yet: leave them out or point to `#` — ask Mohit.)
- Help card (`#1f3654`, radius 14): "मदद चाहिए?" + "खाता बनाने या दुकान खोलने में दिक्कत हो तो हमें लिखिए। हम हिंदी में जवाब देंगे।" + white mail button with the support email (**placeholder: ask Mohit**).
- Bottom bar (1px `#2c4664` top border): "© 2026 सखी सेतु · MIET मेरठ का मिनी-प्रोजेक्ट" left; गोपनीयता · शर्तें · फ़ोटो क्रेडिट right.
- Mobile: brand and help card full width, link columns 2-up, bottom bar stacked.
