importScripts('/holistica-public-images.js');
const CACHE_NAME = 'holistica-cache-v41-retouches-20261127';
const APP_SHELL = [
  '/index.html',
  '/holistica-home-flow.js',
  '/holistica-home-flow.css',
  '/holistica-public-images.js',
  '/holistica-no-starch-data.js',
  '/holistica-nutrition-month-core.js',
  '/holistica-nutrition-month.js',
  '/holistica-nutrition-month.css',
  '/holistica-nutrition-core.js',
  '/holistica-portions-core.js',
  '/holistica-recipe-data.js',
  '/holistica-recipe-core.js',
  '/holistica-video-data.js',
  '/holistica-video-core.js',
  '/holistica-week-menu-core.js',
  '/holistica-week-menu.js',
  '/holistica-week-menu.css',
  '/holistica-catalogue-core.js',
  '/holistica-display.css',
  '/holistica-day.js',
  '/holistica-day.css',
  '/holistica-daylog.js',
  '/holistica-weekly-meal.js',
  '/holistica-retention-core.js',
  '/holistica-retention.js',
  '/holistica-retention.css',
  '/assets/fonts/league-spartan-latin.woff2',
  '/assets/fonts/league-spartan-latin-ext.woff2',
  '/assets/brand/lotus-white.png',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        APP_SHELL.map((url) =>
          fetch(url, { cache: 'no-store' }).then((res) => cache.put(url, res))
        )
      )
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((key) => key.startsWith('holistica-cache-') && key !== CACHE_NAME).map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// Network-first for navigation (so updates show up fast), cache-first for the rest
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  if(HolisticaPublicImages.eligible(request)){event.respondWith(HolisticaPublicImages.handle(request));return;}
  const u=new URL(request.url);
  if(request.headers.has('authorization')||u.pathname.startsWith('/.netlify/functions/')||u.pathname.startsWith('/api/')||[...u.searchParams.keys()].some(k=>/token|signature|authorization/i.test(k)))return;

  // Ne jamais intercepter les requêtes vers d'autres sites (Stripe, PayPal, etc.)
  // — sinon les redirections de paiement externes se cassent (page blanche).
  if (new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      // cache: 'no-store' force un vrai aller-retour réseau, en ignorant le cache HTTP
      // du navigateur — sans ça, Safari peut renvoyer une version périmée d'index.html
      // même en "network-first", ce qui bloquait les mises à jour chez certaines utilisatrices.
      fetch(request, { cache: 'no-store' })
        .then((res) => {
          if(!res.ok)return res;
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone));
          return res;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((res) => {
          if(!res.ok)return res;
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          return res;
        })
        .catch(() => cached);
    })
  );
});
