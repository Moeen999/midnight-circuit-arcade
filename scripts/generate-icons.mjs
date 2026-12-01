// Generates app icon, Android adaptive-icon layers, splash emblem and favicon
// as PNGs using a small pure-Node PNG encoder. Run: node scripts/generate-icons.mjs
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(process.cwd(), 'assets');
mkdirSync(OUT, { recursive: true });

// ---- minimal PNG encoder ----------------------------------------------------
function crc32(buf) {
  let c, table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  c = -1;
  for (let i = 0; i < buf.length; i++) c = (c >>> 8) ^ table[(c ^ buf[i]) & 0xff];
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- tiny raster helpers ----------------------------------------------------
function canvas(w, h) {
  return { w, h, px: Buffer.alloc(w * h * 4) };
}

function hex(c) {
  const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16);
  return [r, g, b];
}

function blend(cv, x, y, [r, g, b], a) {
  if (x < 0 || y < 0 || x >= cv.w || y >= cv.h || a <= 0) return;
  const i = (y * cv.w + x) * 4;
  const da = cv.px[i + 3] / 255;
  const oa = a + da * (1 - a);
  if (oa <= 0) return;
  cv.px[i] = Math.round((r * a + cv.px[i] * da * (1 - a)) / oa);
  cv.px[i + 1] = Math.round((g * a + cv.px[i + 1] * da * (1 - a)) / oa);
  cv.px[i + 2] = Math.round((b * a + cv.px[i + 2] * da * (1 - a)) / oa);
  cv.px[i + 3] = Math.round(oa * 255);
}

function rect(cv, x, y, w, h, col, alpha = 1) {
  for (let yy = Math.max(0, y | 0); yy < Math.min(cv.h, y + h); yy++)
    for (let xx = Math.max(0, x | 0); xx < Math.min(cv.w, x + w); xx++) blend(cv, xx, yy, col, alpha);
}

function rrect(cv, x, y, w, h, r, col, alpha = 1) {
  for (let yy = Math.max(0, y | 0); yy < Math.min(cv.h, y + h); yy++)
    for (let xx = Math.max(0, x | 0); xx < Math.min(cv.w, x + w); xx++) {
      const dx = Math.max(x + r - xx, xx - (x + w - r), 0);
      const dy = Math.max(y + r - yy, yy - (y + h - r), 0);
      if (dx * dx + dy * dy <= r * r) blend(cv, xx, yy, col, alpha);
    }
}

function circle(cv, cx, cy, r, col, alpha = 1) {
  for (let yy = Math.max(0, (cy - r) | 0); yy < Math.min(cv.h, cy + r + 1); yy++)
    for (let xx = Math.max(0, (cx - r) | 0); xx < Math.min(cv.w, cx + r + 1); xx++) {
      const d = Math.hypot(xx - cx, yy - cy);
      if (d <= r) blend(cv, xx, yy, col, alpha);
    }
}

function glow(cv, cx, cy, r, col, strength = 0.35) {
  for (let yy = Math.max(0, (cy - r) | 0); yy < Math.min(cv.h, cy + r + 1); yy++)
    for (let xx = Math.max(0, (cx - r) | 0); xx < Math.min(cv.w, cx + r + 1); xx++) {
      const d = Math.hypot(xx - cx, yy - cy);
      if (d < r) blend(cv, xx, yy, col, strength * (1 - d / r));
    }
}

function line(cv, x0, y0, x1, y1, width, col, alpha = 1) {
  const dx = x1 - x0, dy = y1 - y0;
  const n = Math.ceil(Math.hypot(dx, dy)) * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    circle(cv, x0 + dx * t, y0 + dy * t, width / 2, col, alpha);
  }
}

