// One cache for this Pages project only. Existing players keep their current version until closed.
const prefix = 'mw-jv:' + self.registration.scope;
const current = prefix + version;
const scope = self.registration.scope;
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current);
      // Load the app first, then fetch the spoken cues a few at a time.
      const assets = files
        .filter((p) => !p.startsWith('audio/'))
        .concat(files.filter((p) => p.startsWith('audio/')));
      for (let n = 0; n < assets.length; n += 6) {
        await cache.addAll(
          assets.slice(n, n + 6).map((p) => new Request(new URL(p, scope), { cache: 'reload' })),
        );
      }
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter((k) => k !== current && k.startsWith(prefix));
      await Promise.all(old.map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope) || req.headers.has('range')) return;
  const path = new URL(req.url).pathname.slice(new URL(scope).pathname.length) || 'index.html';
  if (!files.includes(path)) return;
  event.respondWith(
    caches
      .open(current)
      .then(async (cache) => (await cache.match(new URL(path, scope).href)) || fetch(req)),
  );
});
