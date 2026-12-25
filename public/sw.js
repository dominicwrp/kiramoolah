const CACHE = 'kira-1cdb68b90a', FILES = ["/","/app.js","/bricolage-grotesque-700.woff2","/figtree-400.woff2","/figtree-600.woff2","/figtree-700.woff2","/icon-180.png","/icon-192.png","/icon-512.png","/icon-mask.png","/manifest.webmanifest","/style.css"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('kira-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/__/')) return;
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(e.request.mode === 'navigate' ? '/' : e.request)) || fetch(e.request)));
});
