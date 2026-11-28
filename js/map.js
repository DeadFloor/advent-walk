// Pixel-art map of the loop, drawn from the real route coordinates.
import { STOPS, STRETCHES, STREETS, BOUNDS } from './route-data.js';
import { PAL, draw, CHURCH, CATHEDRAL, CANA, MINI_MAGI, STAR_SMALL } from './sprites.js';

export const MAP_W = 160;
const MARGIN = 0;
const COS = Math.cos((BOUNDS.s + BOUNDS.n) / 2 * Math.PI / 180);
const SCALE = (MAP_W - 2 * MARGIN) / ((BOUNDS.e - BOUNDS.w) * COS);
export const MAP_H = Math.round((BOUNDS.n - BOUNDS.s) * SCALE + 2 * MARGIN);

export function project(lat, lon) {
  return { x: MARGIN + (lon - BOUNDS.w) * COS * SCALE, y: MARGIN + (BOUNDS.n - lat) * SCALE };
}

// Brush a thick pixel line (Bresenham with a square brush).
function line(ctx, x0, y0, x1, y1, w, color, dashed = false) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, n = 0;
  ctx.fillStyle = color;
  const o = Math.floor((w - 1) / 2);
  for (;;) {
    if (!dashed || (n >> 1) % 2 === 0) ctx.fillRect(x0 - o, y0 - o, w, w);
    n++;
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}
function poly(ctx, pts, w, color, dashed) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = project(pts[i][0], pts[i][1]), b = project(pts[i + 1][0], pts[i + 1][1]);
    line(ctx, a.x, a.y, b.x, b.y, w, color, dashed);
  }
}

function hash(x, y) { let h = x * 374761393 + y * 668265263; h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) >>> 0) / 4294967296; }

const DIM = { '#7A2230': '#7a3048', '#C99700': '#8a7030', '#1A73E8': '#34509a', '#188038': '#2f6a4a' };
const BRIGHT = { '#7A2230': '#c0405a', '#C99700': '#ffd84a', '#1A73E8': '#5aa0ff', '#188038': '#46c46a' };

// current: index of the stretch being walked (0..3), or -1. done: stretches completed.
export function drawBase(ctx, current, done) {
  ctx.imageSmoothingEnabled = false;
  // ground: night garden texture
  ctx.fillStyle = '#1e1a48'; ctx.fillRect(0, 0, MAP_W, MAP_H);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    const h = hash(x, y);
    if (h < 0.06) { ctx.fillStyle = '#25205a'; ctx.fillRect(x, y, 1, 1); }
    else if (h > 0.985) { ctx.fillStyle = '#233f4a'; ctx.fillRect(x, y, 1, 1); }
  }
  // streets: edge then fill
  for (const [k, pts] of STREETS) poly(ctx, pts, k === 2 ? 6 : k === 1 ? 4 : 3, '#15112f');
  for (const [k, pts] of STREETS) poly(ctx, pts, k === 2 ? 4 : k === 1 ? 2 : 1, k === 0 ? '#2c2860' : '#36316e');
  // little trees in a few quiet spots
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(hash(i, 7) * MAP_W), y = Math.floor(hash(i, 13) * MAP_H);
    const d = ctx.getImageData(x, y, 1, 1).data;
    if (d[0] === 0x1e && d[2] === 0x48) { ctx.fillStyle = '#22663a'; ctx.fillRect(x, y, 2, 2); ctx.fillStyle = '#3f9a4a'; ctx.fillRect(x, y, 1, 1); }
  }
  // the loop, each stretch in its colour from the walk document
  STRETCHES.forEach((s, i) => {
    if (i === current) return;
    poly(ctx, s.path, 2, DIM[s.color], !done.includes(i));
  });
  if (current >= 0) {
    const s = STRETCHES[current];
    poly(ctx, s.path, 4, '#0d0a20');
    poly(ctx, s.path, 2, BRIGHT[s.color]);
  }
  // stops
  const icon = [CANA, CHURCH, CHURCH, CATHEDRAL];
  STOPS.forEach((st, i) => {
    const p = project(st.lat, st.lon);
    const spr = icon[i];
    draw(ctx, spr, Math.round(p.x - 6), Math.round(p.y - spr.length + 3));
  });
}

export function drawMagi(ctx, x, y, frame) {
  const xs = [-8, -2, 4];
  MINI_MAGI.forEach((m, i) => draw(ctx, m[(frame + i) % 2], Math.round(x + xs[i] - 2), Math.round(y - 8 + ((frame + i) % 2 ? 0 : -1))));
}

export function drawHere(ctx, x, y, frame) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 3, 3);
  ctx.fillStyle = '#5ad1ff'; ctx.fillRect(x, y, 1, 1);
  if (frame % 2) { ctx.fillStyle = '#5ad1ff'; ctx.fillRect(x - 3, y, 1, 1); ctx.fillRect(x + 3, y, 1, 1); ctx.fillRect(x, y - 3, 1, 1); ctx.fillRect(x, y + 3, 1, 1); }
}

export function drawStar(ctx, x, y) { draw(ctx, STAR_SMALL, Math.round(x - 2), Math.round(y - 2)); }
export { PAL };
