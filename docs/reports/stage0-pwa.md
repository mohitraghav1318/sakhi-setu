# Stage 0 — 0.5 PWA manifest

> 8 Dec 2026 · branch `dev` · not committed · no browser testing (Mohit tests "Install app" on Android Chrome).

## Step 0 — what was read

**AGENTS.md:** read in full. Relevant here: frontend is Next 16.3.1, so check `node_modules/next/dist/docs/` first; lint must stay at 0 errors; no new dependencies; never commit; no AI attribution in commit messages.

**docs/HANDOFF.md §2, Logo + design tokens (verbatim):**
> - Colours: bg `#faf3e6`, surface `#fff`, surface-warm `#fffdf8`, ink `#2b2620`, indigo `#24446b` / deep `#16283f`, marigold `#e2a33d`, alta `#a13d3d`, leaf `#5c7a52` + tints (all in `_variables.scss`).
> - **Logo (FINAL, 7 Dec):** "स monogram" — indigo rounded square (rx 28 on 120 viewBox), marigold स in Mukta 800, small cream bridge arc below. Component `src/components/LogoMark/LogoMark.jsx` (`size`, `variant="default"|"onDark"`; colours from CSS vars in its stylesheet). […] Favicon: `src/app/icon.svg` (hex colours; स falls back to system Noto Sans Devanagari — convert to an outline path if a pixel-exact favicon is ever needed).

**docs/design/stage0-hardening.md §0.5 (verbatim):**
> - `frontend/src/app/manifest.js` (Next built-in): name "सखी सेतु", `short_name` "Sakhi Setu", `start_url` "/hi", `display` "standalone", theme indigo `#24446b`, background `#faf3e6`.
> - Icons 192/512 PNG exported from the LogoMark.
> - No service worker / offline mode (not needed yet).
> - Done when: Chrome on Android shows "Install app".

**frontend/src/app/layout.js (before):**
```js
export const metadata = {
  title: "सखी सेतु · Sakhi Setu",
  description:
    "Free Hindi video courses and a marketplace for Self Help Group women.",
};

export default function RootLayout({ children }) {
  return children;
}
```

**frontend/src/app/icon.svg:**
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <rect x="4" y="4" width="112" height="112" rx="28" fill="#24446b"/>
  <text x="60" y="76" text-anchor="middle" font-family="Mukta, 'Noto Sans Devanagari', sans-serif" font-weight="800" font-size="66" fill="#e2a33d">स</text>
  <path d="M30 98 Q60 80 90 98" stroke="#faf3e6" stroke-width="5" stroke-linecap="round" fill="none"/>
</svg>
```

**frontend/src/components/LogoMark/LogoMark.jsx (SVG part):**
```jsx
<svg className={…} width={size} height={size} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
  <rect className={styles.tile} x="4" y="4" width="112" height="112" rx="28" />
  <text className={styles.letter} x="60" y="76" textAnchor="middle">{MONOGRAM}</text>
  <path className={styles.arc} d="M30 98 Q60 80 90 98" />
