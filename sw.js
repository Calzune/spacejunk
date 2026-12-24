// Gör att spelet startar utan nät. Hämtar alltid nytt från nätet först när det går.
const C = 'junkstronaut-13', F = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'css/fonts.css', 'css/style.css', 'lib/planck.min.js', 'lib/three.min.js', ...['data', 'track', 'sim', 'goals', 'niva', 'kontrakt', 'gfx', 'parts3d', 'prylar', 'world3d', 'natur', 'natur2', 'natur3', 'liv', 'rover3d', 'sound', 'ui', 'drive', 'garage', 'hylla', 'pace', 'app'].map(n => `js/${n}.js`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('junkstronaut-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
