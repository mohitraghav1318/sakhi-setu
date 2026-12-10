# Stage 2.1b — My Shop restyle to the Sakhi Setu design system (UI only)

## TL;DR

All MyShop screens now use the landing/dashboard system: `/my-shop` (onboarding, shop manager, products, messages, edit shop), `/my-shop/products/new` and `/my-shop/products/[id]/edit`. The changes are:
- Baloo 2 headings
- the `card` / `btn-primary` / `underline-link` / `container` mixins
- tint tokens in place of `color-mix`
- radius 8/14/999 only
- one 860px breakpoint
- ≥44px targets

Scope:
- 13 `.module.scss` files rewritten (`ApiErrorMessage` unchanged).
- 1 JSX line removed: the banned eyebrow label on onboarding.
- No hooks, data, lib, i18n or backend changes.
- Proof: lint 0, no hex, empty forbidden-path diff.
- Design note: `docs/design/my-shop-v1.md`.

## Step 0 summary

- **`docs/design/landing-v1.md` §0:**
  - Tokens: bg cream, surface, surface-warm, border-soft/strong, subtle, ink/muted/soft, indigo/deep, marigold, alta, leaf, plus leaf/indigo/marigold/alta tints.
  - Radius 8 for buttons/inputs, 14 for cards, 999 for chips.
  - Card = white, 1px border-soft, radius 14.
  - Primary button 56px indigo, radius 8.
  - Chips 44px pills, 1.5px border-strong; active = indigo-deep with white text.
  - Category tag = marigold-tint / marigold-ink.
  - WhatsApp = leaf-tint, "Message" = indigo-tint.
- **`docs/design/dashboard-v1.md`:**
  - Hero-style welcome; the shop card has status chips (leaf-tint "live" / alta-tint "suspended").
  - Stat boxes; marigold "Open my shop" plus outline "Add product".
  - Course and request cards use `card`; empty states are a white card with a primary button.
  - The shortcut list uses tinted icon circles.
  - The seller area copies these chips, cards and empty states.
- **`_variables.scss` / `_home.scss`:** all tokens above exist. Mixins: `$mobile: 859px`, `container`, `section-pad`, `h2`, `lead`, `underline-link`, `btn-primary`, `card`, `section-head`. Imported as `@use "@/features/Home/styles/home" as *;` (same as Dashboard).
- **`MyShop.jsx` (43 lines):** gate → onboarding (icon, **eyebrow**, h1, intro, `ShopForm`) / `ShopManager` / `StatusScreen`.
- **Old `MyShop.module.scss` (71 lines):**
  - 1040px container and 640px breakpoint.
  - Onboarding card with a 4px marigold top border.
  - Uppercase marigold `.eyebrow`.
  - `color-mix` icon tint.
- **Component SCSS before (lines):**

  | File | Lines |
  |---|---|
  | ShopManager | 289 |
  | InquiryCard | 172 |
  | ProductCard | 158 |
  | ImagePicker | 139 |
  | AiDraftBox | 111 |
  | Inbox | 102 |
  | ProductForm | 90 |
  | ToggleSwitch | 78 |
  | ShopForm | 69 |
  | ProductEditor | 58 |
  | StatusScreen | 58 |
  | AiSuggestionChip | 18 |
  | ApiErrorMessage | 7 |

  Common problems across them:
  - breakpoints at 480/640/1000px
  - rem sizes
  - pill-shaped buttons
  - `color-mix` tints
  - opacity used for secondary text
  - 40px image-remove button (below the 44px target)
  - no `--font-display`

  The full before/after for every file is in `git diff`.
- **Pages:**
  - `my-shop/page.js` → `<MyShop />`
  - `products/new/page.js` → `<ProductEditor />`
  - `products/[productId]/edit/page.js` → awaits `params` / `searchParams` → `<ProductEditor productId photosFailed />`

  All three are untouched.

## Files changed + why

