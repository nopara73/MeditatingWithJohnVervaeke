// One cache for this Pages project only.
const prefix = 'mw-jv:' + self.registration.scope;
const current = prefix + version;
const scope = self.registration.scope;
async function hasOldMenu() {
  for (const name of await caches.keys()) {
    if (
      name !== current &&
      name.startsWith(prefix) &&
      (await caches.match(new URL('app.js', scope).href, { cacheName: name }))
    )
      return true;
  }
  return false;
}
async function openPages() {
  const pages = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  return pages.filter((c) => c.url.startsWith(scope));
}
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current);
      // Load the app first, then fetch the spoken cues a few at a time.
      const assets = files
        .filter((p) => !p.startsWith('audio/') && p !== 'assets/share.png')
        .concat(files.filter((p) => p.startsWith('audio/')));
      for (let n = 0; n < assets.length; n += 6) {
        await cache.addAll(
          assets.slice(n, n + 6).map((p) => new Request(new URL(p, scope), { cache: 'reload' })),
        );
      }
      // The old cache-first menu cannot offer the new lessons until replaced.
      // Allow an old session to finish before taking control.
      if ((await hasOldMenu()) && !(await openPages()).some((c) => new URL(c.url).hash === '#session')) {
        await self.skipWaiting();
      }
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const upgrade = await hasOldMenu();
      const old = (await caches.keys()).filter((k) => k !== current && k.startsWith(prefix));
      await Promise.all(old.map((k) => caches.delete(k)));
      await self.clients.claim();
      if (upgrade) {
        const idle = (await openPages()).filter((c) => {
          const url = new URL(c.url);
          return (
            [scope, scope + 'index.html'].includes(url.origin + url.pathname) &&
            ['', '#practice', '#history', '#library'].includes(url.hash)
          );
        });
        // Do not hold up activation waiting on a navigation that needs this worker.
        for (const client of idle) client.navigate(scope).catch(() => {});
      }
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