</svg>
```
**LogoMark.module.scss:** `.tile { fill: var(--color-indigo) }`, `.letter { fill: var(--color-marigold); font-family: var(--font-body); font-weight: 800; font-size: 66px }`, `.arc { fill: none; stroke: var(--color-bg); stroke-width: 5; stroke-linecap: round }`, `.onDark` swaps tile/letter colours.

**Next 16 docs** (`node_modules/next/dist/docs/01-app/…`):
- `03-api-reference/03-file-conventions/01-metadata/manifest.md`: "Add a `manifest.js` or `manifest.ts` file that returns a Manifest object" in the root of `app`; it is a special Route Handler, cached by default.
- `03-api-reference/04-functions/generate-metadata.md:654`: "**Deprecated**: The `themeColor` option in `metadata` is deprecated as of Next.js 14. Please use the `viewport` configuration instead." → `themeColor` goes in `export const viewport`.
- `generate-metadata.md` `appleWebApp` section: output includes `<meta name="mobile-web-app-capable" content="yes" />`; the type has `capable`, `title`, `statusBarStyle`.

## Files changed

| File | Why |
|---|---|
| `frontend/src/app/manifest.js` (new) | Next built-in manifest, served at `/manifest.webmanifest`. All fields as specified: name, short_name, Hindi description, `start_url` `/hi`, `scope` `/`, standalone, portrait, theme `#24446b`, background `#faf3e6`, `lang` `hi`, and 3 icons (192 and 512 `any`, 512 `maskable`). |
| `frontend/src/app/layout.js` | `viewport.themeColor`, `metadata.appleWebApp` (`capable`, `title`, `statusBarStyle: "default"`), `metadata.icons.apple` → `/icons/icon-192.png`. Also `icons.icon` → `/icon.svg` (see the gotcha below). |
| `frontend/scripts/generate-pwa-icons.mjs` (new) | Builds the 3 PNGs with `sharp` (already installed by Next: `sharp@0.35.3`). The letter is a baked SVG path. |
| `frontend/scripts/extract-glyph-path.mjs` (new) | Dependency-free WOFF2 → SVG path extractor that produced the स outline. Kept so the path can be re-extracted if the logo font changes. |
| `frontend/public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (new) | The icons. |
| `docs/ROADMAP.md` | 0.5 ticked (8 Dec), with the Android check still open. |

### Gotcha found: exporting `icons` removes the automatic favicon link
In `next/dist/lib/metadata/resolve-metadata.js` (~line 812), the file-based `app/icon.svg` is only added when **no** `icons` metadata is exported. With only `icons.apple`, the page lost `<link rel="icon" href="/icon.svg">` (confirmed with curl). The fix is to list the favicon explicitly: `icon: { url: "/icon.svg", type: "image/svg+xml" }`. The `icon.svg` file itself is unchanged and still served at `/icon.svg` (HTTP 200, `image/svg+xml`).

## Icon generation and glyph verification

**Problem:** the rasterizer can't draw Mukta.
- `node_modules` has no Mukta font file and no `opentype.js`. The system has Noto Sans Devanagari but not Mukta.
- The only Mukta 800 copy is the Google-Fonts WOFF2 that `next/font` cached in `.next/dev/static/media/f1e720a33d6babe4-s.p.3_sihifhi5zdx.woff2`. `fc-scan` reports it as "Mukta ExtraBold", weight 205, Devanagari subset.
- sharp's bundled FreeType **cannot read WOFF2** and falls back without an error:
  - Rendering with `fontfile` and font "Mukta ExtraBold" gave pixels byte-identical to Noto Sans Devanagari Bold (0 of 78,432 bytes differ).
  - Another family name gave the same 139×128 box as a made-up name ("NoSuchFont").
  - A `<text>`-based icon would therefore silently ship Noto, not Mukta.
- Next's bundled satori can't parse WOFF2 either.

**Solution (Mohit chose this option when asked):** decode the WOFF2 directly.
- `scripts/extract-glyph-path.mjs` (about 200 lines, no dependencies) does it in four steps:
  1. Brotli-decompresses the font with `node:zlib`.
  2. Looks up स in `cmap` (formats 4 and 12).
  3. Decodes the WOFF2-transformed `glyf` stream (triplet encoding, W3C WOFF2 §5.1).
  4. Converts the TrueType quadratic contours to SVG path data.
- Result: glyph 61, unitsPerEm 1000, 2 contours, 50 points, bbox x −10…717, y −23…642.
- The path is pasted into `generate-pwa-icons.mjs` as `SA_PATH`, so regenerating doesn't need the `.next` cache.
- Placement copies `<text x=60 y=76 font-size=66 text-anchor=middle>`: scale 66/1000, baseline at y=76, glyph box centred on x=60.
  - Small assumption: I centre the glyph box instead of the advance width. I couldn't read the advance because WOFF2 can transform `hmtx`. स's headline overhangs both sides by 10 units, so the two centres should match within about 1 unit (0.07px at 120).

**Icons:**
- `icon-192.png` is 192×192 (3,999 B) and `icon-512.png` is 512×512 (12,273 B). Both are the same as the logo: tile inset 4/120 with rx 28, so the corners are transparent.
- `icon-maskable-512.png` is 512×512 (7,306 B). Indigo fills the whole square. Letter and arc are scaled to 0.9 and centred.

**Verification (pixel check, run with sharp on the output PNGs):**
```
icon-192 192x192 channels 4
   headline (font 350,590)                        #e2a33d
   right stem (568,300)                           #e2a33d
   gap between strokes (420,100) expect indigo    #24446b
   inside counter loop (420,450) expect indigo    #24446b
   arc apex (60,89)                               #faf3e6
   corner (1,1)                                   #000000/a0
