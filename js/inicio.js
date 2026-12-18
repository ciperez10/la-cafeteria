// La Cafetería · inicio: precarga de dibujos, arranque, versión nueva y pantalla de carga.
// Todo lo que el juego dibuja: objetos, generadores, especiales, clientes, ventanas, las personas de la cafetería (cuerpo_*), la grama, el mar y la arena del mundo, lo del mundo de playa (m3d_palmera…),
// los fondos de css/ y lo que ya está en pantalla
function archivosDelJuego() {
  const ev = (eventoAhora() || {}).ev, dibujosEvento = new RegExp(`^(${{ cava: 'cava', arma: 'arma|arreglo', guagua: 'es_odilio', cumple: 'es_mary', faroles: 'es_(farol|farola|sasha)' }[ev?.id] || 'fe_' + ev?.id}|es_${ev?.id}|es_kit_${ev?.id})_`);   // v3.88: los de un evento, solo mientras está (si no, se piden al abrirlo)
  const ids = ['jardin_cafe_3d', ...Object.entries(CADENAS).flatMap(([c, x]) => x.niveles.map((_, k) => `${c}_${k + 1}`)), ...Object.keys(GENERADORES),
    ...Object.keys(ESPECIALES).filter(id => !/^(energia|diamante)_\d$/.test(id)), ...CLIENTES.map(c => c.id), ...ELENCO.map(fotoViva), ...Object.keys(DIBUJOS).filter(id => /^(bahia_|visita_|postal_|fest_|temporada_)|_agradece$/.test(id) || es3D(id) || /^(cuerpo_|perro_|nani_|cartel_|arte_|tamagotchi$|hi_|ev_|tarjeta_ev_|amigo|detalle_|rincon_|mo_|recuerdo_|icono_|camina_|hora_|cava_|fe_|arma_|arreglo_|es_|carta_[a-z]+$|grama$|mar(_\w+)?$|arena$|bano_|m3d_(palmera|flores_silvestres|playa|gaviota|mariposa|camioneta|suceso|evento|hora|lugar|calle|farolito)_)/.test(id) && (!/^(cava|fe|arma|arreglo|es_(kit|guagua|odilio|cumple|mary|farol|farola|faroles|sasha))_/.test(id) || dibujosEvento.test(id))), ...OBRA.fotosPuestas(), ...todasCartas(temporadaDe().T).map(c => 'carta_' + c.id),
    'ventana_marco', 'ventana_casilla', 'boton_verde', 'aviso_minijuego', 'toldo', 'fondo_marina', 'mostrador_teca', 'ventana_cinta', 'boton_cerrar', 'boton_precio', 'pestana_on', 'pestana_off', 'tarjeta_producto', 'barra_capsula', 'marco_foto', 'boton_inventario', 'boton_redondo'].map(archivoDe).filter(Boolean);
  const css = [];
  for (const h of document.styleSheets) {
    let reglas; try { reglas = h.cssRules; } catch (e) { continue; }  // la hoja de la letra viene de Google: no se puede leer, y no hace falta
    for (const r of reglas) for (const m of r.cssText.matchAll(/url\("?([^")]+\.(?:png|webp|jpe?g))"?\)/g)) css.push(new URL(m[1], h.href || location.href).href);
  }
  const abs = x => new URL(x, location.href).href;
  // Las piezas del tema de hoy (las de los css se piden por su variable, que la regla de arriba no ve)
  ids.push(...Object.keys(TEMA_PIEZAS).map(archivoDe));
  return [...new Set([...ids.map(abs), ...hojasPrimero().map(abs), ...css, ...[...document.images].map(i => i.currentSrc || i.src).filter(Boolean)])];
}
// Baja los archivos (12 a la vez) y avisa cuántos van. Quedan guardados: después el juego no espera a ningún dibujo y sirve sin internet.
// v3.58 (el dueño: «que el juego no se abra hasta que esté cargado»): ya no hay un máximo de tiempo y un dibujo que falla vuelve a la cola hasta que
// llega. Solo si en 20 s no llega NADA (se cayó internet) sigue con lo que hay, para no dejarla afuera; lo que falte queda en FALTAN y lo trae completar()
const FALTAN = new Set();
// El salón y el tablero tienen prioridad. Los dibujos de las otras ventanas se guardan después.
const LUEGO = [];
const nivelCadena = new Map();
function desdeCadena(c) {
  if (!nivelCadena.has(c)) {
    const g = GEN_DESDE[c] ? c : Object.keys(GEN_DESDE).find(id => cadenasDe(id).includes(c));
    nivelCadena.set(c, GEN_DESDE[g] || 0);
  }
  return nivelCadena.get(c);
}
function esLuego(u) {
  const id = u.split('/').pop().replace(/\.\w+$/, ''), nv = S.nivel + 1, m = /^([a-z]+)_(\d+)$/.exec(id), gen = m && desdeCadena(m[1]);
  // Solo se espera por la gente presente. El lienzo pide las poses que se ven en la partida.
  if (es3D(id)) return id !== de3D(encargado())?.pie.f;
  if (ELENCO.includes(id) && id !== encargado() && id !== 'jugadora' && !S.pedidos.some(p => p && CLIENTES[p.q].id === id)) return true;
  if (/^(festin_|fest_|postal_|visita_|recuerdo_|ev_|tarjeta_ev_|m3d_evento_|m3d_calle_)|_agradece$/.test(id)) return true;
  if (/^icono_bahia_/.test(id) && !/^icono_bahia_(bono(_n)?|trineo|semana|mini|tareas|inventario|obra|cartas|unir)$/.test(id)) return true;
  return /_anim$/.test(id) || /^portada_fondo/.test(id) && id === (document.querySelector('#carga .arteP img')?.currentSrc.includes('portada_fondo_ipad') ? 'portada_fondo' : 'portada_fondo_ipad')
    || !S.mascota && /^(perro|nani|croquetas)_/.test(id) || /^nani_(sentada|triste|dormida)_(?!barro)/.test(id) && !ropaNani().some(r => id.endsWith('_' + r)) || gen > nv || /^feria_/.test(id) && (eventoAhora() || {}).ev?.id !== 'cometas' || /^(cartel|arte)_/.test(id) && nv <= 3
    || /^(temporada|sem|marea)_/.test(id)
    || /^hi_/.test(id) && !(S.tuto >= 0 && /^hi_(guagua|casita|llave|postal|llegada)(_gente)?$/.test(id))   // la historia: solo el principio, si la partida es nueva
    || /^(rincon|mo|detalle|amigo|carta|camina|hora|cava|fe|arma|arreglo|es)_/.test(id)   // la gente de la bahía, las cartas y las ventanas como lugares (es_*): llegan con el juego ya abierto
    || /^bano_/.test(id) && !S.obra.cosas.some(k => k.id === 'inodoro') || /^m3d_(camioneta|suceso)/.test(id) && nv <= SUCESOS.desde;
}
// Los que ya tiene guardados este aparato (la copia de sw.js)
const guardados = async () => { try { return navigator.serviceWorker?.controller ? new Set((await (await caches.open('cafeteria2')).keys()).map(r => r.url.split('?')[0])) : new Set(); } catch (e) { return new Set(); } };
// Llegó una foto viva: con el juego ya abierto, quien la espera toma vida en el momento
const yaViva = u => {
  const m = /\/(\w+_anim)\.\w+$/.exec(u); if (!m) return;
  VIVAS.add(m[1]);
  if ($('carga') && !$('carga').classList.contains('fuera')) return;
  if (m[1] === fotoViva(encargado())) pintarAvatar();
  const quien = document.querySelector('#panel.ver .amQuien');
  if (quien && m[1] === fotoViva(visitado) && !quien.querySelector('.conVida')) quien.firstElementChild.outerHTML = fotoAmigo(visitado, true);
  if (S.pedidos.some(p => p && fotoViva(CLIENTES[p.q].id) === m[1])) dibujar();
};
// El service worker conserva los bytes. No hace falta crear un Image para cada hoja fuera de pantalla.
async function guardarFondo(u) {
  if (!navigator.serviceWorker?.controller || !u.startsWith(location.origin + '/')) return llega(u, 'low');
  try {
    const r = await fetch(u, { priority: 'low' });
    if (!r.ok) return false;
    const archivo = await r.blob();
    if (archivo.type.startsWith('image/')) return archivo.size > 0;
    // En Windows el servidor local entrega WebP como binario. Verificar la firma evita aceptar una página de error.
    if (/\.webp$/i.test(u) && archivo.size > 12) {
      const marca = await archivo.slice(0, 12).text();
      return marca.startsWith('RIFF') && marca.endsWith('WEBP');
    }
    return llega(u, 'low');
  } catch { return false; }
}
async function cargarLuego() {
  // Primero los retratos visibles y las actividades que se pueden abrir desde la cafetería.
  const aqui = new Set([encargado(), ...S.pedidos.filter(Boolean).map(p => CLIENTES[p.q].id)].map(fotoViva));
  const peso = u => {
    const id = u.split('/').pop().replace(/\.\w+$/, '');
    if (/^es_(tienda|amigos|misiones)_lugar$/.test(id) || S.nivel >= SEMANA_DESDE && /^temporada_/.test(id)) return 0;
    if (aqui.has(id) || id === TURNO_MAJO.f && idPaseo(encargado()) === 'majo' ||
      albumAbierto() && /^carta_(sobre|abierto|tirita)$/.test(id)) return 1;
    if (/^(marea_|sem_|es_tienda_|amigo_|es_amigo)/.test(id)) return 2;
    return /_anim$/.test(id) ? 3 : 4;
  };
  const pesos = new Map(LUEGO.map(u => [u, peso(u)]));
  LUEGO.sort((a, b) => pesos.get(a) - pesos.get(b));
  const sig = async () => {
    for (let u; (u = LUEGO.shift());) {
      const ok = await (pesos.get(u) <= 1 || /_anim\./.test(u) ? llega(u, 'low') : guardarFondo(u));
      if (ok) yaViva(u); else FALTAN.add(u);
    }
  };
  await Promise.all([sig(), sig()]); completar();
}
async function cargarTodo(alAvanzar) {
  // Algunos navegadores demoran al enumerar miles de dibujos. El servicio sigue usando su copia por URL.
  const hay = await Promise.race([guardados(), espera(1200).then(() => new Set())]), cola = [], fallo = new Set();
  const visibles = new Set([...OBRA.dibujosPedidos(), ...[...document.images].map(i => i.currentSrc || i.src)]);
  for (const u of archivosDelJuego()) {
    // Lo guardado sale de la copia cuando se usa. No volver a abrir cientos de imágenes al entrar.
    if (hay.has(u)) { const viva = /\/(\w+_anim)\.\w+$/.exec(u); if (viva) VIVAS.add(viva[1]); }
    else if (visibles.has(u) || !esLuego(u)) cola.push(u);
    else LUEGO.push(u);
  }
  if (VIVAS.size) { pintarAvatar(); dibujar(); }
  cola.sort((a, b) => visibles.has(b) - visibles.has(a));
  const total = cola.length + 1;   // +1 por la letra
  let listos = 0, ultimo = Date.now(), ya = false; cola.forEach(u => FALTAN.add(u));
  return new Promise(fin => {
    const acaba = () => { if (pidiendo) return; ya = true;   // falta un css: la página está por pedirse otra vez (index.html), no se abre sin él
      clearInterval(vigila); fin(); }, vigila = setInterval(() => { if (Date.now() - ultimo > 20000) acaba(); }, 1000);
    const uno = () => { listos++; ultimo = Date.now(); alAvanzar(listos / total); if (listos >= total) acaba(); };
    const sig = async () => {
      for (let u; !ya && (u = cola.shift());) {
        if (await llega(u)) { FALTAN.delete(u); yaViva(u); if (fallo.delete(u)) refrescaDibujo(u); uno(); }
        else if (!navigator.onLine) uno();   // sin internet no tiene caso esperar: sale de la copia guardada o después
        else { fallo.add(u); cola.push(u); if (cola.every(x => fallo.has(x))) await espera(700); }   // primero los demás; después, con calma, los que fallaron
      }
    };
    for (let n = 0; n < 12; n++) sig();
    Promise.race([letraLista(), espera(3000)]).then(uno, uno);
  });
}
const llega = (u, prioridad = 'auto') => new Promise(f => { const im = new Image(); im.fetchPriority = prioridad; im.onload = () => f(true); im.onerror = () => f(false); im.src = u; });
// Un dibujo que llegó tarde (o que cambió en internet) se pone en lo que ya está en pantalla: las <img> y, si es una pieza de los css, su variable --ui-…
// (a un fondo de css que falló, el navegador no lo vuelve a pedir solo)
function refrescaDibujo(u) {
  const ruta = new URL(u).pathname, id = ruta.split('/').pop().replace(/\.\w+$/, ''), raiz = document.documentElement, n = new URL(ruta + '?n=' + Date.now(), location.href).href;
  document.querySelectorAll('img').forEach(im => { if (new URL(im.src, location.href).pathname === ruta) im.src = n; });
  if (new URL(archivoDe(id), location.href).pathname === ruta && getComputedStyle(raiz).getPropertyValue('--ui-' + id)) raiz.style.setProperty('--ui-' + id, `url("${n}")`);
}
// Si el juego tuvo que abrir sin algún dibujo, se sigue pidiendo hasta que esté todo
async function completar() {
  if (navigator.onLine) for (const u of [...FALTAN]) if (await llega(u)) { FALTAN.delete(u); yaViva(u); refrescaDibujo(u); }
  if (FALTAN.size) setTimeout(completar, 5000);
}
// La letra (viene de Google): primero su hoja y después sus tres gruesos. Si Google no contesta, a los 3 s se abre con la del teléfono
const letraLista = () => new Promise(f => { const l = $('letraG'); if (l.sheet || l.dataset.fallo) return f(); l.addEventListener('load', f); l.addEventListener('error', f); })
  .then(() => Promise.all([500, 600, 700].map(g => document.fonts.load(`${g} 20px Fredoka`))));