// ---- emblem shared by icon / adaptive foreground / splash --------------------
// Bricks + paddle + ball: the game itself, drawn originally.
function drawEmblem(cv, s) {
  const BG = hex('#070B14');
  const ACCENT = hex('#38BDF8');
  const CYAN = hex('#22D3EE');
  const VIOLET = hex('#A78BFA');
  const CORAL = hex('#FB7185');
  const AMBER = hex('#FBBF24');
  const WHITE = hex('#F8FAFC');

  if (s.bg) rect(cv, 0, 0, cv.w, cv.h, BG, 1);

  // faint circuit grid
  const step = Math.round(s.u * 0.9);
  for (let x = step; x < cv.w; x += step) rect(cv, x, 0, 1, cv.h, ACCENT, s.gridA);
  for (let y = step; y < cv.h; y += step) rect(cv, 0, y, cv.w, 1, ACCENT, s.gridA);

  // glows
  glow(cv, cv.w * 0.85, cv.h * 0.1, cv.w * 0.45, ACCENT, 0.18);
  glow(cv, cv.w * 0.12, cv.h * 0.92, cv.w * 0.4, VIOLET, 0.16);

  // three brick rows
  const bw = s.u * 3.2;
  const bh = s.u * 1.5;
  const gap = s.u * 0.42;
  const rows = [
    { y: s.cy - s.u * 3.4, col: CYAN, n: 4 },
    { y: s.cy - s.u * 1.5, col: VIOLET, n: 4 },
    { y: s.cy + s.u * 0.4, col: CORAL, n: 4 },
  ];
  for (const row of rows) {
    const total = row.n * bw + (row.n - 1) * gap;
    let x = s.cx - total / 2;
    for (let i = 0; i < row.n; i++) {
      rrect(cv, x, row.y, bw, bh, s.u * 0.3, row.col, 1);
      rrect(cv, x + s.u * 0.18, row.y + s.u * 0.18, bw - s.u * 0.36, bh * 0.34, s.u * 0.16, WHITE, 0.28);
      x += bw + gap;
    }
  }
  // armored accent brick
  rrect(cv, s.cx + bw * 2 + gap * 2 - bw / 2 - s.u * 3.4, rows[0].y - s.u * 1.9, bw * 0.8, bh * 0.8, s.u * 0.24, AMBER, 1);

  // paddle
  const pw = s.u * 5.6;
  rrect(cv, s.cx - pw / 2, s.cy + s.u * 2.9, pw, s.u * 0.9, s.u * 0.45, ACCENT, 1);
  rect(cv, s.cx - pw / 2 + s.u * 0.35, s.cy + s.u * 3.12, pw - s.u * 0.7, s.u * 0.22, WHITE, 0.5);

  // ball + trail
  const bx = s.cx - s.u * 1.1;
  const by = s.cy + s.u * 1.9;
  line(cv, bx - s.u * 1.6, by + s.u * 0.7, bx, by, s.u * 0.3, ACCENT, 0.3);
  glow(cv, bx, by, s.u * 1.4, ACCENT, 0.5);
  circle(cv, bx, by, s.u * 0.62, WHITE, 1);
  circle(cv, bx - s.u * 0.18, by - s.u * 0.18, s.u * 0.22, ACCENT, 0.9);
}

const U = (size) => size / 16;

// icon.png — full-bleed 1024
{
  const size = 1024;
  const cv = canvas(size, size);
  drawEmblem(cv, { u: U(size), cx: size / 2, cy: size / 2, bg: true, gridA: 0.05 });
  writeFileSync(join(OUT, 'icon.png'), encodePNG(cv.w, cv.h, cv.px));
}

// android adaptive foreground — emblem inside safe zone, transparent bg
{
  const size = 1024;
  const cv = canvas(size, size);
  drawEmblem(cv, { u: U(size) * 0.72, cx: size / 2, cy: size / 2, bg: false, gridA: 0 });
  writeFileSync(join(OUT, 'android-icon-foreground.png'), encodePNG(cv.w, cv.h, cv.px));
}

// android monochrome — accent-only silhouette
{
  const size = 1024;
  const cv = canvas(size, size);
  const u = U(size) * 0.72;
  const cx = size / 2, cy = size / 2;
  const WHITE = [255, 255, 255];
  const bw = u * 3.2, bh = u * 1.5, gap = u * 0.42;
  for (const ry of [-3.4, -1.5, 0.4]) {
    const total = 4 * bw + 3 * gap;
    let x = cx - total / 2;
    for (let i = 0; i < 4; i++) { rrect(cv, x, cy + u * ry, bw, bh, u * 0.3, WHITE, 1); x += bw + gap; }
  }
  const pw = u * 5.6;
  rrect(cv, cx - pw / 2, cy + u * 2.9, pw, u * 0.9, u * 0.45, WHITE, 1);
  circle(cv, cx - u * 1.1, cy + u * 1.9, u * 0.62, WHITE, 1);
  writeFileSync(join(OUT, 'android-icon-monochrome.png'), encodePNG(cv.w, cv.h, cv.px));
}

// splash emblem — transparent, centered motif
{
  const size = 512;
  const cv = canvas(size, size);
  drawEmblem(cv, { u: U(size) * 0.85, cx: size / 2, cy: size / 2, bg: false, gridA: 0.04 });
  writeFileSync(join(OUT, 'splash-icon.png'), encodePNG(cv.w, cv.h, cv.px));
}

// favicon
{
  const size = 48;
  const cv = canvas(size, size);
  drawEmblem(cv, { u: U(size) * 0.9, cx: size / 2, cy: size / 2, bg: true, gridA: 0 });
  writeFileSync(join(OUT, 'favicon.png'), encodePNG(cv.w, cv.h, cv.px));
}

console.log('Icons written to assets/');
