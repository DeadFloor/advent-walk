# Following the Star

A small, offline, phone-first web app for an Advent Magi prayer walk: a loop of four churches
in central Singapore, with reflection questions that open at each stop.

Live: https://deadfloor.github.io/advent-walk/

- Plain HTML, CSS and JavaScript. No framework, no CDN, no analytics, no network calls.
- Works offline after the first visit (service worker precaches every file; cache name from `version.js`).
- Location is used only on the device to open each stop within about 40 m. It is never sent or stored.
  A "We're here" button always works instead.
- Your place in the walk and any private notes are kept only in this browser's localStorage.
- The transit screen shows the three Magi in a walk cycle under the star on a scrolling night street; the map is behind "Show map".
- "My stops" (menu, the wreath, or the map) lets people look again at any stop they have reached and add afterthoughts. It never unlocks a stop or moves the walk.
- No timers anywhere.
- No sound anywhere. The silent Adoration page is a pixel-art chapel (no timer); its only motion is candle flicker, and it is static with reduced motion.
- `?demo=1` (optionally `&speed=25`, metres per second) simulates a walk along the route, for testing.

## Files

- `js/content.js` – the questions and Scripture, copied exactly from the walk document.
- `js/route-data.js` – stop coordinates and walking paths (generated; route and streets from OpenStreetMap).
- `js/sprites.js` – all pixel art, drawn by hand as character grids. No third-party game assets.
- `js/map.js`, `js/geo.js`, `js/app.js` – map drawing, geometry and the app.
- `tests/` – `node --test tests/*.test.mjs`

## Credits and licences

- Fonts: [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans) and
  [Atkinson Hyperlegible](https://www.brailleinstitute.org/freefont/), both under the SIL Open Font
  License 1.1 (see `fonts/OFL-*.txt`). Subset to Latin for size.
- Map data © OpenStreetMap contributors, available under the Open Database License (ODbL).
