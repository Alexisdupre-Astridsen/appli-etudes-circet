/* JALON : fonctionnement hors ligne (sous-sols, parkings sans réseau).
   Réseau d'abord, copie locale en secours : les mises à jour arrivent dès qu'il y a du réseau. */
const CACHE = 'sonde-2.9.0';
const COEUR = ['./', 'index.html', 'assets/css/app.css?v=2.9.0', 'assets/js/store.js?v=2.9.0', 'assets/js/modeles.js?v=2.9.0', 'assets/js/annot.js?v=2.9.0', 'assets/js/app.js?v=2.9.0', 'assets/js/guide.js?v=2.9.0', 'assets/icon.svg', 'manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(COEUR)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const polices = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== self.location.origin && !polices) return;
  e.respondWith(
    fetch(req, url.origin === self.location.origin ? { cache: 'no-cache' } : undefined).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) { const copie = res.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
