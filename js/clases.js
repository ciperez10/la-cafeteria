// La Cafetería · las clases de construir (v3.96, pedido del dueño: «enseñar a construir, mover muebles, ponerlos, cómo comprar, las luces… a todos, a no ser que ya hayan construido»).
// No son una lista fija: cada cuarto de segundo se mira cómo está todo y de ahí sale el paso que sigue. Así nunca se traban: si ella se adelanta, se devuelve o toca otra cosa,
// Majo le dice lo que toca desde donde está. La dibuja js/guia.js (Majo, la luz y la manita). Textos y cuándo salen: CLASES en config.js. Prueba p_clases.
// leccion = la de ahora: { tema, k: la tarea que la pidió (null = la pidió ella con «?» o hay que cerrar las paredes), t: esa tarea, antes: cómo estaba todo, libre }
// S.clases = { sabe: { lo que ya aprendió }, no: cuántas veces dijo «Ahora no» } (se arma sola)
let leccion = null, pasoL = null, leccionNo = false, pasoVisto = '';
const sabeDe = () => (S.clases = S.clases || { sabe: {}, no: 0 }).sabe;
const enPanel = q => () => [document.querySelector('#obraPanel ' + q)], enAnillo = a => () => [document.querySelector(`#anillo [data-a="${a}"]`)], herramienta = h => () => [document.querySelector(`#obraHerr [data-h="${h}"]`)];
// Puntos del mapa como si fueran botones, para la luz y la manita
const punto = ([x, y]) => ({ offsetWidth: 1, closest: () => null, getBoundingClientRect: () => new DOMRect(x - 10, y - 10, 20, 20) });
const enMapa = pts => (pts || []).map(p => punto(OBRA.enPantalla(...p)));
// Un paso: qué dice (CLASES.txt[que]), qué se señala y lo demás (ok, hace, mapa, los {huecos} del texto)
const di = (que, senala, mas = {}) => ({ id: `${leccion.tema}:${que}:${mas.de || ''}`, txt: CLASES.txt[que].replace(/\{(\w+)\}/g, (_, k) => mas[k] ?? ''), senala: senala || (() => []), claro: enObra(), leccion: 1, ...mas });
const diMapa = (que, pts, mas) => di(que, () => enMapa(pts), { mapa: 1, pts, de: String(pts), ...mas });
const diFaltan = n => di('faltan', null, { n, de: n, monedas: monedaT(), ok: '¡A servir!', hace: () => { OBRA.salir(); cambiarModo(); } });

// ---------- Pedacitos que se repiten ----------
// Comprar y poner un mueble. ids = los que sirven (el primero que ya se pueda y alcance); vacío = el que ella quiera
function pasoMueble(ids) {
  const e = OBRA.clase.estado(), m = e.mano; if (m) return pasoMano(m); if (e.abre) return pasoAbre(e.abre);
  const si = ids.filter(OBRA.clase.abierto), id = si.find(x => OBRA.clase.precio(x) <= S.monedas); if (si.length && !id) return diFaltan(Math.min(...si.map(OBRA.clase.precio)) - S.monedas);
  if (e.herr !== 'muebles') return di('muebles', herramienta('muebles'));
  const g = id && CATEGORIAS.find(c => c.ids.includes(id));
  if (!e.cat) return g ? di('grupo', enPanel(`[data-cat="${g.id}"]`), { grupo: g.nombre, de: g.id }) : di('cualGrupo', enPanel('[data-cat="mesas"]'));
  if (g && e.cat !== g.id) return di('volver', enPanel('.volver'));
  return id ? di('carta', enPanel(`[data-mu="${id}"]`), { cosa: MUEBLES[id].nombre, de: id }) : di('cualCarta', enPanel('.carta:not(.cerrada)'));
}
function pasoMano(m) {   // ya lo tiene en la mano
  const d = MUEBLES[m.id];
  if (m.por) { const t = OBRA.clase.llevar(); return t ? diMapa('rojo', t, { por: m.por }) : di('rojo', null, { por: m.por, de: m.por }); }
  if (m.silla && OBRA.cuanto('mesas')) { if (!m.junto) return di('junto'); return m.mira ? di('silla', enAnillo('poner')) : di('girar', enAnillo('girar')); }
  if (leccion.tema === 'muebles' && m.nueva && !d.encima && !leccion.llevo) {   // el primero: antes del ✓, que pruebe a llevarlo con el dedo
    leccion.desde = leccion.desde || m.en; const t = leccion.desde === m.en && OBRA.clase.llevar(); if (t) return diMapa('arrastra', t); leccion.llevo = 1;
  }
  if (!m.nueva) {   // uno que ya estaba puesto: primero llevarlo, después girarlo, guardarlo o dejarlo
    const c = leccion; if (c.alzo !== m.n) { c.alzo = m.n; c.estaba = m.en; } const t = c.estaba === m.en && OBRA.clase.llevar();
    return t ? diMapa('lleva', t) : di(d.giros > 1 && !d.pared ? 'dejaG' : 'deja', enAnillo('poner'));
  }
  return di(d.encima ? 'encima' : d.techo ? 'techo' : d.pared ? 'pared' : 'poner', enAnillo('poner'));
}
const pasoAbre = a => a.por ? di('rojo', null, { por: a.por, de: a.por }) : di('llevaPuerta', enAnillo('poner'));
// Llegar a una parte de Obra; null = ya está ahí
const PARTES = { pared: 'Pared', puertas: 'Puertas y ventanas', pintar: 'Pintura', piso: 'Piso' };
function pasoObra(parte) {
  const h = OBRA.clase.estado().herr; if (h === parte) return null;
  return h === 'obra' ? di('parte', enPanel(`[data-ob="${parte}"]`), { parte: PARTES[parte], de: parte }) : PARTES[h] ? di('volver', enPanel('.volver')) : di('obra', herramienta('obra'));
}
function pasoCerrar() {   // el borde del piso que no tiene pared; null = no falta
  const o = OBRA.clase.orilla(); if (!o) return null;
  return S.monedas < PRECIO_OBRA.pared ? diFaltan(PRECIO_OBRA.pared - S.monedas) : pasoObra('pared') || diMapa('cierra', o);
}
// Quedó cerrada pero sin puerta a la calle: nadie puede entrar
const pasoEntrada = () => OBRA.clase.entrada() ? null : S.monedas < PRECIO_OBRA.puerta ? diFaltan(PRECIO_OBRA.puerta - S.monedas) : pasoObra('puertas') || di('entrada', enPanel('[data-ab="puerta"]'));
// ¿Ya hizo lo que se le enseña? Con tarea, cuando junta lo que pide; sin tarea, cuando cambió (clave de OBRA.clase.cuenta())
const yaPide = (c, k) => OBRA.cuanto(k) >= c.t.pide[k];
const cambio = (c, k) => OBRA.clase.cuenta()[k] !== c.antes[k];