| File | Change |
|---|---|
| `MyShop.jsx` | Removed the eyebrow `<span>` (design rule: no eyebrow labels). Nothing else changed. |
| `MyShop.module.scss` | Page padding 48/96 (32/56 mobile). `container` mixin. Onboarding is a `card` (640px, no marigold border) with a marigold-tint icon circle, a Baloo 2 h1 and a `lead` intro. |
| `ShopManager.module.scss` | Header `card` with a Baloo 2 shop name. Leaf/alta status pills. Location line in ink-soft. Outline edit button (44px, radius 8). Public links use `underline-link`. Alta-tint suspended banner. Tile tabs (indigo active, border-strong inactive). `btn-primary` Add product. `h2` section title. Auto-fill 260px grid. Card empty state. The edit-shop panel is a 720px card. |
| `ShopForm.module.scss`, `ProductForm.module.scss` | px sizing, 860px row breakpoint. Textareas match the shared Input. `.actions button` set to radius 8 at 52/56px. Cancel button is an indigo outline with radius 8 (was a pill). |
| `ProductEditor.module.scss` | Same page shell as MyShop. 760px card form, Baloo 2 h1, `underline-link` back link, alta-tint suspended note. |
| `AiDraftBox.module.scss` | Kept secondary: surface-warm, 1px border-soft, no shadow, 20px Baloo title, 44px radius-8 button, marigold-tint check note. Result area sits under a subtle divider. |
| `AiSuggestionChip.module.scss` | indigo-tint pill at 13px 700. |
| `ProductCard.module.scss` | `card` (no shadow), subtle photo bg, pill badges, 2-line title clamp, 20px price. Category tag is a marigold-tint **pill (999)**. Actions are 48px, radius 8, border-strong, under a subtle divider. Alta-tint confirm area. |
| `Inbox.module.scss` | Landing-style filter chips (they scroll on mobile). Auto-fill 300px list. Card empty states. `btn-primary` copy-link. |
| `InquiryCard.module.scss` | `card` without the left stripe; NEW gets a marigold border. Baloo 2 buyer name. Tint status pills. Leaf time line. Contact row under a divider: indigo outline call button and a leaf-tint WhatsApp button. |
| `StatusScreen.module.scss` | `card` box with an indigo-tint icon and a Baloo 2 title. The link uses **`btn-primary` (indigo)** at 48px. The retry button is 48px with radius 8. |
| `ImagePicker.module.scss` | Border-strong tiles, indigo-tint add tile, remove button **44px** (was 40), 4/2 columns at 860px. |
| `ToggleSwitch.module.scss` | border-strong, 17px label, ink-soft help. |
| `docs/design/my-shop-v1.md` | New design note (Step 1). |

## Design choices

- **AI stays secondary:** AiDraftBox has no shadow, a warm surface and a 20px title (the page h1 is 28–36px), so the form fields lead. The AI suggests, the seller decides.
- **AiSuggestionChip is non-interactive** (`pointer-events: none`; it is only a label on the field). The 44px touch-target rule therefore does not apply to it.
- **One primary button style:** Add product, the empty-state CTAs, copy-link and the StatusScreen link all use `btn-primary` (indigo). Marigold is kept for status accents: the NEW inquiry border and action, and the "check before saving" note.
- **Shared `Button` / `Input` are out of scope** (they live in `src/components/`). The shared Button is still a pill, so inside MyShop I override radius and height through descendant selectors (`.actions button`, `.row button`, `.box > button`). The shared Input still uses `--color-border` (the spec says border-strong), so the MyShop textareas match Input instead of the spec, to stay consistent.
- **Proposed ROADMAP item** under "Remaining UI polish" (not added by me): *"Shared Button/Input → design system, then remove per-page overrides."*
- **Kept motion:** the StatusScreen/ImagePicker loading spinners and the ToggleSwitch thumb slide. They are functional state feedback, not decorative or entrance animation.
- **No marigold heading highlight:** a highlight needs split i18n keys (`Highlight` component). The rule allows at most one, so none was added, which keeps the i18n diff at zero. `myShop.onboarding.eyebrow` is now unused in both locales; it is left in place and can be removed in a cleanup pass.

## Proof

1. Lint (prints nothing = 0 problems):
   ```
   $ cd frontend && npx eslint src/features/MyShop
   eslint exit 0
   ```
2. Diff:
   ```
   $ git diff --stat
    frontend/src/features/MyShop/MyShop.jsx            |   1 -
    frontend/src/features/MyShop/MyShop.module.scss    |  54 ++--
    .../components/AiDraftBox/AiDraftBox.module.scss   |  67 +++--
    .../AiSuggestionChip/AiSuggestionChip.module.scss  |   9 +-
    .../components/ImagePicker/ImagePicker.module.scss |  63 ++--
    .../MyShop/components/Inbox/Inbox.module.scss      | 100 ++++---
    .../components/InquiryCard/InquiryCard.module.scss |  96 +++---
    .../components/ProductCard/ProductCard.module.scss | 103 ++++---
    .../ProductEditor/ProductEditor.module.scss        |  57 ++--
    .../components/ProductForm/ProductForm.module.scss |  55 ++--
    .../components/ShopForm/ShopForm.module.scss       |  34 ++-
    .../components/ShopManager/ShopManager.module.scss | 326 ++++++++++++---------
    .../StatusScreen/StatusScreen.module.scss          |  50 ++--
    .../ToggleSwitch/ToggleSwitch.module.scss          |  21 +-
    14 files changed, 605 insertions(+), 431 deletions(-)

   $ git diff --name-only | grep -E '/hooks/|/data/|src/lib/|Backend/'
   (no output, grep exit 1)
   ```
