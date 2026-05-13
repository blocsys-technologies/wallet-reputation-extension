// Generates polished Blocsys-blue badge PNGs for the extension icons.
// Run with: node scripts/gen-icons.mjs
// Pure-JS PNG encoder (no external deps). Produces 16, 32, 48, 128 px icons.

import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, '..', 'src', 'assets', 'icons');
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[i] = c >>> 0;
    }
    crc32.table = table;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, pixels) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    pixels.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, min = 0, max = 1) { return Math.min(max, Math.max(min, v)); }
function mixColor(a, b, t) {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

const BRAND_BLUE = [58, 89, 213]; // #3a59d5
const DEEP_BLUE = [24, 42, 126];
const LIGHT_BLUE = [146, 164, 255];
const INK = [10, 19, 50];
const WHITE = [248, 251, 255];

function paint(px, i, color, alpha = 1) {
  const srcA = clamp(alpha) * ((color[3] ?? 255) / 255);
  const dstA = px[i + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  px[i] = Math.round((color[0] * srcA + px[i] * dstA * (1 - srcA)) / outA);
  px[i + 1] = Math.round((color[1] * srcA + px[i + 1] * dstA * (1 - srcA)) / outA);
  px[i + 2] = Math.round((color[2] * srcA + px[i + 2] * dstA * (1 - srcA)) / outA);
  px[i + 3] = Math.round(outA * 255);
}

function inRoundedRect(x, y, cx, cy, w, h, r) {
  const qx = Math.abs(x - cx) - (w / 2 - r);
  const qy = Math.abs(y - cy) - (h / 2 - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside <= r;
}

function inCircle(x, y, cx, cy, r) {
  return Math.hypot(x - cx, y - cy) <= r;
}

function inPolygon(x, y, points) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    const intersects = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function lineDistance(x, y, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : clamp(((x - ax) * dx + (y - ay) * dy) / len2);
  const px = ax + t * dx;
  const py = ay + t * dy;
  return Math.hypot(x - px, y - py);
}

function drawBrandIcon(size) {
  const renderScale = 4;
  const hiSize = size * renderScale;
  const hi = Buffer.alloc(hiSize * hiSize * 4);
  const s = hiSize;

  const shield = [
    [0.50 * s, 0.19 * s],
    [0.72 * s, 0.29 * s],
    [0.68 * s, 0.55 * s],
    [0.50 * s, 0.77 * s],
    [0.32 * s, 0.55 * s],
    [0.28 * s, 0.29 * s],
  ];
  const shieldShadow = shield.map(([x, y]) => [x, y + 0.025 * s]);

  for (let y = 0; y < hiSize; y++) {
    for (let x = 0; x < hiSize; x++) {
      const i = (y * hiSize + x) * 4;
      const nx = (x + 0.5) / s;
      const ny = (y + 0.5) / s;

      if (!inRoundedRect(x, y, 0.5 * s, 0.5 * s, 0.90 * s, 0.90 * s, 0.22 * s)) {
        continue;
      }

      const gradient = clamp(0.2 * nx + 0.8 * ny);
      const glow = clamp(1 - Math.hypot(nx - 0.28, ny - 0.20) / 0.72);
      let color = mixColor(BRAND_BLUE, DEEP_BLUE, gradient);
      color = mixColor(color, LIGHT_BLUE, glow * 0.34);
      paint(hi, i, color);

      const bandA = Math.abs((ny - nx) + 0.14) < 0.05;
      const bandB = Math.abs((ny - nx) - 0.34) < 0.035;
      if (bandA || bandB) paint(hi, i, WHITE, bandA ? 0.10 : 0.07);

      const lowerVignette = clamp((ny - 0.60) / 0.38);
      if (lowerVignette > 0) paint(hi, i, INK, lowerVignette * 0.16);

      if (inPolygon(x, y, shieldShadow)) paint(hi, i, INK, 0.20);
      if (inPolygon(x, y, shield)) {
        const shieldTint = mixColor(WHITE, [220, 228, 255], ny * 0.38);
        paint(hi, i, shieldTint, 0.98);
      }

      if (inRoundedRect(x, y, 0.50 * s, 0.48 * s, 0.39 * s, 0.18 * s, 0.045 * s)) {
        paint(hi, i, BRAND_BLUE, 0.97);
      }
      if (inRoundedRect(x, y, 0.47 * s, 0.435 * s, 0.24 * s, 0.025 * s, 0.012 * s)) {
        paint(hi, i, LIGHT_BLUE, 0.72);
      }
      if (inCircle(x, y, 0.625 * s, 0.49 * s, 0.025 * s)) {
        paint(hi, i, WHITE, 0.90);
      }

      const checkStroke = 0.024 * s;
      const checkA = lineDistance(x, y, 0.39 * s, 0.61 * s, 0.47 * s, 0.67 * s) <= checkStroke;
      const checkB = lineDistance(x, y, 0.47 * s, 0.67 * s, 0.63 * s, 0.54 * s) <= checkStroke;
      if (checkA || checkB) paint(hi, i, BRAND_BLUE, 0.98);
    }
  }

  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const out = (y * size + x) * 4;
      let r = 0, g = 0, b = 0, a = 0;
      for (let oy = 0; oy < renderScale; oy++) {
        for (let ox = 0; ox < renderScale; ox++) {
          const src = ((y * renderScale + oy) * hiSize + x * renderScale + ox) * 4;
          r += hi[src];
          g += hi[src + 1];
          b += hi[src + 2];
          a += hi[src + 3];
        }
      }
      const samples = renderScale * renderScale;
      px[out] = Math.round(r / samples);
      px[out + 1] = Math.round(g / samples);
      px[out + 2] = Math.round(b / samples);
      px[out + 3] = Math.round(a / samples);
    }
  }
  return px;
}

const sizes = [16, 32, 48, 128];
for (const s of sizes) {
  const pixels = drawBrandIcon(s);
  const png = encodePNG(s, s, pixels);
  const file = resolve(outDir, `icon-${s}.png`);
  writeFileSync(file, png);
  console.log('wrote', file, png.length, 'bytes');

  if (s === 128) {
    const logoFile = resolve(outDir, 'extension-logo.png');
    writeFileSync(logoFile, png);
    console.log('wrote', logoFile, png.length, 'bytes');
  }
}
