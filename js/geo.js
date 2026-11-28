// Small, pure geometry helpers (no DOM), shared by the app and the tests.
export const ARRIVE_RADIUS_M = 40;   // unlock the next stop within this distance
export const MAX_ACCURACY_M = 75;    // ignore fixes vaguer than this for unlocking

const R = 6371008.8;
const rad = d => d * Math.PI / 180;

export function distanceM(a, b) {
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Local flat projection in metres around a reference point (fine for ~1 km).
export function toXY(p, ref) {
  return { x: rad(p.lon - ref.lon) * R * Math.cos(rad(ref.lat)), y: rad(p.lat - ref.lat) * R };
}

// Nearest point on a polyline ([[lat,lon],...]) to p. Returns {lat, lon, along, off}.
export function snapToPath(p, path) {
  const ref = { lat: path[0][0], lon: path[0][1] };
  const P = toXY(p, ref);
  let best = null, acc = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const a = toXY({ lat: path[i][0], lon: path[i][1] }, ref);
    const b = toXY({ lat: path[i + 1][0], lon: path[i + 1][1] }, ref);
    const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
    const t = L2 ? Math.max(0, Math.min(1, ((P.x - a.x) * dx + (P.y - a.y) * dy) / L2)) : 0;
    const qx = a.x + t * dx, qy = a.y + t * dy;
    const off = Math.hypot(P.x - qx, P.y - qy);
    const segL = Math.sqrt(L2);
    if (!best || off < best.off) {
      best = {
        off, along: acc + t * segL,
        lat: path[i][0] + t * (path[i + 1][0] - path[i][0]),
        lon: path[i][1] + t * (path[i + 1][1] - path[i][1]),
      };
    }
    acc += segL;
  }
  return best;
}

export function pathLength(path) {
  let s = 0;
  for (let i = 0; i < path.length - 1; i++) s += distanceM({ lat: path[i][0], lon: path[i][1] }, { lat: path[i + 1][0], lon: path[i + 1][1] });
  return s;
}

// Point at distance d (m) along the polyline.
export function pointAlong(path, d) {
  for (let i = 0; i < path.length - 1; i++) {
    const a = { lat: path[i][0], lon: path[i][1] }, b = { lat: path[i + 1][0], lon: path[i + 1][1] };
    const L = distanceM(a, b);
    if (d <= L || i === path.length - 2) {
      const t = L ? Math.min(1, Math.max(0, d / L)) : 1;
      return { lat: a.lat + t * (b.lat - a.lat), lon: a.lon + t * (b.lon - a.lon) };
    }
    d -= L;
  }
  return { lat: path[0][0], lon: path[0][1] };
}

export function shouldArrive(fix, stop) {
  if (!fix || !stop) return false;
  if (fix.acc != null && fix.acc > MAX_ACCURACY_M) return false;
  return distanceM(fix, stop) <= ARRIVE_RADIUS_M;
}
