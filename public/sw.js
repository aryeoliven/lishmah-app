const CACHE_NAME = 'lishmah-shell-v6';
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

// For a moment after a release some files are not there yet, and the server answers with the app
// page instead. Such an answer is never stored as a file.
const isAppPage = (response) =>
  (response.headers.get('content-type') || '').includes('text/html');

async function cacheFile(cache, file) {
  const response = await fetch(file);
  if (!response.ok || isAppPage(response)) throw new Error(`Missing file: ${file}`);
  await cache.put(file, response);
}

// Stores the page together with the script and style files it loads. Their
// names change on every build, so they are read from the page itself. On a
// first visit they load before this worker runs, so it would not see them.
async function cacheAppPage(cache) {
  const response = await fetch(APP_PAGE, { cache: 'no-cache' });
  if (!response.ok || response.redirected) return;
  const html = await response.clone().text();
  const files = html.match(/\/assets\/[^"']+/g) || [];
  await Promise.all([...new Set(files)].map((file) => cacheFile(cache, file)));
  await cache.put(APP_PAGE, response);
  await cacheMountain(cache, files);
}

// The mountain, its code and its opening are named inside the app's script, not in the page.
async function cacheMountain(cache, files) {
  const scripts = await Promise.all(
    files
      .filter((file) => file.endsWith('.js'))
      .map((file) => cache.match(file).then((script) => (script ? script.text() : '')))
  );
  const names = scripts.join('').match(/assets\/[\w.-]+\.(?:js|webp|bin)/g) || [];
  const wanted = [...new Set(names)].map((name) => `/${name}`);
  await Promise.allSettled(wanted.map((file) => cacheFile(cache, file)));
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

  // Built files carry a hash of their content in the name, so a stored one is always right
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (stored) =>
          stored ||
          fetch(request).then((response) => {
            if (response.ok && response.type === 'basic' && !isAppPage(response)) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(request, copy).catch(() => undefined);
              });
            }
            return response;
          })
      )
    );
    return;
  }

  // Other same-origin files: network-first with cache fallback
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

// The daily study reminder, sent by supabase/functions/send-reminders. Its words come with it.
self.addEventListener('push', (event) => {
  let text = {};
  try {
    text = event.data ? event.data.json() : {};
  } catch {
    // Something has to be shown anyway: a silent push costs the app its permission
  }
  event.waitUntil(
    self.registration.showNotification(text.title || 'לשמה', {
      body: text.body,
      icon: '/icons/icon-192.png',
      lang: 'he',
      dir: 'rtl',
      // Yesterday's reminder, if it is still there, gives its place to this one
      tag: 'daily-reminder',
      data: { id: text.id || '' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const id = event.notification.data?.id ?? '';
  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windows) => {
        // An open app only comes to the front, because it may be in the middle of learning
        if (windows.length === 0) return self.clients.openWindow(`/?from=reminder&text=${encodeURIComponent(id)}`);
        windows[0].postMessage({ type: 'reminder-opened', text: id });
        return windows[0].focus();
      })
  );
});
