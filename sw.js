// La Cafetería como app: guarda una copia del juego para abrirlo rápido y sin internet.
// La página siempre se pide primero a internet (así llegan las actualizaciones); los dibujos salen de la copia
// y se renuevan por detrás. La partida NO vive aquí (está en el teléfono, aparte): las actualizaciones no la tocan.
const CACHE = 'cafeteria';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate' || /\.(html|webmanifest|js)$/.test(new URL(r.url).pathname)) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return res; })
      .catch(() => caches.match(r).then(x => x || caches.match('./'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(k => k.match(r).then(x => {
    const red = fetch(r).then(res => { if (res.ok) k.put(r, res.clone()); return res; }).catch(() => x);
    return x || red;
  })));
});