// ---------- Las clases: cada una dice el paso que toca, o null si ya está ----------
const LECCIONES = {
  muebles(c) {
    if (c.t) { const id = Object.keys(c.t.pide).find(k => MUEBLES[k] && !yaPide(c, k)); return id ? pasoMueble([id]) : null; }
    return OBRA.clase.cuenta().cosas > c.antes.cosas ? null : pasoMueble([]);
  },
  mesas(c) {
    const e = OBRA.clase.estado(), mesas = OBRA.cuanto('mesas'), sillas = OBRA.cuanto('asientos'), q = c.t.pide; if (e.mano || e.abre) return pasoMueble([]);
    if (mesas >= (q.mesas || 0) && sillas >= (q.asientos || 0)) return null;
    // con la primera mesa puesta, se enseña a moverla (si en vez de eso busca otra cosa, se sigue)
    if (mesas === 1 && !sillas && !sabeDe().mover) {
      const m = OBRA.clase.mueble(true); if (m && !c.alzo) return diMapa('mover', m);
      if (c.alzo) sabeDe().mover = 1;
    }
    const s = OBRA.clase.sillaSuelta(); if (s && mesas) return diMapa('suelta', s);
    return pasoMueble(sillas < mesas ? ['silla'] : mesas < (q.mesas || 0) || sillas >= mesas * 2 ? ['mesa', 'mesa_cuadrada'] : ['silla']);
  },
  mover(c) {
    const e = OBRA.clase.estado(), m = OBRA.clase.mueble(); if (e.mano || e.abre) return pasoMueble([]);
    if (c.alzo) return null; if (!m && !OBRA.clase.cuenta().cosas) return pasoMueble([]);
    return ['mirar', 'muebles', 'obra'].includes(e.herr) ? diMapa('cualMover', m || []) : di('mirar', herramienta('mirar'));
  },
  paredes(c) {
    const e = OBRA.clase.estado(), falta = e.abre ? pasoAbre(e.abre) : pasoCerrar() || pasoEntrada(); if (falta) return falta;
    if (!c.libre || cambio(c, 'paredes')) return null;
    return S.monedas < PRECIO_OBRA.pared * 3 ? diFaltan(PRECIO_OBRA.pared * 3 - S.monedas) : pasoObra('pared') || diMapa('levanta', OBRA.clase.rincon() || OBRA.clase.rayas());
  },
  puertas(c) {
    const e = OBRA.clase.estado(); if (e.abre) return pasoAbre(e.abre);
    if (c.t ? yaPide(c, 'ventanas') : cambio(c, 'puertas')) return null;
    if (S.monedas < PRECIO_OBRA.ventana) return diFaltan(PRECIO_OBRA.ventana - S.monedas);
    return pasoObra('puertas') || (c.t ? di('ventana', enPanel('[data-ab="ventana"]')) : di('cualPuerta', enPanel('[data-ab="ventana"]')));
  },
  pintar(c) {
    if (c.t ? yaPide(c, 'pintada') : cambio(c, 'colores')) return null;
    return S.monedas < PRECIO_OBRA.pintura ? diFaltan(PRECIO_OBRA.pintura - S.monedas) : pasoObra('pintar') || diMapa('pinta', OBRA.clase.pintar());
  },
  piso(c) {   // primero el piso; después se cierra y, si quedó una pared en medio o sin puerta a la calle, se abre el paso
    const e = OBRA.clase.estado(); if (e.abre) return pasoAbre(e.abre);
    if (c.t ? !yaPide(c, 'piso') : !cambio(c, 'piso')) return S.monedas < PRECIO_OBRA.piso ? diFaltan(PRECIO_OBRA.piso - S.monedas) : pasoObra('piso') || diMapa('ponPiso', OBRA.clase.piso());
    const p = S.monedas >= PRECIO_OBRA.pared && pasoCerrar() || null, m = !p && OBRA.clase.sinPaso(); if (!m) return p || pasoEntrada();
    return e.herr === 'quitar' ? diMapa('paso', m) : di('quitar', herramienta('quitar'));
  },
  luces(c) {
    const e = OBRA.clase.estado(), n = OBRA.cuanto('luces'); if (e.mano || e.abre) return pasoMueble([]);
    if (n > c.antes.luces && !c.vioNoche) {   // la primera se estrena de noche
      if (!c.noche) { c.noche = OBRA.clase.yaNoche() ? 'yaNoche' : 'noche'; if (c.noche === 'noche') OBRA.clase.noche(true); }
      return di(c.noche, null, { ok: '¡Qué lindo!', hace: () => { c.vioNoche = 1; OBRA.clase.noche(false); } });
    }
    return (c.t ? yaPide(c, 'luces') : n > c.antes.luces) ? null : pasoMueble(['lampara', 'globo_piso', OBRA.cuanto('mesas') ? 'vela_mesa' : 'aplique']);
  },
  terreno(c) {
    if (c.t ? yaPide(c, 'terrenos') : cambio(c, 'terrenos')) return null;
    const n = OBRA.clase.terreno() - S.monedas; if (n > 0) return diFaltan(n);
    return di('cartel', () => { const p = OBRA.clase.cartel(); return p ? [punto(p)] : []; }, { mapa: 1, alVer: OBRA.clase.verTerrenos });
  },
  bano(c) {
    if (OBRA.clase.cuenta().banos > c.antes.banos) return null;
    const e = OBRA.clase.estado(), falta = OBRA.clase.bano().filter(x => !x[2]).map(x => x[0]); if (e.mano || e.abre) return pasoMueble([]);
    if (falta[0] === 'pared') return S.monedas < PRECIO_OBRA.pared * 2 ? diFaltan(PRECIO_OBRA.pared * 2 - S.monedas) : pasoObra('pared') || diMapa('cuartico', OBRA.clase.rincon());
    if (falta[0] === 'puertas') return S.monedas < PRECIO_OBRA.puerta ? diFaltan(PRECIO_OBRA.puerta - S.monedas) : pasoObra('puertas') || di('puerta', enPanel('[data-ab="puerta"]'));
    return falta.length ? pasoMueble([falta[0]]) : null;
  },
};

