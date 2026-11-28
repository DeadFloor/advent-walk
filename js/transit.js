// The transit animation: the three Magi walk (4-frame cycle with a bob) along a slowly scrolling
// night street, with the gold star overhead. Drawn in code; no assets.
import { MAGI_WALK, STAR, STAR_DIM, draw } from './sprites.js';

export const TH = 37;          // logical height in pixels
export const GROUND = 32;      // y of the kerb
const BOB = [0, -1, 0, -1];
const h32 = n => { let x = Math.imul(n + 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return (x ^ (x >>> 16)) >>> 0; };

// tick advances every ~140 ms. Reduced motion draws tick 0 once.
export function drawTransit(ctx, W, tick = 0) {
  ctx.imageSmoothingEnabled = false;
  const walk = (tick >> 1) & 3;                 // a new walk frame every ~280 ms
  const far = Math.floor(tick / 5);              // distant skyline drifts slowest
  const near = Math.floor(tick / 2);             // pavement and lamps move with the walk
  // sky in dithered bands
  const bands = ['#0f0a26', '#130e30', '#171238', '#1b1640', '#201a48'];
  for (let y = 0; y < TH; y++) { ctx.fillStyle = bands[Math.min(4, Math.floor(y / TH * 5))]; ctx.fillRect(0, y, W, 1); }
  // stars
  for (let i = 0; i < Math.floor(W / 7); i++) {
    const x = (h32(i) % W), y = h32(i + 99) % 14;
    ctx.fillStyle = (i + (tick >> 2)) % 5 ? '#c8bfe6' : '#4a4290'; ctx.fillRect(x, y, 1, 1);
  }
  // distant skyline: blocks and church spires, with a few lit windows
  for (let x = 0; x < W; x++) {
    const u = x + far, b = Math.floor(u / 9), r = h32(b), spire = b % 7 === 3;
    const ht = 6 + (r % 9) + (spire ? 4 : 0);
    const col = u % 9;
    if (spire && col >= 3 && col <= 5) { // narrow tower
      ctx.fillStyle = '#120c2c'; ctx.fillRect(x, GROUND - ht - 5, 1, ht + 5);
      if (col === 4) { ctx.fillStyle = '#c99700'; ctx.fillRect(x, GROUND - ht - 9, 1, 4); ctx.fillRect(x - 1, GROUND - ht - 8, 3, 1); }
      continue;
    }
    if (spire) { ctx.fillStyle = '#150e32'; ctx.fillRect(x, GROUND - 6, 1, 6); continue; }
    ctx.fillStyle = '#150e32'; ctx.fillRect(x, GROUND - ht, 1, ht);
    if ((r >> 4) % 3 === 0 && col === 3) { ctx.fillStyle = '#ffb347'; ctx.fillRect(x, GROUND - ht + 2 + ((r >> 8) % 4) * 3, 1, 2); }
  }
  // street lamps (scroll with the pavement)
  for (let k = -1; k < Math.ceil(W / 52) + 1; k++) {
    const x = ((k * 52 - near) % (W + 52) + (W + 52)) % (W + 52) - 10;
    ctx.fillStyle = '#4a4290'; ctx.fillRect(x, GROUND - 17, 1, 17);
    ctx.fillStyle = '#ffb347'; ctx.fillRect(x - 1, GROUND - 19, 3, 2);
    ctx.fillStyle = '#5a3818'; for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) if ((dx + dy) % 2 === 0 && Math.abs(dx) + Math.abs(dy) <= 4) ctx.fillRect(x + dx, GROUND - 18 + dy, 1, 1);
  }
  // pavement
  ctx.fillStyle = '#3a2d63'; ctx.fillRect(0, GROUND, W, 1);
  ctx.fillStyle = '#2a1f4a'; ctx.fillRect(0, GROUND + 1, W, TH - GROUND - 1);
  ctx.fillStyle = '#35295a';
  for (let x = 0; x < W; x++) if (((x + near) % 12) === 0) ctx.fillRect(x, GROUND + 1, 1, TH - GROUND - 1);
  ctx.fillStyle = '#1f1640'; for (let x = 0; x < W; x += 3) ctx.fillRect(x, TH - 1, 1, 1);
  // the three Magi, bobbing as they walk
  const x0 = Math.floor(W / 2) - 21, bob = BOB[walk];
  MAGI_WALK.forEach((frames, i) => draw(ctx, frames[walk], x0 + i * 14, GROUND - 15 + bob));
  // the star, overhead and a little ahead, gently pulsing
  const sx = x0 + 2 * 14 + 4, sy = ((tick >> 2) & 3) >= 2 ? 1 : 0;
  draw(ctx, ((tick >> 2) & 1) ? STAR_DIM : STAR, sx, sy);
}
