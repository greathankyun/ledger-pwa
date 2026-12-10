// 帳不漏 service worker: cache-first so the app opens offline or on filtered networks (e.g. hospital Wi-Fi
// that blocks the host). Updates are fetched in the background and only stored when the response is genuine.
const CACHE = 'zbl-v2';
const ASSETS = ['./', './index.html', './styles.css', './app.js', './vendor/jsQR.js', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const good = res => res && res.ok && !res.redirected && res.type === 'basic';
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const key = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(caches.open(CACHE).then(async c => {
    const cached = await c.match(key, { ignoreSearch: true });
    const net = fetch(req, { cache: 'no-cache' }).then(res => {
      if (good(res)) { c.put(key, res.clone()); return res; }
      return cached || res; // blocked / error page: never overwrite the real app
    }).catch(() => cached);
    if (cached) { e.waitUntil(net.catch(() => {})); return cached; }
    return net.then(r => r || new Response('離線中，請連上網路後再開一次', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
  }));
});
