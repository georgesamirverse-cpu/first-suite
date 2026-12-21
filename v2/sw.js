/* First Suite — service worker
   النسخة بتتغير مع كل نشر، والملفات نفسها بتتحمّل بعنوان فيه رقم النسخة،
   فمستحيل تفضل نسخة قديمة عالقة في الكاش. */
const VERSION = 'v8-163';
const CACHE = 'fs2-shell-' + VERSION;

const ASSETS = [
  './',
  './index.html',
  './app.js?v=v8-163',
  './app.css?v=v8-163',
  './pwa.js?v=v8-163',
  './update.js?v=v8-163',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-192.png',
  './icon-maskable-512.png',
  './apple-touch-icon-180.png',
  './almarai-ar-400.woff2',
  './almarai-ar-700.woff2',
  './almarai-ar-800.woff2',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(ASSETS.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.map((name) => (name.startsWith('fs2-shell-') && name !== CACHE ? caches.delete(name) : null)));
    await self.clients.claim();
  })());
});

function timeout(ms) {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch (error) {
    return;
  }
  // السيرفر (Apps Script) وأي حاجة بره الموقع: سيبها للشبكة زي ما هي
  if (url.origin !== self.location.origin) return;

  // صفحة التطبيق: الشبكة الأول (عشان أي تحديث يوصل)، والكاش لو مفيش نت
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const fresh = await Promise.race([fetch(request), timeout(4000)]);
        if (!fresh) throw new Error('timeout');
        if (fresh && fresh.ok) {
          cache.put('./index.html', fresh.clone()).catch(() => null);
        }
        return fresh;
      } catch (error) {
        const cached = (await cache.match('./index.html')) || (await cache.match('./'));
        if (cached) return cached;
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
    return;
  }

  // الملفات: الكاش الأول (عناوينها فيها رقم النسخة، فالقديم مش هيتقدم)
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request);
    if (hit) return hit;
    try {
      const response = await fetch(request);
      if (response && response.ok) cache.put(request, response.clone()).catch(() => null);
      return response;
    } catch (error) {
      const fallback = await cache.match(request, { ignoreSearch: true });
      if (fallback) return fallback;
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