3. Hex (`--include` quoted because zsh globs it):
   ```
   $ grep -rnE '#[0-9a-fA-F]{3,6}\b' frontend/src/features/MyShop '--include=*.scss'
   (no output, grep exit 1)
   ```
4. i18n: **no keys added or changed** (hi and en JSON untouched).

Extra checks:
- All 14 MyShop `.module.scss` files compile with the `sass` package in `node_modules` (`@/` resolved to `src/`): 14 × OK.
- A script confirmed that every `styles.<class>` referenced in MyShop JSX still exists in its stylesheet (no missing classes).
- No build was run. No browser was opened. Servers were untouched.

## Manual checks for Mohit

Desktop (≥ 860px):
- [ ] `/my-shop` as an SHG member without a shop: centred white card, marigold-tint store icon, **no** small uppercase label above "Sell what you make", Baloo heading.
- [ ] `/my-shop` with a shop:
  - header card with the big shop name, green "live" pill (or red "suspended" pill), location and counts;
  - outline Edit button; underlined public-shop and board links on one row.
- [ ] Tabs: Products/Messages tiles; active is indigo; the red new-count badge shows.
- [ ] Indigo "Add product" button (not full width). Product grid of 3–4 cards; card badges, price, marigold category pill. Four action buttons, all ≥ 48px. Delete-confirm turns the area light red.
- [ ] Empty products and empty messages: white card with a round marigold-tint icon and an indigo button.
- [ ] Messages:
  - filter pills (active is dark indigo);
  - NEW cards have a marigold border and a marigold action button;
  - Call is an outline button, WhatsApp is light green.
- [ ] Edit shop: 720px card; Save/Cancel buttons have radius 8 (not pills).
- [ ] `/my-shop/products/new`:
  - underlined back link;
  - the AI box looks calmer than the form (warm bg, no shadow);
  - after a draft, the "AI सुझाव" chips sit on the label rows, not over the inputs;
  - 4 photo tiles per row;
  - Save/Cancel are 56px with radius 8.
- [ ] Error/notMember StatusScreen (e.g. log in as BUYER and open `/my-shop`): card, indigo-tint icon, indigo button.

Mobile (< 860px):
- [ ] Header actions stack; the Edit button is full width. Tabs stay 2 columns. Add product is full width. Cards are one column.
- [ ] Filter pills scroll sideways. Inquiry cards are one column.
- [ ] Product form: district/state and price/unit stack. 2 photo tiles per row. The remove "X" is easy to tap. The AI button is full width.
- [ ] No horizontal page scroll on 360px width.

## Stage these paths

```
git add docs/design/my-shop-v1.md docs/reports/stage2-my-shop-restyle.md \
  frontend/src/features/MyShop/MyShop.jsx \
  frontend/src/features/MyShop/MyShop.module.scss \
  frontend/src/features/MyShop/components/AiDraftBox/AiDraftBox.module.scss \
  frontend/src/features/MyShop/components/AiSuggestionChip/AiSuggestionChip.module.scss \
  frontend/src/features/MyShop/components/ImagePicker/ImagePicker.module.scss \
  frontend/src/features/MyShop/components/Inbox/Inbox.module.scss \
  frontend/src/features/MyShop/components/InquiryCard/InquiryCard.module.scss \
  frontend/src/features/MyShop/components/ProductCard/ProductCard.module.scss \
  frontend/src/features/MyShop/components/ProductEditor/ProductEditor.module.scss \
  frontend/src/features/MyShop/components/ProductForm/ProductForm.module.scss \
  frontend/src/features/MyShop/components/ShopForm/ShopForm.module.scss \
  frontend/src/features/MyShop/components/ShopManager/ShopManager.module.scss \
  frontend/src/features/MyShop/components/StatusScreen/StatusScreen.module.scss \
  frontend/src/features/MyShop/components/ToggleSwitch/ToggleSwitch.module.scss
```

## Commit message

```
style(my-shop): restyle seller area to the Sakhi Setu design system

- Move every MyShop screen to the shared tokens and Home mixins (container,
  card, btn-primary, underline-link, h2, lead) with Baloo 2 headings
- One 860px breakpoint, radius 8/14/999 only, tint tokens instead of color-mix
- Shop header with status pills, tile tabs, card-style product and inquiry
  cards, landing-style filter chips and card empty states
- Keep the AI draft box visually secondary to the product form
- Raise the image remove button to a 44px touch target
- Remove the eyebrow label from the shop onboarding heading
- Add docs/design/my-shop-v1.md and the stage 2.1b report
```
