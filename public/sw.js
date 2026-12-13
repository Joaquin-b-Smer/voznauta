const CACHE_NAME = 'voznauta-shell-v1';
const APP_SHELL = ['/', '/manifest.json', '/favicon.svg', '/joapps-logo.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME && k.startsWith('voznauta-shell-')).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const isTransformersCdn =
    url.origin === 'https://cdn.jsdelivr.net' &&
    url.pathname.includes('@huggingface/transformers');

  if (url.origin !== self.location.origin && !isTransformersCdn) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (isTransformersCdn && cached) return cached;
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
