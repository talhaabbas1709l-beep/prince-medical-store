const CACHE_NAME = 'prince-medical-store-v6';
const APP_SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './app-v2.js',
  './medicine-data.js',
  './manifest.json',
  './logo-original.webp',
  './logo.webp',
  './icon-192.webp',
  './icon-512.webp'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const url = new URL(req.url);
  const isAppFile = /\\.(html|js|css|json)$/.test(url.pathname);
  if (isAppFile) {
    event.respondWith(fetch(req).then(response => {
      if (response && response.ok) caches.open(CACHE_NAME).then(cache => cache.put(req, response.clone()));
      return response;
    }).catch(() => caches.match(req).then(cached => cached || caches.match('./index.html'))));
  } else {
    event.respondWith(caches.match(req).then(cached => cached || fetch(req)));
  }
});
