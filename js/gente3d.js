// La Cafetería · la gente en 3D: Majo y Christian (v3.98), Mary y Heriberto (v3.99), Odilio, Mayer, Fiorella y Laura (v4.01). En el mundo salen de cuadros hechos en Blender con sus movimientos y sus caras originales (taller/personajes/pareja_3d).
// Respiran, parpadean, caminan sin resbalar, se sientan y se levantan de verdad, saludan, conversan y ponen cara de lo que pasa. Solo en el mundo: nunca en fotos, portada ni ventanas (regla del dueño)
// También la ronda: quien atiende sale del mostrador, le habla a un cliente en su mesa y vuelve (RONDA en config.js). Nada de esto da premios ni se guarda
// HOJAS3D (js/gente3d_hojas.js, la escribe armar.py): quién → hoja → f = su dibujo, w y h = un cuadro, c = cuántos por fila, x e y = dónde pisa, e = px del mundo por px del dibujo,
// de: movimiento → [primer cuadro, cuántos, lo que dura entero en ms (caminando, en metros), 1 = ida y vuelta]
const en3D = id => !!HOJAS3D[idPaseo(id)], de3D = id => HOJAS3D[idPaseo(id)];
const hojaPaso = id => en3D(id) ? de3D(id).paso.f : 'camina_' + id;
// Una sola hoja para todo el turno. La escala y el punto de apoyo coinciden con la pose de pie.
const TURNO_MAJO = { f: 'turno_majo_049df5', w: 175, h: 292, c: 9, x: 55, y: 284, e: .2487,
  de: { limpia: [0, 18, 1800], cafe: [18, 18, 2250], dorso: [36, 18, 1800] } };
