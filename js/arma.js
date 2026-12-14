// La Cafetería · «Los recuerdos de la casa» (v3.88): el molde «arma» de los eventos (js/eventos.js). Una caja da piezas sin gastar energía, se unen en el banco y cada objeto viejo de la familia lleva tres.
// Números y cuentos en EVENTO.arma (config.js), estilo en css/arma.css, dibujos arma_* y arreglo_1…8. S.arma se arma sola y no se borra al irse el evento: { k: qué objeto va, p: qué piezas lleva puestas, b: el banco (nivel o 0), caja: piezas que quedan, t: cuándo se abrió }
const PIEZAS_A = ['Tornillo', 'Tuerca', 'Resorte', 'Engranaje', 'Perilla', 'Aguja', 'Tren de engranajes', 'Mecanismo'];
const bancoNuevo = () => ({ p: [0, 0, 0], b: Array(EVENTO.arma.col * EVENTO.arma.fil).fill(0), caja: EVENTO.arma.caja, t: 0 });
function armaS() {
  const A = S.arma || (S.arma = { k: 0, ...bancoNuevo() });
  if (A.t && Date.now() >= A.t + EVENTO.arma.horas * 36e5) { A.caja = EVENTO.arma.caja; A.t = 0; }   // la caja se vuelve a llenar
  return A;
}
const cosaArma = () => EVENTO.arma.cosas[armaS().k % EVENTO.arma.cosas.length];
const picArreglo = l => pic('arreglo_' + l, '⚙️');
// Alguna pieza del banco ya le sirve al objeto: dónde está
const sirveArma = k => { const A = armaS(); return A.p[k] ? -1 : A.b.indexOf(cosaArma().lleva[k]); };
const avisaArma = () => { const A = armaS(); return A.caja === EVENTO.arma.caja || A.p.some((_, k) => sirveArma(k) >= 0); };
let aArr = null, aFin = false, aDice = 0;   // lo que se arrastra · celebrando el final · mientras haya un aviso, la frase de siempre espera