// Ya bajó todo: espera a que la cafetería esté pintada y lo que se ve al abrir esté listo para mostrarse (si no, en iPhone aparece un instante después)
async function pintadoListo() {
  medir(); dibujarCafe();
  for (let n = 0; n < 100 && (FALLAN.size || !OBRA.listo()); n++) await espera(50);
  await Promise.race([Promise.all([...document.images].map(i => i.decode().catch(() => {}))), espera(3000)]);
  dibujarCafe(); await Promise.race([new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f))), espera(300)]);
}
// Con el juego ya abierto baja calladito lo que falta (los muebles del catálogo…), de uno en uno y solo lo que no está guardado:
// así la primera vez que abre una ventana también está todo
async function cargarResto() {
  if (!navigator.serviceWorker?.controller || navigator.connection?.saveData) return;
  const ya = await guardados();
  for (const u of archivosDelJuego()) ya.add(u);
  for (const u of hojasTodas(true)) if (ya.has(new URL(u, location.href).href)) bajarNani.ya.add(u);
  await bajarNani(true);   // sus movimientos y todo su vestidor, para que también estén sin internet
  for (const id in DIBUJOS) {
    const u = new URL(archivoDe(id), location.href).href; if (ya.has(u)) continue;
    while (document.hidden) await new Promise(fin => document.addEventListener('visibilitychange', fin, { once: true }));
    await guardarFondo(u);
  }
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
$('construirBtn').innerHTML = icono('bahia_obra');
$('albumBtn').querySelector('.libroA').innerHTML = icono('bahia_cartas');
$('bDeshacer').innerHTML = icono('deshacer'); $('bListo').innerHTML = icono('poner');
dibujar(); medir(); pintarPerroBtn();
$('tareasBtn').innerHTML = pic('icono_bahia_tareas', '📋');   // v3.60: solo el dibujo
$('modoBtn').innerHTML = pic('icono_cafeteria', '🏠');
$('batidorBtn').innerHTML = pic('icono_bahia_unir', '🥄');
document.body.appendChild($('fantasma'));  // fuera del juego agrandado: sigue al dedo en coordenadas de pantalla
document.documentElement.style.setProperty('--cols', COLS);
escalar(); addEventListener('resize', () => { escalar(); ajustarMini(); ajustarSemana(); ajustarRegalo(); ajustarFeria(); ajustarEscena(); ajustarEscena($('premio')); });   // ajustarMini: Tesoros y la cocina de la perrita caben sin desplazarse
new ResizeObserver(medir).observe($('zona'));
new ResizeObserver(medirEventos).observe($('eventos'));  // al abrir Unir, espera a que las tarjetas tengan su ancho (js/clientes.js)
if (document.fonts) document.fonts.ready.then(medir);
setInterval(() => {
  contarJugado();   // las horas jugadas (js/visita.js)
  if (VISITA) return OBRA.caja();   // de visita solo se mira: lo tuyo espera
  const antes = S.energia; dibujarBarra(); if (S.energia !== antes) guardar();
  revisarPrisa();
  marHora();   // el cielo de detrás del tablero, según la hora (js/mar.js)
  vidaCafe();   // los imprevistos y las estrellas (js/vivo.js)
  if (enCafe()) OBRA.caja();   // las monedas que va juntando la cafetería y los clientes que van y vienen
  if (!$('carga') && !arr && !cambiando && !$('app').classList.contains('obra') && S.racha && S.racha.dia !== claveDia()) revisarRacha();   // pasó la medianoche jugando (v3.61)
  vidaHistoria();   // el cuento que sale al cumplir una misión (js/historia.js)
  if (S.xp >= xpNecesaria() && nadaAbierto()) sumarXP(0);   // v3.78: los niveles altos piden menos: quien ya tenía de sobra sube aquí
  if (!$('carga')) revisarCartas();   // empezó o se acabó una colección de cartas (js/album.js)
  pagarConcurso();   // los regalos del concurso de la semana pasada (js/retos.js)
  if (!faltaPrincipio()) { mostrarFinalPedido(); FIESTAS.avisar(); ofrecerEvento(); presentaEncargo(); ofrecerPaquete(); }   // el paquete de oferta nuevo se abre solo una vez (js/paquetes.js)
  vencerPompas();   // las burbujas que pasaron su hora se van (js/tablero.js)
  vidaClientes();   // cada tanto un cliente mira, salta o se balancea (js/dibujo.js)
  pintarPerroBtn(); if ($('panel').classList.contains('ver') && $('panel').querySelector('.perroV')) refrescarPerro(); soltarNani();   // el perrito (js/mascota.js)
  document.querySelectorAll('[data-cofre]').forEach(el => { const o = S.b[+el.dataset.cofre]; if (esCofre(o)) el.textContent = etqCofre(o); });
}, 1000);
setInterval(() => { if (VISITA) return; pista(); vidaGuia(); }, 250);  // la pista (js/toques.js) y la guía de la primera vez (js/guia.js)
iniciarSentidos();  // vibración, música y ventanas que rebotan (js/sentidos.js)
mostrarPremio();
// Como app instalada: guarda una copia para jugar sin internet y pide que el teléfono no borre la partida
if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Si un dibujo cambió en internet, el service worker avisa y se cambia en pantalla sin recargar
  navigator.serviceWorker.addEventListener('message', e => {
    if (!e.data || e.data.tipo !== 'dibujoNuevo') return;
    refrescaDibujo(e.data.url);
  });
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {}
// Versión nueva: al abrir el juego y cada vez que se vuelve a él, pregunta a internet qué versión hay.
// Si es otra, guarda la partida y recarga sola (una sola vez por versión, para no quedarse recargando).
let ultimaRevision = 0, cambiaVersion = false;
function revisarVersion() {
  if (!navigator.onLine || Date.now() - ultimaRevision < 30000) return;
  ultimaRevision = Date.now();
  // La versión vive en config.js: se pide ese archivo (sin copia guardada) y se compara
  return fetch('config.js', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
    const v = (t.match(/const VERSION = '([^']*)'/) || [])[1];
    if (!v || v === VERSION || sessionStorage.getItem('recargaPara') === v) return;
    sessionStorage.setItem('recargaPara', v); cambiaVersion = true; guardar(); recargarFresco();
  }).catch(() => {});
}
// Antes de recargar se vuelven a pedir a internet la página y todos sus archivos (cache: 'reload' deja guardada la copia nueva).
// Sin esto, donde no hay service worker (por ejemplo el navegador de dentro de otra app) la página nueva salía con los archivos
// viejos que GitHub deja guardados 10 minutos, y los botones nuevos no respondían (pasó al publicar v2.68).
function recargarFresco() {
  const propio = u => { try { return new URL(u, location.href).origin === location.origin; } catch (e) { return false; } };
  const archivos = [location.href.split('#')[0], ...[...document.scripts].map(s => s.src), ...[...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.href)].filter(u => u && propio(u));
  const tope = new Promise(r => setTimeout(r, 5000));   // si internet tarda mucho, se recarga igual
  Promise.race([Promise.all(archivos.map(u => fetch(u, { cache: 'reload' }).catch(() => {}))), tope]).then(() => { sigueCarga(); location.reload(); });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { revisarVersion(); ponerTema(temaDeHoy()); paqDesde = Date.now(); } });
