// Following the Star: an offline guide for an Advent Magi prayer walk.
// No accounts, no network calls, no sound. Location is used only on this phone.
import * as C from './content.js';
import { STOPS, STRETCHES } from './route-data.js';
import { distanceM, snapToPath, pathLength, pointAlong, shouldArrive, ARRIVE_RADIUS_M } from './geo.js';
import * as S from './sprites.js';
import { MAP_W, MAP_H, project, drawBase, drawMagi, drawHere } from './map.js';
import { CW, CH, drawChapel } from './chapel.js';
import { gather as gatherReflections, toPlainText as plainReflections, appendAfterthought } from './reflections.js';
import { drawTransit, TH } from './transit.js';

const VERSION = self.APP_VERSION || '0.0.0';
// Each screen starts at the top; the browser must not restore an old scroll position on reload.
try { history.scrollRestoration = 'manual'; } catch {}
const KEY = 'fts-state-v1';
const NOTES_KEY = 'fts-notes-v1';
const params = new URLSearchParams(location.search);
const DEMO = params.get('demo') === '1';
const DEMO_SPEED = Math.max(1, Number(params.get('speed')) || 25); // metres per second
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// (kept for screen-reader map label)
const STRETCH_NAMES = ['The way to St Joseph\u2019s', 'The way to Sts Peter & Paul', 'The way to the Cathedral', 'The way home'];
const TAGS = ['CANA', 'St Joseph\u2019s', 'Sts Peter & Paul', 'Cathedral'];
const TAG_POS = ['above', 'above', 'below', 'below'];
const STOP_NO = { SJVS: 1, SPP: 2, CGS: 3 };
const MAP_KEY = 'fts-map-open';
const mapOpen = () => { try { return localStorage.getItem(MAP_KEY) === '1'; } catch { return false; } };
const WALK_IDS = ['SJVS', 'SPP', 'CGS'];
// stops the walker has already reached (and may look at again)
// skipped: stops before the place where someone joined partway. Not done, but can be looked at again.
const skipped = id => Array.isArray(state.skipped) && state.skipped.includes(id);
const unlocked = id => { const k = WALK_IDS.indexOf(id); return k >= 0 && (state.lit >= k + 1 || skipped(id)); };
const stopById = id => STOPS.find(x => x.id === id);

