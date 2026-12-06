// Hamsafar offline cache (build 20261206202633).
const CACHE = 'hamsafar-20261206202633';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname === '/sw.js') return;
  const page = request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html');
  event.respondWith(page ? networkFirst(request) : cacheFirst(request));
});
async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}
// Pages: try the network (fresh content), but fall back to the saved copy after 6 seconds.
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const network = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });
  const timeout = new Promise((resolve) => setTimeout(resolve, 6000));
  try {
    const first = await Promise.race([network, timeout]);
    if (first) return first;
  } catch {}
  const cached = await cache.match(request, {ignoreSearch: true});
  return cached || network;
}
