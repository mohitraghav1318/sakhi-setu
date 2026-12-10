# My Shop design v1 — seller area restyle (Roadmap 2.1b)

UI-only restyle of `/my-shop`, `/my-shop/products/new` and `/my-shop/products/[id]/edit` onto the
Sakhi Setu system (`landing-v1.md` §0, `dashboard-v1.md`). Same global rules: Baloo 2 for h1–h3 and big
numbers, Mukta body, no italics, eyebrows, gradients, decorative animation or emoji, radius 8 / 14 / 999,
touch targets ≥ 44px, one breakpoint 860px (`$mobile`), container 1200px. Tokens only (`_variables.scss`),
mixins from `features/Home/styles/_home.scss` (`container`, `card`, `h2`, `lead`, `btn-primary`,
`underline-link`).

**Success metric:** zero logic diff (no hooks/data/lib/backend/API changes), `eslint src/features/MyShop`
0 errors, no hex in MyShop SCSS.

## Page shell (MyShop, ProductEditor)
Cream page, padding 48px top / 96px bottom (32 / 56 on mobile), `container`. Forms sit in a centred
`card` (640px onboarding, 720px edit shop, 760px product editor), padding 32px (20px mobile), Baloo 2
h1 `clamp(28px, 3vw, 40px)` indigo-deep. The onboarding eyebrow label is removed (banned rule).

## My Shop home (ShopManager)
- Header `card`, padding 28px: shop name h1 (Baloo 2) + status chip (32px, pill; ACTIVE leaf-tint/leaf-ink,
  SUSPENDED alta-tint/alta), MapPin location (ink-soft), counts line (indigo 600). Actions: Edit shop
  (44px outline indigo, radius 8), public shop and buy-request board as `underline-link`s.
  Mobile: actions stack full width.
- Suspended banner: alta-tint, 1.5px alta border, radius 14.
- Tabs (Products / Messages): 2 equal tiles, radius 14, 56px, Baloo 2 20px; active = indigo/white,
  inactive = white + 1.5px border-strong; new-count badge = alta pill.
- Add product = `btn-primary` (56px, radius 8), full width on mobile. Section title = `h2` at 28–32px.
- Product grid `repeat(auto-fill, minmax(260px, 1fr))`, gap 24px (16px mobile).
- Empty state: `card`, centred, 72px marigold-tint icon circle, Baloo 2 22px title, ink-soft text,
  `btn-primary` CTA.

## ProductCard
`card` + overflow hidden (no shadow). 4:3 photo on subtle bg; badges are pills (HIDDEN indigo-deep,
out of stock alta, white text). Body: title 18px 700 (2-line clamp), price 20px 700 indigo-deep,
category tag marigold-tint/marigold-ink pill. Actions 2×2 grid under a subtle divider, 48px, radius 8,
1.5px border-strong; Edit = indigo outline, Delete = alta. Delete-confirm area alta-tint.

## ShopForm / ProductForm
Labels 15px 600; textareas match the shared `Input` (radius 8, `--color-border`, indigo focus);
counters ink-soft. Two-column rows (district/state, price/unit) at ≥ 860px, one column below.
Submit/cancel 52–56px, radius 8 (overrides the shared Button pill inside `.actions`). ImagePicker:
4 tiles per row (2 on mobile), border-strong, radius 8, add tile indigo-tint + dashed indigo,
remove button 44px. ToggleSwitch: border-strong, radius 8, label 17px.

## AiDraftBox + AiSuggestionChip (AI suggests, the seller decides)
AiDraftBox is visually **secondary** to the form: surface-warm, 1px border-soft, radius 14, no shadow,
title Baloo 2 20px (smaller than the page h1), help 16px ink-soft, 44px radius-8 button. "Check
before saving" note = marigold-tint/marigold-ink, radius 8. AiSuggestionChip = indigo-tint/indigo pill,
13px 700; it is a non-interactive label (`pointer-events: none`), so no 44px target.

## Inbox / InquiryCard
Filter chips: 44px pills, 1.5px border-strong; active indigo-deep/white; horizontal scroll on mobile.
List `repeat(auto-fill, minmax(300px, 1fr))`. InquiryCard: `card` padding 20px; NEW = 1.5px marigold
border; buyer name Baloo 2 20px; status pill (NEW marigold-tint, CONTACTED indigo-tint, CLOSED subtle);
product row on cream, radius 8; Call = indigo outline, WhatsApp = leaf-tint/leaf-ink; status action
48px radius 8 (marigold on NEW). Empty states as in ShopManager; copy-link = `btn-primary`.

## StatusScreen / ApiErrorMessage
StatusScreen: `card`, max 480px, centred, 64px indigo-tint icon, Baloo 2 24px title, 17px ink-muted
text, link = `btn-primary` (48px). The loading spinner stays (functional feedback). ApiErrorMessage
renders via the shared FormMessage: unchanged.
