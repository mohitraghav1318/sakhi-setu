#!/usr/bin/env node
// One-off helper: print the outline of one character from a WOFF2 font as an
// SVG path (font units, y-up). Used to bake the Mukta 800 "स" into
// scripts/generate-pwa-icons.mjs, because the icon rasterizer (sharp/librsvg)
// has no Mukta and its FreeType cannot read WOFF2.
//
// No dependencies: Node's zlib has Brotli; the WOFF2 glyf transform is decoded
// here (W3C WOFF2 spec §5.1). Simple (non-composite) TrueType glyphs only.
//
// Usage (from frontend/):
//   node scripts/extract-glyph-path.mjs <font.woff2> [char=स]
// Where to find Mukta 800: run `npm run dev` once, then in
//   .next/dev/static/chunks/*mukta*.css find the weight-800 @font-face whose
//   unicode-range starts with U+900 (Devanagari) and take its .woff2 from
//   .next/dev/static/media/. `fc-scan <file>` should say "Mukta ExtraBold".

import { readFileSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";

const KNOWN_TAGS = ("cmap head hhea hmtx maxp name OS/2 post cvt  fpgm glyf loca prep CFF  VORG EBDT " +
  "EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR " +
  "CPAL SVG  sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty just lcar mort morx " +
  "opbd prop trak Zapf Silf Glat Gloc Feat Sill").match(/.{4}\s?/g).map((t) => t.slice(0, 4));

class Reader {
  constructor(buf, pos = 0) { this.b = buf; this.p = pos; }
  u8() { return this.b.readUInt8(this.p++); }
  u16() { const v = this.b.readUInt16BE(this.p); this.p += 2; return v; }
  i16() { const v = this.b.readInt16BE(this.p); this.p += 2; return v; }
  u32() { const v = this.b.readUInt32BE(this.p); this.p += 4; return v; }
  base128() {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const b = this.u8();
      v = v * 128 + (b & 0x7f);
      if (!(b & 0x80)) return v;
    }
    throw new Error("bad UIntBase128");
  }
  uint255() {
    const c = this.u8();
    if (c === 253) return this.u16();
    if (c === 255) return 253 + this.u8();
    if (c === 254) return 506 + this.u8();
    return c;
  }
}

function readWoff2Tables(file) {
  const r = new Reader(file);
  if (r.u32() !== 0x774f4632) throw new Error("not a WOFF2 file");
  r.p = 12;
  const numTables = r.u16();
  r.p = 20;
  const compressedSize = r.u32();
  r.p = 48;
  const dir = [];
  for (let i = 0; i < numTables; i++) {
    const flags = r.u8();
    const tag = (flags & 0x3f) === 63 ? file.toString("latin1", r.p, (r.p += 4)) : KNOWN_TAGS[flags & 0x3f];
    const origLength = r.base128();
    const version = flags >> 6;
    const transformed = tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    const length = transformed ? r.base128() : origLength;
    dir.push({ tag, length, transformed });
  }
  const data = brotliDecompressSync(file.subarray(r.p, r.p + compressedSize));
  const tables = {};
  let off = 0;
  for (const t of dir) {
    tables[t.tag] = { ...t, data: data.subarray(off, off + t.length) };
    off += t.length;
  }
  return tables;
}

function cmapLookup(cmap, codePoint) {
  const r = new Reader(cmap);
  r.p = 2;
  const n = r.u16();
  const subs = [];
  for (let i = 0; i < n; i++) subs.push({ pid: r.u16(), eid: r.u16(), off: r.u32() });
  for (const s of subs.filter((x) => x.pid === 3 || x.pid === 0)) {
    const t = new Reader(cmap, s.off);
    const format = t.u16();
    if (format === 12) {
      t.p += 10;
      const groups = t.u32();
      for (let g = 0; g < groups; g++) {
        const start = t.u32(), end = t.u32(), gid = t.u32();
        if (codePoint >= start && codePoint <= end) return gid + codePoint - start;
      }
    } else if (format === 4) {
      t.p += 2 + 2; // length, language
      const segX2 = t.u16();
      const base = s.off + 14;
      const ends = base, starts = base + segX2 + 2, deltas = starts + segX2, ranges = deltas + segX2;
      for (let i = 0; i < segX2; i += 2) {
        const end = cmap.readUInt16BE(ends + i), start = cmap.readUInt16BE(starts + i);
        if (codePoint < start || codePoint > end) continue;
        const delta = cmap.readInt16BE(deltas + i), ro = cmap.readUInt16BE(ranges + i);
        if (ro === 0) return (codePoint + delta) & 0xffff;
        const gid = cmap.readUInt16BE(ranges + i + ro + 2 * (codePoint - start));
        return gid === 0 ? 0 : (gid + delta) & 0xffff;
      }
    }
  }
  return 0;
}

