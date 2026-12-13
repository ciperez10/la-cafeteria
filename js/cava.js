// La Cafetería · «Huellas en la arena» (v3.88): el molde «cava» de los eventos (js/eventos.js). Cada pedido servido da palas, con una pala se cava una casilla y, al destapar un tesoro entero, es suyo.
// Cuatro playas cada vez más grandes; al vaciar una se cobra su premio. Números en EVENTO.cava (config.js), estilo en css/cava.css, dibujos cava_*. M.E (S.evento) = { n: playa, palas, playa: { t: tesoros [id, x, y, parado], h: casillas cavadas } }
const tamTesoro = ([id, , , g]) => { const [w, h] = EVENTO.cava.tesoros[id]; return g ? [h, w] : [w, h]; };
const casillasT = (t, c) => { const [w, h] = tamTesoro(t); return Array.from({ length: w * h }, (_, k) => t[1] + k % w + (t[2] + Math.floor(k / w)) * c); };
// Esconde los tesoros de una playa sin que se toquen; los largos a veces van parados
function nuevaPlaya(n) {
  const q = EVENTO.cava.playas[n]; if (!q) return null;
  for (;;) {
    const usado = new Set(), t = [];
    for (const id of q.t) for (let v = 0; v < 60; v++) {
      const [a, b] = EVENTO.cava.tesoros[id], g = b === 1 && azar(0, 1), [w, h] = g ? [b, a] : [a, b]; if (w > q.c || h > q.f) continue;
      const x = [id, azar(0, q.c - w), azar(0, q.f - h), g], cs = casillasT(x, q.c); if (cs.some(i => usado.has(i))) continue;
      cs.forEach(i => usado.add(i)); t.push(x); break;
    }
    if (t.length === q.t.length) return { t, h: [] };
  }
}
const halladoT = (P, t, c) => casillasT(t, c).every(i => P.h.includes(i));
// Lo que huele Nani: una casilla de un tesoro que todavía no se ha tocado (si hay uno a medias, primero ese: ya se ve por dónde sigue)
function huellaCava(P, c) {
  const faltan = P.t.filter(t => !halladoT(P, t, c)); if (faltan.some(t => casillasT(t, c).some(i => P.h.includes(i)))) return -1;
  return faltan.length ? casillasT(faltan[0], c)[0] : -1;
}
const naniCava = () => !!S.mascota && llegoNani();
let cvPasa = false, cvCavando = new Set(), cvVuelve = 0;   // pasando a otra playa · casillas que Nani está cavando ahora

