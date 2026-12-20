importScripts('/holistica-public-images.js');
const CACHE_NAME = 'holistica-cache-v54-rappels-20261220';
const APP_SHELL = [
  '/index.html',
  '/holistica-home-flow.js',
  '/holistica-home-flow.css',
  '/holistica-home-order.js',
  '/holistica-home-settle.js',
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

// Page de l'app : version enregistrée tout de suite + mise à jour en arrière-plan ; autres pages : réseau d'abord ; le reste : cache d'abord
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  if(HolisticaPublicImages.eligible(request)){event.respondWith(HolisticaPublicImages.handle(request));return;}
  const u=new URL(request.url);
  if(request.headers.has('authorization')||u.pathname.startsWith('/.netlify/functions/')||u.pathname.startsWith('/api/')||[...u.searchParams.keys()].some(k=>/token|signature|authorization/i.test(k)))return;

  // Ne jamais intercepter les requêtes vers d'autres sites (Stripe, PayPal, etc.)
  // — sinon les redirections de paiement externes se cassent (page blanche).
  if (new URL(request.url).origin !== self.location.origin) return;

  if (request.mode === 'navigate' && u.pathname !== '/' && u.pathname !== '/index.html') {
    // Autres pages (politique, installation, Mes défis…) : réseau d'abord, sans toucher à l'app.
    event.respondWith(fetch(request, { cache: 'no-store' }).catch(() => caches.match(request)));
    return;
  }

  if (request.mode === 'navigate') {
    // 04/12/2026 : ouverture instantanée. Si une version de l'app est déjà enregistrée sur
    // l'appareil, on l'affiche tout de suite et on télécharge la nouvelle en arrière-plan
    // (cache: 'no-store' pour contourner le cache HTTP de Safari) : elle sert à l'ouverture
    // suivante. Sans version enregistrée (première visite), on attend le réseau comme avant.
    const fresh = fetch(request, { cache: 'no-store' }).then((res) => {
      if (res.ok) { const clone = res.clone(); caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', clone)); }
      return res;
    });
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) => cache.match('/index.html')).then((cached) => {
        if (cached) { event.waitUntil(fresh.catch(() => {})); return cached; }
        return fresh.catch(() => caches.match('/index.html'));
      })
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

// Rappel quotidien (20/12/2026) : affiche la notification envoyée par send-daily-reminders.
self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { body: event.data && event.data.text() }; }
  const title = data.title || 'Holistica';
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || 'Ton moment du jour t’attend.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: data.tag || 'holistica-rappel',
    data: { url: data.url || '/index.html' }
  }));
});

// Toucher la notification ouvre l'app (ou la remet au premier plan si elle est déjà ouverte).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/index.html';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) { if (new URL(c.url).origin === self.location.origin && 'focus' in c) return c.focus(); }
      return self.clients.openWindow(url);
    })
  );
});
