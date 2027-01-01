// La Cafetería · la guía de la primera vez, los consejos de una sola vez y «¡Ya casi!» (lo que está por cumplirse). Textos: GUIA y CONSEJOS en config.js.
// ---------- Guía de la primera vez (v3.67) ----------
// Majo, la dueña (o Christian, si juegas con ella), enseña jugando: un paso a la vez, con lo que hay que tocar iluminado y una manita que lo hace primero.
// S.tuto = por qué paso va (-1 = terminada, o una partida de antes). S.consejos = los que ya vio: solo lo tienen las partidas que empezaron con la guía
// v3.96: las clases de construir (js/clases.js) usan la misma Majo, la misma luz y la misma manita; van antes que los consejos
let consejo = null, luzDe = '', corrido = ''; const conCalma = {};   // conCalma: consejos que cerró tocándolos, hasta cuándo esperan
const FLECHA_G = '<svg viewBox="0 0 56 56" aria-hidden="true"><path d="M6 49L11 16 20 25 40 5 51 16 31 36 40 44Z" fill="#97daff" stroke="#1364ad" stroke-width="5" stroke-linejoin="round"/><path d="M9 44L13 20 20 28 40 8 47 15 26 35 34 41Z" fill="white"/></svg>';
const pasoGuia = () => S.tuto >= 0 ? GUIA[S.tuto] : pasoL || consejo;
// Qué se ilumina: devuelve uno o dos elementos (dos = la manita arrastra del primero al segundo). Las clases traen los suyos, también puntos del mapa (enMapa())
const senalados = g => (typeof g.senala === 'function' ? g.senala() : g.senala ? SENALA[g.senala]() : []).filter(e => e && e.offsetWidth);
const celdasDe = par => par ? par.map(i => $('tablero').children[i]) : [];
const SENALA = {
  par: () => celdasDe(buscarPar(false)),
  servir: () => [document.querySelector('#clientes .servir')],
  fila: () => [document.querySelector('#clientes .cliente .bandeja')],
  cafetera: () => celdasDe([S.b.findIndex(o => o && o.t === 'gen' && !o.bloq && o.id.startsWith('espresso') && produce(o.id))]),
  ganas: () => [$('icoMoneda').closest('.pill'), $('avatar')],
  tienda: () => [$('tienda')],
  cartas: () => [$('albumBtn')],
  pompa: () => celdasDe([S.b.findIndex(o => o?.bloq === 'pompa')]),
  receta: () => [pideAlgo()],
  regalos: () => [$('regalos')],
  encanto: () => [$('cEncanto')],
  camino: () => [document.querySelector('#pedidosCafe .camino .globo')],
  batidor: () => [$('batidorBtn')],
  envuelto: () => { const p = buscarPar(true); return p && S.b[p[0]].bloq !== S.b[p[1]].bloq ? celdasDe(S.b[p[0]].bloq ? [p[1], p[0]] : p) : []; },
  energia: () => [$('icoEnergia').closest('.pill')],
  inventario: () => [$('inventario')],
  reto: () => [document.querySelector('#clientes .cliente.especial .bandeja')],
};
// Cuándo toca cada consejo (mientras sea verdad se queda; al dejar de serlo, ya lo hizo)
const enObra = () => $('app').classList.contains('obra');
const CUANDO = {
  camino: () => enCafe() && !enObra() && S.tarea === 1 && !caminitoHecho(),
  volver: () => enCafe() && !enObra() && S.tarea === 1 && caminitoHecho(),
  envuelto: () => !enCafe() && SENALA.envuelto().length === 2,
  pompa: () => !enCafe() && S.b.some(o => o?.bloq === 'pompa'),
  energia: () => !enCafe() && S.energia <= 15,
  lleno: () => !enCafe() && S.nivel >= INVENTARIO_DESDE && !S.b.some(o => !o),
  reto: () => !enCafe() && !!SENALA.reto()[0],
  tienda: () => S.tarea >= 1 && !enObra() && packInicial(),
  cartas: () => enCafe() && !enObra() && S.tarea >= 2 && albumAbierto() && temporadaDe().hay && sobresDisponibles() && !S.album.vista,
  receta: () => !enCafe() && S.tarea >= 1 && !!pideAlgo(),
  regalos: () => !enCafe() && S.regalos.length > 0 && S.b.some(o => !o),
  encanto: () => enObra() && !!(tareaActual() || { pide: {} }).pide.encanto && !OBRA.enMano(),
};
// Una comida crecida (nivel 3 o más) que pide un cliente y todavía no está en el tablero
const pideAlgo = () => [...document.querySelectorAll('#clientes .obj:not(.ok)')].find(o => +o.dataset.l >= 3);
function guia(ev) {
  const g = pasoGuia(); if (!g || g.espera !== ev) return;
  if (g.veces && (guia.n = (guia.n || 0) + 1) < g.veces) {
    const cuenta = $('guia').querySelector('.gCuenta'); if (cuenta) cuenta.textContent = guia.n + ' / ' + g.veces;
    practicaGuia(); return;
  }
  guia.n = 0; sigueGuia(g);
}
function sigueGuia(g) {
  if (S.tuto >= 0) {
    if (g.premio) { const r = $('guia').querySelector('.gGlobo').getBoundingClientRect(); darPremio(g.premio); for (const [k, v] of Object.entries(g.premio)) recursoVuela(k, v, r); SON.sorpresa(); }
    S.tuto = S.tuto + 1 < GUIA.length ? S.tuto + 1 : -1;
    if (S.tuto < 0) { ultimoToque = Date.now(); setTimeout(revisarRacha, 9000); }   // el regalo del día, cuando ya jugó un poquito
  } else { S.consejos.push(g.id); consejo = null; }
  guardar(); dibujar(); dibujarGuia();
}
function practicaGuia() {
  const enMarcha = !!(pasoGuia()?.veces && guia.n && Date.now() - ultimoToque < 3800);
  for (const id of ['luzG', 'manoG', 'guia']) $(id).classList.toggle('practica', enMarcha);
}
function dibujarGuia() {
  const g = enCuento() ? null : pasoGuia(), el = $('guia'), id = g ? (S.tuto >= 0 ? S.tuto : g.id) + '' : '';
  if (el.dataset.paso === id) return;
  el.dataset.paso = id; practicaGuia(); el.classList.toggle('ver', !!g); luzDe = ''; document.body.classList.toggle('conGuia', S.tuto >= 0);
  if (!g) return ubicarGuia();
  quitarPistaTablero();
  if (!$('pistaRegalos').hidden) pistaRegalos(Date.now());
  const quien = CLIENTES[(S.pedidos.find(Boolean) || { q: 14 }).q].nombre;
  el.innerHTML = `<div class="gMajo ${g.espera ? 'explica' : 'anima'}">${caraH(guiaH(), true)}</div><div class="gGlobo"><span>${g.txt.replace('{quien}', quien)}</span>${g.veces ? `<strong class="gCuenta">${guia.n || 0} / ${g.veces}</strong>` : ''}${g.ok ? `<button class="ok">${g.ok}</button>` : ''}${S.tuto === 0 ? '<button class="gSaltar">Ya sé jugar</button>' : ''}${g.leccion && !g.ok ? `<button class="gNo" title="Ahora no">${g.alEmpezar ? 'Ahora no' : '✕'}</button>` : ''}</div>`;
  el.querySelector('.gGlobo').animate([{ scale: '.6', opacity: 0 }, { scale: '1.04', opacity: 1, offset: .7 }, { scale: '1' }], { duration: 340, easing: 'ease-out' });
  el.querySelector('.gMajo').animate([{ translate: '-20px 12px', opacity: 0 }, { translate: '0 -5px', opacity: 1, offset: .6 }, { translate: '0 0' }], { duration: 380, easing: 'ease-out' });
  ubicarGuia();
}
// La luz va sobre lo que hay que tocar y la manita lo hace. Se mide siempre: la fila se desliza, las piezas se mueven y la ventana cambia
function ubicarGuia() {
  const g = pasoGuia(), luz = $('luzG'), mano = $('manoG'), raya = $('rayaG'), tapado = $('panel').classList.contains('ver') || $('premio').classList.contains('ver') || enCuento() || cambiando;
  $('guia').classList.toggle('espera', !!g && tapado);
  const els = g && !tapado ? senalados(g) : [], a = $('app').getBoundingClientRect();
  if (!els.length) { if (!tapado) $('guia').classList.toggle('arriba', enObra() && sobreGuia()); luz.classList.remove('ver'); mano.classList.remove('ver'); raya.classList.remove('ver'); luzDe = ''; return; }
  // Al enseñar las tareas o los regalos, la libreta puede estar fuera de la parte visible de la fila.
  if (!enCafe() && !luzDe && els[0].closest?.('#colIzq')) $('filaClientes').scrollLeft = 0;
  const caja = e => { const r = e.getBoundingClientRect(); return { x: (r.left - a.left) / ESC, y: (r.top - a.top) / ESC, w: r.width / ESC, h: r.height / ESC }; };
  const cs = els.map(caja), ls = els.map(e => caja(e.closest('.cliente') || e));   // de un cliente se ilumina él entero, con su cara
  const x0 = Math.min(...ls.map(c => c.x)) - 6, y0 = Math.min(...ls.map(c => c.y)) - 6, x1 = Math.max(...ls.map(c => c.x + c.w)) + 6, y1 = Math.max(...ls.map(c => c.y + c.h)) + 6;
  if (enObra()) $('guia').classList.toggle('arriba', sobreGuia(g.mapa && [y0, y1]));
  const firma = [g.id || g.senala, ...cs.flatMap(c => [c.x, c.y, c.w, c.h])].map(v => typeof v === 'number' ? Math.round(v) : v).join(); if (firma === luzDe) return;
  luzDe = firma; if (!enObra()) $('guia').classList.toggle('arriba', (y0 + y1) / 2 > a.height / ESC * .55);
  Object.assign(luz.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' }); luz.classList.toggle('ver', !g.mapa); luz.classList.toggle('suave', S.tuto < 0); luz.classList.toggle('clara', !!g.claro);
  raya.classList.toggle('ver', !!g.mapa && cs.length > 1);   // en el mapa, una raya punteada dice de dónde a dónde
  if (g.mapa && cs[1]) { const [p, q] = cs, dx = q.x - p.x, dy = q.y - p.y; Object.assign(raya.style, { left: p.x + p.w / 2 + 'px', top: p.y + p.h / 2 + 'px', width: Math.hypot(dx, dy) + 'px', rotate: Math.atan2(dy, dx) + 'rad' }); }
  mano.getAnimations().forEach(q => q.cancel()); if (g.ok) return mano.classList.remove('ver');   // si se sigue con el botón, la manita no manda a tocar otra cosa
  const [c, d] = cs, x = c.x + c.w / 2, y = c.y + c.h / 2;
  const tipo = d ? 'arrastra' : els[0].closest?.('.celda') ? 'pulso' : 'flecha';
  mano.className = 'ver ' + tipo;
  mano.innerHTML = d ? MANO_SVG : tipo === 'flecha' ? FLECHA_G : '';
  const izq = x > a.width / ESC - 68, abajo = c.y < 58;
  mano.style.left = x + 'px'; mano.style.top = (tipo === 'flecha' ? abajo ? c.y + c.h : c.y : y) + 'px';
  if (tipo === 'flecha') mano.style.transform = `scale(${izq ? -1 : 1},${abajo ? -1 : 1})`;
  else mano.style.transform = '';
  if (!d || pocoMovimiento.matches) return;
  const fin = `translate(${d.x + d.w / 2 - x}px,${d.y + d.h / 2 - y}px)`;
  mano.animate([
    { transform: 'translate(4px,8px) scale(1.1)', opacity: 0 },
    { transform: 'translate(0,0) scale(1)', opacity: 1, offset: .14 },
    { transform: 'translate(0,0) scale(.88)', offset: .25 },
    { transform: fin + ' scale(.92)', offset: .7 },
    { transform: fin + ' scale(1.08)', opacity: 1, offset: .82 },
    { transform: fin + ' translateY(7px)', opacity: 0 }
  ], { duration: 1750, iterations: Infinity, easing: 'ease-in-out' });
}
// Construyendo, Majo va justo encima del panel; si ahí tapa más lo que se toca (o los botones del mueble) que arriba, sube debajo de los botones de arriba
function sobreGuia(y) {
  const a = $('app').getBoundingClientRect(), g = $('guia'), alto = g.offsetHeight, panel = $('obraAbajo').offsetHeight, rs = y ? [y] : []; g.style.setProperty('--altoObra', panel + 'px');
  if (!$('anillo').hidden) for (const b of $('anillo').querySelectorAll('[data-a]')) { const r = b.getBoundingClientRect(); if (r.width) rs.push([(r.top - a.top) / ESC, (r.bottom - a.top) / ESC]); }
  const tapa = y0 => rs.reduce((s, [p, q]) => s + Math.max(0, Math.min(q + 6, y0 + alto) - Math.max(p - 6, y0)), 0);
  const y0 = a.height / ESC - panel - 16 - alto, abajo = tapa(y0), arriba = tapa(($('comoBtn').getBoundingClientRect().top - a.top) / ESC + 54);
  // pantalla chiquita: no cabe en ninguno de los dos sitios; se corre el mapa, una vez por paso
  if (abajo && arriba && pasoL && corrido !== pasoL.id) { corrido = pasoL.id; OBRA.clase.correr(y0 - 8 - Math.max(...rs.map(r => r[1]))); return false; }
  return abajo > arriba;
}
// Desde el reloj de inicio.js: la luz sigue a lo suyo y sale el consejo que toque (uno a la vez, nunca con una ventana abierta)
function vidaGuia() {
  if (pideBajarRegalo()) return;
  if ($('sobreCapa') || S.tuto < 0 && !pasoGuia() && Object.keys(saliendo).length) { $('guia').classList.add('espera'); for (const id of ['luzG', 'manoG', 'rayaG']) $(id).classList.remove('ver'); luzDe = ''; return; }
  vidaLeccion();
  if (S.tuto < 0 && S.consejos) {
    if (consejo && !consejo.ok && !CUANDO[consejo.id]()) consejo.espera ? consejo = null : sigueGuia(consejo);   // espera: solo se aprende haciéndolo
    if (!consejo && !pasoL && !$('carga') && !enCuento() && !cambiando && !arr && !$('panel').classList.contains('ver') && !$('premio').classList.contains('ver'))
      consejo = CONSEJOS.find(x => !S.consejos.includes(x.id) && !(conCalma[x.id] > Date.now()) && CUANDO[x.id]() && (!x.senala || SENALA[x.senala]().some(e => e && e.offsetWidth))) || null;
  }
  dibujarGuia(); if (pasoGuia()) { practicaGuia(); ubicarGuia(); }
}
$('guia').addEventListener('click', e => {
  const g = pasoGuia(); if (!g) return; SON.toc();
  if (e.target.closest('.gSaltar')) { S.tuto = GUIA.length - 1; delete S.consejos; return sigueGuia(GUIA[S.tuto]); }   // ya sabe: el regalo de monedas igual, y sin consejos
  if (g.leccion) return tocaLeccion(e, g);
  if (e.target.closest('.ok') || g.ok && S.tuto < 0) sigueGuia(g);
  else if (S.tuto < 0) { conCalma[g.id] = Date.now() + CONSEJO_VUELVE; consejo = null; dibujarGuia(); }   // v3.96: tocarlo lo esconde un rato; antes se perdía para siempre sin haberlo hecho
});

// ---------- ¡Ya casi! (v3.67) ----------
// Con nada elegido, la barra de abajo dice lo que está más cerca de cumplirse (lo que falta anima más que lo que sobra). Al tocarla se abre lo suyo
const falta = n => `${n === 1 ? 'falta' : 'faltan'} <b>${n}</b>`;
const deUno = t => t.replace(/\b1 uniones/, '1 unión').replace(/\b1 (pedido|cosa|moneda|cofre)s/, '1 $1');
function yaCasi() {
  const l = [], pon = (hay, total, ico, txt, abre) => { if (total > 0 && hay < total) l.push({ p: hay / total, falta: total - hay, ico, txt: txt(total - hay), abre }); };
  pon(S.xp, xpNecesaria(), xpIco(), n => `Te ${falta(n)} para el nivel ${S.nivel + 1}`, 'nivel');
  if (EVENTOS_EXTRA.sellos && S.nivel >= MINI_DESDE && escalonPase() < PASE.length) pon(avanceTramo(), metaTramo(), icono('ticket'), n => `Te ${falta(n)} ${n===1?'sello':'sellos'} para otro premio`, 'pase');
  const V = miEvento(); if (V && V.ev.molde === 'carrera') { const P = pasosEvento(V.ev, V.E), k = P.findIndex(x => V.E.n < x), de = k > 0 ? P[k - 1] : 0; if (k >= 0) pon(V.E.n - de, P[k] - de, pic(V.ev.ficha, '🎈'), n => `Te ${falta(n)} para otro premio del evento`, 'evento'); }
  if (V && V.ev.molde === 'cava' && !acaboEvento(V) && V.E.palas) l.push({ p: .95, ico: pic('cava_pala', '⛏️'), txt: `Tienes <b>${V.E.palas}</b> ${V.E.palas === 1 ? 'pala' : 'palas'} para cavar en la playa`, abre: 'evento' });
  const t = tareaActual(); if (t && !progresoTarea(t).lista) pon(S.monedas, t.cuesta, pic('icono_tareas', '📋'), n => `Te ${falta(n)} ${monedaT()} para la tarea de ${t.quien === 'jugadora' ? 'Majo' : CLIENTES.find(q => q.id === t.quien).nombre.split(' ')[0]}`, 'tarea');
  if (S.nivel >= RESENA_DESDE) pon(S.res.n, RESENA_META(S.res.r), pic('icono_carita', '😊'), n => `Te ${falta(n)} ${n === 1 ? 'reseña' : 'reseñas'} para tu regalo`, 'resenas');
  for (const m of metasDeHoy().lista) if (METAS[m.t].premio.energia || METAS[m.t].premio.diamantes) pon(m.n, m.meta, pic(METAS[m.t].pic === 'xp' ? 'icono_energia' : METAS[m.t].pic[0], '🎯'), n => `Meta de hoy: ${deUno(METAS[m.t].txt(n)).toLowerCase()}`, '');
  // A un cliente le falta una sola cosa: cuánto lleva, según lo que cuesta cada una. Al tocar, su cadena con «Tenerlo ya»
  const E = S.pedidos.find(p => p && p.extra === 'encargo'); if (E) { const a = avanceEncargo(E), x = E.items.filter((_, k) => asignar(E)[k] < 0)[0];
    if (x) l.push({ p: Math.min(.99, a), ico: picDe({ t: 'obj', ...x }), txt: `El gran encargo va por <b>${Math.min(99, Math.floor(a * 100))} %</b>`, abre: `${x.c}_${x.l}` }); }
  for (const p of S.pedidos) { if (!p || p.items.length < 2 || p.extra) continue;
    const no = p.items.filter((_, k) => asignar(p)[k] < 0); if (no.length !== 1) continue;
    const todo = costoPedido(p.items), x = no[0]; l.push({ p: 1 - costoPedido(no) / todo, ico: picDe({ t: 'obj', ...x }), txt: `A <b>${CLIENTES[p.q].nombre}</b> solo le falta esto`, abre: `${x.c}_${x.l}` }); }
  return l.filter(x => x.p >= .5).sort((a, b) => b.p - a.p)[0];
}
const htmlYaCasi = x => `<button class="yaCasi" data-casi="${x.abre}">${x.ico}<span class="ycT"><b>¡Ya casi!</b><small>${x.txt}</small><i class="ycB"><i style="transform:scaleX(${x.p.toFixed(3)})"></i></i></span></button>`;
function tocaYaCasi(a) { SON.toc(); if (a === 'nivel') abrirPerfil(); else if (a === 'pase') abrirPase(); else if (a === 'evento') abrirEvento(); else if (a === 'historia') misionLista() ? contarMision() : abrirMisiones(); else if (a === 'tarea') abrirMisiones(); else if (a === 'resenas') abrirResenas(); else if (a) { const [c, l] = a.split('_'); abrirCadena(c, +l, true); } }
