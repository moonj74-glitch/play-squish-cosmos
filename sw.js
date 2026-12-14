/* Squish Cosmos 3D world: offline support. Network first (so a new upload is used as soon as it is reachable); when the
   network is gone, the last copy of each file is used. Only this folder's own files are cached; nothing else is touched. */
const CACHE = 'sqc-world-v18-5';
const FILES = ['./', 'index.html', 'world.css', 'game/01-core.js', 'game/02-scenery.js', 'game/03-moon.js', 'game/04-zones.js', 'game/05-progress.js', 'game/06-learn.js', 'game/07-home.js', 'game/08-loop.js', 'game/09-players.js', 'three.min.js', 'curriculum.js', 'legacy.js', 'benches.js', 'arena.js', 'speech.js', 'lessons.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('sqc-world-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
/* GREV P-20: only a page load falls back to index.html (a missing script or picture is not answered with the page), and
   a network that has not answered in 4 seconds gives way to the saved copy (the network answer still refreshes it). */
self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url); if (req.method !== 'GET' || u.origin !== location.origin) return;
  const saved = () => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  const net = fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; });
  e.respondWith(new Promise((resolve) => {
    let done = false; const give = (r) => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => { saved().then(give, () => {}); }, 4000);
    net.then((r) => { clearTimeout(timer); give(r); }, () => { clearTimeout(timer); saved().then((r) => { if (!done) { done = true; resolve(r || Response.error()); } }, () => { if (!done) { done = true; resolve(Response.error()); } }); });
  }));
});
