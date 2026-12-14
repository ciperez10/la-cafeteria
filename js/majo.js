// La Cafetería · Majo en 3D (v3.95): su cuerpo en la cafetería sale de cuadros hechos en Blender (taller/personajes/majo/3d). Respira, parpadea, saluda, ofrece y se alegra; camina sin resbalar.
// También la ronda: quien atiende sale del mostrador, le habla a un cliente en su mesa y vuelve (RONDA en config.js). Nada de esto da premios ni se guarda
// HOJAS_MAJO (js/majo_hojas.js, la escribe armar_majo.py): f = su dibujo, w y h = un cuadro, c = cuántos por fila, x e y = dónde pisa (sentada, dónde se apoya), e = px del mundo por px del dibujo,
// de: movimiento → [primer cuadro, cuántos, lo que dura entero en ms (caminando, en metros)]
const esMajo = id => id === 'majo' || id === 'jugadora';
const hojaPaso = id => esMajo(id) ? HOJAS_MAJO.paso.f : 'camina_' + id;
// Un cuadro suyo en el mundo. n = cuál (0 a 1 = por dónde va el movimiento); false = su hoja todavía no llega
function pintaMajo(m, hoja, mov, n, u, v, { h = 0, espejo = false, sombra = true, salto = 0 } = {}) {
  const H = HOJAS_MAJO[hoja], im = m.foto(H.f); if (!im) return false;
  const [k0, cuantos] = H.de[mov], k = k0 + Math.min(cuantos - 1, Math.floor((n - Math.floor(n)) * cuantos)), { c, P } = m, [x, y] = P(u, v, h);
  if (sombra) { c.beginPath(); c.ellipse(x, y, 13, 5.2, 0, 0, 2 * Math.PI); c.fillStyle = 'rgba(60,40,20,.18)'; c.fill(); }
  c.save(); c.translate(x, y - salto); if (espejo) c.scale(-1, 1);
  c.drawImage(im, k % H.c * H.w, Math.floor(k / H.c) * H.h, H.w, H.h, -H.x * H.e, -H.y * H.e, H.w * H.e, H.h * H.e); c.restore(); return true;
}
// De pie: respira, o el gesto que esté haciendo. Solo quien atiende hace gestos (atiende = true)
const gestoM = { que: '', t0: 0, ya: 0 };
function gestoMajo(que, espera = 0) {   // 'saluda', 'sirve' o 'contenta'
  const t = Date.now(); if (pocoMovimiento.matches || t < gestoM.ya) return;
  m3foto(HOJAS_MAJO.gestos.f); Object.assign(gestoM, { que, t0: t + espera, ya: t + espera + HOJAS_MAJO.gestos.de[que][2] });
}
const m3foto = id => { if (!m3foto[id]) { const i = m3foto[id] = new Image(); i.src = archivoDe(id); } return m3foto[id]; };   // que la hoja de los gestos esté lista cuando haga falta
const gestoAhora = t => { const g = gestoM.que && HOJAS_MAJO.gestos.de[gestoM.que], a = g && (t - gestoM.t0) / g[2]; return g && a >= 0 && a < 1 ? a : -1; };
function majoDePie(m, u, v, atiende) {
  const t = Date.now(), a = atiende && !m.quieto ? gestoAhora(t) : -1, dura = HOJAS_MAJO.pie.de.pie[2];
  return a >= 0 && pintaMajo(m, 'gestos', gestoM.que, a, u, v) || pintaMajo(m, 'pie', 'pie', m.quieto ? 0 : t / dura + (atiende ? 0 : .4), u, v);
}
const majoSentada = (m, u, v, atras, espejo) => pintaMajo(m, 'silla', atras ? 'atras' : 'frente', m.quieto ? 0 : Date.now() / HOJAS_MAJO.silla.de.frente[2], u, v, { h: HOJAS_MAJO.silla.alto, espejo, sombra: false });
const majoCamina = (m, u, v, s, atras, espejo, salto) => pintaMajo(m, 'paso', atras ? 'atras' : 'frente', s / HOJAS_MAJO.paso.de.frente[2], u, v, { espejo, salto });

