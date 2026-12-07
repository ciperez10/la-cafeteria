// La Cafetería como app: guarda una copia del juego para abrirlo rápido y sin internet.
// La página siempre se pide primero a internet y sin usar la copia del navegador (así llegan las actualizaciones enseguida).
// Los dibujos salen al instante de la copia guardada. Por detrás, una vez cada vez que se abre el juego, se pregunta a internet
// si cambiaron (si no cambiaron, la respuesta es mínima); si cambió, se guarda el nuevo y se avisa a la página para que lo cambie
// en pantalla. Sin internet todo sale de la copia. La partida NO vive aquí: las actualizaciones no la tocan.
const CACHE = 'cafeteria', revisados = new Set();
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// Mismo dibujo si no cambió su ETag (o su fecha)
const igual = (a, b) => (a.headers.get('etag') || a.headers.get('last-modified')) === (b.headers.get('etag') || b.headers.get('last-modified'));
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin) return;
  // Todo lo que no es un dibujo (la página, el manifiesto, la pregunta de qué versión hay) va primero a internet
  if (!/\.(png|jpe?g|webp|gif|svg)$/i.test(url.pathname)) {
    if (r.mode === 'navigate') revisados.clear();  // se abrió (o recargó) el juego: los dibujos se vuelven a revisar
    e.respondWith(fetch(r.url, { cache: 'no-cache' }).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return res; })
      .catch(() => caches.match(r).then(x => x || caches.match('./'))));
    return;
  }
  const clave = url.origin + url.pathname;  // sin ?n=… (con eso la página pide de nuevo un dibujo que cambió)
  e.respondWith(caches.open(CACHE).then(k => k.match(clave).then(x => {
    const red = () => fetch(clave, { cache: 'no-cache' }).then(res => res.ok ? k.put(clave, res.clone()).then(() => res) : res);
    if (!x) return red();
    if (!revisados.has(clave)) {
      revisados.add(clave);
      e.waitUntil(red().then(res => {
        if (res.ok && !igual(x, res)) return self.clients.matchAll().then(cs => cs.forEach(c => c.postMessage({ tipo: 'dibujoNuevo', url: clave })));
      }).catch(() => {}));
    }
    return x;
  })));
});
