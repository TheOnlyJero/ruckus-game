// RUCKUS service worker: makes the game installable and playable offline.
// The file list and version come from sw-manifest.js (made by `node tools/make_pwa.js`). Run that after adding or changing files, before you push.
importScripts('sw-manifest.js');
const CACHE = 'ruckus-' + self.PRECACHE.version;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(self.PRECACHE.files.map((f) => c.add(new Request(f, { cache: 'reload' }))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('ruckus-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// Same-origin GET only (the online relay and WebRTC are never touched). Cache first, then the network; anything new is kept for next time.
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (req.mode === 'navigate') { const home = await cache.match('index.html'); if (home) return home; }
      throw err;
    }
  }));
});
