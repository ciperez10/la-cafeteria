// La Cafetería · inicio: precarga de dibujos, arranque, versión nueva y pantalla de carga.
// Todo lo que el juego dibuja: objetos, generadores, especiales, clientes, ventanas, las personas de la cafetería (cuerpo_*), la grama, el mar y la arena del mundo, lo del mundo de playa (m3d_palmera…),
// los fondos de css/ y lo que ya está en pantalla
function archivosDelJuego() {
  const ids = [...Object.entries(CADENAS).flatMap(([c, x]) => x.niveles.map((_, k) => `${c}_${k + 1}`)), ...Object.keys(GENERADORES),
    ...Object.keys(ESPECIALES).filter(id => !/^(energia|diamante)_\d$/.test(id)), ...CLIENTES.map(c => c.id), ...Object.keys(DIBUJOS).filter(id => /^(cuerpo_|perro_|cartel_|arte_|tamagotchi$|icono_|grama$|mar$|arena$|m3d_(palmera|flores_silvestres|playa|gaviota|mariposa)_)/.test(id)), ...OBRA.fotosPuestas(),
    'ventana_marco', 'ventana_estrella', 'ventana_aviso', 'ventana_casilla', 'boton_verde', 'aviso_minijuego', 'toldo', 'fondo_marina', 'mostrador_teca', 'ventana_cinta', 'boton_cerrar', 'boton_precio', 'pestana_on', 'pestana_off', 'tarjeta_producto', 'barra_capsula', 'marco_foto', 'boton_tienda', 'boton_redondo'].map(archivoDe).filter(Boolean);
  const css = [];
  for (const h of document.styleSheets) {
    let reglas; try { reglas = h.cssRules; } catch (e) { continue; }  // la hoja de la letra viene de Google: no se puede leer, y no hace falta
    for (const r of reglas) for (const m of r.cssText.matchAll(/url\("?([^")]+\.(?:png|webp|jpe?g))"?\)/g)) css.push(new URL(m[1], h.href || location.href).href);
  }
  const abs = x => new URL(x, location.href).href;
  // Las piezas del tema de hoy (las de los css se piden por su variable, que la regla de arriba no ve)
  ids.push(...Object.keys(TEMA_PIEZAS).map(archivoDe));
  return [...new Set([...ids.map(abs), ...css, ...[...document.images].map(i => i.currentSrc || i.src).filter(Boolean)])];
}
// Baja todos los archivos (6 a la vez) y avisa cuántos van. Quedan guardados: después el juego no espera a ningún dibujo y sirve sin internet
function cargarTodo(alAvanzar) {
  const lista = archivosDelJuego(), total = lista.length + 1;  // +1: la letra
  let listos = 0, k = 0;
  return new Promise(fin => {
    const uno = () => { listos++; alAvanzar(listos / total); if (listos >= total) fin(); };
    const sig = () => { if (k >= lista.length) return; const im = new Image(); im.onload = im.onerror = () => { uno(); sig(); }; im.src = lista[k++]; };
    for (let n = 0; n < 6; n++) sig();
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(uno, uno);
  });
}

