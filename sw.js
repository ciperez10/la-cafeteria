// La Cafetería como app: guarda una copia del juego para abrirlo rápido y sin internet.
// La página siempre se pide primero a internet y sin usar la copia del navegador (así llegan las actualizaciones enseguida). Con los dibujos también se pregunta
// primero si cambiaron (si no cambiaron, la respuesta es mínima), así un dibujo nuevo se ve desde la primera vez;
// si no hay internet o tarda más de 3 s, sale la copia guardada. La partida NO vive aquí: las actualizaciones no la tocan.
const CACHE = 'cafeteria', ESPERA = 3000;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate' || /\.(html|webmanifest|js)$/.test(new URL(r.url).pathname)) {
    e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return res; })
      .catch(() => caches.match(r).then(x => x || caches.match('./'))));
    return;
  }
  e.respondWith(caches.open(CACHE).then(k => k.match(r).then(x => {
    const red = fetch(r, { cache: 'no-cache' }).then(res => { if (res.ok) k.put(r, res.clone()); return res; });
    if (!x) return red;
    return Promise.race([red.then(res => res.ok ? res : x, () => x), new Promise(listo => setTimeout(() => listo(x), ESPERA))]);
  })));
});
