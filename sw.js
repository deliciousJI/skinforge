// 離線快取：網頁本身用「先連網、失敗才用快取」，才拿得到新版；
// 有雜湊檔名的程式和圖片用「先快取」，第一次開啟時就全部存起來
const CACHE = 'skinforge-v1';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const res = await fetch('./', { cache: 'no-store' });
    await cache.put('./', res.clone());
    const html = await res.text();
    const urls = [...html.matchAll(/(?:src|href)="(\.?\/?(?:assets|icons)\/[^"]+)"/g)].map(m => m[1]);
    await cache.addAll([...new Set([...urls, './manifest.webmanifest'])]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        (await caches.open(CACHE)).put('./', res.clone());
        return res;
      } catch {
        return (await caches.match('./')) ?? Response.error();
      }
    })());
    return;
  }
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  })());
});