// ---------------------------------------------------------------- state
const fresh = () => ({ phase: 'title', target: 1, q: 0, lit: 0, loc: null, revisit: null, skipped: [] });
function load() {
  try { return Object.assign(fresh(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch { return fresh(); }
}
let state = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
function loadNotes() { try { return JSON.parse(localStorage.getItem(NOTES_KEY)) || {}; } catch { return {}; } }
let notes = loadNotes();
const saveNotes = () => { try { localStorage.setItem(NOTES_KEY, JSON.stringify(notes)); } catch {} };

let fix = null;            // latest position {lat, lon, acc} - kept in memory only
let gpsStatus = 'off';     // off | wait | on | denied | unavailable
let showQuietQs = false;
let frame = 0;
let timers = [];
let live = null;           // handles to the walk screen's live parts

const stopAt = t => STOPS[t % 4];
const stretchFor = t => STRETCHES[t - 1];

// ---------------------------------------------------------------- tiny DOM helper
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
const btn = (label, cls, onclick, extra = {}) => h('button', { type: 'button', class: 'btn ' + (cls || ''), onclick, ...extra }, label);

// ---------------------------------------------------------------- pixel pieces
function wreathCanvas(lit, scale, frameNo = 0) {
  const W = 37, H = 19;
  const cv = h('canvas', { class: 'px wreath', width: W, height: H, role: 'img', 'aria-label': `Advent wreath: ${lit} of 4 candles lit` });
  cv.style.width = W * scale + 'px'; cv.style.height = H * scale + 'px';
  const ctx = cv.getContext('2d');
  const wax = [['P', 'p'], ['P', 'p'], ['R', 'r'], ['P', 'p']];
  wax.forEach(([w, s], i) => S.draw(ctx, S.candle(i < lit && !skipped(WALK_IDS[i]), w, s, (frameNo + i) % 2), 3 + i * 8, 1));
  // evergreen garland with rose berries
  const g = ['..lLLlLLlLLLlLLlLLLlLLlLLLlLLlLLLlL..', '.lLLLLlLLLLLlLLLLLlLLLlLLLLLlLLLLLLl.', 'llLRLLLlLLRLLlLLLLRLlLLLLRLLlLLLRLLLl', '.lllLllllLlllllLllllLlllllLllllLllll.', '...lll..lll...lll...lll..lll..lll....'];
  S.draw(ctx, g, 0, 13);
  return cv;
}
function wreathRedraw(cv, lit, f) {
  const ctx = cv.getContext('2d');
  const wax = [['P', 'p'], ['P', 'p'], ['R', 'r'], ['P', 'p']];
  ctx.clearRect(0, 0, cv.width, 13);
  wax.forEach(([w, s], i) => S.draw(ctx, S.candle(i < lit && !skipped(WALK_IDS[i]), w, s, (f + i) % 2), 3 + i * 8, 1));
}

function topbar() {
  const wr = h('button', { type: 'button', class: 'wreath-btn', id: 'wreath-btn', 'aria-label': 'My stops: look at a stop again', onclick: openStops }, wreathCanvas(state.lit, 2));
  return h('div', { class: 'topbar' },
    h('div', { class: 'brand' }, C.TITLE),
    wr,
    btn('\u2261', 'ghost small menu-btn', openMenu, { 'aria-label': 'Menu' }));
}

// ---------------------------------------------------------------- sky
const sky = document.getElementById('sky');
let skyStars = [];
function drawSky() {
  const W = Math.max(96, Math.min(360, Math.round(innerWidth / 4))), Hh = Math.max(60, Math.round(W * innerHeight / Math.max(1, innerWidth)));
  if (sky.width !== W || sky.height !== Hh) {
    sky.width = W; sky.height = Hh;
    skyStars = Array.from({ length: Math.round(W * Hh / 90) }, (_, i) => { const a = Math.sin(i * 12.9898) * 43758.5453, b = Math.sin(i * 78.233) * 12345.678; return { x: Math.floor((a - Math.floor(a)) * W), y: Math.floor((b - Math.floor(b)) * Hh), t: i % 5 }; });
  }
  const ctx = sky.getContext('2d');
  const bands = ['#100b28', '#130e30', '#171238', '#1b1640', '#1f1946', '#241c4c'];
  for (let y = 0; y < Hh; y++) {
    const b = Math.min(bands.length - 1, Math.floor(y / Hh * bands.length));
    ctx.fillStyle = bands[b]; ctx.fillRect(0, y, W, 1);
    // dither into the next band
    if (b < bands.length - 1 && (y / Hh * bands.length) % 1 > 0.6) {
      ctx.fillStyle = bands[b + 1];
      for (let x = (y % 2); x < W; x += 2) ctx.fillRect(x, y, 1, 1);
    }
  }
  for (const s of skyStars) {
    const on = (s.t + frame) % 7 !== 0;
    ctx.fillStyle = on ? (s.t === 0 ? '#ffd84a' : '#c8bfe6') : '#3a3270';
    ctx.fillRect(s.x, s.y, 1, 1);
  }
}

// ---------------------------------------------------------------- screens
const app = document.getElementById('app');
const put = (...k) => app.append(...k.filter(x => x != null && x !== false));

function clearTimers() { timers.forEach(clearInterval); timers = []; live = null; }

function render() {
  clearTimers();
  document.body.classList.toggle('quiet', state.phase === 'adore');
  app.replaceChildren(); app.classList.remove('walking');
  if (state.revisit && unlocked(state.revisit.id) && state.phase !== 'adore' && state.phase !== 'title') renderRevisit();
  else { state.revisit = null; ({ title: renderTitle, walk: renderWalk, stop: renderStop, adore: renderAdore, done: renderDone }[state.phase] || renderTitle)(); }
  wakeLock(['walk', 'stop', 'adore'].includes(state.phase));
  window.scrollTo(0, 0);
}

function renderTitle() {
  const W = 120, Hh = 78;
  const cv = h('canvas', { class: 'px title-scene', width: W, height: Hh, role: 'img', 'aria-label': 'The three Magi following a bright star over the city at night' });
  cv.style.maxWidth = '420px';
  const ctx = cv.getContext('2d');
  const paint = () => {
    ctx.clearRect(0, 0, W, Hh);
    // a few close stars
    [[8, 9], [22, 20], [97, 12], [110, 28], [15, 36], [80, 6], [104, 44], [34, 6]].forEach(([x, y], i) => {
      ctx.fillStyle = (i + frame) % 4 ? '#c8bfe6' : '#4a4290'; ctx.fillRect(x, y, 1, 1);
    });
    S.draw(ctx, frame % 2 ? S.STAR_DIM : S.STAR, 54, 4);
    // glow rays
    if (frame % 2 === 0) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(60, 1, 1, 1); ctx.fillRect(48, 10, 1, 1); ctx.fillRect(72, 10, 1, 1); }
    // skyline: rooftops and church spires in deep indigo
    ctx.fillStyle = '#0f0a26';
    const sky = [[0, 58], [10, 54], [18, 56], [26, 50], [32, 52], [40, 47], [44, 53], [56, 55], [66, 51], [74, 54], [84, 49], [92, 52], [102, 46], [108, 53], [120, 56]];
    for (let i = 0; i < sky.length - 1; i++) ctx.fillRect(sky[i][0], sky[i][1], sky[i + 1][0] - sky[i][0], Hh - sky[i][1]);
    // spires with gold crosses
    for (const [x, y] of [[29, 40], [87, 39], [104, 37]]) {
      ctx.fillStyle = '#0f0a26'; ctx.fillRect(x - 1, y, 3, 12); ctx.fillRect(x, y - 3, 1, 3);
      ctx.fillStyle = '#c99700'; ctx.fillRect(x, y - 6, 1, 4); ctx.fillRect(x - 1, y - 5, 3, 1);
    }
    // lit windows
    ctx.fillStyle = '#ffb347';
    [[12, 60], [20, 62], [36, 57], [48, 60], [69, 58], [78, 61], [95, 57], [112, 60]].forEach(([x, y], i) => { if ((i + (frame >> 2)) % 5) ctx.fillRect(x, y, 2, 2); });
    // ground
    ctx.fillStyle = '#2a1f4a'; ctx.fillRect(0, 70, W, 8);
    ctx.fillStyle = '#3a2d63'; for (let x = (frame % 2); x < W; x += 3) ctx.fillRect(x, 70, 1, 1);
    // the Magi walking toward the star
    S.MAGI.forEach((m, i) => S.draw(ctx, m[(frame + i) % 2], 30 + i * 16, 56 + ((frame + i) % 2 ? 0 : -1)));
  };
  paint();
  const started = state.lit > 0 || state.phase !== 'title';
  put(h('div', { class: 'title-wrap' },
    cv,
    h('h1', {}, C.TITLE),
    h('p', { class: 'tag' }, C.TAGLINE),
    h('div', { class: 'panel purple' },
      h('div', { class: 'date' }, 'Thu 17 Dec 2026'),
      h('div', { class: 'gather' }, 'Gather ', h('b', {}, '7.30pm'), ' at CANA, 55 Waterloo St \u00b7 set off ', h('b', {}, '7.40pm'))),
    h('div', { class: 'panel word' },
      h('div', { class: 'label' }, C.STEPS[0].name),
      verseEl(C.STEPS[0].verse)),
    h('p', { class: 'setout' }, C.SET_OUT),
    btn(started ? 'Continue the walk' : 'Begin the walk', 'gold block', started ? () => { state.phase = state.phase === 'title' ? 'walk' : state.phase; save(); render(); } : askLocation),
    btn('Joining partway?', 'ghost block', openJoinPicker, { id: 'join-btn' }),
    DEMO ? h('div', { class: 'demo' }, 'Demo mode \u00b7 simulated location') : null,
  ));
  timers.push(setInterval(() => { frame++; paint(); }, 450));
}

function verseEl(ref) {
  const v = C.VERSES[ref];
  return h('blockquote', { class: 'verse' }, v.text, h('cite', {}, v.ref));
}

function renderWalk() {
  const t = state.target, i = t - 1, st = stopAt(t), str = stretchFor(t);
  const home = t === 4;
  const step = home ? C.STEPS[3] : t === 3 ? C.STEPS[2] : C.STEPS[1];

  // map: static base + live layer
  const base = h('canvas', { class: 'px', width: MAP_W, height: MAP_H, role: 'img', 'aria-label': `Map of the loop. ${STRETCH_NAMES[i]} is highlighted.` });
  const layer = h('canvas', { class: 'px layer', width: MAP_W, height: MAP_H, 'aria-hidden': 'true' });
  drawBase(base.getContext('2d', { willReadFrequently: true }), i, Array.from({ length: i }, (_, k) => k));
  const tags = STOPS.map((s, k) => {
    const p = project(s.lat, s.lon);
    const el = h('div', { class: 'map-tag' + (k === t % 4 ? ' next' : '') }, TAGS[k]);
    el.style.left = (p.x / MAP_W * 100) + '%';
    if (TAG_POS[k] === 'above') { el.style.top = ((p.y - 12) / MAP_H * 100) + '%'; el.style.transform = 'translate(-50%,-100%)'; }
    else el.style.top = ((p.y + 4) / MAP_H * 100) + '%';
    return el;
  });
  // reached stops can be tapped on the map to look at them again (nothing is unlocked or changed)
  const hits = STOPS.map((s, k) => {
    if (k === 0 || (state.lit < k && !skipped(s.id))) return null;
    const p = project(s.lat, s.lon);
    const el = h('button', { type: 'button', class: 'map-hit', 'data-stop': s.id, 'aria-label': `Look at ${s.short} again`, onclick: () => startRevisit(s.id) });
    el.style.left = (p.x / MAP_W * 100) + '%'; el.style.top = ((p.y - 4) / MAP_H * 100) + '%';
    return el;
  });
  const mapWrap = h('div', { class: 'map-wrap fit', id: 'map-wrap' }, base, layer, ...tags, ...hits, h('div', { class: 'osm' }, '\u00a9 OpenStreetMap contributors'));
  mapWrap.hidden = !mapOpen();
  const mapToggle = btn(mapOpen() ? 'Hide map' : 'Show map', 'ghost small block', () => {
    const open = mapWrap.hidden; mapWrap.hidden = !open; mapToggle.textContent = open ? 'Hide map' : 'Show map';
    try { localStorage.setItem(MAP_KEY, open ? '1' : '0'); } catch {}
    if (open) updateLive();
  }, { id: 'map-toggle', 'aria-controls': 'map-wrap' });

  // the three Magi walking: a dedicated animated strip (static with reduced motion, paused when hidden)
  const aw = Math.max(150, Math.min(app.clientWidth || 360, 560) - 24 - 8);
  const AW = Math.floor(aw / 3);
  const anim = h('canvas', { class: 'px transit-canvas', id: 'transit-anim', width: AW, height: TH, role: 'img', 'aria-label': 'The three Magi walking at night under the gold star' });
  anim.style.width = AW * 3 + 'px'; anim.style.height = TH * 3 + 'px';
  const actx = anim.getContext('2d');
  let tick = 0;
  drawTransit(actx, AW, 0);
  if (!REDUCED) timers.push(setInterval(() => { if (document.hidden) return; tick++; drawTransit(actx, AW, tick); }, 140));

  const icon = S.spriteCanvas(home ? S.CANA : t === 3 ? S.CATHEDRAL : S.CHURCH, 3);
  const meta = h('div', { class: 'meta' });
  const strip = h('div', { class: 'panel next-strip', id: 'next-strip' }, icon,
    h('div', { class: 'info' },
      h('div', { class: 'label' }, home ? 'Home to' : `Next \u00b7 stop ${t}`),
      h('div', { class: 'name' }, st.name),
      meta,
      h('div', { class: 'via' }, 'Via ' + str.via)));
  const gpsLine = h('div', { class: 'gps-line' });

  const word = h('div', { class: 'panel word' }, h('div', { class: 'label' }, step.name),
    step.verse ? verseEl(step.verse) : h('p', { class: 'word-line' }, step.word),
    home ? h('p', { class: 'word-line', style: 'margin-top:10px' }, C.HOME_INVITE) : null);

  // Everything the walker needs sits above the fold: headline, verse, the walking Magi,
  // distance/ETA and the We're here button. The map is one tap away ("Show map").
  put(topbar(),
    h('h2', { class: 'onward', id: 'onward' }, 'Onward to ' + st.short),
    h('div', { class: 'transit-verse', id: 'transit-verse' },
      h('blockquote', { class: 'tv-text' }, C.TRANSIT_VERSES[i].text, h('cite', {}, C.TRANSIT_VERSES[i].ref))),
    h('div', { class: 'transit-anim' }, anim),
    strip, mapToggle, mapWrap,
    state.lit > 0 ? h('p', { class: 'map-hint' }, 'Tap a church you have reached, here or under \u201cMy stops\u201d, to look at it again.') : null,
    word,
    h('div', { class: 'stage' }, `${t === 4 ? 'Home by another way' : `${t - 1} of 3 stops reached`} \u00b7 ${STRETCH_NAMES[i]}`),
    gpsLine,
    DEMO ? h('div', { class: 'demo' }, 'Demo mode \u00b7 simulated location') : null,
    h('div', { class: 'here-wrap' }, h('div', { class: 'here-inner' }, btn('We\u2019re here', 'gold block', () => confirmHere(st), { id: 'here-btn' }))));
  app.classList.add('walking');

  live = { layer, meta, gpsLine, t };
  updateLive();
  timers.push(setInterval(() => { frame++; updateLive(); }, 320));
}

function magiPoint() {
  const t = state.target;
  if (state.phase === 'walk') {
    const str = stretchFor(t);
    if (fix) {
      const sn = snapToPath(fix, str.path);
      if (sn && sn.off < 80) return sn;
    }
    return stopAt(t - 1);
  }
  return stopAt(t);
}

function updateLive() {
  if (!live) return;
  const ctx = live.layer.getContext('2d');
  ctx.clearRect(0, 0, MAP_W, MAP_H);
  const m = magiPoint(), mp = project(m.lat, m.lon);
  if (fix) { const p = project(fix.lat, fix.lon); drawHere(ctx, p.x, p.y, frame); }
  drawMagi(ctx, mp.x, mp.y, frame);
  const st = stopAt(live.t), str = stretchFor(live.t);
  const d = fix ? Math.round(distanceM(fix, st) / 5) * 5 : null;
  live.meta.textContent = (d != null ? `${d} m away \u00b7 ` : '') + `planned ${str.arrive}`;
  const dot = h('span', { class: 'gps-dot ' + (gpsStatus === 'on' ? 'on' : gpsStatus === 'wait' ? 'wait' : '') });
  const msg = {
    on: DEMO ? 'Simulated location. It opens each stop within ' + ARRIVE_RADIUS_M + ' m.' : 'Location on. It stays on this phone and opens each stop when you arrive.',
    wait: 'Finding your location\u2026',
    off: 'Location off. Tap \u201cWe\u2019re here\u201d when you arrive.',
    denied: 'Location not allowed. Tap \u201cWe\u2019re here\u201d when you arrive.',
    unavailable: 'No location signal. Tap \u201cWe\u2019re here\u201d when you arrive.',
  }[gpsStatus];
  live.gpsLine.replaceChildren(dot, h('span', {}, msg));
}

// One stop's card: verses and questions, one per screen. Used for the walk and for revisiting.
function stopView(id, q, { revisit }) {
  const st = stopById(id), g = C.GROUPS[id], n = g.questions.length;
  q = Math.min(q, n - 1);
  const Q = g.questions[q], atChapel = id === 'CGS';
  const icon = S.spriteCanvas(atChapel ? S.CATHEDRAL : S.CHURCH, 4);
  const colon = Q.text.indexOf(': ');
  const qEl = h('p', { class: 'question', id: 'question' },
    h('span', { class: 'qlabel' }, Q.text.slice(0, colon)),
    Q.text.slice(colon + 2));
  const last = q === n - 1;
  const go = k => { if (revisit) state.revisit.q = k; else state.q = k; save(); render(); };
  const next = last
    ? (revisit ? btn('Back to the walk', 'gold', exitRevisit, { id: 'revisit-done' }) : btn('Walk on \u25b8', 'gold', walkOn, { id: 'walkon-btn' }))
    : btn('Next \u25b8', 'gold', () => go(q + 1), { id: 'next-btn' });
  const back = btn('\u25c2 Back', 'ghost', () => go(q - 1), { disabled: q === 0, id: 'back-btn' });
  return [
    h('div', { class: 'panel purple' },
      h('div', { class: 'stop-head' }, icon,
        h('div', {}, h('div', { class: 'where' }, `Stop ${STOP_NO[id]} \u00b7 ${st.name}`),
          h('h2', { class: 'qhead' }, g.title))),
      atChapel ? null : h('p', { class: 'intro' }, g.intro)),
    atChapel ? h('div', { class: 'panel word' }, h('div', { class: 'label' }, C.STEPS[2].name), verseEl(C.STEPS[2].verse)) : null,
    h('div', { class: 'panel' },
      h('div', { class: 'qcount' }, h('span', {}, `Question ${q + 1} of ${n}`)),
      qEl),
    Q.verse ? h('div', { class: 'panel word' }, verseEl(Q.verse)) : null,
    h('div', { class: 'pager' }, back, next),
  ];
}

function renderStop() {
  const id = stopAt(state.target).id;
  if (id === 'CGS') { renderDoor(); return; }
  put(topbar(), ...stopView(id, state.q, { revisit: false }), journal(id));
}

// The Cathedral arrival page: a calm preparation only. The questions, verses and notes are inside the chapel.
function renderDoor() {
  const st = stopById('CGS');
  put(topbar(),
    h('div', { class: 'panel purple door', id: 'door' },
      h('div', { class: 'stop-head' }, S.spriteCanvas(S.CATHEDRAL, 4),
        h('div', { class: 'where' }, `Stop 3 \u00b7 ${st.name}`)),
      h('h2', { class: 'door-head', id: 'door-head' }, C.DOOR.heading),
      h('ol', { class: 'door-steps', id: 'door-steps' }, C.DOOR.steps.map(t => h('li', {}, t))),
      btn('Go into the chapel', 'gold block', goAdore, { id: 'chapel-btn' })));
}

// ---- revisiting an earlier stop (does not unlock anything or move the walk) ----
let revisitArrived = false;
const DRAFT_KEY = 'fts-drafts-v1';
let drafts = (() => { try { return JSON.parse(localStorage.getItem(DRAFT_KEY)) || {}; } catch { return {}; } })();
const saveDrafts = () => { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(drafts)); } catch {} };

