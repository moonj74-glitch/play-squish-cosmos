/* Squish Cosmos 3D world: offline support. Network first (so a new upload is used as soon as it is reachable); when the
   network is gone, the last copy of each file is used. Only this folder's own files are cached; nothing else is touched. */
const HERE = new URL('./', self.location).pathname; // two public copies can share one website (and its list of stored copies): the folder is part of the name
const CACHE = 'sqc-world-v20-7' + HERE;
const FILES = ['./', 'index.html', 'world.css', 'game/01-core.js', 'game/02-scenery.js', 'game/03-moon.js', 'game/04-zones.js', 'game/05-progress.js', 'game/06-learn.js', 'game/07-home.js', 'game/08-loop.js', 'game/09-players.js', 'game/10-tours.js', 'three.min.js', 'curriculum.js', 'legacy.js', 'from2d.js', 'benches.js', 'arena.js', 'speech.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
/* GREV r3 (Vibe C2): lessons.js (1.2 MB of lesson pictures and labs) is not downloaded at install; the page loads it the
   first time a lesson is read, and the fetch handler below keeps that copy for offline use. Every other file is loaded
   by the page on every visit anyway, so it stays in the install list (usually answered from the browser's own cache). */
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
/* older copies of THIS folder go; another folder's stay. A copy from before v20-2 has no folder in its name: only this folder's files leave it */
const tidy = async (k) => { const at = k.indexOf('/'); if (at >= 0) return k.slice(at) === HERE ? caches.delete(k) : null;
  const c = await caches.open(k); let left = 0; for (const r of await c.keys()) { if (new URL(r.url).pathname.startsWith(HERE)) await c.delete(r); else left++; } return left ? null : caches.delete(k); };
/* the lesson pictures are not in FILES: the copy an older version kept moves over, so lessons still open offline after an update */
const keepLessons = async (ks) => { try { const c = await caches.open(CACHE); if (await c.match('lessons.js')) return; for (const k of ks) { const r = await (await caches.open(k)).match('lessons.js'); if (r) { await c.put('lessons.js', r); return; } } } catch (x) {} };
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then(async (all) => { const ks = all.filter((k) => k.startsWith('sqc-world-') && k !== CACHE); await keepLessons(ks.filter((k) => !k.includes('/') || k.endsWith(HERE))); return ks; }).then((ks) => Promise.all(ks.map(tidy))).then(() => self.clients.claim())); });
/* GREV P-20: only a page load falls back to index.html (a missing script or picture is not answered with the page), and
   a network that has not answered in 2.5 seconds (GREV r3, Vibe C8; was 4) gives way to the saved copy (the network
   answer still refreshes it). When the device says it is offline, the saved copy is used at once. */
self.addEventListener('fetch', (e) => {
  const req = e.request, u = new URL(req.url); if (req.method !== 'GET' || u.origin !== location.origin) return;
  const saved = () => caches.match(req, { ignoreSearch: true }).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined));
  if (self.navigator && self.navigator.onLine === false) { e.respondWith(saved().then((r) => r || fetch(req))); return; }
  const net = fetch(req).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)); } return r; });
  e.respondWith(new Promise((resolve) => {
    let done = false; const give = (r) => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => { saved().then(give, () => {}); }, 2500);
    net.then((r) => { clearTimeout(timer); /* a busy or broken website (500 and up), or one that has lost a file for a moment (404): the saved copy, if there is one */ if (r.status >= 400) saved().then((c) => give(c || r), () => give(r)); else give(r); }, () => { clearTimeout(timer); saved().then((r) => { if (!done) { done = true; resolve(r || Response.error()); } }, () => { if (!done) { done = true; resolve(Response.error()); } }); });
  }));
});
