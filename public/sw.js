const CACHE_NAME = 'lishmah-shell-v3';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/favicon-32.png',
  '/fonts/SecularOne-Hebrew.woff2',
  '/fonts/SecularOne-Latin.woff2',
  '/fonts/NotoSerifHebrew-Black.woff2',
  '/illustrations/paper.webp',
  '/illustrations/paper-horizon.webp',
  '/illustrations/characters/thanks.webp',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // NEVER intercept or cache non-GET requests (POST/PUT/DELETE/PATCH)
  if (request.method !== 'GET') {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // NEVER intercept or cache Supabase, Sefaria, or any third-party API calls
  const host = url.hostname.toLowerCase();
  if (
    host.includes('supabase.co') ||
    host.includes('sefaria.org') ||
    url.origin !== self.location.origin
  ) {
    return;
  }

  // Navigation requests: network-first with offline index.html shell fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put('/index.html', copy).catch(() => undefined);
            });
          }
          return response;
        })
        .catch(() =>
          caches
            .match('/index.html')
            .then((cached) => cached || caches.match('/'))
        )
    );
    return;
  }

  // Same-origin static assets: network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, copy).catch(() => undefined);
          });
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
