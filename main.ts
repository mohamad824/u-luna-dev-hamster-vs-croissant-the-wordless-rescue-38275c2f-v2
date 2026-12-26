import { writeFileSync, mkdirSync, existsSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024, H = 1024;
const buf = new Uint8ClampedArray(W * H * 4);

function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
}

function fillRect(x0, y0, x1, y1, r, g, b) {
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) setPixel(x, y, r, g, b);
}

function fillCircle(cx, cy, radius, r, g, b) {
  for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y++)
    for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= radius * radius) setPixel(x, y, r, g, b);
    }
}

function fillEllipse(cx, cy, rx, ry, r, g, b) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPixel(x, y, r, g, b);
    }
}

function fillPolygon(pts, r, g, b) {
  // scanline
  let minY = Infinity, maxY = -Infinity;
  for (const [x, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        const t = (y - y1) / (y2 - y1);
        xs.push(x1 + t * (x2 - x1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) setPixel(x, y, r, g, b);
    }
  }
}

function thickLine(x0, y0, x1, y1, thickness, r, g, b) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const steps = Math.ceil(len);
  const half = thickness / 2;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = x0 + dx * t, cy = y0 + dy * t;
    fillCircle(cx, cy, half, r, g, b);
  }
}

// Background: warm bright bakery counter
fillRect(0, 0, W, H, 245, 225, 190);
// counter surface
fillRect(0, H * 0.62, W, H, 210, 175, 130);
// subtle highlight band
fillRect(0, H * 0.62, W, H * 0.64, 230, 195, 150);

// Shadow under subjects (deep dark)
fillEllipse(W * 0.5, H * 0.78, 420, 60, 60, 40, 30);
fillEllipse(W * 0.25, H * 0.78, 90, 25, 60, 40, 30);

// Croissant (right half, enormous) - layered crescent
const cx = W * 0.62, cy = H * 0.5;
// base body
fillEllipse(cx, cy, 360, 200, 230, 175, 90);
// layers (flaky)
for (let i = 0; i < 6; i++) {
  const ang = -0.6 + i * 0.22;
  const x = cx + Math.cos(ang) * 120;
  const y = cy + Math.sin(ang) * 80;
  fillEllipse(x, y, 110, 55, 245, 200, 120);
}
// golden top highlight
fillEllipse(cx - 60, cy - 60, 200, 90, 250, 215, 135);
// dark brown outline thick
thickLine(cx - 360, cy, cx - 200, cy - 180, 14, 90, 55, 30);
thickLine(cx - 200, cy - 180, cx + 120, cy - 195, 14, 90, 55, 30);
thickLine(cx + 120, cy - 195, cx + 360, cy + 20, 14, 90, 55, 30);
thickLine(cx + 360, cy + 20, cx + 200, cy + 195, 14, 90, 55, 30);
thickLine(cx + 200, cy + 195, cx - 160, cy + 195, 14, 90, 55, 30);
thickLine(cx - 160, cy + 195, cx - 360, cy, 14, 90, 55, 30);

// Flour dust scatter for texture
for (let i = 0; i < 60; i++) {
  const x = (i * 97) % W;
  const y = (i * 131) % (H * 0.62);
  fillCircle(x, y, 2, 250, 240, 220);
}
// Crumbs trail from croissant to hamster
for (let i = 0; i < 18; i++) {
  const x = W * 0.35 + i * 18 + (i % 3) * 6;
  const y = H * 0.72 + (i % 4) * 4;
  fillCircle(x, y, 4 + (i % 3), 200, 160, 90);
}

// Rope harness from hamster to croissant
thickLine(W * 0.32, H * 0.58, W * 0.30, H * 0.72, 8, 120, 80, 40);
thickLine(W * 0.30, H * 0.72, cx - 360, cy, 8, 120, 80, 40);

// Hamster (left, tiny, straining leaning right)
const hx = W * 0.22, hy = H * 0.55;
// body leaning right
fillEllipse(hx + 10, hy + 20, 70, 55, 190, 150, 100);
// head
fillCircle(hx + 40, hy - 20, 52, 200, 160, 110);
// ears
fillCircle(hx + 10, hy - 60, 22, 210, 170, 120);
fillCircle(hx + 70, hy - 60, 22, 210, 170, 120);
fillCircle(hx + 10, hy - 60, 12, 230, 190, 150);
fillCircle(hx + 70, hy - 60, 12, 230, 190, 150);
// eyes (determined)
fillCircle(hx + 28, hy - 24, 8, 40, 30, 20);
fillCircle(hx + 56, hy - 24, 8, 40, 30, 20);
// whiskers
thickLine(hx + 20, hy - 10, hx - 30, hy - 18, 2, 60, 40, 20);
thickLine(hx + 20, hy - 6, hx - 30, hy - 6, 2, 60, 40, 20);
thickLine(hx + 20, hy - 2, hx - 30, hy + 6, 2, 60, 40, 20);
thickLine(hx + 60, hy - 10, hx + 110, hy - 18, 2, 60, 40, 20);
thickLine(hx + 60, hy - 6, hx + 110, hy - 6, 2, 60, 40, 20);
thickLine(hx + 60, hy - 2, hx + 110, hy + 6, 2, 60, 40, 20);
// nose
fillCircle(hx + 42, hy - 6, 5, 220, 120, 90);
// legs straining
fillEllipse(hx - 20, hy + 55, 22, 14, 180, 140, 90);
fillEllipse(hx + 40, hy + 60, 22, 14, 180, 140, 90);
// arms pulling rope
thickLine(hx + 30, hy + 5, hx + 10, hy + 25, 10, 200, 160, 110);
thickLine(hx + 50, hy + 5, hx + 70, hy + 25, 10, 200, 160, 110);
// harness strap on body
thickLine(hx - 10, hy + 10, hx + 80, hy + 10, 6, 120, 80, 40);

// thick dark brown outlines around hamster
thickLine(hx + 40, hy - 72, hx + 40, hy - 72, 2, 90, 55, 30);
fillCircle(hx + 40, hy - 72, 3, 90, 55, 30);

// PNG encoder
function crc32(buf) {
  let c = 0xffffffff;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let cc = n;
    for (let k = 0; k < 8; k++) cc = (cc & 1) ? (0xedb88320 ^ (cc >>> 1)) : (cc >>> 1);
    table[n] = cc >>> 0;
  }
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = data.length;
  const out = Buffer.alloc(4 + 4 + len + 4);
  out.writeUInt32BE(len, 0);
  out.write(type, 4, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + len);
  return out;
}
function encodePNG() {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  // raw scanlines
  const raw = Buffer.alloc(H * (1 + W * 4));
  let off = 0;
  for (let y = 0; y < H; y++) {
    raw[off++] = 0; // filter type 0
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      raw[off++] = buf[i];
      raw[off++] = buf[i + 1];
      raw[off++] = buf[i + 2];
      raw[off++] = buf[i + 3];
    }
  }
  const idat = deflateSync(raw);
  const iend = Buffer.alloc(0);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", iend)]);
}

mkdirSync("/output", { recursive: true });
const png = encodePNG();
writeFileSync("/output/entry.png", png);
console.log("wrote", png.length);
