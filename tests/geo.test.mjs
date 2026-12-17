// Run with: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { distanceM, snapToPath, pathLength, pointAlong, shouldArrive, ARRIVE_RADIUS_M } from '../js/geo.js';
import { STOPS, STRETCHES } from '../js/route-data.js';

test('four stops and four stretches', () => {
  assert.deepEqual(STOPS.map(s => s.id), ['CANA', 'SJVS', 'SPP', 'CGS']);
  assert.equal(STRETCHES.length, 4);
  assert.ok(STRETCHES.every(s => !('arrive' in s)), 'no planned arrival times in the route data');
});

test('each stretch ends inside the arrival radius of its stop', () => {
  STRETCHES.forEach((s, i) => {
    const end = s.path.at(-1), stop = STOPS[(i + 1) % 4];
    const d = distanceM({ lat: end[0], lon: end[1] }, stop);
    assert.ok(d < ARRIVE_RADIUS_M, `stretch ${i} ends ${d.toFixed(1)} m from ${stop.id}`);
  });
});

test('stretch lengths match the walk timings within 3 m', () => {
  STRETCHES.forEach(s => assert.ok(Math.abs(pathLength(s.path) - s.m) < 3, `${pathLength(s.path)} vs ${s.m}`));
});

test('arrival needs to be close and reasonably accurate', () => {
  const sj = STOPS[1];
  assert.ok(shouldArrive({ lat: sj.lat, lon: sj.lon, acc: 10 }, sj));
  assert.ok(!shouldArrive({ lat: sj.lat + 0.001, lon: sj.lon, acc: 10 }, sj)); // ~111 m away
  assert.ok(!shouldArrive({ lat: sj.lat, lon: sj.lon, acc: 300 }, sj));
  assert.ok(!shouldArrive(null, sj));
});

test('snap and pointAlong agree', () => {
  const p = STRETCHES[0].path, L = pathLength(p);
  const mid = pointAlong(p, L / 2), sn = snapToPath(mid, p);
  assert.ok(sn.off < 0.5);
  assert.ok(Math.abs(sn.along - L / 2) < 2);
});
