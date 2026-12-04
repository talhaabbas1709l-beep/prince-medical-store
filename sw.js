const CACHE_NAME = 'prince-medical-store-v10';
const URDU_FONT_URL = 'https://cdn.jsdelivr.net/gh/tariq-abdullah/urdu-web-font-CDN/JameelNooriNastaleeq.woff';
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
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    // Best-effort font pre-cache: a CDN outage must never block app installation.
    try { await cache.add(URDU_FONT_URL); } catch (error) { console.warn('Urdu font will load when online:', error); }
  })());
  self.skipWaiting();
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.url === URDU_FONT_URL) {
    event.respondWith(caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(req);
      if (cached) return cached;
      const response = await fetch(req);
      if (response && response.ok) await cache.put(req, response.clone());
      return response;
    }).catch(() => caches.match(req)));
    return;
  }
  if (url.origin !== self.location.origin) return;
  const isAppFile = /\.(html|js|css|json)$/.test(url.pathname);
  if (isAppFile) {
    event.respondWith(fetch(req).then(response => {
      if (response && response.ok) caches.open(CACHE_NAME).then(cache => cache.put(req, response.clone()));
      return response;
    }).catch(() => caches.match(req).then(cached => cached || caches.match('./index.html'))));
  } else {
    event.respondWith(caches.match(req).then(cached => cached || fetch(req)));
  }
});
