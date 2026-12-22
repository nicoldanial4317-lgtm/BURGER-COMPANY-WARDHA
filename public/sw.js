const CACHE_NAME = 'tbc-wardha-v5';

const APP_SHELL = [
  '/',
  '/index.html',
  '/styles.css?v=5',
  '/app.js?v=5',
  '/manifest.json',
  '/images/icon-192.png',
  '/images/icon-512.png',
  '/images/cheese-volcano.png',
  '/images/veg-rockstar.png',
  '/images/tandoori-paneer.png',
  '/images/korean-king.png',
  '/images/crispy-chicken.png',
  '/images/cheese-crunchos.png',
  '/images/cheese-burst-pizza.png',
  '/images/peri-peri-fries.png',
  '/images/appetizers.png',
  '/images/fried-chicken-basket.png'
];

const FALLBACK_IMAGES = [
  '/images/hero-burger.svg',
  '/images/veg-burger.svg',
  '/images/volcano-burger.svg',
  '/images/nonveg-burger.svg',
  '/images/crunchos.svg',
  '/images/pizza.svg',
  '/images/fries.svg',
  '/images/appetizers.svg',
  '/images/fried-chicken.svg',
  '/images/pasta.svg',
  '/images/sandwich.svg',
  '/images/momos.svg',
  '/images/coolers.svg',
  '/images/injectors.svg',
  '/images/cold-coffee.svg',
  '/images/milkshakes.svg',
  '/images/desserts.svg',
  '/images/hot-coffee.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(
        [...APP_SHELL, ...FALLBACK_IMAGES].map((asset) => cache.add(asset).catch(() => undefined))
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Network-first for /api/menu (with cached fallback), never cache other API calls
  if (url.pathname.startsWith('/api/')) {
    if (url.pathname === '/api/menu') {
      event.respondWith(
        fetch(request)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return res;
          })
          .catch(() => caches.match(request).then((cached) =>
            cached || new Response(JSON.stringify({ error: 'Offline: unable to reach menu server.' }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' }
            })
          ))
      );
      return;
    }

    event.respondWith(
      fetch(request).catch(() =>
        new Response(JSON.stringify({ error: 'Offline: unable to reach kitchen server.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' }
        })
      )
    );
    return;
  }

  // Network-first for app shell so UI updates appear immediately on localhost
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.match(request))
  );
});
