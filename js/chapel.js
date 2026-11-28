// Pixel-art chapel interior for the silent Adoration page, drawn entirely in code.
// Altar centred, a monstrance with a sunburst and white host, warm glow, candles either side,
// an arch, a tabernacle and a sanctuary lamp. The only motion is a gentle candle flicker.
export const CW = 96, CH = 96;
const MX = 48, MY = 42; // monstrance centre

const px = (c, col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
const disc = (c, col, cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.4) px(c, col, cx + x, cy + y); };
function dither(c, col, cx, cy, r, phase) { // soft glow made of checker dither
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && (x + y + phase) % 2 === 0) px(c, col, cx + x, cy + y);
}

function drawStatic(c) {
  // wall, in vertical warm bands
  const wall = ['#120a07', '#170d09', '#1c110b', '#21140d'];
  for (let y = 0; y < CH; y++) px(c, wall[Math.min(3, Math.floor(y / 26))], 0, y, CW, 1);
  // stone blocks on the wall
  for (let y = 4; y < 78; y += 8) for (let x = ((y / 8) % 2) * 6; x < CW; x += 12) { px(c, '#1a0f0a', x, y, 11, 1); px(c, '#1a0f0a', x, y, 1, 8); }
  // arch: dark opening framed by stone ring
  for (let y = 0; y < 80; y++) for (let x = 0; x < CW; x++) {
    const dx = x - MX, dy = y - 38, r = Math.hypot(dx, dy);
    const inArch = (y >= 38 ? Math.abs(dx) <= 30 : r <= 30) && y < 80;
    const ring = (y >= 38 ? Math.abs(dx) <= 34 : r <= 34) && y < 80;
    if (inArch) px(c, y < 56 ? '#0e0705' : '#120907', x, y);
    else if (ring) px(c, (x + y) % 5 === 0 ? '#4a301c' : '#3a2616', x, y);
  }
  // pillars either side of the arch
  for (const x of [4, 86]) { px(c, '#2e1e12', x, 20, 6, 60); px(c, '#46301d', x, 20, 1, 60); px(c, '#46301d', x - 1, 18, 8, 3); px(c, '#46301d', x - 1, 78, 8, 3); }
  // floor: checker tiles in dim warm tones
  for (let y = 80; y < CH; y++) for (let x = 0; x < CW; x++) px(c, ((x >> 3) + ((y - 80) >> 2)) % 2 ? '#1e130c' : '#150d08', x, y);
  px(c, '#4a301c', 0, 80, CW, 1);
  // altar: stone table with a cream cloth and gold trim, a small cross on the front
  px(c, '#3a2616', 22, 70, 52, 12); px(c, '#4a301c', 22, 70, 52, 1);
  px(c, '#e8d9b0', 20, 66, 56, 5); px(c, '#c9b88a', 20, 70, 56, 1); px(c, '#c99700', 20, 71, 56, 1);
  px(c, '#e8d9b0', 24, 72, 48, 9); px(c, '#c9b88a', 24, 80, 48, 1);
  px(c, '#c99700', 47, 73, 2, 6); px(c, '#c99700', 45, 75, 6, 1);
  // tabernacle behind the monstrance
  px(c, '#6b4a1c', 40, 58, 16, 8); px(c, '#c99700', 40, 58, 16, 1); px(c, '#9a7020', 40, 65, 16, 1);
  px(c, '#a47a22', 41, 59, 14, 6); px(c, '#c99700', 47, 60, 2, 4); px(c, '#ffd84a', 47, 59, 2, 1);
  // monstrance stem, knop and base (on the tabernacle)
  px(c, '#c99700', 47, 52, 2, 7); px(c, '#ffd84a', 47, 52, 1, 7);
  px(c, '#ffd84a', 45, 55, 6, 2); px(c, '#c99700', 45, 56, 6, 1);
  px(c, '#c99700', 43, 57, 10, 1); px(c, '#ffd84a', 44, 57, 8, 1);
  // candlesticks: two pairs, tall and short
  for (const [x, h] of [[13, 24], [28, 14], [67, 14], [82, 24]]) {
    const top = 70 - h;
    px(c, '#c99700', x - 3, 70, 7, 2); px(c, '#9a7020', x - 2, 69, 5, 1); px(c, '#c99700', x, top + 6, 1, 63 - top);
    px(c, '#9a7020', x - 1, top + 12, 3, 1);
    px(c, '#e8d9b0', x - 1, top, 3, 6); px(c, '#c9b88a', x + 1, top, 1, 6); // wax
    px(c, '#2a1a10', x, top - 1, 1, 1);
  }
  // sanctuary lamp: hanging chain and a red glass (the flame is animated)
  px(c, '#6b4a1c', 11, 6, 1, 20); px(c, '#c99700', 8, 26, 7, 1); px(c, '#9a1f2a', 9, 27, 5, 5); px(c, '#c99700', 9, 32, 5, 1);
}

function rays(c, f, reduced) {
  // sunburst: long and short golden rays, twelve of each, softly alternating
  const L = 15, S = 10;
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12 - Math.PI / 2, long = i % 2 === 0;
    const len = (long ? L : S) + (reduced ? 0 : ((i + f) % 4 === 0 ? 1 : 0));
    for (let d = 8; d <= len; d++) {
      const x = MX + Math.cos(a) * d, y = MY + Math.sin(a) * d;
      px(c, d > len - 2 ? '#c99700' : (long ? '#ffd84a' : '#f0b83a'), x, y);
      if (long && d < len - 3) px(c, '#ffd84a', x + 1, y);
    }
    if (long) px(c, '#fff7d6', MX + Math.cos(a) * (len + 1), MY + Math.sin(a) * (len + 1));
  }
  disc(c, '#c99700', MX, MY, 8); disc(c, '#ffd84a', MX, MY, 7); // ring of the lunette
  disc(c, '#fff7d6', MX, MY, 5); disc(c, '#ffffff', MX, MY, 4); // the white host
  px(c, '#ffd84a', MX - 1, MY - 12, 3, 1); px(c, '#ffd84a', MX, MY - 14, 1, 3); // small cross above
}

export function drawChapel(ctx, f = 0, reduced = false) {
  ctx.imageSmoothingEnabled = false;
  drawStatic(ctx);
  // warm glow around the monstrance (checker dither in amber, gently breathing)
  const br = reduced ? 0 : (f % 4 < 2 ? 0 : 1);
  dither(ctx, '#3a2412', MX, MY, 34 + br, 0);
  dither(ctx, '#5a3818', MX, MY, 27 + br, 1);
  dither(ctx, '#7e5220', MX, MY, 20, 0);
  dither(ctx, '#a26e2a', MX, MY, 15, 1);
  rays(ctx, f, reduced);
  // flames flicker (the only motion)
  for (const [x, h] of [[13, 24], [28, 14], [67, 14], [82, 24]]) {
    const top = 70 - h, k = reduced ? 0 : (x + f * 3 + (f >> 1)) % 3;
    px(ctx, '#e07b1f', x, top - 3 - (k === 1 ? 1 : 0), 1, 2);
    px(ctx, '#ffb347', x - (k === 2 ? 1 : 0), top - 3, 2, 2);
    px(ctx, '#fff7d6', x, top - 2, 1, 1);
    if (!reduced) { ctx.globalAlpha = 0.18; px(ctx, '#ffb347', x - 3, top - 6, 7, 6); ctx.globalAlpha = 1; }
  }
  px(ctx, '#ff5a3c', 11, 29, 1, 1); px(ctx, '#ffb0a0', 12, 28, 1, 1); // sanctuary lamp flame
}
