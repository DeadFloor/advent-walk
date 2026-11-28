// Precache everything so the walk works with no signal (e.g. in the basement chapel).
importScripts('version.js');
const CACHE = 'following-the-star-' + self.APP_VERSION;
const ASSETS = [
  './', 'index.html', 'styles.css', 'version.js', 'manifest.webmanifest',
  'js/app.js', 'js/chapel.js', 'js/content.js', 'js/geo.js', 'js/map.js', 'js/reflections.js', 'js/route-data.js', 'js/sprites.js', 'js/transit.js',
  'fonts/PixelifySans.woff2', 'fonts/Atkinson-Regular.woff2', 'fonts/Atkinson-Bold.woff2', 'fonts/Atkinson-Italic.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      return (await cache.match('index.html')) || fetch(req);
    }
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(req); } catch { return Response.error(); }
  })());
});
