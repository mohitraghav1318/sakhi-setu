# Brand logo: "स monogram" SVG (navbar, footer, favicon)

Date: 2026-12-07

## What changed

| File | Change |
| --- | --- |
| `frontend/src/components/LogoMark/LogoMark.jsx` (new) | Inline SVG built from the final spec (viewBox `0 0 120 120`: rounded rect `rx=28`, "स" at 60/76 weight 800 size 66, bridge arc `M30 98 Q60 80 90 98`). Props: `size` (default 40), `variant` (`"default"` \| `"onDark"`). `aria-hidden="true"` + `focusable="false"`. |
| `frontend/src/components/LogoMark/LogoMark.module.scss` (new) | Colors come from theme vars: tile `--color-indigo`, letter `--color-marigold`, arc `--color-bg`; `.onDark` swaps tile → marigold, letter → indigo. Letter font: `var(--font-body)` (the next/font Mukta variable set on `<html>` in `[locale]/layout.js`). |
| `frontend/src/components/Navbar/Navbar.jsx` | `<span className={styles.logoMark}>स</span>` → `<LogoMark size={40} />` |
| `frontend/src/components/Footer/Footer.jsx` | same → `<LogoMark size={40} variant="onDark" />` |
| `Navbar.module.scss`, `Footer.module.scss` | removed the unused `.logoMark` blocks; `.brand` (flex, gap 10px) untouched. |
| `frontend/src/app/icon.svg` (new) | Favicon, default variant with hex colors, `font-family="Mukta, 'Noto Sans Devanagari', sans-serif"`. |

Design decisions:
- Colors are applied with CSS classes rather than `fill="var(...)"` attributes, because `var()` in SVG presentation attributes is not reliably supported.
- The "स" is kept as a `MONOGRAM` constant in the component: it is the mark itself, not translatable copy, so it does not go in `messages/`.
- No hook/data/service layers apply (purely presentational component).

## Deviations to note
- **Size 36 → 40px.** The old span was 36×36; the task specifies `size={40}`, so the mark is 4px larger. Brand gap (10px) and alignment are unchanged; screenshots show the navbar/footer layout is otherwise the same.
- **Footer letter color.** Old footer used `--color-indigo-deep` (#16283f) for the letter; the spec's on-dark variant uses #24446b (`--color-indigo`), which is what is implemented.
- **Font.** Old mark used Baloo 2 700 (`--font-display`); the new one uses Mukta 800 (`--font-body`) per spec.

## Verification (runtime proof)

### `npm run build` (tail)
```
├ ƒ /[locale]/reset-password
├ ƒ /[locale]/shop/[sellerId]
└ ○ /icon.svg

ƒ Proxy (Middleware)

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
Build passed; `/icon.svg` is emitted as a static route. `npx eslint` on the changed components: exit 0.

### Rendered HTML (`next start -p 3100`, `curl`)
Identical for `/hi` and `/en`:

`<head>`:
```html
<link rel="icon" href="/icon.svg?icon.15o5pe2y84yao.svg" sizes="any" type="image/svg+xml"/>
```
Navbar:
```html
<svg class="LogoMark-module-scss-module__ETrxVa__mark " width="40" height="40" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><rect class="LogoMark-module-scss-module__ETrxVa__tile" x="4" y="4" width="112" height="112" rx="28"></rect><text class="LogoMark-module-scss-module__ETrxVa__letter" x="60" y="76" text-anchor="middle">स</text><path class="LogoMark-module-scss-module__ETrxVa__arc" d="M30 98 Q60 80 90 98"></path></svg>
```
Footer:
```html
<svg class="LogoMark-module-scss-module__ETrxVa__mark LogoMark-module-scss-module__ETrxVa__onDark" width="40" height="40" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><rect class="LogoMark-module-scss-module__ETrxVa__tile" x="4" y="4" width="112" height="112" rx="28"></rect><text class="LogoMark-module-scss-module__ETrxVa__letter" x="60" y="76" text-anchor="middle">स</text><path class="LogoMark-module-scss-module__ETrxVa__arc" d="M30 98 Q60 80 90 98"></path></svg>
```
`GET /icon.svg` → `200`, `content-type: image/svg+xml`. The next-intl proxy matcher (`.*\\..*` excluded) lets it through without a locale prefix, so both locales reference the same `/icon.svg`.

### Visual check (headless Chrome screenshots)
- Navbar `/hi`: indigo tile, marigold Mukta "स", cream arc, next to "सखी सेतु"; aligned as before.
- Footer `/en`: marigold tile, indigo "स", cream arc on the indigo-deep footer, next to "Sakhi Setu".
- Favicon at 240/32/16px: **renders correctly, no tofu box.** Favicons can't load web fonts, so the glyph falls back to the system **Noto Sans Devanagari** (`fc-match` on this Linux machine). It looks a bit lighter and rounder than Mukta 800, but the headline (shirorekha) and the bowl are clear at 32px. At 16px it reads as a marigold mark over a light arc. On machines with no Devanagari font, browsers fall back to the OS default (Windows: Nirmala UI, macOS: Kohinoor/Devanagari MT). If an exact match everywhere is ever needed, convert the text to an outlined `<path>` in `icon.svg`.

## Commit message
```
feat(brand): replace text logo with "स monogram" SVG and add favicon

- add LogoMark component (inline SVG, size/variant props, theme CSS vars,
  Mukta via --font-body, aria-hidden)
- use it in Navbar (default) and Footer (onDark); drop .logoMark styles
- add app/icon.svg favicon (hex colors, system Devanagari fallback)
```
