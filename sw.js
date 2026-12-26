/* Atelier de skins : tout est mis en cache à la première visite, puis servi sans réseau.
   VERSION change à chaque livraison : c'est elle qui déclenche la mise à jour. */
const VERSION = '1.4-f6d43e3355';
const CACHE = 'atelier-skins-' + VERSION;
const FILES = ["index.html", "fonts.css", "three.min.js", "pwa.js", "manifest.json", "icons/capybara-192.png", "icons/capybara-512.png", "icons/capybara-apple-180.png"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('atelier-skins-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'maj') self.skipWaiting() });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    if (e.request.mode === 'navigate') return (await c.match('index.html')) || fetch(e.request);
    return (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request);
  }));
});