function abrirCava(M) {
  const ev = M.ev; cvPasa = false; cvCavando = new Set();
  $('panel').innerHTML = `<div class="caja grandeV eventoV cavaV"><button class="cerrar" title="Cerrar">✕</button><h2>${ev.nombre}</h2>
    <div class="evEsc" style="${fondoEv(ev)}"><i class="cvReluz"></i><i class="cvReluz"></i><i class="cvReluz"></i><i class="cvEspuma"></i><span class="cvPalma">${pic('cava_palma', '🌴')}</span>
      <span class="evReloj">${iconoT('cronometro')} ${tiempoCorto(M.fin - Date.now())}</span><div class="cvLista"></div>
      <div class="cvSitio"><div class="cvHoyos"></div><div class="cvTes"></div><div class="cvArena"></div><div class="cvNani${naniCava() ? '' : ' pala'}"><i class="a"></i><i class="b"></i><i class="c"></i></div></div>
      <div class="cvPie"><span class="cvBolsa">${pic('cava_bolsa', '👝')}</span><span class="cvPalas">${pic('cava_pala', '⛏️')}<b></b></span><p></p></div></div>
    <div class="evEfecto">${pic(...ev.efecto.ico)}<span>${ev.efecto.dice}</span></div><div class="evPie"></div></div>`;
  $('panel').classList.add('ver'); pintarCava(M); revisaPlaya();
}
// Reparte la escena: cuánto mar se ve arriba, cuánto mide cada casilla y dónde espera Nani
function ajustarCava(v, q) {
  const e = v.querySelector('.evEsc'), an = e.clientWidth, al = e.clientHeight, esc = Math.max(an / 860, al / 1290), mar = Math.min(345 * esc, al * (al < 400 ? .15 : .25)), pie = al < 400 ? 52 : 66;
  const c = Math.floor(Math.min((an - 22) / q.c, (al - mar - pie - (al < 400 ? 16 : 26)) / q.f, TABLETA ? 98 : 74)), libre = al - mar - pie - c * q.f;
  Object.entries({ '--c': c + 'px', '--mar': mar + 'px', '--col': q.c, '--fil': q.f, '--arriba': mar + Math.max(al < 400 ? 12 : 20, libre * .55) + 'px' }).forEach(([k, x]) => v.style.setProperty(k, x));
  e.style.backgroundSize = 860 * esc + 'px auto'; e.style.backgroundPosition = `50% ${mar - 345 * esc}px`;
}
function pintarCava(M) {
  const v = $('panel').querySelector('.cavaV'); if (!v || cvPasa) return;
  const E = M.E, fin = acaboEvento(M), q = EVENTO.cava.playas[fin ? EVENTO.cava.playas.length - 1 : E.n], P = fin ? { t: [], h: [] } : E.playa; v.classList.toggle('fin', fin);
  if (v._n !== E.n) { v._n = E.n; ajustarCava(v, q); naniVa(v, -1); }
  const abierta = i => P.h.includes(i) && !cvCavando.has(i), hu = fin ? -1 : huellaCava({ t: P.t, h: P.h.filter(abierta) }, q.c), todas = Array.from({ length: q.c * q.f }, (_, i) => i);
  parchar(v.querySelector('.cvHoyos'), todas.map(() => '<i></i>'));
  parchar(v.querySelector('.cvTes'), P.t.map(t => { const [w, h] = EVENTO.cava.tesoros[t[0]], [a, b] = tamTesoro(t), ya = casillasT(t, q.c).every(abierta);
    return `<span class="${ya ? 'ya' : ''}" style="--x:${t[1] + a / 2};--y:${t[2] + b / 2};--w:${w};--h:${h};--g:${t[3] ? -90 : 0}deg">${pic('cava_' + t[0], '💎')}</span>`; }));
  parchar(v.querySelector('.cvArena'), todas.map(i => `<button data-cv="${i}" class="${abierta(i) ? 'abierta' : ''}${i === hu ? ' huella' : ''}" aria-label="Arena"></button>`));
  parchar(v.querySelector('.cvLista'), P.t.map(t => { const ya = casillasT(t, q.c).every(abierta); return `<span class="${ya ? 'ya' : ''}">${pic('cava_' + t[0], '💎')}${ya ? palomita : ''}</span>`; }));
  v.querySelector('.cvPalas b').textContent = E.palas; v.classList.toggle('sinPalas', !E.palas);
  parchar(v.querySelector('.evPie'), htmlPieEvento(M));
  if (!v._dice) diceCava(v, fin ? '' : !E.palas ? 'Sirve pedidos: cada uno trae palas' : hu >= 0 && !P.h.length ? (naniCava() ? `${sinHtml(S.mascota.nombre)} huele algo ahí` : '¡Una huella! Cava ahí') : 'Toca la arena para cavar');
}
const diceCava = (v, t) => { const p = v.querySelector('.cvPie p'); if (p._t === t) return; p._t = t; p.innerHTML = t; animaP(p, [{ opacity: 0, translate: '0 5px' }, { opacity: 1, translate: '0 0' }], 240); };
// Nani va a una casilla (−1: a su sitio de espera, arriba de la huella)
function naniVa(v, i) {
  const n = v.querySelector('.cvNani'), c = +getComputedStyle(v).getPropertyValue('--col'), M = miEvento(); if (!n || !M) return; let x, y;
  if (i >= 0) { x = i % c + .5; y = Math.floor(i / c) + .86; } else { const hu = M.E.playa ? huellaCava(M.E.playa, c) : -1; x = Math.max(.8, Math.min(c - .8, hu >= 0 ? hu % c + .5 : c / 2)); y = .06; }
  n.style.setProperty('--nx', x); n.style.setProperty('--ny', y); n.classList.toggle('cava', i >= 0);
}
function cavar(i) {
  const v = $('panel').querySelector('.cavaV'), M = miEvento(); if (!v || !M || acaboEvento(M) || cvPasa) return; const E = M.E, P = E.playa; if (P.h.includes(i)) return;
  if (E.palas < 1) { SON.error(); animaP(v.querySelector('.cvBolsa'), [0, -8, 8, -5, 0].map(g => ({ rotate: g + 'deg' })), 380); clearTimeout(v._dice); diceCava(v, 'No quedan palas: <b>sirve pedidos</b>'); v._dice = setTimeout(() => { v._dice = 0; const A = miEvento(); if (A) pintarCava(A); }, 2400); return; }
  E.palas--; P.h.push(i); cvCavando.add(i); guardar(); clearTimeout(cvVuelve); naniVa(v, i); v.querySelector('.cvPalas b').textContent = E.palas;
  const n = v.querySelector('.cvNani'), quieto = quietaP.matches; n.classList.add('hace');
  if (!quieto) [150, 250, 350, 450].forEach((t, k) => setTimeout(() => { n.style.setProperty('--p', k % 2 ? 3 : 2); ruido({ d: .07, vol: .05, f: 1300 + k * 200, q: .6 }); }, t));
  setTimeout(() => destapaCava(v, M, i), quieto ? 0 : 480);
}
function destapaCava(v, M, i) {
  cvCavando.delete(i); if (ventanaAbierta('.cavaV') !== v) return; const E = M.E, P = E.playa, q = EVENTO.cava.playas[E.n]; if (!P || cvPasa) return;
  const b = v.querySelector(`[data-cv="${i}"]`), r = b.getBoundingClientRect(), [x, y] = centro(r), t = P.t.find(t => casillasT(t, q.c).includes(i)), todo = t && casillasT(t, q.c).every(k => P.h.includes(k) && !cvCavando.has(k));
  const s = document.createElement('i'); s.className = 'cvSalpica'; s.style.left = b.offsetLeft + b.offsetWidth / 2 + 'px'; s.style.top = b.offsetTop + b.offsetHeight / 2 + 'px'; v.querySelector('.cvSitio').appendChild(s);
  const a = animaP(s, [{ transform: 'translate(-50%,-40%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%,-75%) scale(1.05)', opacity: 1, offset: .5 }, { transform: 'translate(-50%,-45%) scale(1.2)', opacity: 0 }], 460); a ? a.onfinish = () => s.remove() : s.remove();
  SON.piedra(); const n = v.querySelector('.cvNani'); n.style.setProperty('--p', todo ? 7 : t ? 6 : 5); pintarCava(M);
  if (t && !todo) { SON.une(2); chispasP(x, y, 4, 'brillo', '✨', 34); }
  if (todo) hallaCava(v, P.t.indexOf(t));
  cvVuelve = setTimeout(() => { if (cvCavando.size || cvPasa) return; n.classList.remove('hace'); naniVa(v, -1); }, todo ? 1300 : 850);
  revisaPlaya(todo ? 1150 : 0);
}
// Un tesoro entero: salta, brilla y va a su sitio de la lista
function hallaCava(v, k) {
  const el = v.querySelectorAll('.cvTes>span')[k], va = v.querySelectorAll('.cvLista>span')[k], r = el.getBoundingClientRect(), z = va.getBoundingClientRect(); SON.une(6); chispas(-1, r);
  animaP(el.firstChild, [{ scale: '1' }, { scale: '1.22', offset: .4 }, { scale: '1' }], 520); animaP(va.firstChild, [{ opacity: 0 }, { opacity: 0 }], 900);
  setTimeout(() => vuela(el.innerHTML, r, z, { tam: Math.min(86, r.width / ESC), grande: 1.15, chico: .5, arco: 50, dur: 520 }).then(() => animaP(va, [{ scale: '1' }, { scale: '1.25' }, { scale: '1' }], 300)), 380);
}
// Playa vacía: se cobra su premio y llega otra ola con la siguiente. Se mira también al abrir, por si la ventana se cerró a la mitad
function revisaPlaya(ms = 0) {
  const M = miEvento(); if (!M || M.ev.molde !== 'cava' || acaboEvento(M) || cvPasa || cvCavando.size) return;
  const q = EVENTO.cava.playas[M.E.n]; if (!M.E.playa.t.every(t => halladoT(M.E.playa, t, q.c))) return;
  const k = M.E.n, p = premiosEvento(M.ev)[k]; cvPasa = true; M.E.n++; M.E.playa = nuevaPlaya(M.E.n); darPremio(p); sumarPuntos('ev'); guardar();
  setTimeout(() => {
    const v = ventanaAbierta('.cavaV'), r = v && v.querySelectorAll('.evRonda')[k], rect = r ? r.getBoundingClientRect() : null; SON.nivel(); premioVuela(p, rect); dibujar();
    const sigue = () => { cvPasa = false; const A = miEvento(); if (A && v && ventanaAbierta('.cavaV') === v) pintarCava(A); avisoRecuerdo(p); };
    if (!rect) return sigue(); chispas(-1, rect); const s = v.querySelector('.cvSitio');
    if (quietaP.matches) return sigue();
    animaP(s, [{ translate: '0 0', opacity: 1 }, { translate: '0 24px', opacity: 0 }], 360, { easing: 'ease-in', fill: 'forwards' }); ruido({ d: .7, vol: .05, f: 700, q: .4 }); animaP(v.querySelector('.cvEspuma'), [{ transform: 'none' }, { transform: 'translateY(160px) scaleY(3)', opacity: .9, offset: .5 }, { transform: 'none' }], 900);
    setTimeout(() => { s.getAnimations().forEach(x => x.cancel()); sigue(); animaP(s, [{ translate: '0 -18px', opacity: 0 }, { translate: '0 0', opacity: 1 }], 420); }, 420);
  }, ms);
}
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-cv]'); if (b) cavar(+b.dataset.cv); });