function startRevisit(id) {
  if (!unlocked(id)) return;
  closeModal();
  revisitArrived = false;
  state.revisit = { id, q: 0 }; save(); render();
}
function addAfterthought(id) {
  const text = (drafts[id] || '').trim();
  if (!text) return false;
  notes[id] = appendAfterthought(notes[id], text); saveNotes();
  delete drafts[id]; saveDrafts();
  return true;
}
function exitRevisit() {
  const r = state.revisit; if (r) addAfterthought(r.id); // never lose a typed afterthought
  const arrived = revisitArrived; revisitArrived = false;
  state.revisit = null; save(); render();
  if (arrived && state.phase === 'walk') arrive();
}
function renderRevisit() {
  const id = state.revisit.id, st = stopById(id);
  const existing = (notes[id] || '').trim() ? notes[id] : '';
  const ta = h('textarea', { id: 'afterthought-' + id, 'aria-label': 'Add an afterthought to my notes for this stop', placeholder: 'An afterthought\u2026' });
  ta.value = drafts[id] || '';
  ta.addEventListener('input', () => { drafts[id] = ta.value; saveDrafts(); });
  const add = btn('Add to my notes', 'gold block', () => { if (addAfterthought(id)) render(); }, { id: 'add-after-btn' });
  put(topbar(),
    h('div', { class: 'panel gold revisit-banner', id: 'revisit-banner' },
      h('div', { class: 'label' }, 'Revisiting'),
      h('div', { class: 'revisit-name' }, st.name),
      h('p', { class: 'muted small-note' }, 'Your place in the walk has not changed.'),
      btn('Back to the walk', 'gold small', exitRevisit, { id: 'revisit-back-top' }),
      h('div', { id: 'revisit-prompt', class: 'revisit-prompt', role: 'status', 'aria-live': 'polite' })),
    ...stopView(id, state.revisit.q, { revisit: true }),
    h('div', { class: 'panel journal-revisit' },
      h('h3', {}, 'My notes'),
      existing ? h('div', { class: 'refl-note', id: 'notes-so-far' }, existing) : h('p', { class: 'muted' }, 'Nothing written for this stop yet.'),
      h('div', { class: 'refl-note-label', style: 'margin-top:12px' }, 'Add an afterthought'),
      ta, add,
      h('p', { class: 'hint' }, 'It is added below your notes. Nothing already written is changed. Saved only on this phone.')));
  updateRevisitPrompt();
}
function updateRevisitPrompt() {
  const el = document.getElementById('revisit-prompt'); if (!el) return;
  if (!revisitArrived) { el.replaceChildren(); return; }
  const next = stopAt(state.target);
  el.replaceChildren(h('p', { class: 'word-line' }, `It looks like you have reached ${next.short}. Finish here, then tap \u201cBack to the walk\u201d to open it.`),
    btn(`Go to ${next.short}`, 'rose small', exitRevisit, { id: 'revisit-go-next' }));
}