// ---------- Pantalla de inicio: la dedicatoria, la portada viva (v3.89, css/inicio.css) con la barra de carga y luego se abre en la cafetería (como el original) ----------
(async () => {
  const c = $('carga'), barra = c.querySelector('.barraC i'), txt = c.querySelector('.barraC b'),
    lento = matchMedia('(prefers-reduced-motion:reduce)').matches;
  c.querySelector('.verC').textContent = 'v' + VERSION.split(' ')[0];
  // La cafetería se arma detrás de la portada, así sus dibujos ya se van cargando
  $('app').classList.add('cafe'); dibujarCafe(); OBRA.centrar();
  // v3.58: lo que puede recargar la página (versión nueva, partida más nueva en la nube) se pregunta PRIMERO y con la portada puesta.
  // Antes se preguntaba con el juego ya abierto y se recargaba en la cara. Si en 8 s no contestan, se sigue
  const alDia = Promise.race([Promise.all([revisarVersion(), bajarNube()]), espera(8000)]);
  // La carga empieza ya, mientras se ve la dedicatoria. La barra muestra lo que de verdad va bajando y solo llega a 100 cuando
  // están los dibujos de entrada, la letra y la cafetería pintada
  let real = .12, p = Math.max(window.sigueEn || 0, 12) / 100;   // sigueEn: venía cargando y se recargó (index.html): la barra sigue donde iba, sin dedicatoria
  cargarTodo(f => { real = .12 + f * .84; }).then(() => alDia).then(() => cambiaVersion || recargando ? new Promise(() => {}) : pintadoListo()).catch(() => {}).then(() => { real = 1; });
  const ded = c.querySelector('.estudio');
  if (ded) {
    await Promise.all([espera(lento ? 300 : 1700), Promise.race([Promise.all([...c.querySelectorAll('.arteP img')].map(i => i.decode().catch(() => {}))), espera(6000)])]);  // la dedicatoria a Majo, hasta que la portada esté lista
    ded.classList.add('fuera');
  }
  await new Promise(fin => (function paso() {
    p = Math.max(p, p + (real - p) * .35); if (Math.abs(real - p) < .004) p = real;  // la barra corre suave hasta lo que ya cargó, nunca se adelanta
    barra.style.width = p * 100 + '%';
    txt.textContent = Math.floor(p * 100) + '%';
    if (p >= 1) fin(); else setTimeout(paso, 33);
  })());
  await espera(250);
  const nueva = S.tuto >= 0;   // la primera vez abre en el tablero, con la guía: se juega desde el primer momento (v3.67)
  if (nueva) { $('app').classList.remove('cafe'); dibujar(); medir(); empezarHistoria(); }
  c.classList.add('fuera');
  if (!lento && !nueva) $('cafeVista').animate([{ scale: '1.05', opacity: .7 }, { scale: '1', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.3,1)' });
  FIESTAS.entrada();
  setTimeout(() => c.remove(), 500);
  // Regalo del día (si es el primer rato de hoy)
  setTimeout(revisarRacha, 300); setTimeout(() => { logrosAtrasados(); pagarMetas(); }, 1200);
  completar(); cargarLuego().then(() => espera(8000)).then(() => cargarResto());
  { let m = ''; try { m = sessionStorage.getItem('cafeteria_msg'); sessionStorage.removeItem('cafeteria_msg'); } catch (e) {} if (m) setTimeout(() => letreroPartida(m), 900); }
})();
// Al volver a la app (otro día o después de un rato): regalo del día, metas nuevas y la energía al día
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('carga')) { revisarRacha(); dibujar(); FIESTAS.entrada(); } });
// v3.33: la sombrita con flecha de «hay más abajo» en las ventanas largas
(function () {
  const p = $('panel'), f = $('masAbajo');
  const mira = () => f.classList.toggle('ver', p.classList.contains('ver') && p.scrollHeight - p.clientHeight - p.scrollTop > 24 && getComputedStyle(p).overflowY !== 'hidden');   // (las que no se deslizan tienen rayos que se salen)
  const luego = () => { requestAnimationFrame(mira); setTimeout(mira, 400); };
  p.addEventListener('scroll', mira, { passive: true });
  new MutationObserver(luego).observe(p, { attributes: true, attributeFilter: ['class'], childList: true });
  addEventListener('resize', luego);
})();
