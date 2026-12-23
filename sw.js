// Игра без интернета. Сначала берём свежее из сети, а если она молчит — то, что сохранено.
const CACHE = 'nutcase-v1';
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
const ours = url => url.startsWith(self.registration.scope) || FONTS.test(url);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

async function keep(cache, request, response) {
  if (!response.ok) return;
  const url = new URL(typeof request === 'string' ? request : request.url);
  // старые версии того же файла (?v=…) не копим
  if (url.search && !FONTS.test(url.href)) for (const old of await cache.keys()) { const o = new URL(old.url); if (o.pathname === url.pathname && o.search !== url.search) await cache.delete(old); }
  await cache.put(request, response);
}

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range') || !ours(r.url)) return;   // таблица и чужие адреса идут мимо
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(r) || await cache.match(r, { ignoreSearch: !FONTS.test(r.url) });
    const fresh = fetch(r).then(res => { e.waitUntil(keep(cache, r, res.clone()).catch(() => {})); return res; });
    if (!saved) return fresh;
    e.waitUntil(fresh.catch(() => {}));
    return Promise.race([fresh.then(res => res.ok ? res : saved, () => saved), new Promise(ok => setTimeout(() => ok(saved), 4000))]);
  })());
});

// страница присылает список того, что уже загрузила до установки
self.addEventListener('message', e => {
  if (!Array.isArray(e.data?.cache)) return;
  e.waitUntil(caches.open(CACHE).then(async cache => {
    for (const url of e.data.cache) {
      if (!ours(url) || await cache.match(url)) continue;
      try { await keep(cache, url, await fetch(url)); } catch (err) {}
    }
  }));
});
