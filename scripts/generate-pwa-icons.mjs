import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "icons");

const bg = [0x9a, 0x4a, 0x2e];
const fg = [0xfc, 0xfb, 0xf9];

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const name = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (stride + 1);
    raw[row] = 0;
    rgba.copy(raw, row + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function pointInTriangle(px, py, a, b, c) {
  const v0x = c[0] - a[0];
  const v0y = c[1] - a[1];
  const v1x = b[0] - a[0];
  const v1y = b[1] - a[1];
  const v2x = px - a[0];
  const v2y = py - a[1];
  const dot00 = v0x * v0x + v0y * v0y;
  const dot01 = v0x * v1x + v0y * v1y;
  const dot02 = v0x * v2x + v0y * v2y;
  const dot11 = v1x * v1x + v1y * v1y;
  const dot12 = v1x * v2x + v1y * v2y;
  const denom = dot00 * dot11 - dot01 * dot01;
  if (denom === 0) return false;
  const inv = 1 / denom;
  const u = (dot11 * dot02 - dot01 * dot12) * inv;
  const v = (dot00 * dot12 - dot01 * dot02) * inv;
  return u >= 0 && v >= 0 && u + v <= 1;
}

function playTriangle(size, scale) {
  const cx = size * 0.5;
  const cy = size * 0.5;
  const w = size * 0.34 * scale;
  const h = size * 0.4 * scale;
  const ox = w * 0.12;
  return [
    [cx - w * 0.55 + ox, cy - h / 2],
    [cx - w * 0.55 + ox, cy + h / 2],
    [cx + w * 0.55 + ox, cy],
  ];
}

function draw(size, scale) {
  const triangle = playTriangle(size, scale);
  const pixels = Buffer.alloc(size * size * 4);
  const samples = 4;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let hit = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;
          if (pointInTriangle(px, py, triangle[0], triangle[1], triangle[2])) {
            hit++;
          }
        }
      }
      const cover = hit / (samples * samples);
      const offset = (y * size + x) * 4;
      pixels[offset] = Math.round(bg[0] + (fg[0] - bg[0]) * cover);
      pixels[offset + 1] = Math.round(bg[1] + (fg[1] - bg[1]) * cover);
      pixels[offset + 2] = Math.round(bg[2] + (fg[2] - bg[2]) * cover);
      pixels[offset + 3] = 255;
    }
  }
  return encodePng(size, size, pixels);
}

mkdirSync(outDir, { recursive: true });

const files = [
  ["favicon-32.png", 32, 1],
  ["apple-touch-icon.png", 180, 1],
  ["icon-192.png", 192, 1],
  ["icon-512.png", 512, 1],
  ["icon-maskable-512.png", 512, 0.72],
];

for (const [name, size, scale] of files) {
  writeFileSync(join(outDir, name), draw(size, scale));
}
