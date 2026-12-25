// Offline copy of the game. Online, every file is checked with the server first, so nobody is stuck on an old version.
const CACHE = 'pozytywka-60';
const FILES = [
 "./",
 "index.html",
 "style.css",
 "manifest.webmanifest",
 "icon-192.png",
 "icon-512.png",
 "fonts/bona-nova-latin-400-italic.woff2",
 "fonts/bona-nova-latin-700-normal.woff2",
 "fonts/bona-nova-latin-ext-400-italic.woff2",
 "fonts/bona-nova-latin-ext-700-normal.woff2",
 "fonts/brygada-1918-latin-400-normal.woff2",
 "fonts/brygada-1918-latin-700-normal.woff2",
 "fonts/brygada-1918-latin-ext-400-normal.woff2",
 "fonts/brygada-1918-latin-ext-700-normal.woff2",
 "src/audio.js",
 "src/star.js",
 "src/critters.js",
 "src/echo.js",
 "src/night.js",
 "src/season.js",
 "src/film.js",
 "src/sing.js",
 "src/strip.js", "src/parcel.js", "src/qr.js", "src/bauble.js","src/comet.js",
 "src/talk.js",
 "src/globe.js",
 "src/record.js",
 "src/daily.js",
 "src/card.js",
 "src/composer.js",
 "src/draught.js",
 "src/fx.js",
 "src/gfx.js",
 "src/guests.js",
 "src/i18n.js",
 "src/input.js",
 "src/main.js",
 "src/models.js",
 "src/planet.js",
 "src/sky.js",
 "src/sleigh.js",
 "src/songs.js",
 "src/supper.js",
 "src/ui.js",
 "src/util.js",
 "src/wycinanka.js",
 "vendor/three.module.min.js"
];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('pozytywka-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