// ---------- Qué toca ahora ----------
function pasoLeccion() {
  const c = leccion, t = c.k != null && S.tarea === c.k ? c.t : null, lista = t && progresoTarea(t).lista, deja = { alEmpezar: 1 };   // t: la tarea, mientras no la cobre
  if (!enCafe() && c.tema === 'paredes') return S.tarea > CLASES.abierta || OBRA.clase.cerrado() ? acabaLeccion() : di('ir', () => [$('modoBtn')], deja);
  if (!enCafe()) return !t ? acabaLeccion() : lista ? di('cobraL', () => [$('libretaBtn')], deja) : S.monedas >= t.cuesta ? di('libreta', () => [$('libretaBtn')], deja) : null;
  if (!enObra()) {
    if (c.libre || c.fin || (c.k != null && !t)) return acabaLeccion();
    if (S.consejos && !S.consejos.includes('camino') && CUANDO.camino()) return null;   // primero el caminito
    return lista ? di('cobrar', () => [$('tareasBtn')], deja) : t && S.monedas < t.cuesta ? null : di('construir', () => [$('construirBtn')], { ...deja, porque: CLASES.porque[c.tema] });
  }
  const p = LECCIONES[c.tema](c); if (p) return p;
  const sabe = sabeDe(); if (!lista) c.fin = 1; if (!sabe[c.tema]) { sabe[c.tema] = 1; guardar(); }
  if (lista) return di('cobrar', () => [$('obraTarea')]);
  if (c.libre) return di('sabe', null, { ok: '¡Qué bien!', hace: acabaLeccion });
  if (!sabe.vista && OBRA.clase.cerrado()) return di('vista', () => [$('paredesBtn')], { ok: '¡Entendido!', hace: () => { sabe.vista = 1; guardar(); } });
  if (c.tema !== 'paredes' && !OBRA.clase.cerrado() && S.tarea <= CLASES.abierta) { leccion = { tema: 'paredes', k: null, antes: OBRA.clase.cuenta() }; return pasoLeccion(); }
  return di('listo', () => [$('bListo')]);
}
function acabaLeccion() { if (leccion) OBRA.clase.noche(false); leccion = null; return null; }
function daLeccion(tema, mas = {}) { leccion = { tema, k: null, antes: OBRA.clase.cuenta(), ...mas }; pasoVisto = ''; }
// ¿Hace falta una clase? La tarea de ahora pide algo que nunca ha hecho, o la cafetería está sin cerrar
function buscaLeccion() {
  if (!GUIA_ACTIVA || leccionNo || S.tuto >= 0 || (S.clases || { no: 0 }).no >= CLASES.no || consejo || enCuento() || cambiando || $('carga') || $('panel').classList.contains('ver') || $('premio').classList.contains('ver')) return;
  const t = tareaActual(), nunca = t && Object.keys(t.pide).find(k => CLASES.de[k] && OBRA.cuanto(k) <= (CLASES.trae[k] || 0));
  if (nunca && (enObra() || estadoTarea() === 'alcanza')) return daLeccion(CLASES.de[nunca], { k: S.tarea, t });
  if (!sabeDe().paredes && S.tarea <= CLASES.abierta && !OBRA.clase.cerrado() && S.monedas >= PRECIO_OBRA.pared) daLeccion('paredes');
}
// Desde vidaGuia(), 4 veces por segundo
function vidaLeccion() {
  if (!leccion) buscaLeccion();
  pasoL = leccion && S.tuto < 0 && !enCuento() && !cambiando ? pasoLeccion() : null;
  const id = pasoL ? pasoL.id : ''; if (id === pasoVisto) return; pasoVisto = id; if (!pasoL || !enObra()) return;
  // la tarjeta que se señala se acerca al medio del panel; el sitio del mapa, a la vista
  if (pasoL.alVer) return pasoL.alVer(); if (pasoL.mapa) return OBRA.clase.ver(pasoL.pts);
  const p = $('obraPanel'), b = senalados(pasoL)[0]; if (b && p.contains(b)) { const r = b.getBoundingClientRect(), q = p.getBoundingClientRect(); if (r.left < q.left + 8 || r.right > q.right - 8) p.scrollLeft += (r.left + r.right - q.left - q.right) / 2 / ESC; }
}
function tocaLeccion(e, g) {
  if (e.target.closest('.gNo')) { if (!leccion.libre) { sabeDe(); S.clases.no++; leccionNo = true; guardar(); } acabaLeccion(); }
  else if (e.target.closest('.ok')) g.hace(); else return;
  vidaGuia();
}
// Mientras el dedo mueve algo en el mapa, Majo casi no se ve
$('lienzo').addEventListener('pointerdown', () => document.body.classList.add('conDedoG'));
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => document.body.classList.remove('conDedoG'));

// ---------- «¿Cómo se hace?»: el botón «?» mientras se construye ----------
function abrirClases() {
  const sabe = sabeDe();
  $('panel').innerHTML = `<div class="caja clasesV"><button class="cerrar" title="Cerrar">✕</button><h2>¿Cómo se hace?</h2><div class="sub">Escoge y te lo enseño</div>
    <div class="clasesL">${CLASES.temas.map(([id, n, mi]) => `<button data-clase="${id}"><canvas width="128" height="128" data-mi="${mi}"></canvas><b>${n}</b>${sabe[id] ? icono('tarea_lista') : ''}</button>`).join('')}</div></div>`;
  $('panel').querySelectorAll('canvas').forEach(OBRA.clase.miniatura); $('panel').classList.add('ver'); SON.toc();
}
$('comoBtn').addEventListener('click', abrirClases);
$('panel').addEventListener('click', e => {
  const b = e.target.closest('[data-clase]'); if (!b) return;
  SON.toc(); $('panel').classList.remove('ver'); acabaLeccion(); daLeccion(b.dataset.clase, { libre: 1 }); vidaGuia();
});