function noteBox(id) {
  const ta = h('textarea', { id: 'journal-' + id, 'aria-label': 'My private notes for this stop', placeholder: 'A word, a line, a prayer\u2026' });
  ta.value = notes[id] || '';
  ta.addEventListener('input', () => { notes[id] = ta.value; saveNotes(); });
  return ta;
}
function quietVerse(ref) {
  const v = C.VERSES[ref];
  return h('blockquote', { class: 'quiet-verse' }, v.text, h('cite', {}, v.ref));
}
function journal(id) {
  const ta = noteBox(id);
  const d = h('details', { class: 'panel journal' }, h('summary', {}, 'My notes'), ta,
    h('p', { class: 'hint' }, 'Saved only on this phone. Clear them from the menu.'));
  if (notes[id]) d.open = true;
  return d;
}

function renderAdore() {
  const g = C.GROUPS.CGS;
  // pixel-art chapel scene: only the candles move. Static when reduced motion is on, paused when hidden.
  const scene = h('canvas', { class: 'px chapel-canvas', id: 'chapel', width: CW, height: CH, role: 'img', 'aria-label': 'A quiet chapel: the Blessed Sacrament in a monstrance on the altar, with candles either side' });
  const ctx = scene.getContext('2d');
  let f = 0;
  drawChapel(ctx, 0, REDUCED);
  if (!REDUCED) timers.push(setInterval(() => { if (document.hidden) return; f++; drawChapel(ctx, f, false); }, 520));

  const qs = h('div', { class: 'quiet-q', id: 'quiet-qs' },
    h('h3', { class: 'quiet-head' }, g.title),
    h('div', { class: 'quiet-step' }, h('div', { class: 'label' }, C.STEPS[2].name), quietVerse(C.STEPS[2].verse)),
    h('ol', {}, g.questions.map(Q => {
      const c = Q.text.indexOf(': ');
      return h('li', {}, h('span', { class: 'qlabel' }, Q.text.slice(0, c) + ': '), Q.text.slice(c + 2), Q.verse ? quietVerse(Q.verse) : null);
    })),
    h('div', { class: 'quiet-notes' }, h('label', { class: 'refl-note-label', for: 'journal-CGS' }, 'My notes'), noteBox('CGS'),
      h('p', { class: 'hint' }, 'Saved only on this phone.')));
  qs.hidden = !showQuietQs;
  const screen = h('div', { class: 'quiet-screen' + (showQuietQs ? ' open' : ''), id: 'quiet' });
  const toggle = h('button', { type: 'button', class: 'tapzone', id: 'quiet-toggle', onclick: () => {
    showQuietQs = !showQuietQs; qs.hidden = !showQuietQs; screen.classList.toggle('open', showQuietQs);
    toggle.textContent = showQuietQs ? 'Hide the questions' : 'Tap to see the questions';
  } }, showQuietQs ? 'Hide the questions' : 'Tap to see the questions');
  const panel = h('div', { class: 'quiet-panel', id: 'quiet-panel' },
    h('h2', {}, 'Silent Adoration'),
    h('p', { class: 'qnote' }, g.title),
    toggle, qs,
    btn('Leave the chapel', 'leave small', () => confirmBox('Leave the chapel?', 'Walk home by another way when your group is ready.', 'Walk home', () => { state.target = 4; state.phase = 'walk'; save(); render(); }, true), { id: 'leave-btn' }));
  screen.append(h('div', { class: 'chapel-scene' }, scene), panel);
  put(screen);
}