icon-512 512x512 channels 4
   (same values)
maskable: non-opaque px 0 | non-indigo px outside 40% safe circle 0 | farthest non-indigo px from centre 175.4 / limit 204.8
#24446b #24446b #24446b #24446b (corners)
```
- The headline and stem are marigold, and the gaps and counter are indigo. So the shape is a real स, not a filled box (tofu).
- I also looked at both 512 PNGs: correct स in Mukta's shape.
- Maskable: fully opaque, and everything sits inside the 80% safe zone (radius 175 of the 205 limit).

## Runtime proof (dev server already running on :3000, curl only)
```
GET /manifest.webmanifest → HTTP 200 application/manifest+json
{"name":"सखी सेतु — Sakhi Setu","short_name":"Sakhi Setu","description":"सीखें, बनाएँ, बेचें — स्वयं सहायता समूह की बहनों के लिए","start_url":"/hi","scope":"/","display":"standalone","orientation":"portrait","theme_color":"#24446b","background_color":"#faf3e6","lang":"hi","icons":[…3 icons…]}
/icons/icon-192.png HTTP 200 image/png 3999B
/icons/icon-512.png HTTP 200 image/png 12273B
/icons/icon-maskable-512.png HTTP 200 image/png 7306B

<head> of /en:
<meta name="theme-color" content="#24446b"/>
<link rel="manifest" href="/manifest.webmanifest"/>
<meta name="mobile-web-app-capable" content="yes"/>
<meta name="apple-mobile-web-app-title" content="Sakhi Setu"/>
<meta name="apple-mobile-web-app-status-bar-style" content="default"/>
<link rel="icon" href="/icon.svg" type="image/svg+xml"/>
<link rel="apple-touch-icon" href="/icons/icon-192.png"/>
```
- The next-intl middleware matcher (`/((?!api|trpc|_next|_vercel|.*\..*).*)`) skips any path with a dot, so `/manifest.webmanifest` and `/icons/*.png` are not locale-redirected.

## Lint
```
$ npm run lint
> frontend@0.1.0 lint
> eslint
```
(0 errors, 0 warnings.)

## Unsure / follow-ups
- **Android "Install app"** is the real done-check (Mohit). Chrome needs HTTPS: production on Vercel, or `localhost`.
- **Apple touch icon** is the 192 "any" icon, which has transparent rounded corners. iOS fills transparency with black, so on iOS the corners may show black behind the tile. If that looks bad, add a full-bleed 180×180 `apple-touch-icon` (the maskable layout fits well).
- **`orientation: "portrait"`** locks the installed app to portrait, including on tablets. This was requested; note it in case video lessons should play landscape.
- **`src/app/icon.svg`** (favicon) still uses `<text>`, so browsers show Noto/Mukta depending on installed fonts. It could now use `SA_PATH` for a pixel-exact favicon. Left unchanged (out of scope).
- `frontend/AGENTS.md` may show up as modified by `next dev`; it's not part of this change.

## Commit
```
feat(frontend): PWA manifest and app icons

- app/manifest.js (standalone, start /hi, indigo theme, 192/512 + maskable icons)
- root layout: viewport themeColor, appleWebApp, apple-touch-icon; favicon
  listed explicitly because an icons export disables the automatic icon.svg link
- scripts/generate-pwa-icons.mjs renders icons with sharp from a baked
  Mukta 800 outline of स; scripts/extract-glyph-path.mjs extracts it from WOFF2
```
Stage:
```
git add frontend/src/app/manifest.js frontend/src/app/layout.js frontend/scripts/generate-pwa-icons.mjs frontend/scripts/extract-glyph-path.mjs frontend/public/icons/icon-192.png frontend/public/icons/icon-512.png frontend/public/icons/icon-maskable-512.png docs/ROADMAP.md docs/reports/stage0-pwa.md
```
