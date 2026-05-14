const CACHE_NAME = 'aviation-legislation-v1';
const urlsToCache = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.json',
  './data/english/topic1.js',
  './data/english/topic2.js',
  './data/english/topic3.js',
  './data/english/topic4.js',
  './data/english/topic5a.js',
  './data/english/topic5b.js',
  './data/english/topic6.js',
  './data/english/topic7a.js',
  './data/english/topic7b.js',
  './data/nepali/topic1.js',
  './data/nepali/topic2.js',
  './data/nepali/topic3.js',
  './data/nepali/topic4.js',
  './data/nepali/topic5a.js',
  './data/nepali/topic5b.js',
  './data/nepali/topic6.js',
  './data/nepali/topic7a.js',
  './data/nepali/topic7b.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(urlsToCache).then(() => self.skipWaiting()))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => Promise.all(
      cacheNames.map(cacheName => { if (cacheName !== CACHE_NAME) return caches.delete(cacheName); })
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (event.request.url.startsWith('chrome-extension://')) return;
  
  event.respondWith(
    fetch(event.request).then(response => {
      if (!response || response.status !== 200 || response.type !== 'basic') return response;
      const responseToCache = response.clone();
      caches.open(CACHE_NAME).then(cache => cache.put(event.request, responseToCache));
      return response;
    }).catch(() => caches.match(event.request).then(response => response || caches.match('./index.html')))
  );
});