function renderDone() {
  const wr = wreathCanvas(4, 5);
  wr.classList.add('big-wreath');
  const fl = () => { frame++; wreathRedraw(wr, 4, frame); };
  timers.push(setInterval(fl, 500));
  put(topbar(),
    h('div', { class: 'panel purple center', id: 'closing' },
      h('div', { class: 'label' }, C.STEPS[3].name),
      h('h2', {}, 'Back at CANA'),
      wr,
      h('p', { class: 'word-line', id: 'closing-text' }, C.CLOSING)),
    h('div', { class: 'panel word' }, verseEl('Mt 2:12')),
    reflectionsPanel(),
    btn('Restart walk', 'ghost block', confirmRestart, { id: 'restart-btn' }));
}

// "My reflections": everything the participant wrote, in walk order. Read from this phone only.
function reflectionsPanel() {
  const items = gatherReflections(notes);
  if (!items.length) return null; // nothing written: show nothing extra
  const status = h('span', { class: 'copy-status', role: 'status', 'aria-live': 'polite' });
  const copyBtn = btn('Copy my reflections', 'gold block', async () => {
    const ok = await copyText(plainReflections(notes));
    status.textContent = ok ? 'Copied' : 'Could not copy. Press and hold the text to copy it.';
    clearTimeout(copyBtn._t); copyBtn._t = setTimeout(() => { status.textContent = ''; }, 2500);
  }, { id: 'copy-btn' });
  return h('div', { class: 'panel reflections', id: 'reflections' },
    h('h2', {}, 'My reflections'),
    items.map(e => h('section', { class: 'refl-stop', 'data-stop': e.id },
      h('h3', {}, e.name),
      h('div', { class: 'refl-title' }, e.group.title),
      h('ol', { class: 'refl-qs' }, e.group.questions.map(q => h('li', {}, q.text))),
      h('div', { class: 'refl-note-label' }, 'My notes'),
      h('div', { class: 'refl-note' }, e.note))),
    copyBtn, status);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through to the older method */ }
  try {
    const ta = h('textarea', { 'aria-hidden': 'true', readonly: true, style: 'position:fixed;top:0;left:0;opacity:0;font-size:16px' });
    ta.value = text; document.body.append(ta); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy'); ta.remove(); return !!ok;
  } catch { return false; }
}