const SERVICIO3D = {
  majo: {"f": "servicio_majo_f1ea3a", "w": 124, "h": 187, "x": 62, "y": 162, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  christian: {"f": "servicio_christian_ff0604", "w": 120, "h": 198, "x": 60, "y": 173, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  heriberto: {"f": "servicio_heriberto_91e2ee", "w": 120, "h": 191, "x": 60, "y": 166, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  mary: {"f": "servicio_mary_4e156a", "w": 120, "h": 186, "x": 60, "y": 162, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  mayer: {"f": "servicio_mayer_74f5ba", "w": 120, "h": 187, "x": 60, "y": 163, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  odilio: {"f": "servicio_odilio_145406", "w": 120, "h": 192, "x": 60, "y": 167, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  fiorella: {"f": "servicio_fiorella_0ae4bd", "w": 120, "h": 187, "x": 60, "y": 163, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  laura: {"f": "servicio_laura_d3acbb", "w": 120, "h": 185, "x": 60, "y": 160, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  jose: {"f": "servicio_jose_459804", "w": 120, "h": 199, "x": 60, "y": 174, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  erito: {"f": "servicio_erito_890228", "w": 120, "h": 197, "x": 60, "y": 172, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  cano: {"f": "servicio_cano_076f4d", "w": 120, "h": 197, "x": 60, "y": 172, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  yaneth: {"f": "servicio_yaneth_899bf9", "w": 120, "h": 197, "x": 60, "y": 172, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  gabriella: {"f": "servicio_gabriella_dcfbce", "w": 120, "h": 192, "x": 60, "y": 168, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  sasha: {"f": "servicio_sasha_b93e03", "w": 120, "h": 187, "x": 60, "y": 162, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  mayi: {"f": "servicio_mayi_99adb8", "w": 120, "h": 189, "x": 60, "y": 165, "e": 0.3553, "c": 8, "de": {"pose": [0, 5], "taza": [5, 8], "come": [13, 8], "tazaA": [21, 8], "comeA": [29, 8]}},
  bandeja: {"f": "servicio_bandeja_7fb8d7", "w": 164, "h": 213, "x": 82, "y": 201, "e": 0.3553, "c": 8, "de": {"va": [0, 16], "vaA": [16, 16], "sirve": [32, 7], "sirveA": [39, 7]}},
};
const COSTUMBRES3D = {
  fiorella: {"f": "costumbre_fiorella_cb61ea", "w": 138, "h": 185, "x": 69, "y": 161, "e": 0.3553, "c": 6, "de": {"selfie": [0, 6], "selfieA": [6, 6], "video": [12, 6], "videoA": [18, 6]}},
  jose: {"f": "costumbre_jose_dc11d7", "w": 112, "h": 199, "x": 56, "y": 174, "e": 0.3553, "c": 6, "de": {"musica": [0, 6], "musicaA": [6, 6], "juego": [12, 6], "juegoA": [18, 6]}},
  laura: {"f": "costumbre_laura_b1bf46", "w": 115, "h": 185, "x": 58, "y": 160, "e": 0.3553, "c": 6, "de": {"libro": [0, 6], "libroA": [6, 6]}},
  christian: {"f": "costumbre_christian_2ff5c1", "w": 142, "h": 197, "x": 71, "y": 172, "e": 0.3553, "c": 6, "de": {"ramo": [0, 6], "ramoA": [6, 6], "ayuda": [12, 6], "ayudaA": [18, 6]}},
  cano: {"f": "costumbre_cano_61dde6", "w": 74, "h": 208, "x": 51, "y": 201, "e": 0.3553, "c": 6, "de": {"grano": [0, 6]}},
  mayer: {"f": "costumbre_mayer_c3113c", "w": 85, "h": 205, "x": 52, "y": 199, "e": 0.3553, "c": 6, "de": {"palmas": [0, 6]}},
  mary: {"f": "costumbre_mary_92aae2", "w": 89, "h": 203, "x": 54, "y": 197, "e": 0.3553, "c": 6, "de": {"recibe": [0, 6]}},
  mesa: {"f": "costumbre_mesa_cdcfec", "w": 140, "h": 140, "x": 105, "y": 231, "e": 0.3553, "c": 6, "de": {"paloma": [0, 6], "coco": [6, 1], "tarta": [7, 1], "plato": [8, 1], "servido": [9, 1], "miga": [10, 1]}},
};
const hojasPersonas = new Set([...Object.values(COSTUMBRES3D).map(h => h.f), TURNO_MAJO.f, ...Object.values(SERVICIO3D).map(h => h.f), ...Object.values(HOJAS3D).flatMap(H => Object.values(H).map(h => h.f))]);
const es3D = f => hojasPersonas.has(f);
// Un cuadro en el mundo. n = por dónde va el movimiento (0 a 1; ver de); false = su hoja todavía no llega
function pinta3D(m, id, hoja, mov, n, u, v, { h = 0, espejo = false, sombra = 1 } = {}) {
  const H = hoja === 'costumbre' ? COSTUMBRES3D[id] : hoja === 'servicio' ? SERVICIO3D[idPaseo(id)] : hoja === 'bandeja' ? SERVICIO3D.bandeja : hoja === 'turno' ? TURNO_MAJO : de3D(id)[hoja], im = m.foto(H.f); if (!im) return false;
  const [k0, cuantos, , vuelve] = H.de[mov], r = n - Math.floor(n), k = k0 + Math.min(cuantos - 1, Math.floor((vuelve ? 1 - Math.abs(1 - 2 * r) : r) * cuantos)), { c, P } = m, [x, y] = P(u, v, h);
  if (sombra) sombra3D(m, u, v, sombra);
  c.save(); c.translate(x, y); if (espejo) c.scale(-1, 1);
  c.drawImage(im, k % H.c * H.w, Math.floor(k / H.c) * H.h, H.w, H.h, -H.x * H.e, -H.y * H.e, H.w * H.e, H.h * H.e); c.restore(); return true;
}
function sombra3D(m, u, v, al) { const { c, P } = m, [x, y] = P(u, v); c.beginPath(); c.ellipse(x, y, 13, 5.2, 0, 0, 2 * Math.PI); c.fillStyle = `rgba(60,40,20,${.18 * al})`; c.fill(); }
// ---------- De pie ----------
// gestoM: lo que está haciendo quien atiende: 'saluda', 'habla' o 'contenta'
const gestoM = { que: '', t0: 0, ya: 0 };
function gesto3D(que, espera = 0) {
  const t = Date.now(), H = de3D(encargado()); if (!H || pocoMovimiento.matches || t < gestoM.ya) return;
  m3foto(H.gestos.f); Object.assign(gestoM, { que, t0: t + espera, ya: t + espera + H.gestos.de[que][2] });
}
const m3foto = id => OBRA.fotoGesto(id);   // usa la misma imagen que el lienzo
const gestoAhora = t => { const H = gestoM.que && de3D(encargado()), a = H && (t - gestoM.t0) / H.gestos.de[gestoM.que][2]; return H && a >= 0 && a < 1 ? a : -1; };
// gesto y desde: lo que hace quien no atiende (saludar al pasar, comentar un mueble) y cuándo empezó · hacia: −1 o 1, el lado de la pantalla al que mira (0 = el suyo)
function dePie3D(m, id, u, v, { gesto = '', desde = 0, hacia = 0, deEspaldas = false } = {}) {
  const t = Date.now(), H = de3D(id), mio = idPaseo(id) === idPaseo(encargado()), dura = H.pie.de.pie[2], o = { espejo: !!hacia && hacia !== H.pie.mira };
  let a = mio ? gestoAhora(t) : gesto ? (t - desde) / H.gestos.de[gesto][2] : -1, acabo = mio ? gestoM.ya : gesto ? desde + H.gestos.de[gesto][2] : 0; if (mio) gesto = gestoM.que;
  if (posaParaFoto(id) && H.gestos.de.saluda && pinta3D(m, id, 'gestos', 'saluda', .38, u, v, o)) return true;
  if (!m.quieto && a >= 0 && a < 1 && pinta3D(m, id, 'gestos', gesto, a, u, v, o)) return true;
  const n = m.quieto ? 0 : (t - acabo) / dura + (gesto === 'contenta' ? 0 : .5);   // el gesto termina como sigue respirando: sin brincos
  if (deEspaldas) return pinta3D(m, id, 'pie', 'atras', n, u, v, { espejo: hacia < 0 });
  return pinta3D(m, id, 'pie', 'pie', n, u, v, o);
}
const camina3D = (m, id, u, v, s, atras, espejo) => pinta3D(m, id, 'paso', atras ? 'atras' : 'frente', s / de3D(id).paso.de.frente[2], u, v, { espejo });
// ---------- En la silla ----------
// Al llegar se sienta y al irse se levanta (js/pasos.js: g.sento y g.sube = cuándo empezó). Sentado respira y, de frente, pone cara de lo que pasa
const CARAS3D = { cada: 2600, risa: 3, guino: 2, de: 23 };   // cada cuánto puede cambiar de cara solo, y cuántas veces de cada 23 se ríe o guiña el ojo (cada quien a su hora)
function cara3D(id, g, t) {
  if (queja && queja.id === id) return queja.que === 'ya' ? 'risa' : 'duda';
  if (g && g.dice && t < g.diceT + 1500 && !(t < g.diceDe)) return t < g.diceT ? 'habla' : 'risa';
  const x = t / CARAS3D.cada + Object.keys(HOJAS3D).indexOf(id) / 4, k = Math.floor(x) * 7 % CARAS3D.de; return k < CARAS3D.risa ? 'risa' : k < CARAS3D.risa + CARAS3D.guino && x % 1 < .42 ? 'guino' : '';
}
const cuandoG = { sento: 'sienta', sube: 'para' };
const moviendo3D = (id, g, t) => { if (!g || !en3D(id)) return null; for (const k of ['sube', 'sento']) if (g[k] && t >= g[k]) { const mov = cuandoG[k], a = (t - g[k]) / de3D(id).sienta.de[mov][2]; if (a < 1 || k === 'sube') return [mov, Math.min(.999, a)]; } return null; };
// El reloj de cada silla sincroniza los utensilios y lo que queda en la mesa.
function merienda(id, t) {
  const g = andando.get(id);
  if (!g || g.sale || g.ruta || g.visto[0] !== 's') return;
  if (!g.plato) {
    const mesa = OBRA.mesaDe(+g.visto.slice(1));
    if (mesa == null) return;
    g.plato = { mesa, desde: t, pausa: id.length * 401 + (id.charCodeAt(0) % 5) * 630 };
  }
  const p = g.plato, reloj = t - p.desde - p.pausa, fase = reloj % 8600;
  p.tipo = reloj >= 0 && fase < 2450 && !posaParaFoto(id) && SERVICIO3D[id] ? (Math.floor(reloj / 8600) % 2 ? 'come' : 'taza') : '';
  p.n = Math.min(.999, fase / 930, (2450 - fase) / 1030);
  return p;
}
function sentado3D(m, id, u, v, g3, atras, espejo) {
  const t = Date.now(), H = de3D(id), g = andando.get(id), lado = atras ? '_atras' : '', h = H.silla.alto, x = m.quieto ? null : moviendo3D(id, g, t);
  if (x) {   // sentándose o levantándose: los pies, delante de la silla
    const [mov, a] = x, b = mov === 'sienta' ? Math.min(1, a / .75) : 1 - Math.min(1, a / .75), [fu, fv] = pies3D([u, v], g3);
    if (b < 1) sombra3D(m, fu, fv, 1 - b);
    if (pinta3D(m, id, 'sienta', mov + lado, a, u, v, { h: h * b * b * (3 - 2 * b), espejo, sombra: 0 })) return true;
  }
  const o = { h, espejo, sombra: 0 }, cara = m.quieto || atras ? '' : cara3D(id, g, t), d = de3D(id).caras.de[cara];
  if (!atras && posaParaFoto(id) && SERVICIO3D[id] && pinta3D(m, id, 'servicio', 'pose', Math.min(.999, (t - posando.t0) / 350), u, v, o)) return true;
  const p = !m.quieto && !m.construye && merienda(id, t);
  if (p && p.tipo && pinta3D(m, id, 'servicio', p.tipo + (atras ? 'A' : ''), p.n, u, v, o)) return true;
  if (p && !posaParaFoto(id) && ocioMesa(m, id, p, t, u, v, o, atras)) return true;
  return d && pinta3D(m, id, 'caras', cara, t / d[2], u, v, o) || pinta3D(m, id, 'silla', atras ? 'atras' : 'frente', m.quieto ? 0 : t / H.silla.de.frente[2], u, v, o);
}
const pies3D = ([u, v], [fu, fv]) => [u + fu * PIES3D, v + fv * PIES3D], PIES3D = .34;   // sentado, los pies quedan a esta distancia del centro de la silla

// ---------- La ronda: quien atiende sale a una mesa ----------
let ronda = null, proximaRonda = 0;   // { id, con (a quién), fase: 'va' | 'habla' | 'vuelve', ruta, largo, t0, u, v, dice, hasta, x }
const enRonda = () => !!ronda;
let proximoCafe = 0, tocaLimpiar = false;
function olvidaRonda() { ronda = null; proximaRonda = proximoCafe = proximaCharla = 0; tocaLimpiar = false; }
function preparaCafe(m, id, [u, v], frente, ahora) {
  if (!frente || m.quieto || m.construye || idPaseo(id) !== 'majo' || VISITA || S.tuto >= 0 || $('carga')) return false;
  if (!proximoCafe) proximoCafe = ahora + 3900;
  const t = (ahora - proximoCafe) / TURNO_MAJO.de.cafe[2];
  if (t >= 1 || gestoAhora(ahora) >= 0) { proximoCafe = ahora + 16000; return false; }
  if (t < 0) return false;
  return pinta3D(m, id, 'turno', 'cafe', t, u + .5, v + .5, { espejo: frente[0] - u < frente[1] - v });
}
// Alterna saludos y limpieza. Solo camina por el suelo libre, hasta el borde de la mesa.
function irALimpiar(m, majo, de, ahora) {
  if (!m.foto(TURNO_MAJO.f)) return false;
  const mesas = S.obra.cosas.filter(k => MUEBLES[k.id].mesa), inicio = Math.floor(Math.random() * mesas.length);
  for (let i = 0; i < mesas.length; i++) {
    const k = mesas[(i + inicio) % mesas.length], sitio = OBRA.alLadoDe(k.n);
    if (!sitio) continue;
    const [a, b] = sitio, du = k.u - a, dv = k.v - b;
    if (Math.abs(du) + Math.abs(dv) !== 1) continue;
    const u = a + .5, v = b + .5, ruta = OBRA.ruta(de, [u, v]), largo = ruta && largoDe(ruta);
    if (!largo || largo < .8 || largo > RONDA.lejos) continue;
    ronda = { id: 'majo', labor: du + dv > 0 ? 'limpia' : 'dorso', hacia: Math.sign(du - dv), mesa: k.n,
      fase: 'va', ruta, largo, t0: 0, pidio: ahora, u, v, casa: majo.join() };
    return true;
  }
  return false;
}
const citaRonda = ahora => { const [a, b] = RONDA.cada; proximaRonda = ahora + (a + Math.random() * (b - a)) * 1000; };
function llevarBandeja(m, majo, de, gente, ahora) {
  if (!m.foto(SERVICIO3D.bandeja.f)) return false;
  for (const [con, g] of gente) {
    if (g.sale || g.ruta) continue;
    const mesa = OBRA.mesaDe(+g.visto.slice(1)), k = S.obra.cosas.find(q => q.n === mesa);
    const sitio = k && OBRA.alLadoDe(mesa);
    if (!sitio) continue;
    const [a, b] = sitio, du = k.u - a, dv = k.v - b, u = a + .5, v = b + .5;
    if (Math.abs(du) + Math.abs(dv) !== 1) continue;
    const ruta = OBRA.ruta(de, [u, v]), largo = ruta && largoDe(ruta);
    if (!largo || largo < .8 || largo > RONDA.lejos) continue;
    ronda = { id: 'majo', con, mesa, servir: true, dorso: du + dv < 0, lado: du - dv,
      fase: 'va', ruta, largo, t0: 0, pidio: ahora, u, v, casa: majo.join() };
    return true;
  }
  return false;
}
function traeCafe(m, r, ahora, s) {
  const { u, v, du, dv } = r.x;
  if (r.fase === 'va') {
    const atras = dv < -.01 || (Math.abs(dv) <= .01 && du < 0);
    return pinta3D(m, r.id, 'bandeja', atras ? 'vaA' : 'va', s / de3D(r.id).paso.de.frente[2], u, v, { espejo: Math.abs(du) > Math.abs(dv) });
  }
  if (r.fase === 'habla' && ahora - r.t0 < 950) return pinta3D(m, r.id, 'bandeja', r.dorso ? 'sirveA' : 'sirve',
    Math.min(.999, (ahora - r.t0) / 830), u, v, { espejo: r.dorso ? r.lado < 0 : r.lado > 0 });
  return false;
}
function pensarRonda(m, majo, ahora) {
  if (!proximaRonda || proximaRonda > ahora + 9e6) proximaRonda = ahora + RONDA.primera * 1000;
  if (majo && !tocaLimpiar && !VISITA && S.tuto < 0 && !$('carga') && ahora >= proximaRonda - 3500 && idPaseo(encargado()) === 'majo') m.foto(SERVICIO3D.bandeja.f);
  if (ahora < proximaRonda || !majo || VISITA || S.tuto >= 0 || $('carga') || !nadaAbierto() || gestoAhora(ahora) >= 0) return;
  citaRonda(ahora);
  const id = idPaseo(encargado()), de = [majo[0] + .5, majo[1] + .5], gente = [...andando].filter(([q, g]) => g.visto[0] === 's' && q !== id && !(queja && queja.id === q)).sort(() => Math.random() - .5);
  if (id === 'majo' && (tocaLimpiar || !gente.length) && irALimpiar(m, majo, de, ahora)) return;
  if (id === 'majo' && Math.random() < .5) gente.sort(([a], [b]) => (b === 'christian') - (a === 'christian'));
  if (id === 'majo' && llevarBandeja(m, majo, de, gente, ahora)) {
    if (ronda.con === 'christian') {
      const otro = gente.find(([q, g]) => q !== ronda.con && !g.sale && !g.ruta && OBRA.mesaDe(+g.visto.slice(1)) === ronda.mesa);
      if (Math.random() < .28) ronda.detalle = 'ramo';
      else if (otro) { ronda.detalle = 'ayuda'; }
    }
    return;
  }
  for (const [con, g] of gente.slice(0, 4)) {
    const sitio = OBRA.alLadoDe(+g.visto.slice(1)), ruta = sitio && OBRA.ruta(de, [sitio[0] + .5, sitio[1] + .5]), largo = ruta ? largoDe(ruta) : 0; if (!ruta || largo < .8 || largo > RONDA.lejos) continue;
    ronda = { id, con, fase: 'va', ruta, largo, t0: 0, pidio: ahora, u: sitio[0] + .5, v: sitio[1] + .5, casa: majo.join() }; return;
  }
  proximaRonda = ahora + 6000;   // nadie sentado todavía (o no hay por dónde llegar): vuelve a mirar pronto
}
// Devuelve true si quien atiende anda por el salón (entonces no se pinta detrás del mostrador)
function pasoRonda(m, majo, ahora, ag, lista, hayGente, firma) {
  if (m.quieto || m.construye || !majo || (ronda && (ronda.casa !== majo.join() || ronda.id !== idPaseo(encargado())))) { ronda = null; return false; }
  if (!ronda) pensarRonda(m, majo, ahora);
  const r = ronda; if (!r) return false;
  if (!r.t0) { if (!m.foto(hojaPaso(r.id))) { if (ahora - r.pidio > 5000) ronda = null; return false; } r.t0 = ahora; }
  if (ahora - (r.visto || ahora) > 4000) { ronda = null; return false; } r.visto = ahora;   // el juego estuvo tapado: ya volvió
  let s = (ahora - r.t0) / 1000 * RONDA.paso, x = r.fase !== 'habla' && enRuta(r.ruta, s);
  if (r.fase === 'va' && !x && r.labor) {
    Object.assign(r, { fase: 'habla', t0: ahora, hasta: ahora + TURNO_MAJO.de[r.labor][2] * 2 });
  } else if (r.fase === 'va' && !x) {
    const g = andando.get(r.con); Object.assign(r, { hacia: g && (g.u - g.v) - (r.u - r.v) < 0 ? -1 : 1, fase: 'habla', t0: ahora, hasta: ahora + RONDA.habla * 1000, dice: RONDA.dice[azar(0, RONDA.dice.length - 1)] });
    if (r.servir) {
      r.dice = '¡Café recién hecho!';
      if (g && OBRA.mesaDe(+g.visto.slice(1)) === r.mesa) g.plato = { mesa: r.mesa, desde: ahora + 920, pausa: 2900 };
    }
    if (en3D(r.id)) { gestoM.ya = 0; gesto3D('habla'); }
    if (g && g.visto) { g.dice = RONDA.responde[azar(0, RONDA.responde.length - 1)]; g.diceT = ahora + RONDA.habla * 1000 + 900; g.diceDe = ahora + (r.servir ? 2150 : 1300); }
    if (g && r.detalle && !g.sale && OBRA.mesaDe(+g.visto.slice(1)) === r.mesa) {
      const flores = r.detalle === 'ramo';
      g.dice = flores ? 'Son para ti, Majo' : '¡Yo te ayudo!';
      g.diceDe = ahora + 950; g.diceT = ahora + 2360;
      r.dice = flores ? '¡Qué lindas flores!' : '¡Gracias, Christian!';
      r.diceDe = ahora + 2280; r.hasta = ahora + 4100;
    }
    SON.globito();
  }
  if (r.fase === 'habla' && ahora > r.hasta) {
    const ruta = OBRA.ruta([r.u, r.v], [majo[0] + .5, majo[1] + .5]); if (!ruta) { ronda = null; return false; }
    tocaLimpiar = r.id === 'majo' && !r.labor;
    Object.assign(r, { fase: 'vuelve', ruta, largo: largoDe(ruta), t0: ahora, dice: '' }); s = 0;
  }
  if (r.fase === 'vuelve') { x = enRuta(r.ruta, s); if (!x) { ronda = null; citaRonda(ahora); return false; } }
  const habla = r.fase === 'habla'; r.x = habla ? { u: r.u, v: r.v, du: 0, dv: 1, quieta: true } : x;
  const { u, v } = r.x, dentro = m.adentro(u, v), [px, py] = m.P(u, v);
  if (dentro) { hayGente.push([u, v, ag]); firma.push('ronda' + (habla ? 'q' + Math.floor(ahora / 90) : Math.round(u * 6) + ',' + Math.round(v * 6))); }
  lista.push({ k: u + v + .013, o: 2, dentro, mundo: dentro ? 0 : 1, f: () => {
    m.c.save(); m.c.globalAlpha *= ag;
    const limpia = habla && r.labor && pinta3D(m, r.id, 'turno', r.labor, (ahora - r.t0) / TURNO_MAJO.de[r.labor][2], u, v, { espejo: r.hacia < 0 });
    if (!limpia && !(r.servir && traeCafe(m, r, ahora, s)) && !(habla && en3D(r.id) && dePie3D(m, r.id, u, v, { hacia: r.hacia }))) dibujaPaso(m, r.id, r.x, s, ALTO_PASO, habla ? Math.abs(Math.sin(ahora / 190)) * 2.2 : 0);
    m.c.restore();
  },
    g: { tipo: 'vivo', ref: 'yo', pol: [[px - 15, py - ALTO_PASO], [px + 15, py - ALTO_PASO], [px + 15, py + 4], [px - 15, py + 4]] } });
  return true;
}
// Tocar a quien atiende: saluda
let holaYo = null;   // { texto, hasta }, mientras anda por el salón
function tocaYo(rect) {
  const l = RONDA.hola, [x, y] = centro(rect); if (ronda) holaYo = { texto: l[azar(0, l.length - 1)], hasta: Date.now() + 2400 };   // en el mostrador no habla: encima tiene la burbuja de la caja
  SON.mimo(3); chispasP(x, y, 4, 'corazon', '❤️', 36); if (!ronda) gesto3D(Math.random() < .35 ? 'contenta' : 'saluda');
}
function globosYo() {
  if (ronda?.servir && ronda.fase === 'habla' && Date.now() - ronda.t0 < 1000) return [];
  const texto = ronda && ronda.x && !(ronda.diceDe > Date.now()) && (ronda.dice || (holaYo && Date.now() < holaYo.hasta && holaYo.texto));
  return texto ? [{ k: 'yo', u: ronda.x.u, v: ronda.x.v, h: 1.82, cuello: 1.2, html: `<span class="globo"><b>${sinHtml(texto)}</b></span>`, cls: 'diceA' }] : [];
}

// Cada gesto se renderiza con el personaje y su utensilio en la misma toma de Blender.
function ocioMesa(m, id, p, t, u, v, o, atras) {
  let mov, f;
  if (id === 'christian' && ronda?.con === id && ronda.detalle && ronda.fase === 'habla' && ronda.mesa === p.mesa) {
    mov = ronda.detalle;
    f = Math.min(1, (t - ronda.t0 - 940) / 920, (ronda.hasta - t) / 760);
    if (f < 0) return false;
  } else {
    if (id !== 'fiorella' && id !== 'jose' && id !== 'laura') return false;
    if (andando.get(id)?.diceT > t) return false;
    const reloj = t - p.desde - p.pausa, ms = reloj % 8600 - 2950;
    if (ms < 0 || ms > 4600) return false;
    const par = Math.floor(reloj / 8600) % 2 === 0;
    mov = id === 'laura' ? 'libro' : id === 'fiorella' ? (par ? 'selfie' : 'video') : (par ? 'juego' : 'musica');
    const ritmo = mov === 'juego' ? 240 : mov === 'musica' ? 380 : 790;
    f = Math.min(1, ms / 850, (4600 - ms) / 780);
    if (mov !== 'selfie') f *= .75 + .25 * Math.cos(ms / ritmo);
  }
  return pinta3D(m, id, 'costumbre', mov + (atras ? 'A' : ''), f * .999, u, v, o);
}
// Utensilios y palomas, cámara de 25° y luz del elenco.
function objetoBahia(c, im, clave, x, y, tam, f = 0) {
  const h = COSTUMBRES3D.mesa, [inicio, n] = h.de[clave];
  const j = inicio + Math.min(n - 1, Math.floor(n * f));
  c.drawImage(im, j % h.c * h.w, Math.floor(j / h.c) * h.h, h.w, h.h, x-tam/2, y-tam/2, tam, tam);
}
