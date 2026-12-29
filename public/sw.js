const CACHE_NAME = 'lishmah-shell-v4';
// The app page is always stored under '/'. Never '/index.html': Cloudflare
// redirects it to '/', and browsers refuse a redirected response for a page.
const APP_PAGE = '/';
const SHELL_ASSETS = [
  '/manifest.webmanifest',
  '/icons/favicon-32.png',
  '/fonts/SecularOne-Hebrew.woff2',
  '/fonts/SecularOne-Latin.woff2',
  '/fonts/NotoSerifHebrew-Black.woff2',
  '/illustrations/paper.webp',
  '/illustrations/paper-horizon.webp',
  '/illustrations/characters/hiker.webp',
  '/illustrations/mountain/poster.webp',
  '/illustrations/characters/thanks.webp',
];

// Stores the page together with the script and style files it loads. Their
// names change on every build, so they are read from the page itself. On a
// first visit they load before this worker runs, so it would not see them.
async function cacheAppPage(cache) {
  const response = await fetch(APP_PAGE, { cache: 'no-cache' });
  if (!response.ok || response.redirected) return;
  const html = await response.clone().text();
  const files = html.match(/\/assets\/[^"']+/g) || [];
  await cache.addAll([...new Set(files)]);
  await cache.put(APP_PAGE, response);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled([cacheAppPage(cache), cache.addAll(SHELL_ASSETS)])
      )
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

  // Navigation requests: network-first with the stored app page as offline fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(APP_PAGE, copy).catch(() => undefined);
            });
          }
          return response;
        })
        .catch(() => caches.match(APP_PAGE))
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