// ---------------------------------------------------------------- actions
function askLocation() {
  modal(h('div', {},
    h('h2', {}, 'Open stops by location?'),
    h('p', {}, 'This guide can use your phone\u2019s location to open each stop when you arrive (within about ' + ARRIVE_RADIUS_M + ' m).'),
    h('p', { class: 'muted' }, 'Your location stays on this phone. It is never sent or saved anywhere. You can always tap \u201cWe\u2019re here\u201d instead.'),
    btn('Use my location', 'gold', () => { closeModal(); state.loc = 'yes'; begin(); startGeo(); }, { id: 'loc-yes' }),
    btn('No thanks, I\u2019ll tap', 'ghost', () => { closeModal(); state.loc = 'no'; begin(); }, { id: 'loc-no' })));
}

function begin() {
  Object.assign(state, { phase: 'walk', target: 1, q: 0, lit: 0, revisit: null, skipped: [] });
  save(); render();
}

function confirmHere(st) {
  confirmBox(`At ${st.short}?`, st.id === 'CANA' ? 'Finish the walk here.' : 'Open this stop now. Its questions stay hidden until you arrive.', 'Yes, we\u2019re here', () => arrive(true));
}

let arriving = false;
function arrive(manual = false) {
  if (state.phase !== 'walk' || arriving) return;
  const t = state.target, st = stopAt(t);
  state.lit = Math.max(state.lit, t);
  if (t === 4) state.phase = 'done';
  else { state.phase = 'stop'; state.q = 0; }
  save();
  try { navigator.vibrate && navigator.vibrate(70); } catch {}
  // the star travels to the church, then the stop opens
  const base = live && live.layer;
  if (REDUCED || !base) { render(); return; }
  arriving = true;
  const r = base.getBoundingClientRect(), p = project(st.lat, st.lon);
  const tx = r.left + p.x / MAP_W * r.width, ty = r.top + p.y / MAP_H * r.height;
  const star = S.spriteCanvas(S.STAR, 4, 'fly-star');
  star.style.left = (innerWidth / 2 - 26) + 'px'; star.style.top = '-60px';
  document.body.append(star);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    star.style.transform = `translate(${tx - innerWidth / 2}px, ${ty + 60 - 40}px)`;
  }));
  setTimeout(() => { star.style.opacity = '0'; }, 1300);
  setTimeout(() => { star.remove(); arriving = false; render(); }, 1700);
}