function tripletDelta(flag, r) {
  const sign = (f, v) => (f & 1 ? v : -v);
  if (flag < 10) return [0, sign(flag, ((flag & 14) << 7) + r.u8())];
  if (flag < 20) return [sign(flag, (((flag - 10) & 14) << 7) + r.u8()), 0];
  if (flag < 84) {
    const b0 = flag - 20, b1 = r.u8();
    return [sign(flag, 1 + (b0 & 0x30) + (b1 >> 4)), sign(flag >> 1, 1 + ((b0 & 0x0c) << 2) + (b1 & 0x0f))];
  }
  if (flag < 120) {
    const b0 = flag - 84, a = r.u8(), b = r.u8();
    return [sign(flag, 1 + (Math.floor(b0 / 12) << 8) + a), sign(flag >> 1, 1 + (((b0 % 12) >> 2) << 8) + b)];
  }
  if (flag < 124) {
    const a = r.u8(), b = r.u8(), c = r.u8();
    return [sign(flag, (a << 4) + (b >> 4)), sign(flag >> 1, ((b & 0x0f) << 8) + c)];
  }
  const a = r.u16(), b = r.u16();
  return [sign(flag, a), sign(flag >> 1, b)];
}

/** Decode glyph `target` from a transformed glyf table into contours of {x, y, on}. */
function decodeTransformedGlyph(glyf, target) {
  const h = new Reader(glyf, 2);
  h.u16(); // optionFlags
  const numGlyphs = h.u16();
  h.u16(); // indexFormat
  const sizes = Array.from({ length: 7 }, () => h.u32());
  let off = h.p;
  const [nContour, nPoints, flags, glyphs, composite] = sizes.map((len) => {
    const s = new Reader(glyf, off);
    off += len;
    return s;
  });
  if (target >= numGlyphs) throw new Error("glyph id out of range");

  for (let g = 0; g <= target; g++) {
    const n = nContour.i16();
    if (n === 0) continue;
    if (n < 0) {
      if (g === target) throw new Error("composite glyph: not supported");
      let more = true, haveInstr = false;
      while (more) {
        const f = composite.u16();
        composite.p += 2 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 0x40 ? 4 : f & 0x80 ? 8 : 0);
        haveInstr ||= Boolean(f & 0x100);
        more = Boolean(f & 0x20);
      }
      if (haveInstr) glyphs.uint255();
      continue;
    }
    const counts = Array.from({ length: n }, () => nPoints.uint255());
    const contours = [];
    let x = 0, y = 0;
    for (const count of counts) {
      const pts = [];
      for (let i = 0; i < count; i++) {
        const f = flags.u8();
        const [dx, dy] = tripletDelta(f & 0x7f, glyphs);
        x += dx;
        y += dy;
        pts.push({ x, y, on: !(f & 0x80) });
      }
      contours.push(pts);
    }
    glyphs.uint255(); // instruction length (instructions live in their own stream)
    if (g === target) return contours;
  }
}

/** TrueType quadratic contours -> SVG path data (font units, y-up). */
function contoursToPath(contours) {
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true });
  const fmt = (p) => `${+p.x.toFixed(1)} ${+p.y.toFixed(1)}`;
  let d = "";
  for (const pts of contours) {
    const startIdx = pts.findIndex((p) => p.on);
    const start = startIdx >= 0 ? pts[startIdx] : mid(pts[pts.length - 1], pts[0]);
    const ordered = startIdx >= 0 ? [...pts.slice(startIdx + 1), ...pts.slice(0, startIdx)] : pts;
    d += `M${fmt(start)}`;
    let ctrl = null;
    for (const p of [...ordered, start]) {
      if (p.on) {
        d += ctrl ? `Q${fmt(ctrl)} ${fmt(p)}` : `L${fmt(p)}`;
        ctrl = null;
      } else {
        if (ctrl) d += `Q${fmt(ctrl)} ${fmt(mid(ctrl, p))}`;
        ctrl = p;
      }
    }
    d += "Z";
  }
  return d;
}

const [fontPath, char = "स"] = process.argv.slice(2);
if (!fontPath) {
  console.error("usage: node scripts/extract-glyph-path.mjs <font.woff2> [char]");
  process.exit(1);
}
const tables = readWoff2Tables(readFileSync(fontPath));
if (!tables.glyf?.transformed) throw new Error("expected a transformed glyf table");
const unitsPerEm = tables.head.data.readUInt16BE(18);
const gid = cmapLookup(tables.cmap.data, char.codePointAt(0));
if (!gid) throw new Error(`"${char}" is not in this font`);
const contours = decodeTransformedGlyph(tables.glyf.data, gid);
const all = contours.flat();
const bbox = {
  xMin: Math.min(...all.map((p) => p.x)), xMax: Math.max(...all.map((p) => p.x)),
  yMin: Math.min(...all.map((p) => p.y)), yMax: Math.max(...all.map((p) => p.y)),
};
console.log(JSON.stringify({ char, gid, unitsPerEm, contours: contours.length, points: all.length, bbox }, null, 2));
console.log(contoursToPath(contours));
