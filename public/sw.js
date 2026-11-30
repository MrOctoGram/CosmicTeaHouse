// Service Worker: Das Spiel startet auch ohne Netz (z. B. als App vom Homebildschirm).
// Immer zuerst das Netz fragen, damit Tester sofort die neueste Version bekommen;
// nur wenn das nicht klappt, kommt die zuletzt gespeicherte Fassung aus dem Cache.
const CACHE = 'orbit-oolong-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const cacheable = url.origin === location.origin || url.hostname.endsWith('fonts.googleapis.com') || url.hostname.endsWith('fonts.gstatic.com');
  if (!cacheable) return;
  // Startseite und version.json am Browser-Zwischenspeicher vorbei holen (sonst bis zu 10 Minuten alt).
  const fresh = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html') || url.pathname.endsWith('version.json') || url.pathname.endsWith('sw.js');
  e.respondWith(
    (fresh ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req))
      .then((res) => {
        if (res.ok || res.type === 'opaque') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./') : undefined)).then((r) => r || Response.error())),
  );
});