// ---------- La ronda: quien atiende sale a una mesa ----------
let ronda = null, proximaRonda = 0;   // { id, con (a quién), fase: 'va' | 'habla' | 'vuelve', ruta, largo, t0, u, v, dice, hasta, x }
const enRonda = () => !!ronda;
function olvidaRonda() { ronda = null; proximaRonda = 0; }
const citaRonda = ahora => { const [a, b] = RONDA.cada; proximaRonda = ahora + (a + Math.random() * (b - a)) * 1000; };
function pensarRonda(m, majo, ahora) {
  if (!proximaRonda || proximaRonda > ahora + 9e6) proximaRonda = ahora + RONDA.primera * 1000;
  if (ahora < proximaRonda || !majo || VISITA || S.tuto >= 0 || $('carga') || !nadaAbierto() || gestoAhora(ahora) >= 0) return;
  citaRonda(ahora);
  const id = idPaseo(encargado()), de = [majo[0] + .5, majo[1] + .5], gente = [...andando].filter(([q, g]) => g.visto[0] === 's' && q !== id && !(queja && queja.id === q)).sort(() => Math.random() - .5);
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
  if (r.fase === 'va' && !x) {
    const g = andando.get(r.con); Object.assign(r, { fase: 'habla', t0: ahora, hasta: ahora + RONDA.habla * 1000, dice: RONDA.dice[azar(0, RONDA.dice.length - 1)] });
    if (esMajo(r.id)) { gestoM.ya = 0; gestoMajo('sirve'); }
    if (g && g.visto) { g.dice = RONDA.responde[azar(0, RONDA.responde.length - 1)]; g.diceT = ahora + RONDA.habla * 1000 + 900; g.diceDe = ahora + 1300; }
    SON.globito();
  }
  if (r.fase === 'habla' && ahora > r.hasta) {
    const ruta = OBRA.ruta([r.u, r.v], [majo[0] + .5, majo[1] + .5]); if (!ruta) { ronda = null; return false; }
    Object.assign(r, { fase: 'vuelve', ruta, largo: largoDe(ruta), t0: ahora, dice: '' }); s = 0;
  }
  if (r.fase === 'vuelve') { x = enRuta(r.ruta, s); if (!x) { ronda = null; citaRonda(ahora); return false; } }
  const habla = r.fase === 'habla'; r.x = habla ? { u: r.u, v: r.v, du: 0, dv: 1, quieta: true } : x;
  const { u, v } = r.x, dentro = m.adentro(u, v), [px, py] = m.P(u, v);
  if (dentro) { hayGente.push([u, v, ag]); firma.push('ronda' + (habla ? 'q' + Math.floor(ahora / 90) : Math.round(u * 6) + ',' + Math.round(v * 6))); }
  lista.push({ k: u + v + .013, o: 2, dentro, mundo: dentro ? 0 : 1, f: () => { m.c.save(); m.c.globalAlpha *= ag; if (!(habla && esMajo(r.id) && majoDePie(m, u, v, true))) dibujaPaso(m, r.id, r.x, s, ALTO_PASO, habla ? Math.abs(Math.sin(ahora / 190)) * 2.2 : 0); m.c.restore(); },
    g: { tipo: 'vivo', ref: 'yo', pol: [[px - 15, py - ALTO_PASO], [px + 15, py - ALTO_PASO], [px + 15, py + 4], [px - 15, py + 4]] } });
  return true;
}
// Tocar a quien atiende: saluda
let holaYo = null;   // { texto, hasta }, mientras anda por el salón
function tocaYo(rect) {
  const l = RONDA.hola, [x, y] = centro(rect); if (ronda) holaYo = { texto: l[azar(0, l.length - 1)], hasta: Date.now() + 2400 };   // en el mostrador no habla: encima tiene la burbuja de la caja
  SON.mimo(3); chispasP(x, y, 4, 'corazon', '❤️', 36); if (esMajo(encargado()) && !ronda) gestoMajo(Math.random() < .35 ? 'contenta' : 'saluda');
}
function globosYo() {
  const texto = ronda && ronda.x && (ronda.dice || (holaYo && Date.now() < holaYo.hasta && holaYo.texto));
  return texto ? [{ k: 'yo', u: ronda.x.u, v: ronda.x.v, h: 1.82, cuello: 1.2, html: `<span class="globo"><b>${sinHtml(texto)}</b></span>`, cls: 'diceA' }] : [];
}