function abrirArma(M) {
  const ev = M.ev; aArr = null; aFin = false; aDice = 0;
  $('panel').innerHTML = `<div class="caja grandeV eventoV armaV kitV kit_${ev.id}"><button class="cerrar" title="Cerrar">✕</button>${kitE(ev)}
    <div class="evEsc" style="${fondoEv(ev)}"><i class="arSol"></i><i class="arPolvo"></i><i class="arPolvo"></i><i class="arPolvo"></i><i class="arPolvo"></i>
      ${relojKit(ev, M.fin - Date.now())}
      <div class="arObj"></div><div class="arLleva"></div><div class="arBanco"></div>
      <div class="arPie"><button class="arCaja" title="Sacar una pieza"></button><b class="arN"></b><p></p></div></div>
    <div class="evEfecto">${pic(...ev.efecto.ico)}<span>${ev.efecto.dice}</span></div><div class="evPie"></div></div>`;
  $('panel').classList.add('ver'); encajaCartel($('panel')); ajustarArma(); pintarArma(M);
}
// Reparte la escena: el tapete verde del dibujo (de 130 a 730 a lo ancho y de 330 a 645 a lo alto, de 860×1290) queda justo encima del banco
function ajustarArma() {
  const v = $('panel').querySelector('.armaV'), e = v.querySelector('.evEsc'), an = e.clientWidth, al = e.clientHeight, esc = Math.max(an / 860, al / 1290), { col, fil } = EVENTO.arma, pie = al < 400 ? 48 : 62;
  const c = Math.floor(Math.min((an - 18) / col, al * (al < 400 ? .37 : .43) / fil, TABLETA ? 98 : 74)), banco = al - pie - 14 - c * fil, y = Math.max(al - 1290 * esc, Math.min(0, banco - 14 - 645 * esc)), x = (an - 860 * esc) / 2;
  Object.entries({ '--c': c + 'px', '--col': col, '--banco': banco + 'px', '--mx': x + 130 * esc + 'px', '--my': y + 330 * esc + 'px', '--mw': 600 * esc + 'px', '--mh': 315 * esc + 'px' }).forEach(([k, n]) => v.style.setProperty(k, n));
  e.style.backgroundSize = 860 * esc + 'px auto'; e.style.backgroundPosition = `50% ${y}px`;
}
const armaEl = i => $('panel').querySelector(`.arC[data-ar="${i}"]`);
function pintarArma(M) {
  const v = $('panel').querySelector('.armaV'); if (!v || aFin) return;
  const A = armaS(), fin = acaboEvento(M), C = fin ? EVENTO.arma.cosas[M.E.hecho || 0] : cosaArma(), n = fin ? 3 : A.p.filter(Boolean).length; v.classList.toggle('fin', fin);
  parchar(v.querySelector('.arObj'), [`<div class="arSombra">${picMueble(C.mueble)}</div>`, `<div class="arHecho h${n}">${picMueble(C.mueble)}</div>`]);
  parchar(v.querySelector('.arLleva'), C.lleva.map((l, k) => `<button data-arl="${k}" class="l${k + 1}${fin || A.p[k] ? ' ya' : sirveArma(k) >= 0 ? ' lista' : ''}" title="${PIEZAS_A[l - 1]}">${picArreglo(l)}${fin || A.p[k] ? palomita : ''}</button>`));
  parchar(v.querySelector('.arBanco'), A.b.map((l, i) => `<button class="arC${l && !A.p.every(Boolean) && C.lleva.some((x, k) => x === l && !A.p[k]) ? ' sirve' : ''}" data-ar="${i}" data-l="${l}">${l ? picArreglo(l) : ''}</button>`));
  parchar(v.querySelector('.arCaja'), [pic(A.caja ? 'arma_caja_abierta' : 'arma_caja', '🧰')]); v.querySelector('.arCaja').classList.toggle('vacia', !A.caja);
  v.querySelector('.arN').textContent = A.caja ? A.caja : '';
  parchar(v.querySelector('.evPie'), htmlPieEvento(M));
  if (Date.now() > aDice) diceArma(A.caja ? A.b.some(Boolean) ? 'Une 2 iguales hasta tener lo que pide' : 'Toca la caja para sacar piezas' : `Más piezas en <b>${tiempoCorto(A.t + EVENTO.arma.horas * 36e5 - Date.now())}</b>`);
}
function diceArma(t, ms) { const p = $('panel').querySelector('.arPie p'); if (ms) aDice = Date.now() + ms; if (!p || p._t === t) return; p._t = t; p.innerHTML = t; animaP(p, [{ opacity: 0, translate: '0 5px' }, { opacity: 1, translate: '0 0' }], 240); }
function sacarPieza() {
  const v = ventanaAbierta('.armaV'), M = miEvento(); if (!v || !M || aFin || acaboEvento(M)) return; const A = armaS(), caja = v.querySelector('.arCaja'), niega = t => { SON.error(); mueveCasilla(caja, 'sacude'); diceArma(t, 2200); };
  if (!A.caja) return niega(`La caja se llena en <b>${tiempoCorto(A.t + EVENTO.arma.horas * 36e5 - Date.now())}</b>`);
  const libres = A.b.map((l, i) => l ? -1 : i).filter(i => i >= 0); if (!libres.length) return niega('No queda sitio: une 2 iguales');
  const i = libres[azar(0, libres.length - 1)]; if (!A.t) A.t = Date.now(); A.caja--; A.b[i] = 1; guardar(); SON.sale(); mueveCasilla(caja, 'aprieta'); pintarArma(M); brotaDe(caja, armaEl(i)); pintarEvento();
}
// Soltar la pieza a encima de b: iguales se unen, distintas cambian de lugar
function sueltaArma(a, b, r) {
  const A = armaS(), M = miEvento(), x = A.b[a], y = A.b[b]; if (a === b || !x || !M) return false;
  if (x === y && x < PIEZAS_A.length) {
    A.b[a] = 0; A.b[b] = x + 1; guardar(); SON.une(x); pintarArma(M); const c = armaEl(b); mueveCasilla(c, 'pop'); const q = c.getBoundingClientRect(); chispas(-1, q); brilloArma(q); if (cosaArma().lleva.some((l, k) => l === x + 1 && !A.p[k])) diceArma(`¡Esa es! Llévala al tapete`, 2600); pintarEvento(); return true;
  }
  A.b[a] = y; A.b[b] = x; guardar(); SON.toc(); pintarArma(M); aterrizaEn(armaEl(b), r); if (y) aterrizaEn(armaEl(a), armaEl(b).getBoundingClientRect()); return true;
}
function brilloArma(r) { if (quietaP.matches) return; const s = document.createElement('i'); s.className = 'arBrillo'; s.innerHTML = pic('arma_brillo', '✨'); s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;width:${r.width * 1.7}px`; document.body.appendChild(s);
  s.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-55%) scale(1)', opacity: 1, offset: .35 }, { transform: 'translate(-50%,-70%) scale(1.15)', opacity: 0 }], { duration: 620, easing: 'ease-out' }).onfinish = () => s.remove(); }
// Le pone al objeto la pieza k que lleva (de la casilla i del banco). Cada pieza paga su premio; con la última, el mueble y su cuento
function ponerPieza(k, i, r0) {
  const v = ventanaAbierta('.armaV'), M = miEvento(), A = armaS(), C = cosaArma(); if (!v || !M || aFin || acaboEvento(M) || A.p[k] || A.b[i] !== C.lleva[k]) return false;
  const hueco = v.querySelector(`[data-arl="${k}"]`), obj = v.querySelector('.arObj'), l = A.b[i], r = r0 || armaEl(i).getBoundingClientRect(), z = hueco.getBoundingClientRect(), P = premiosEvento(M.ev), p = P[M.E.n], ultima = A.p.filter(Boolean).length === 2;
  A.b[i] = 0; A.p[k] = 1; const n = M.E.n; M.E.n++; darPremio(p); sumarPuntos('ev');
  if (ultima) { darPremio(P[3]); M.E.n = 4; M.E.hecho = A.k % EVENTO.arma.cosas.length; S.arma = { k: A.k + 1, ...bancoNuevo(), caja: A.caja, t: A.t }; }   // todo queda guardado antes de celebrar
  guardar();
  if (ultima) aFin = true; else pintarArma(M);
  vuela(picArreglo(l), r, z, { tam: r.width / ESC, grande: 1.25, chico: 1, arco: 34, dur: 380 }).then(() => {
    if (ventanaAbierta('.armaV') !== v) { if (ultima) aFin = false; return dibujar(); }
    SON.une(6); brilloArma(z); chispas(-1, z); if (ultima) { hueco.classList.remove('lista'); hueco.classList.add('ya'); v.querySelector('.arHecho').className = 'arHecho h3'; }
    animaP(obj, [{ rotate: '0deg', scale: '1' }, { rotate: '-3deg', scale: '1.06', offset: .3 }, { rotate: '3deg', scale: '1.06', offset: .6 }, { rotate: '0deg', scale: '1' }], 460);
    const rr = v.querySelectorAll('.evRonda')[n]; premioVuela(p, rr ? rr.getBoundingClientRect() : z); dibujar(); if (ultima) setTimeout(() => cuentaArma(v, C, P[3]), 1300);
  });
  return true;
}
function cuentaArma(v, C, p) {
  aFin = false; if (ventanaAbierta('.armaV') !== v) return dibujar(); SON.nivel(); const r = v.querySelector('.arObj').getBoundingClientRect(); brilloArma(r); chispas(-1, r);
  setTimeout(() => contarCuento(C.cuento, 'hi_casita', () => `<div class="cuFin arFin"><h3>${MUEBLES[C.mueble].nombre}</h3><div class="arGana">${picMueble(C.mueble)}</div><div class="cuPremios">${premiosH({ diamantes: p.diamantes })}</div>
    <div class="cuCapN">Ponlo en <b>Construir › Recuerdos</b></div><div class="cuBotones"><button class="cuBoton" data-cu="arma">¡Me lo quedo!</button></div></div>`), 900);
}
const cierraArma = () => cerrarCuento(() => abrirEvento());
$('panel').addEventListener('click', e => { if (e.target.closest('.arCaja')) sacarPieza(); else { const b = e.target.closest('[data-arl]'); if (!b) return; const k = +b.dataset.arl, i = sirveArma(k); if (i >= 0) ponerPieza(k, i); else if (!b.classList.contains('ya')) { SON.toc(); mueveCasilla(b, 'sacude'); diceArma(`Le falta: <b>${b.title}</b>`, 2200); } } });
$('panel').addEventListener('pointerdown', e => {
  const c = e.target.closest('.arC'); if (!c || aArr || aFin || !armaS().b[+c.dataset.ar]) return;
  e.preventDefault(); aArr = { id: e.pointerId, i: +c.dataset.ar, x0: e.clientX, y0: e.clientY, tam: c.getBoundingClientRect().width };
});
addEventListener('pointermove', e => {
  const a = aArr; if (!a || e.pointerId !== a.id) return;
  if (!a.f) { if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 6) return; fantasmaP(a, picArreglo(armaS().b[a.i])); armaEl(a.i)?.classList.add('levantada'); }
  a.f.style.left = e.clientX + 'px'; a.f.style.top = e.clientY + 'px';
});
function finArrastreA(e, cancela) {
  const a = aArr; if (!a || e.pointerId !== a.id) return; aArr = null; const baja = () => armaEl(a.i)?.classList.remove('levantada');
  if (!a.f) { const l = armaS().b[a.i]; SON.toc(); mueveCasilla(armaEl(a.i), 'pop'); return diceArma(`<b>${PIEZAS_A[l - 1]}</b> · une 2 iguales`, 1800); }
  const q = !cancela && document.elementFromPoint(e.clientX, e.clientY), c = q && q.closest('.arC'), enTapete = q && q.closest('.arLleva,.arObj'), r = a.f.getBoundingClientRect();
  if (enTapete) { const l = armaS().b[a.i], k = cosaArma().lleva.findIndex((x, n) => x === l && !armaS().p[n]); if (k >= 0 && ponerPieza(k, a.i, r)) { baja(); return a.f.remove(); } diceArma('Esa todavía no: mira las tres que pide', 2200); }
  if (c && sueltaArma(a.i, +c.dataset.ar, r)) { baja(); armaEl(+c.dataset.ar)?.classList.remove('levantada'); return a.f.remove(); }
  vuelveFantasma(a.f, armaEl(a.i), baja);
}
addEventListener('pointerup', e => finArrastreA(e)); addEventListener('pointercancel', e => finArrastreA(e, true));
