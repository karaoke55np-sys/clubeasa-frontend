/* ================= SERVICE WORKER FOR MODULE 07 ================= */
// Cache name - increment version when you make changes
const CACHE_NAME = 'module07-v2.1';

// Files to cache on install (critical for offline first launch)
const STATIC_CACHE_URLS = [
    './',
    './index.html',
    './styles.css',
    './app.js',
    './topic1.js',
    './topic2.js',
    './topic3.js',
    './topic4.js',
    './topic5.js',
    './topic6.js',
    './topic7.js',
    './topic15a.js',
    './topic15b.js',
    './topic16.js',
    './topic17.js',
    './topic18a.js',
    './topic18c.js',
    './topic18d.js',
    './topic18e.js',
    './topic19a.js',
    './topic20.js',
    './manifest.json'
];

// ========== ALL DIAGRAM PATHS PRE-CACHED ==========
const DIAGRAM_CACHE_URLS = [
    // ===== TOPIC 3 DIAGRAMS (Tools) =====
    './diagrams/topic3/q65.png',
    './diagrams/topic3/q121.png',
    './diagrams/topic3/q143.png',
    './diagrams/topic3/q166.png',
    './diagrams/topic3/q190.png',
    
    // ===== TOPIC 5 DIAGRAMS (Engineering Drawings) =====
    './diagrams/topic5/q9.png',
    './diagrams/topic5/q40.png',
    './diagrams/topic5/q41.png',
    './diagrams/topic5/q42.png',
    './diagrams/topic5/q43.png',
    './diagrams/topic5/q44.png',
    './diagrams/topic5/q45.png',
    './diagrams/topic5/q46.png',
    './diagrams/topic5/q47.png',
    './diagrams/topic5/q48.png',
    './diagrams/topic5/q49.png',
    './diagrams/topic5/q50.png',
    './diagrams/topic5/q51.png',
    './diagrams/topic5/q52.png',
    './diagrams/topic5/q53.png',
    './diagrams/topic5/q54.png',
    './diagrams/topic5/q55.png',
    './diagrams/topic5/q56.png',
    './diagrams/topic5/q57.png',
    './diagrams/topic5/q67.png',
    './diagrams/topic5/q70.png',
    
    // ===== ADD OTHER TOPIC DIAGRAMS BELOW =====
    // For Topic 15A diagrams (if you have any), add them like this:
    // './diagrams/topic15a/q1.png',
    // './diagrams/topic15a/q2.png',
];

// Combine all URLs to cache
const ALL_CACHE_URLS = [...STATIC_CACHE_URLS, ...DIAGRAM_CACHE_URLS];

// Install event - cache static assets AND all diagrams
self.addEventListener('install', (event) => {
    console.log('[Service Worker] Installing...');
    console.log('[Service Worker] Total files to cache:', ALL_CACHE_URLS.length);
    
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('[Service Worker] Caching static assets and diagrams...');
                return cache.addAll(ALL_CACHE_URLS);
            })
            .then(() => {
                console.log('[Service Worker] Installation complete!');
                return self.skipWaiting();
            })
            .catch((error) => {
                console.error('[Service Worker] Installation failed:', error);
                // Try to cache at least the critical files if some diagrams fail
                return caches.open(CACHE_NAME).then((cache) => {
                    return cache.addAll(STATIC_CACHE_URLS);
                });
            })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('[Service Worker] Activating...');
    
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[Service Worker] Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            console.log('[Service Worker] Now ready to handle fetches!');
            return self.clients.claim();
        })
    );
});

// Helper function to determine if a request should be cached
function shouldCache(request) {
    const url = new URL(request.url);
    
    // Cache our own app files
    if (url.origin === self.location.origin) {
        // Cache HTML, CSS, JS, JSON, and diagram images
        if (url.pathname.endsWith('.html') ||
            url.pathname.endsWith('.css') ||
            url.pathname.endsWith('.js') ||
            url.pathname.endsWith('.json') ||
            url.pathname.endsWith('.png') ||
            url.pathname.endsWith('.jpg') ||
            url.pathname.endsWith('.jpeg') ||
            url.pathname.endsWith('.gif') ||
            url.pathname.endsWith('.svg') ||
            url.pathname.endsWith('.webp') ||
            url.pathname.includes('/diagrams/')) {
            return true;
        }
    }
    
    // Cache Google Fonts and Font Awesome for offline use
    if (url.hostname === 'fonts.googleapis.com' ||
        url.hostname === 'fonts.gstatic.com' ||
        url.hostname === 'cdnjs.cloudflare.com') {
        return true;
    }
    
    return false;
}

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);
    
    // Skip non-GET requests
    if (request.method !== 'GET') {
        event.respondWith(fetch(request));
        return;
    }
    
    // Special handling for missing diagram files
    if (url.pathname.includes('/diagrams/')) {
        event.respondWith(
            caches.match(request).then((cachedResponse) => {
                if (cachedResponse) {
                    return cachedResponse;
                }
                
                // Diagram not in cache - try to fetch it
                return fetch(request).then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        const responseToCache = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => {
                            cache.put(request, responseToCache);
                        });
                    }
                    return networkResponse;
                }).catch((error) => {
                    // Return a simple error message
                    return new Response('Diagram not available offline. Please go online to view.', {
                        status: 404,
                        headers: new Headers({ 'Content-Type': 'text/plain' })
                    });
                });
            })
        );
        return;
    }
    
    // Handle all other requests
    event.respondWith(
        caches.match(request).then((cachedResponse) => {
            if (cachedResponse) {
                return cachedResponse;
            }
            
            return fetch(request).then((networkResponse) => {
                if (shouldCache(request) && networkResponse && networkResponse.status === 200) {
                    const responseToCache = networkResponse.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseToCache);
                    });
                }
                return networkResponse;
            }).catch((error) => {
                // Return custom offline page for HTML requests
                if (request.headers.get('accept') && request.headers.get('accept').includes('text/html')) {
                    return caches.match('./offline.html');
                }
                
                return new Response('You are offline. Please check your connection.', {
                    status: 503,
                    statusText: 'Service Unavailable'
                });
            });
        })
    );
});