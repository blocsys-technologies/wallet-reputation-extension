// Generates simple square emerald-gradient shield PNGs for the extension icons.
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

function drawShield(size) {
  const px = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const top = size * 0.10;
  const bottom = size * 0.92;
  const halfW = size * 0.36;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      // shield bounding test
      const ny = (y - top) / (bottom - top);
      const widthAtY = halfW * (1 - Math.pow(Math.max(ny - 0.55, 0), 1.6) * 1.6);
      const inside = ny >= 0 && ny <= 1 && Math.abs(x - cx) <= widthAtY;
      // background — transparent dark charcoal disc
      const dxc = (x - cx) / (size / 2);
      const dyc = (y - cx) / (size / 2);
      const r = Math.sqrt(dxc * dxc + dyc * dyc);
      if (r > 0.98) {
        px[i] = 0; px[i + 1] = 0; px[i + 2] = 0; px[i + 3] = 0;
        continue;
      }
      // base dark
      let R = 19, G = 22, B = 26, A = 255;
      // emerald gradient inside shield
      if (inside) {
        const t = ny;
        R = Math.round(lerp(16, 5, t));
        G = Math.round(lerp(185, 150, t));
        B = Math.round(lerp(129, 105, t));
        A = 255;
        // inner highlight
        const dxs = (x - cx) / halfW;
        const glow = Math.max(0, 1 - Math.sqrt(dxs * dxs + Math.pow(ny - 0.4, 2)) * 1.4);
        R = Math.min(255, Math.round(R + glow * 60));
        G = Math.min(255, Math.round(G + glow * 50));
        B = Math.min(255, Math.round(B + glow * 60));
      } else {
        // soft outer ring
        const ring = Math.max(0, 1 - Math.abs(r - 0.9) * 18);
        if (ring > 0.05) {
          R = Math.round(lerp(R, 16, ring * 0.5));
          G = Math.round(lerp(G, 185, ring * 0.5));
          B = Math.round(lerp(B, 129, ring * 0.5));
        }
      }
      // checkmark inside shield
      if (inside) {
        const cxs = cx;
        const cyShield = top + (bottom - top) * 0.5;
        const cxRel = x - cxs;
        const cyRel = y - cyShield;
        const w = size * 0.04;
        // first stroke
        const t1 = (cxRel + size * 0.13) / (size * 0.13);
        const y1 = -t1 * size * 0.05;
        if (t1 >= 0 && t1 <= 1 && Math.abs(cyRel - y1) < w) {
          R = 255; G = 255; B = 255;
        }
        // second stroke
        const t2 = cxRel / (size * 0.18);
        const y2 = size * 0.05 - t2 * size * 0.18;
        if (t2 >= 0 && t2 <= 1 && Math.abs(cyRel - y2) < w) {
          R = 255; G = 255; B = 255;
        }
      }
      px[i] = R; px[i + 1] = G; px[i + 2] = B; px[i + 3] = A;
    }
  }
  return px;
}

const sizes = [16, 32, 48, 128];
for (const s of sizes) {
  const pixels = drawShield(s);
  const png = encodePNG(s, s, pixels);
  const file = resolve(outDir, `icon-${s}.png`);
  writeFileSync(file, png);
  console.log('wrote', file, png.length, 'bytes');
}
