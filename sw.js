/* © 2026 Astridsen. Tous droits réservés. Logiciel confidentiel, toute copie, modification, diffusion ou rétro-ingénierie est interdite sans accord écrit d'Astridsen. */
/* JALON : fonctionnement hors ligne (sous-sols, parkings sans réseau).
   Réseau d'abord, copie locale en secours : les mises à jour arrivent dès qu'il y a du réseau.
   Tout est servi par l'application elle-même : aucune ressource extérieure.
   Derrière Cloudflare Access, une session expirée répond par une redirection vers la page de connexion :
   cette réponse n'est jamais mise en cache, et le navigateur la suit pour afficher l'écran de code. */
const VERSION = '3.0.0';
const CACHE = 'jalon-' + VERSION;
const POLICES = ['barlow-latin-400', 'barlow-latin-500', 'barlow-latin-600', 'barlow-latin-700', 'barlow-condensed-latin-600', 'barlow-condensed-latin-700']
  .map((f) => 'assets/fonts/' + f + '-normal.woff2');
const COEUR = ['./', 'index.html', 'assets/css/app.css?v=' + VERSION, 'assets/js/store.js?v=' + VERSION, 'assets/js/modeles.js?v=' + VERSION, 'assets/js/annot.js?v=' + VERSION,
  'assets/js/app.js?v=' + VERSION, 'assets/js/guide.js?v=' + VERSION, 'assets/icon.svg', 'assets/icon-192.png', 'manifest.webmanifest'].concat(POLICES);

/* Seule une vraie réponse de l'application entre dans le cache : pas de redirection, pas de page d'un autre site */
const gardable = (res) => res && res.ok && res.type === 'basic' && !res.redirected && new URL(res.url).origin === self.location.origin;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(COEUR.map((u) =>
    fetch(u, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => { if (gardable(res)) return c.put(u, res); }).catch(() => {})
  ))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => {
      if (gardable(res)) { const copie = res.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); }
      /* Redirection (connexion expirée) ou erreur : transmise telle quelle au navigateur, sans toucher au cache */
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((r) => r || (req.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