function walkOn() { state.target += 1; state.q = 0; state.phase = 'walk'; save(); render(); }
function goAdore() { state.phase = 'adore'; state.q = 0; showQuietQs = false; save(); render(); }

// ---- joining partway: go straight to the stop page of the next destination ----
// Destinations after the starting point, in route order: targets 1..3 are the church stops, 4 is back at CANA.
const JOIN_TARGETS = [1, 2, 3, 4];
const joinName = t => t === 4 ? 'Back to CANA' : stopAt(t).short;
function openJoinPicker() {
  const rows = JOIN_TARGETS.map(t => h('button', { type: 'button', class: 'btn ghost block stop-row join-row', id: 'join-' + t, onclick: () => confirmJoin(t) },
    h('span', { class: 'stop-row-name' }, joinName(t)),
    h('span', { class: 'stop-row-state' }, t === 4 ? 'Closing' : 'Stop ' + t)));
  modal(h('div', { id: 'join-picker' },
    h('h2', { id: 'join-head' }, 'Where are you heading next?'),
    ...rows,
    btn('Back', 'gold', closeModal, { id: 'join-back' })));
}
function confirmJoin(t) {
  const hasProgress = state.phase !== 'title' || state.lit > 0;
  const text = 'This opens that page now. Stops before it are marked as skipped; you can still look at them and add notes under \u201cMy stops\u201d. Your notes stay on this phone.'
    + (hasProgress ? ' Your current place in the walk will change.' : '');
  modal(h('div', { id: 'join-confirm' }, h('h2', {}, 'Go to ' + joinName(t) + '?'), h('p', {}, text),
    btn('Yes, go to ' + joinName(t), 'gold', () => { closeModal(); joinAt(t); }, { id: 'join-yes' }),
    btn('Back', 'ghost', openJoinPicker, { id: 'join-confirm-back' })));
}
function joinAt(t) {
  // stops already reached on this phone stay reached; the others before the destination are skipped
  const before = WALK_IDS.filter((id, k) => k + 1 < t);
  const kept = Array.isArray(state.skipped) ? state.skipped : [];
  const skippedNow = before.filter(id => state.lit < WALK_IDS.indexOf(id) + 1 || kept.includes(id));
  Object.assign(state, {
    phase: t === 4 ? 'done' : 'stop', target: t, q: 0, revisit: null,
    lit: Math.max(state.lit, t), skipped: skippedNow,
  });
  showQuietQs = false;
  save(); render();
}

