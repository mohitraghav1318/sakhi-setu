#!/usr/bin/env node
// Generates the PWA icons in public/icons/ from the FINAL logo
// (indigo rounded tile, marigold "स" in Mukta 800, cream bridge arc;
// same geometry as src/components/LogoMark/LogoMark.jsx and src/app/icon.svg).
//
// Usage (from frontend/): node scripts/generate-pwa-icons.mjs
// Uses sharp, which Next already installs (no new dependency).
//
// The letter is an outline path, not <text>: the rasterizer has no Mukta and
// would silently fall back to another font. SA_PATH was extracted from the
// Mukta ExtraBold (800) Devanagari WOFF2 with scripts/extract-glyph-path.mjs
// (glyph 61, unitsPerEm 1000, font units, y-up). Re-run that script if the
// logo font ever changes.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");

// Brand tokens (src/styles/_variables.scss).
const INDIGO = "#24446b";
const MARIGOLD = "#e2a33d";
const CREAM = "#faf3e6";

const SA_PATH =
  "M352 48L228 -23L48 249Q31 275 23 293.5Q15 312 15 329Q15 357 38.5 373.5Q62 390 103 390L119 369Q128 357 139.5 349Q151 341 164 341Q190 341 207.5 362Q225 383 225 426Q225 464 213.5 493Q202 522 190 538L-10 538L-10 642L717 642L717 538L637 538L637 0L499 0L499 230Q487 225 466.5 221.5Q446 218 413 218Q377 218 339.5 227.5Q302 237 274 253Q239 235 204 235L200 235L352 48ZM398 329Q434 329 458 336.5Q482 344 499 358L499 538L331 538Q341 524 353 492.5Q365 461 365 412Q365 389 361 370Q357 351 350 334Q361 331 374.5 330Q388 329 398 329Z";

// Same placement as <text x="60" y="76" font-size="66" text-anchor="middle">:
// 66px on a 1000-unit em, baseline at y=76, glyph box (x -10..717) centred on x=60.
const FONT_SCALE = 66 / 1000;
const GLYPH_CENTER_X = (-10 + 717) / 2;
const letter = `<path fill="${MARIGOLD}" transform="translate(${60 - GLYPH_CENTER_X * FONT_SCALE} 76) scale(${FONT_SCALE} ${-FONT_SCALE})" d="${SA_PATH}"/>`;
const arc = `<path d="M30 98 Q60 80 90 98" stroke="${CREAM}" stroke-width="5" stroke-linecap="round" fill="none"/>`;

/** Logo as used everywhere: rounded tile with transparent corners. */
function anySvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}">
  <rect x="4" y="4" width="112" height="112" rx="28" fill="${INDIGO}"/>
  ${letter}
  ${arc}
</svg>`;
}

/**
 * Maskable: the tile fills the whole square (the OS applies its own mask) and
 * the letter + arc are shrunk and centred so they sit inside the safe zone,
 * a circle of radius 40% (48 of 120). Mark content spans y 33.6..100.5, centre ~(60, 67);
 * its farthest point (arc end cap) is ~47.5 from there, so 0.9x leaves a margin.
 */
function maskableSvg(size) {
  const k = 0.9;
  const cy = 67;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}">
  <rect width="120" height="120" fill="${INDIGO}"/>
  <g transform="translate(60 60) scale(${k}) translate(-60 -${cy})">
    ${letter}
    ${arc}
  </g>
</svg>`;
}

const ICONS = [
  { file: "icon-192.png", size: 192, svg: anySvg },
  { file: "icon-512.png", size: 512, svg: anySvg },
  { file: "icon-maskable-512.png", size: 512, svg: maskableSvg },
];

mkdirSync(OUT_DIR, { recursive: true });
for (const { file, size, svg } of ICONS) {
  const png = await sharp(Buffer.from(svg(size))).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(join(OUT_DIR, file), png);
  const meta = await sharp(png).metadata();
  console.log(`${file}: ${meta.width}x${meta.height}, ${png.length} bytes`);
}
