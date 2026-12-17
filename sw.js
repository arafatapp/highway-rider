// Highway Rider service worker: keeps the game files on the phone so it opens fast.
// Code files always try the internet first so updates show up; big files come from the cache.
const V = 'hr-v6-3';
const CORE = ['./', 'index.html', 'config.js', 'models.js', 'world.js', 'showroom.js', 'game.js', 'three.min.js', 'GLTFLoader.js', 'arafat.glb', 'intro.jpg', 'intro-mask.png', 'manifest.webmanifest',
  'russo-one-400.woff2', 'barlow-500.woff2', 'barlow-700.woff2', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const fromNet = () => fetch(e.request).then(r => {
    if (r.ok) { const cp = r.clone(); caches.open(V).then(c => c.put(e.request, cp)); }
    return r;
  });
  const stable = /\.(woff2|png)$|three\.min\.js$|GLTFLoader\.js$/.test(u.pathname);
  if (stable) { e.respondWith(caches.match(e.request).then(r => r || fromNet())); return; }
  e.respondWith(fromNet().catch(() => caches.match(e.request).then(r => r || caches.match('index.html'))));
});
