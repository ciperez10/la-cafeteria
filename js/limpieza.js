// La Cafetería · lo sucio y cómo se limpia (v3.92, el dueño: «que se vea lo que está sucio y se limpiara»): el café derramado, el trapeador que lo va borrando, el piso mojado que brilla y la escoba de la popó.
// Todo se pinta en el canvas de la cafetería, en el piso donde está (lo suma cosasVivas(), js/vivo.js): m = el pincel de js/cafeteria.js
const LIMPIA = { pasa: 820, vaso: 420, seca: 2600, barre: 900 };   // ms de una pasada del trapeador, de recoger el vaso, de secarse el piso y de barrer
let mopa = null;   // la limpieza de ahora: { s: el derrame, hecho: pasadas que ya se ven (0 a 3), ve: cuánto se ve el trapeador, vaso: cuándo se recogió, t }
let mojados = [], barridas = [];   // lo que se está secando y lo que se está barriendo: { u, v, t0 }
const capaMancha = document.createElement('canvas');
// Las tres pasadas, en pedazos del dibujo de la mancha (0 a 1): de lado a lado, cada una más abajo que la otra
const pasoMopa = (k, f) => [k % 2 ? 1.02 - 1.04 * f : -.02 + 1.04 * f, [.29, .54, .78][k] + Math.sin(f * 9) * .035];
function rutaMopa(c, hecho, w, h) {   // por dónde ya pasó
  c.beginPath(); for (let k = 0; k < Math.ceil(hecho); k++) { const fin = Math.min(1, hecho - k); for (let f = 0; f < fin; f += .05) { const [x, y] = pasoMopa(k, f); f ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h); } const [x, y] = pasoMopa(k, fin); c.lineTo(x * w, y * h); }
}
const medidasSuceso = color => FOTOS.suceso.por[color][0];
function mopaDe(s, ahora) {
  if (!mopa || mopa.s !== s) mopa = { s, hecho: s.n, ve: 0, vaso: 0, t: ahora };
  const dt = Math.min(80, ahora - mopa.t), falta = s.n - mopa.hecho; mopa.t = ahora;
  if (pocoMovimiento.matches) { mopa.hecho = s.n; mopa.ve = 0; return mopa; }
  if (falta > 0 && ahora - mopa.vaso > LIMPIA.vaso * .7) mopa.hecho = Math.min(s.n, mopa.hecho + dt / LIMPIA.pasa * Math.max(1, falta));
  mopa.ve = Math.max(0, Math.min(1, mopa.ve + (s.n > mopa.hecho ? dt : -dt) / 200)); return mopa;
}
// En el piso, debajo de la gente y los muebles: la mancha (sin lo que ya se trapeó), lo mojado y el vaso tirado
function pintaMancha(m, s, ahora) {
  const c = m.c, q = mopaDe(s, ahora), im = m.foto('m3d_suceso_derrame_g0'), [w, h, ax, ay] = medidasSuceso('derrame'), E = FOTO_ESCALA, [x, y] = m.P(s.u + .5, s.v + .5);
  if (im && q.hecho < 3) {
    let que = im;
    if (q.hecho > 0) {
      if (capaMancha.width !== w) { capaMancha.width = w; capaMancha.height = h; }
      const b = capaMancha.getContext('2d'); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, w, h); b.drawImage(im, 0, 0, w, h);
      b.globalCompositeOperation = 'destination-out'; b.lineWidth = h * .4; b.lineCap = b.lineJoin = 'round'; rutaMopa(b, q.hecho, w, h); b.stroke(); que = capaMancha;
    }
    c.save(); c.globalAlpha *= Math.min(1, (3 - q.hecho) * 2.5); c.drawImage(que, x - ax / E, y - ay / E, w / E, h / E); c.restore();   // al final, las goticas de la orilla se van con lo último
  }
  if (q.hecho > 0) pintaHumedo(c, x - ax / E, y - ay / E, w / E, h / E, q.hecho, 1);
  const t = s.n ? (ahora - q.vaso) / LIMPIA.vaso : 0, vaso = t < 1 && !(s.n && !q.vaso) && m.foto('m3d_suceso_vaso_g0');
  if (vaso) { const [vw, vh, vx, vy] = medidasSuceso('vaso'); c.save(); c.globalAlpha *= 1 - t * t; c.translate(x, y - 34 * t); c.rotate(-.5 * t); c.drawImage(vaso, -vx / E, -vy / E, vw / E, vh / E); c.restore(); }
}
function pintaHumedo(c, x, y, w, h, hecho, a) {   // el piso recién trapeado: clarito y con brillo
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.beginPath(); c.ellipse(w * .5, h * .5, w * .46, h * .46, 0, 0, 7); c.clip(); c.lineCap = c.lineJoin = 'round'; rutaMopa(c, hecho, w, h);
  c.lineWidth = h * .36; c.strokeStyle = 'rgba(205,240,248,.42)'; c.stroke();
  if (hecho >= 1) { c.beginPath(); c.ellipse(w * .36, h * .24, w * .13, h * .05, -.15, 0, 7); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill(); } c.restore();
}
function destello(c, x, y, r, a) {   // una estrellita de cuatro puntas
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.fillStyle = '#fff'; c.beginPath(); for (let k = 0; k < 8; k++) { const q = k % 2 ? r * .22 : r, g = k * Math.PI / 4; c.lineTo(Math.cos(g) * q, Math.sin(g) * q); } c.fill(); c.restore();
}
function utensilio(m, id, x, y, alto, gira, a) {   // el trapeador o la escoba, parado en el piso
  const im = m.foto(id); if (!im) return; const c = m.c, w = alto * im.naturalWidth / im.naturalHeight;
  c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(gira); c.drawImage(im, -w / 2, -alto * .95, w, alto); c.restore();
}
function pintaMopa(m, s) {   // encima de la mancha: el trapeador, con su espumita
  const q = mopa; if (!q || q.s !== s || q.ve <= 0) return;
  const c = m.c, [w, h, ax, ay] = medidasSuceso('derrame'), E = FOTO_ESCALA, [x, y] = m.P(s.u + .5, s.v + .5), k = Math.min(2, Math.floor(q.hecho - (q.hecho >= s.n ? .001 : 0))), f = q.hecho - k, [a, b] = pasoMopa(k, f);
  const px = x - ax / E + (.14 + a * .72) * w / E, py = y - ay / E + b * h / E + 3;
  for (let j = 0; j < 6; j++) { const g = j * 2.4 + q.hecho * 9, r = 1.6 + (j % 3); c.save(); c.globalAlpha *= q.ve * .9; c.fillStyle = '#fff'; c.beginPath(); c.arc(px + Math.cos(g) * 14, py + Math.sin(g) * 4 - 1, r, 0, 7); c.fill(); c.restore(); }
  utensilio(m, 'icono_trapeador', px, py, 52, (k % 2 ? 1 : -1) * .2 + Math.sin(q.hecho * 14) * .09, q.ve);
}
// Lo que se seca y lo que se barre
function pintaSeco(m, x, ahora) {
  const t = (ahora - x.t0) / LIMPIA.seca, c = m.c, [w, h, ax, ay] = medidasSuceso('derrame'), E = FOTO_ESCALA, [px, py] = m.P(x.u, x.v);
  pintaHumedo(c, px - ax / E, py - ay / E, w / E, h / E, 3, Math.max(0, 1 - t));
  for (let j = 0; j < 5; j++) { const f = t * 2.2 - j * .22; if (f > 0 && f < 1) destello(c, px + Math.cos(j * 2.5) * 20, py + Math.sin(j * 2.5) * 9 - 4, 9 * Math.sin(Math.PI * f), 1); }
}
function pintaBarrida(m, x, ahora) {
  const t = (ahora - x.t0) / LIMPIA.barre, c = m.c, [px, py] = m.P(x.u, x.v), im = m.foto('perro_popo'), va = Math.max(0, Math.min(1, (t - .35) / .5)), al = 12 * (1 - va);
  if (im && al > .5) { c.save(); c.globalAlpha *= 1 - va; c.translate(px + va * 26, py + va * 8); c.rotate(va * 3); c.drawImage(im, -al / 2, -al, al, al); c.restore(); }
  for (let j = 0; j < 5; j++) if (va > 0 && va < 1) { c.save(); c.globalAlpha *= .5 * (1 - va); c.fillStyle = '#e9dcc4'; c.beginPath(); c.arc(px + va * (14 + j * 7), py + 4 - j % 3 * 3 - va * 6, 2 + va * 4, 0, 7); c.fill(); c.restore(); }
  utensilio(m, 'icono_escoba', px - 10 + Math.sin(t * Math.PI * 4) * 12, py + 4, 44, Math.sin(t * Math.PI * 4) * .3, Math.min(1, t * 6, (1 - t) * 5));
  for (let j = 0; j < 3; j++) { const f = (t - .7) * 3.3 - j * .1; if (f > 0 && f < 1) destello(c, px + (j - 1) * 10, py - 4 - j % 2 * 6, 7 * Math.sin(Math.PI * f), 1); }
}
const mojar = (u, v) => { if (!pocoMovimiento.matches) mojados.push({ u, v, t0: Date.now() }); };
const barrer = (u, v) => { if (!pocoMovimiento.matches) barridas.push({ u, v, t0: Date.now() }); };
const olvidaLimpieza = () => { mopa = null; mojados = []; barridas = []; };   // cambió de cafetería (js/visita.js)
// Para cosasVivas(): cada cosa dice dónde va y cómo se pinta
function cosasSucias(ahora, construye) {
  const r = [], s = vivo().suc; if (construye) return r;
  mojados = mojados.filter(x => ahora - x.t0 < LIMPIA.seca); barridas = barridas.filter(x => ahora - x.t0 < LIMPIA.barre);
  if (s && s.t === 'derrame') {
    const viva = mopa && mopa.s === s && (mopa.ve > 0 || mopa.hecho < s.n || ahora - mopa.vaso < LIMPIA.vaso);
    r.push({ pieza: 'suceso', color: 'derrame', u: s.u + .5, v: s.v + .5, k: -.9, toca: 'suceso', mueve: viva, pinta: m => pintaMancha(m, s, ahora) });
    if (viva) r.push({ u: s.u + .5, v: s.v + .5, k: .9, mueve: true, pinta: m => pintaMopa(m, s) });
  }
  for (const x of mojados) r.push({ u: x.u, v: x.v, k: -.9, mueve: true, pinta: m => pintaSeco(m, x, ahora) });
  for (const x of barridas) r.push({ u: x.u, v: x.v, k: .02, mueve: true, pinta: m => pintaBarrida(m, x, ahora) });
  return r;
}
// Su burbuja: el trapeador y, ya empezado, cuántas pasadas lleva. Sube mientras se trapea para no taparlo
function globoDerrame(s) {
  if (s.n >= 3) return null;
  return { k: 'suceso', u: s.u + .5, v: s.v + .5, h: .75 + (s.n ? .55 : 0), cuello: -.2, cls: 'avisa', html: `<span class="globo derrameG">${icono('trapeador')}${s.n ? `<span class="pasadas">${[0, 1, 2].map(k => `<i class="${k < s.n ? 'si' : ''}"></i>`).join('')}</span>` : ''}<i class="excl">!</i></span>` };
}
// Cuánto tarda en ponerse al día: con varios toques seguidos el trapeador va más rápido (la velocidad es lo que falta, y al final 1)
const tardaMopa = falta => LIMPIA.pasa * (falta > 1 ? Math.log(falta) + 1 : falta) + LIMPIA.vaso * .7;
// Cada toque es una pasada: el primero, además, recoge el vaso. A la tercera el piso queda brillando y llega el premio
function trapear(s, rect) {
  if (s.n >= 3 && mopa && mopa.fin) return;
  const q = mopaDe(s, Date.now()); if (!s.n) q.vaso = Date.now();
  s.n = Math.min(3, s.n + 1); SON.sacude(); OBRA.pedir(); if (s.n < 3) return guardar();
  q.fin = setTimeout(() => {
    if (vivo().suc !== s) return; mopa = null; mojar(s.u + .5, s.v + .5);
    const [x, y] = OBRA.enPantalla(s.u + .5, s.v + .5, .2), r = enCafe() ? new DOMRect(x - 20, y - 20, 40, 40) : rect; SON.nivel(); finSuceso(r);
  }, pocoMovimiento.matches ? 200 : tardaMopa(3 - q.hecho) + 350);
}
// Si lo sucio (o el bolso) quedó detrás de un mueble, se pasa a una casilla donde sí se ve
function asomarSuceso() {
  const s = vivo().suc; if (s && s.t === 'derrame' && s.n >= 3 && !(mopa && mopa.s === s && mopa.fin)) s.n = 2;   // se cerró el juego en la última pasada: se da otra vez
  if (!s || s.n || s.t !== 'derrame' && s.t !== 'bolso' || OBRA.construyendo()) return;
  const e = OBRA.estorbo(s.u, s.v); if (e < 4) return;
  const c = OBRA.casillaVacia(); if (c && OBRA.estorbo(...c) < e) { [s.u, s.v] = c; guardar(); OBRA.pedir(); }
}