function confirmRestart() {
  confirmBox('Restart the walk?', 'This takes you back to the start. Your notes stay unless you clear them.', 'Restart walk', () => {
    const loc = state.loc; state = fresh(); state.loc = loc; save(); render();
  }, true);
}

function openStops() {
  const rows = WALK_IDS.map(id => {
    const st = stopById(id), ok = unlocked(id);
    return h('button', { type: 'button', class: 'btn ghost block stop-row', id: 'stops-' + id, disabled: !ok, onclick: () => startRevisit(id) },
      h('span', { class: 'stop-row-name' }, `${STOP_NO[id]}. ${st.short}`),
      h('span', { class: 'stop-row-state' + (skipped(id) ? ' skipped' : '') }, skipped(id) ? 'Skipped \u00b7 look again' : ok ? 'Look again' : 'Locked until you arrive'));
  });
  modal(h('div', {},
    h('h2', {}, 'My stops'),
    h('p', { class: 'muted' }, 'Look at a stop you have reached, with its verses and questions, and add an afterthought. This does not change your place in the walk.'),
    ...rows,
    btn('Close', 'gold', closeModal, { id: 'stops-close' })));
}

function openMenu() {
  modal(h('div', {},
    h('h2', {}, 'Menu'),
    btn('My stops', 'ghost', () => { closeModal(); openStops(); }, { id: 'menu-stops' }),
    btn('Restart walk', 'ghost', () => { closeModal(); confirmRestart(); }, { id: 'menu-restart' }),
    btn('Clear my notes', 'ghost', () => { closeModal(); confirmBox('Clear my notes?', 'This deletes all your notes from this phone.', 'Clear my notes', () => { notes = {}; try { localStorage.removeItem(NOTES_KEY); } catch {} render(); }, true); }, { id: 'menu-clear' }),
    h('p', { class: 'muted' }, 'Location is used only on this phone to open each stop, and is never sent anywhere. Your place in the walk and your notes are kept only on this phone. There is no sound.'),
    btn('Close', 'gold', closeModal),
    h('div', { class: 'version' }, 'v' + VERSION)));
}

// ---------------------------------------------------------------- modal
const modalRoot = document.getElementById('modal-root');
function modal(content) {
  const box = h('div', { class: 'panel modal', role: 'dialog', 'aria-modal': 'true' }, content);
  const back = h('div', { class: 'modal-back', onclick: e => { if (e.target === back) closeModal(); } }, box);
  modalRoot.replaceChildren(back);
  const f = box.querySelector('button'); f && f.focus({ preventScroll: true });
}
function closeModal() { modalRoot.replaceChildren(); }
function confirmBox(title, text, yes, onYes, ghostYes = false) {
  modal(h('div', {}, h('h2', {}, title), h('p', {}, text),
    btn(yes, ghostYes ? 'rose' : 'gold', () => { closeModal(); onYes(); }, { id: 'confirm-yes' }),
    btn('Not now', 'ghost', closeModal, { id: 'confirm-no' })));
}

// ---------------------------------------------------------------- location
let watchId = null;
function onFix(p) {
  fix = { lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy };
  gpsStatus = 'on';
  if (state.phase === 'walk' && shouldArrive(fix, stopAt(state.target))) {
    if (state.revisit) { if (!revisitArrived) { revisitArrived = true; updateRevisitPrompt(); } }
    else arrive();
  } else updateLive();
}
function startGeo() {
  if (DEMO) { startDemo(); return; }
  if (!('geolocation' in navigator)) { gpsStatus = 'unavailable'; updateLive(); return; }
  if (watchId != null) return;
  gpsStatus = 'wait'; updateLive();
  watchId = navigator.geolocation.watchPosition(onFix, err => {
    if (err.code === 1) { gpsStatus = 'denied'; state.loc = 'denied'; save(); navigator.geolocation.clearWatch(watchId); watchId = null; }
    else if (!fix) gpsStatus = 'unavailable';
    updateLive();
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
}

// ?demo=1 walks a simulated position along the route (for testing only)
let demo = null;
function startDemo() {
  if (demo) return;
  gpsStatus = 'on';
  demo = { target: null, s: 0 };
  setInterval(() => {
    if (state.phase !== 'walk') return;
    if (demo.target !== state.target) { demo.target = state.target; demo.s = 0; }
    const path = stretchFor(state.target).path;
    demo.s = Math.min(pathLength(path), demo.s + DEMO_SPEED * 0.25);
    const pt = pointAlong(path, demo.s);
    onFix({ coords: { latitude: pt.lat, longitude: pt.lon, accuracy: 5 } });
  }, 250);
}

// ---------------------------------------------------------------- screen wake lock
let lock = null;
async function wakeLock(on) {
  try {
    if (on && !lock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } else if (!on && lock) { await lock.release(); lock = null; }
  } catch { lock = null; }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') wakeLock(['walk', 'stop', 'adore'].includes(state.phase));
});

// ---------------------------------------------------------------- offline (service worker)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return; // first install: nothing to swap
    reloading = true; location.reload();
  });
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// ---------------------------------------------------------------- start
drawSky();
addEventListener('resize', drawSky);
setInterval(() => { if (state.phase !== 'adore' && document.visibilityState === 'visible') { drawSky(); } }, 900);
render();
if (state.loc === 'yes') startGeo();
