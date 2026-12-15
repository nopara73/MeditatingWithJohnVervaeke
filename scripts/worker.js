// Keep each Pages project isolated. Only retire caches created for this scope.
const scope = self.registration.scope;
const prefix = 'mw-jv:' + scope;
const current = prefix + version;
const shell = files.filter(
  (p) => !p.endsWith('.mp3') && !p.startsWith('licenses/') && p !== 'assets/share.png',
);
const voices = files.filter((p) => p.endsWith('.mp3'));
const url = (path) => new URL(path, scope).href;
const fresh = (path) => new Request(url(path), { cache: 'reload' });

async function openPages() {
  return (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((c) =>
    c.url.startsWith(scope),
  );
}

self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current);
      // Never hold the lesson behind a download of the whole voice library.
      await cache.addAll(shell.map(fresh));
      // Client.url can still be the original landing URL after pushState.
      // Opening review in another tab must never reload a running player.
      const pages = await openPages();
      if (self.registration.active && pages.length > 1) return;
      if (!pages.some((c) => new URL(c.url).hash === '#session')) await self.skipWaiting();
    })(),
  ),
);

self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const previous = (await caches.keys()).filter(
        (name) =>
          name !== current &&
          name.startsWith(prefix) &&
          /^[a-f0-9]{16}$/.test(name.slice(prefix.length)),
      );
      await self.clients.claim();
      if (!previous.length) return;
      await Promise.all(previous.map((name) => caches.delete(name)));
      // A cached copy can be on screen even after taking control. Replace idle
      // landing pages only. Never await a navigation inside the activation event.
      const pages = await openPages();
      if (pages.length > 1) return;
      for (const page of pages) {
        const pageURL = new URL(page.url);
        if (
          [scope, url('index.html'), url('course.html'), url('daily.html')].includes(pageURL.origin + pageURL.pathname) &&
          ['', '#library', '#history', '#practice'].includes(pageURL.hash)
        ) {
          page.navigate(page.url).catch(() => {});
        }
      }
    })(),
  ),
);

let downloading;
async function cacheVoices() {
  const cache = await caches.open(current);
  const saved = new Set((await cache.keys()).map((r) => r.url));
  const missing = voices.filter((p) => !saved.has(url(p)));
  // A single unavailable clip must not stop other voices or future retries.
  for (let n = 0; n < missing.length; n += 4) {
    await Promise.allSettled(missing.slice(n, n + 4).map((p) => cache.add(fresh(p))));
  }
}
self.addEventListener('message', (event) => {
  if (event.data !== 'cache-audio') return;
  downloading ??= cacheVoices().finally(() => {
    downloading = null;
  });
  event.waitUntil(downloading);
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(scope) || req.headers.has('range')) return;
  const path = new URL(req.url).pathname.slice(new URL(scope).pathname.length) || 'index.html';
  if (!shell.includes(path) && !voices.includes(path)) return;
  // A shared start link should open the current lesson even when another
  // tab is keeping an older offline version alive. Fall back to its own
  // matching shell and recordings when the network is unavailable.
  if (path === 'start.html' && req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(current);
        try {
          const response = await fetch(req, { cache: 'no-cache' });
          if (response.ok) return response;
          return (await cache.match(url(path))) || response;
        } catch {
          return (await cache.match(url(path))) || Response.error();
        }
      })(),
    );
    return;
  }
  event.respondWith(
    caches.open(current).then(async (cache) => (await cache.match(url(path))) || fetch(req)),
  );
});
