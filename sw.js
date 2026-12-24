// Spelet ligger sparat i telefonen och startar därifrån, också utan nät. En ny version hämtas hel i bakgrunden och byts in på en gång, så att gamla och nya filer aldrig blandas.
// C räknas ut av filernas innehåll: kör node tools/version.js före varje push, annars får ingen den nya versionen.
const C = 'junkstronaut-3c144933b2', F = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'css/fonts.css', 'css/style.css', 'lib/planck.min.js', 'lib/three.min.js', ...['data', 'track', 'sim', 'goals', 'niva', 'kontrakt', 'gfx', 'parts3d', 'prylar', 'world3d', 'natur', 'natur2', 'natur3', 'liv', 'rover3d', 'sound', 'ui', 'drive', 'garage', 'hylla', 'pace', 'app'].map(n => `js/${n}.js`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => Promise.all(F.map(u => fetch(u + '?v=' + C, { cache: 'reload' }).then(r => { if (!r.ok) throw new Error(u); return c.put(u, r); })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('junkstronaut-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), hem = new URL('./', location).pathname; if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const start = u.pathname === hem || u.pathname === hem + 'index.html'; if (e.request.mode === 'navigate' && !start) return;
  e.respondWith(caches.open(C).then(c => c.match(start ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