// ---------- Inicio ----------
// Lo que corre solo (relojes, observadores) se arranca aquí y no en su archivo: los archivos de js/ llegan de internet uno por uno
// y entre uno y otro el navegador ya dibuja, así que un reloj arrancado antes llamaría a cosas que todavía no llegaron
S = cargar();
llenarPedidos();
pintarAvatar();
$('tienda').innerHTML = pic('icono_tienda', '🛒');
$('icoCarita').innerHTML = pic('icono_carita', '😊');
$('icoEnergia').innerHTML = pic('icono_energia', '⚡');
$('icoMoneda').innerHTML = pic('icono_moneda', '🪙');
$('icoDiamante').innerHTML = pic('icono_diamante', '💎');
$('felizChip').querySelector('.ico').innerHTML = icono('confeti');   // v3.14: íconos 3D en lo que está fijo en index.html
$('construirBtn').innerHTML = icono('martillo') + 'Construir';
$('bDeshacer').innerHTML = icono('deshacer'); $('bListo').innerHTML = icono('poner');
dibujar(); medir(); pintarPerroBtn();
$('tareasBtn').innerHTML = pic('icono_tareas', '📋') + '<small>Tareas</small>';
$('modoBtn').innerHTML = pic('boton_taladro', '🛠️');
$('batidorBtn').innerHTML = pic('boton_batidor', '🥄');
document.body.appendChild($('fantasma'));  // fuera del juego agrandado: sigue al dedo en coordenadas de pantalla
document.documentElement.style.setProperty('--cols', COLS);
escalar(); addEventListener('resize', () => { escalar(); ajustarMini(); });   // ajustarMini: Tesoros y la cocina de la perrita caben sin desplazarse
new ResizeObserver(medir).observe($('zona'));
new ResizeObserver(medirEventos).observe($('eventos'));  // los clientes empiezan donde terminan las tarjetas (js/clientes.js)
if (document.fonts) document.fonts.ready.then(medir);
setInterval(() => {
  const antes = S.energia; dibujarBarra(); if (S.energia !== antes) guardar();
  revisarPrisa();
  if (enCafe()) OBRA.caja();   // las monedas que va juntando la cafetería y los clientes que van y vienen
  pintarRetos();   // sus relojitos (js/retos.js)
  ofrecerPaquete();   // el paquete de oferta nuevo se abre solo una vez (js/paquetes.js)
  vencerPompas();   // las burbujas que pasaron su hora se van (js/tablero.js)
  vidaClientes();   // cada tanto un cliente mira, salta o se balancea (js/dibujo.js)
  pintarPerroBtn(); if ($('panel').classList.contains('ver') && $('panel').querySelector('.perroV:not(.adopta)')) refrescarPerro();   // el perrito (js/mascota.js)
  document.querySelectorAll('[data-cofre]').forEach(el => { const o = S.b[+el.dataset.cofre]; if (esCofre(o)) el.textContent = etqCofre(o); });
}, 1000);
setInterval(pista, 250);  // la pista (js/toques.js)
iniciarSentidos();  // vibración, música y ventanas que rebotan (js/sentidos.js)
mostrarPremio();
// Como app instalada: guarda una copia para jugar sin internet y pide que el teléfono no borre la partida
if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Si un dibujo cambió en internet, el service worker avisa y se cambia en pantalla sin recargar
  navigator.serviceWorker.addEventListener('message', e => {
    if (!e.data || e.data.tipo !== 'dibujoNuevo') return;
    const ruta = new URL(e.data.url).pathname;
    document.querySelectorAll('img').forEach(im => { const u = new URL(im.src, location.href); if (u.pathname === ruta) { u.searchParams.set('n', Date.now()); im.src = u.href; } });
  });
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {}
// Versión nueva: al abrir el juego y cada vez que se vuelve a él, pregunta a internet qué versión hay.
// Si es otra, guarda la partida y recarga sola (una sola vez por versión, para no quedarse recargando).
let ultimaRevision = 0;
function revisarVersion() {
  if (!navigator.onLine || Date.now() - ultimaRevision < 30000) return;
  ultimaRevision = Date.now();
  // La versión vive en config.js: se pide ese archivo (sin copia guardada) y se compara
  fetch('config.js', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
    const v = (t.match(/const VERSION = '([^']*)'/) || [])[1];
    if (!v || v === VERSION || sessionStorage.getItem('recargaPara') === v) return;
    sessionStorage.setItem('recargaPara', v); guardar(); recargarFresco();
  }).catch(() => {});
}
// Antes de recargar se vuelven a pedir a internet la página y todos sus archivos (cache: 'reload' deja guardada la copia nueva).
// Sin esto, donde no hay service worker (por ejemplo el navegador de dentro de otra app) la página nueva salía con los archivos
// viejos que GitHub deja guardados 10 minutos, y los botones nuevos no respondían (pasó al publicar v2.68).
function recargarFresco() {
  const propio = u => { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } };
  const archivos = [location.href.split('#')[0], ...[...document.scripts].map(s => s.src), ...[...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href)].filter(u => u && propio(u));
  const tope = new Promise(r => setTimeout(r, 5000));   // si internet tarda mucho, se recarga igual
  Promise.race([Promise.all(archivos.map(u => fetch(u, { cache: 'reload' }).catch(() => {}))), tope]).then(() => location.reload());
}
revisarVersion();
document.addEventListener('visibilitychange', () => { if (!document.hidden) { revisarVersion(); ponerTema(temaDeHoy()); paqDesde = Date.now(); } });
// ---------- Pantalla de inicio: la dedicatoria, la portada (dibujo de la usuaria) con la barra de carga y luego se abre en la cafetería (como el original) ----------
(async () => {
  const c = $('carga'), barra = c.querySelector('.barraC i'), txt = c.querySelector('.barraC b'),
    lento = matchMedia('(prefers-reduced-motion:reduce)').matches;
  c.querySelector('.verC').textContent = 'v' + VERSION.split(' ')[0];
  // La cafetería se arma detrás de la portada, así sus dibujos ya se van cargando
  $('app').classList.add('cafe'); dibujarCafe(); camara(true);
  // La carga empieza ya, mientras se ve la dedicatoria. La barra muestra lo que de verdad va bajando:
  // se llena cuando están todos los dibujos y la letra (si algo no llega en 25 s, el juego abre igual)
  let real = 0;
  const todo = Promise.race([cargarTodo(f => { real = f; }), espera(25000)]).then(() => { real = 1; });
  await espera(lento ? 300 : 1700);  // la dedicatoria a Majo
  c.querySelector('.estudio').classList.add('fuera');
  let p = 0;
  await new Promise(fin => (function paso() {
    p += (real - p) * .25; if (real - p < .004) p = real;  // la barra corre suave hasta lo que ya cargó, nunca se adelanta
    barra.style.width = p * 100 + '%';
    txt.textContent = Math.floor(p * 100) + '%';
    if (p >= 1) fin(); else setTimeout(paso, 33);
  })());
  await todo;
  await espera(250);
  c.classList.add('fuera');
  if (!lento) $('cafeVista').animate([{ scale: '1.05', opacity: .7 }, { scale: '1', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.3,1)' });
  setTimeout(() => c.remove(), 500);
  // Regalo del día (si es el primer rato de hoy)
  setTimeout(revisarRacha, 300); setTimeout(logrosAtrasados, 1200);
  bajarNube();
  { let m = ''; try { m = sessionStorage.getItem('cafeteria_msg'); sessionStorage.removeItem('cafeteria_msg'); } catch (e) {} if (m) setTimeout(() => letreroPartida(m), 900); }
})();
// Al volver a la app (otro día o después de un rato): regalo del día, metas nuevas y la energía al día
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('carga')) { revisarRacha(); dibujar(); } });
// v3.33: la sombrita con flecha de «hay más abajo» en las ventanas largas
(function () {
  const p = $('panel'), f = $('masAbajo');
  const mira = () => f.classList.toggle('ver', p.classList.contains('ver') && p.scrollHeight - p.clientHeight - p.scrollTop > 24);
  const luego = () => { requestAnimationFrame(mira); setTimeout(mira, 400); };
  p.addEventListener('scroll', mira, { passive: true });
  new MutationObserver(luego).observe(p, { attributes: true, attributeFilter: ['class'], childList: true });
  addEventListener('resize', luego);
})();
