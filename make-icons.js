/*
 * make-icons.js - writes the home page icons with no dependencies.
 * Usage: node make-icons.js
 * Writes icons/icon-192.png, icons/icon-512.png, icons/apple-touch-icon.png (180).
 * A purple game controller on a dark starry square.
 */
'use strict';

var fs = require('fs');
var path = require('path');
var zlib = require('zlib');

var CRC_TABLE = (function () {
  var t = new Uint32Array(256);
  for (var n = 0; n < 256; n++) {
    var c = n;
    for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  var c = 0xFFFFFFFF;
  for (var i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
  var len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  var td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  var crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(w, h, rgba) {
  var stride = w * 4 + 1;
  var raw = Buffer.alloc(stride * h);
  for (var y = 0; y < h; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * w * 4, (y + 1) * w * 4);
  }
  var ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function inCircle(px, py, cx, cy, r) {
  var dx = px - cx, dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}
function inRect(px, py, x0, y0, x1, y1) {
  return px >= x0 && px <= x1 && py >= y0 && py <= y1;
}
/* rounded rectangle: inner cross of rects plus four corner circles */
function inRoundRect(px, py, x0, y0, x1, y1, r) {
  if (inRect(px, py, x0 + r, y0, x1 - r, y1)) return true;
  if (inRect(px, py, x0, y0 + r, x1, y1 - r)) return true;
  return inCircle(px, py, x0 + r, y0 + r, r) || inCircle(px, py, x1 - r, y0 + r, r) ||
         inCircle(px, py, x0 + r, y1 - r, r) || inCircle(px, py, x1 - r, y1 - r, r);
}

var STARS = [
  [0.10, 0.12, 0.012], [0.30, 0.08, 0.008], [0.88, 0.14, 0.010], [0.14, 0.86, 0.009],
  [0.92, 0.80, 0.007], [0.66, 0.90, 0.011], [0.08, 0.48, 0.007], [0.94, 0.44, 0.008],
  [0.40, 0.94, 0.008], [0.58, 0.06, 0.006], [0.78, 0.30, 0.007], [0.22, 0.30, 0.006]
];

function shade(nx, ny) {
  var t = ny;
  var bg = [0x1c + (0x0b - 0x1c) * t, 0x24 + (0x0f - 0x24) * t, 0x6a + (0x2a - 0x6a) * t];
  var i;
  for (i = 0; i < STARS.length; i++) {
    if (inCircle(nx, ny, STARS[i][0], STARS[i][1], STARS[i][2])) return [255, 255, 255];
  }
  /* controller body: wide rounded bar plus two lobes underneath */
  var body = inRoundRect(nx, ny, 0.16, 0.34, 0.84, 0.62, 0.10) ||
             inCircle(nx, ny, 0.30, 0.60, 0.13) || inCircle(nx, ny, 0.70, 0.60, 0.13);
  if (body) {
    /* d-pad on the left */
    if (inRect(nx, ny, 0.245, 0.40, 0.305, 0.58) || inRect(nx, ny, 0.185, 0.46, 0.365, 0.52)) return [240, 244, 255];
    /* buttons on the right */
    if (inCircle(nx, ny, 0.66, 0.44, 0.036)) return [255, 94, 126];
    if (inCircle(nx, ny, 0.74, 0.49, 0.036)) return [93, 242, 107];
    if (inCircle(nx, ny, 0.66, 0.54, 0.036)) return [255, 217, 61];
    if (inCircle(nx, ny, 0.58, 0.49, 0.036)) return [72, 199, 255];
    /* soft highlight along the top */
    if (ny < 0.40) return [160, 140, 250];
    return [124, 92, 240];
  }
  return bg;
}

function render(size) {
  var S = 3;
  var w = size * S;
  var big = new Float32Array(w * w * 3);
  var x, y, i;
  for (y = 0; y < w; y++) {
    for (x = 0; x < w; x++) {
      var c = shade((x + 0.5) / w, (y + 0.5) / w);
      i = (y * w + x) * 3;
      big[i] = c[0]; big[i + 1] = c[1]; big[i + 2] = c[2];
    }
  }
  var out = Buffer.alloc(size * size * 4);
  for (y = 0; y < size; y++) {
    for (x = 0; x < size; x++) {
      var r = 0, g = 0, b = 0;
      for (var sy = 0; sy < S; sy++) {
        for (var sx = 0; sx < S; sx++) {
          i = ((y * S + sy) * w + (x * S + sx)) * 3;
          r += big[i]; g += big[i + 1]; b += big[i + 2];
        }
      }
      var o = (y * size + x) * 4;
      out[o] = Math.round(r / (S * S));
      out[o + 1] = Math.round(g / (S * S));
      out[o + 2] = Math.round(b / (S * S));
      out[o + 3] = 255;
    }
  }
  return encodePNG(size, size, out);
}

var dir = path.join(__dirname, 'icons');
if (!fs.existsSync(dir)) fs.mkdirSync(dir);
[['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]].forEach(function (t) {
  var file = path.join(dir, t[0]);
  fs.writeFileSync(file, render(t[1]));
  console.log('wrote ' + path.relative(__dirname, file) + ' (' + t[1] + 'x' + t[1] + ')');
});
