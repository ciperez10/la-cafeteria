// La Cafetería · la ventana de la Feria de cometas por capas (v3.74, dibujos del dueño, css/feria.css). Los premios y las cuentas siguen en js/eventos.js.
// Cada premio va en la canasta de una cometa: la que sigue está despejada, las demás se asoman detrás de su nube, la lista brilla
// y la ganada queda volando con su hilo. El mismo viento lo mueve todo: entra por la izquierda y llega a la derecha un segundo después.
// Medidas en --u (1/100 del ancho de la ventana), las del boceto (taller/linea_grafica/fuentes/feria/). Desde el centro de la cometa:
//   nudo: de dónde cuelga su canasta, de ancho can · nube: [x, y, ancho, dibujo] · cola: [dibujo, x, y, giro, tamaño] · hilo: dónde se amarra · alto: dónde se le engancha la de arriba
//   ata: adónde va su hilo cuando ya se ganó: la estaca de un lado ('izq', 'der'), la 'mano' de Heriberto o el número de la cometa de abajo. Es un tren de cometas,
//   como se hace de verdad: las de arriba van enganchadas a la de abajo, así solo tres hilos llegan al suelo y ninguno se cruza
const FERIA = [
  { f: 'rombo', x: 17, y: 93, w: 20, h: 23.2, nudo: [0, 10.4], can: 14, nube: [0, 6, 23, 4], cola: [1, 5.5, 2.5, 38], hilo: [-3, 5.5], ata: 'izq', alto: [0, -11] },
  { f: 'chichigua', x: 80.5, y: 97, w: 24, h: 19.9, nudo: [0, 8.2], can: 14.5, nube: [0, 5.5, 25, 1], cola: [2, 6.4, 6, 84, .78], hilo: [4, 8], ata: 'der', alto: [0, -9.4] },
  { f: 'pez', x: 49.5, y: 79.5, w: 40, h: 22.4, nudo: [-2.3, 3.4], can: 18.5, nube: [-1, 6.5, 34, 1], cola: [3, 11, 2.5, 20], hilo: [4.5, 8], ata: 'mano', alto: [1.2, -9.6] },
  { f: 'cayena', x: 79.8, y: 53.5, w: 25.4, h: 20.9, nudo: [0, 8], can: 16, nube: [0, 8, 25, 1], cola: [2, 7, 6, 80, .74], hilo: [.5, 8], ata: 1 },
  { f: 'taza', x: 18.6, y: 55, w: 22, h: 18.66, nudo: [-2.1, 6], can: 16.5, nube: [-1.5, 6.5, 24, 1], cola: [3, 5, 5, 30], hilo: [-2.2, 8.6], ata: 0 },
  { f: 'sol', x: 50, y: 38, w: 33.8, h: 33.8, nudo: [0, 4.6], can: 20, nube: [0, 9, 31, 1], cola: [1, 12, -7, 13], hilo: [.2, 13], ata: 2 },
];
const FE_VUELTA = 12000, FE_PASOS = 96;   // todo da la vuelta en 12 s, con 96 cuadros
let feT0 = 0, feVivas = [], feDice = 0;    // cuándo empezó el viento (así al rehacer un movimiento no salta), los que están corriendo, y el reloj del mensaje de un momento
// La ráfaga (0 a 1) en el momento t (0 a 1) para lo que está en x
const feRafaga = (t, x) => [.16, .6].reduce((s, g) => { let d = t - g - x * .0009; d -= Math.round(d); return s + Math.exp(-((d / .05) ** 2)); }, 0);
// Dónde anda la cometa k: [x, y, giro]; y cuánto se columpia su canasta, que siempre llega un poquito tarde
const feVuelo = (k, t) => { const w = Math.PI * 2 * t, f = k * 1.9, g = feRafaga(t, FERIA[k].x);
  return [1.1 * Math.sin(w + f) + .45 * Math.sin(3 * w + f * 2) + 1.5 * g, .9 * Math.sin(2 * w + f * 1.3) + .3 * Math.sin(5 * w + f) - 1.2 * g, 2.6 * Math.sin(2 * w + f + .6) + 1.1 * Math.sin(5 * w + f * 2) + 3.6 * g]; };
const feColumpio = (k, t) => { const w = Math.PI * 2 * t, f = k * 1.9; return 2.4 * Math.sin(3 * w + f * 2 - 1) + 1.1 * Math.sin(7 * w + f) + 4.4 * feRafaga(t - .035, FERIA[k].x) - 3.2 * feRafaga(t - .085, FERIA[k].x); };
// Heriberto jala el hilo: tres tirones seguidos, descansa, y dos más
const feTiron = t => 1.5 * Math.sin(Math.PI * 4 * t) - [.3, .345, .39, .78, .825].reduce((s, g) => s + 5.5 * Math.exp(-(((t - g) / .016) ** 2)), 0);

const fePremio = p => { const q = picsPremio(p), n = p.monedas ? 3 : Math.min(p.diamantes || 1, 2); return `<span class="fePila n${n}${p.mueble ? ' con' : ''}">${q[0][0].repeat(n)}${p.mueble ? q[1][0] : ''}</span>`; };
const feCometa = (q, p, k) => `<button class="feCom ${q.f}" data-evcob="${k}" aria-label="Premio ${k + 1}" style="--x:${q.x};--y:${q.y};--w:${q.w};--h:${q.h};--kx:${q.nudo[0]};--ky:${q.nudo[1]};--can:${q.can}"><span class="feO">
  <i class="feBrilla"></i><span class="feV"><span class="feSalto"><span class="feGiro"><i class="feCola" style="--cola:var(--ui-feria_cola_${q.cola[0]});left:calc(var(--q)*${q.cola[1]});top:calc(var(--q)*${q.cola[2]});rotate:${q.cola[3]}deg${q.cola[4] ? `;scale:${q.cola[4]}` : ''}"><i><i></i></i></i><i class="feK a"></i><i class="feK b"></i></span></span></span>
  <i class="feNube n${q.nube[3]}" style="--nx:${q.nube[0]};--ny:${q.nube[1]};--nw:${q.nube[2]};--k:${k}"></i>
  <span class="feV"><span class="feCanasta"><i class="feAtras"></i>${fePremio(p)}<i class="feFrente"></i><b class="feEtq"><span>${picsPremio(p)[0][1]}</span><i></i></b><i class="feChis"></i><i class="feChis"></i><i class="feChis"></i><i class="feChis"></i></span></span></span></button>`;
// La grama de adelante y la de atrás: [x, ancho, dibujo, espejo, cuánto baja]
const FE_GRAMA = [[1, 22, 1, 0, -13], [73, 20, 1, 0, -15], [-1, 17, 1, 0, 2], [20, 11, 2, 0, 2.4], [52, 12, 2, 0, 2], [60, 9, 2, 1, 2.6], [78, 12, 2, 0, 2], [86, 16, 1, 0, 2.6]];

function abrirFeria(M) {
  const ev = M.ev, P = premiosEvento(ev), hierba = ([x, w, d, e, y]) => `<i class="feGrama g${d}" style="--x:${x};--w:${w};--bj:${y};${e ? 'scale:-1 1' : ''}"></i>`, carr = (l, c) => `<i class="feCarrete ${l}" style="background-image:var(--ui-feria_carrete_${c})"></i>`;
  $('panel').innerHTML = `<div class="caja mini feriaV eventoV">
    <div class="feEsc"><div class="feMundo">
      <div class="fePaisaje"><i class="feMar"></i><i class="fePalma"></i><i class="feReluz"></i><i class="feReluz"></i><i class="feReluz"></i><i class="feReluz"></i></div><i class="feLejos"></i><i class="feLejos l2"></i><i class="feGaviota"></i>
      <i class="feOla"></i><i class="feOla dos"></i>
      <div class="feHilos"></div><div class="feCielo">${[5, 3, 4, 2, 1, 0].map(k => feCometa(FERIA[k], P[k], k)).join('')}</div>${FE_GRAMA.slice(0, 2).map(hierba).join('')}
      <div class="feEstaca izq"><i></i>${carr('', 1)}${carr('dos', 3)}</div><div class="feEstaca der"><i></i>${carr('', 2)}${carr('dos', 3)}</div>
      <div class="feHeri"><span class="feNormal"><i class="feBrazo"></i><span class="feCuerpo"><i></i><i class="feOjos"></i></span></span><i class="feCelebra"></i></div>
      <div class="feNani"><span class="feSentada"><i class="feRabo"></i><i></i></span><i class="feSalta"></i></div>${FE_GRAMA.slice(2).map(hierba).join('')}</div></div>
    <i class="fePoste"></i><i class="fePoste der"></i><span class="fePlaca"><b>${tiempoCorto(M.fin - Date.now())}</b></span><i class="feArco"></i>
    <div class="feBander"><i></i>${Array.from({ length: 9 }, (_, k) => `<i style="--k:${k};background-image:var(--ui-feria_bander_${k % 3 + 1})"></i>`).join('')}</div>
    <i class="fePalito"></i><i class="fePalito der"></i><span class="feMolino"><i></i></span><span class="feMolino der"><i></i></span><h2 class="feCartel" aria-label="${ev.nombre}"></h2>
    <button class="cerrar" title="Cerrar">✕</button>
    <div class="feMesa"><i class="feMantel"></i><i class="feVara"></i><div class="feCosas"><div class="feCinta"><div></div></div>
      <div class="feBarra"><div class="feRanura"><span class="feSurco"><i></i></span><span class="feRuedas"><i></i></span></div><b class="feCuenta"></b></div><div class="fePapel">${ev.efecto.dice}</div></div></div></div>`;
  $('panel').classList.add('ver'); feT0 = document.timeline.currentTime || 0; ajustarFeria(); pintarFeria(M, true);
}
// Reparte el alto entre el cielo (--E) y la mesa (--M), así la ventana llena cualquier pantalla sin deslizarse. --c: cuánto se achican las cometas y la gente
function ajustarFeria() {
  const p = $('panel'), v = p.querySelector('.feriaV'); if (!v) return;
  const e = getComputedStyle(p), an = p.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight), al = p.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom);
  const u = Math.min(an, al / 1.77) / 100, T = al / u, M = Math.max(41, Math.min(47, 41 + (T - 177) * .2)), E = Math.min(171, T - M), c = (E - 21) / 150; v._m = { u, E, c };
  Object.entries({ u: u.toFixed(3) + 'px', E: E.toFixed(2), M: M.toFixed(2), c: c.toFixed(3) }).forEach(([k, x]) => v.style.setProperty('--' + k, x)); v._hilos = ''; moverFeria(v);
  const A = miEvento(); if (A) hilosFeria(v, A);
}
// Un movimiento que nunca para, hecho de la misma vuelta de 12 s que todos los demás: f(t) devuelve su transform
const feAnima = (el, f) => { if (!el || quietaP.matches) return; const x = el.animate(Array.from({ length: FE_PASOS + 1 }, (_, i) => ({ transform: f(i / FE_PASOS) })), { duration: FE_VUELTA, iterations: Infinity }); x.startTime = feT0; return x; };
function moverFeria(v) {
  feVivas.forEach(x => x && x.cancel()); const { u, c } = v._m, q = u * c, px = n => n.toFixed(2) + 'px', vivas = (feVivas = []), mas = (el, f) => vivas.push(feAnima(el, f));
  FERIA.forEach((_, k) => { const el = v.querySelector(`[data-evcob="${k}"]`), va = t => { const [x, y] = feVuelo(k, t); return `translate(${px(x * q)},${px(y * q)})`; };
    el.querySelectorAll('.feV').forEach(x => mas(x, va)); mas(el.querySelector('.feGiro'), t => `rotate(${feVuelo(k, t)[2].toFixed(2)}deg)`); mas(el.querySelector('.feCanasta'), t => `rotate(${feColumpio(k, t).toFixed(2)}deg)`);
    mas(el.querySelector('.feEtq'), t => `rotate(${(-.5 * feColumpio(k, t - .02)).toFixed(2)}deg)`); });
  mas(v.querySelector('.feBrazo'), t => `rotate(${feTiron(t).toFixed(2)}deg)`);
  v.querySelectorAll('.feGrama').forEach((el, k) => { const x = FE_GRAMA[k][0] + FE_GRAMA[k][1] / 2; mas(el, t => `skewX(${(-2 * Math.sin(Math.PI * 6 * t + k) - 15 * feRafaga(t, x)).toFixed(2)}deg) scaleY(${(1 - .1 * feRafaga(t, x)).toFixed(3)})`); });
  v.querySelectorAll('.feOla').forEach((el, k) => mas(el, t => { let d = (t - .12 - k * .44) % 1; if (d < 0) d++; return `translateX(${px(u * (-60 + Math.min(d / .2, 1) * 190))}) skewX(-24deg)`; }));
}
// Los hilos: las tres de abajo, primero a la mano de Heriberto y, ganadas, a su sitio; las de arriba, enganchadas a la de abajo.
// Se dibujan quietos y se estiran (skew y scale) para seguir a sus dos puntas a la vez
function hilosFeria(v, M) {
  const { u, E, c } = v._m, hay = porCobrarEvento(M), sig = pasosEvento(M.ev, M.E).findIndex(x => M.E.n < x), caja = v.querySelector('.feHilos');
  const toca = hay.length ? Math.min(...hay) : sig, va = FERIA.map((q, k) => M.E.cob.includes(k) ? q.ata : k === toca && k < 3 ? 'mano' : (k === toca || hay.includes(k)) && q.ata !== 'mano' ? q.ata : null), firma = va + ''; if (v._hilos === firma) return;
  const antes = (v._hilos || '').split(','), nuevo = v._hilos !== ''; v._hilos = firma;
  const hx = 11.4 + (1 - c) * 14, base = E + 2 * c, hombro = [hx + 31.7 * c, base - 25.8 * c], r = [15.2 * c, -25.6 * c], sitio = { izq: [10, E - 27.4 * c], der: [90, E - 27.4 * c], mano: [hombro[0] + r[0], hombro[1] + r[1]] };
  const punto = (k, p) => [FERIA[k].x + p[0] * c, 21 + (FERIA[k].y - 21) * c + p[1] * c];
  // Cuánto se corre, en el momento t, un punto p de la cometa k; y la punta del carrete cuando él jala
  const anda = (k, p, t) => { const [x, y, z] = feVuelo(k, t), h = z * Math.PI / 180, s = Math.sin(h), d = Math.cos(h) - 1; return [(x + p[0] * d - p[1] * s) * c, (y + p[0] * s + p[1] * d) * c]; };
  const jala = t => { const g = feTiron(t) * Math.PI / 180, s = Math.sin(g), d = Math.cos(g) - 1; return [r[0] * d - r[1] * s, r[0] * s + r[1] * d]; };
  const de = k => typeof va[k] === 'number' ? punto(va[k], FERIA[va[k]].alto) : sitio[va[k]], largo = k => { const a = de(k), b = punto(k, FERIA[k].hilo); return [b[0] - a[0], b[1] - a[1]]; };
  caja.innerHTML = va.map((a, k) => { if (a === null) return ''; const A = de(k), V = largo(k), s = (a === 'izq' ? 1 : typeof a === 'number' ? 0 : -1) * .13, d = `M0 0Q${(V[0] / 2 + V[1] * s).toFixed(2)} ${(V[1] / 2 - V[0] * s).toFixed(2)} ${V[0].toFixed(2)} ${V[1].toFixed(2)}`;
    return `<svg data-k="${k}" class="${a === 'mano' ? 'suyo' : ''}" viewBox="0 0 10 10" style="left:${A[0] * u}px;top:${A[1] * u}px;width:${u * 10}px;height:${u * 10}px"><path class="s" d="${d}" pathLength="1"/><path d="${d}" pathLength="1"/></svg>`; }).join('');
  caja.querySelectorAll('svg').forEach(el => { const k = +el.dataset.k, a = va[k], Vy = largo(k)[1];
    feAnima(el, t => { const [ax, ay] = a === 'mano' ? jala(t) : typeof a === 'number' ? anda(a, FERIA[a].alto, t) : [0, 0], [bx, by] = anda(k, FERIA[k].hilo, t), s = 1 + (by - ay) / Vy;
      return `translate(${(ax * u).toFixed(2)}px,${(ay * u).toFixed(2)}px) skewX(${(Math.atan((bx - ax) / (Vy * s)) * 180 / Math.PI).toFixed(3)}deg) scaleY(${s.toFixed(4)})`; });
    if (nuevo && antes[k] !== String(a ?? '')) el.querySelectorAll('path').forEach(x => animaP(x, [{ strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDasharray: 1, strokeDashoffset: 0 }], 620)); });
}
const feTexto = (v, a, b) => { const s = v.querySelector('.feCinta div'), t = `<b>${a}</b>${b ? `<span>${b}</span>` : ''}`; if (s._t === t) return; const p = s._t; s._t = t; s.innerHTML = t; if (p) animaP(s, [{ opacity: 0, translate: '0 40%' }, { opacity: 1, translate: '0 0' }], 260); };
// Pone todo como va: solo cambian clases y textos, así nada salta ni vuelve a empezar
function pintarFeria(M, nueva) {
  const v = $('panel').querySelector('.feriaV'); if (!v || !M) return;
  const P = pasosEvento(M.ev, M.E), hay = porCobrarEvento(M), fin = acaboEvento(M), sig = P.findIndex(x => M.E.n < x), de = sig > 0 ? P[sig - 1] : 0, a = sig < 0 ? 1 : (M.E.n - de) / (P[sig] - de);
  FERIA.forEach((_, k) => { const el = v.querySelector(`[data-evcob="${k}"]`), ya = M.E.cob.includes(k), lista = hay.includes(k); el.classList.toggle('ya', ya); el.classList.toggle('lista', lista); el.classList.toggle('falta', !ya && !lista); el.classList.toggle('sig', k === sig && !hay.length); });
  const rueda = () => v.querySelector('.feRanura').style.setProperty('--va', a.toFixed(3)); if (nueva) setTimeout(rueda, 420); else rueda();
  v.querySelector('.feCuenta').innerHTML = sig < 0 ? '<i></i>' : `${picsPremio(premiosEvento(M.ev)[sig])[0][0]}<span>${M.E.n - de}/${P[sig] - de}</span>`;
  clearTimeout(feDice); const [que, suma] = M.ev.como.split(': ');
  if (fin) feTexto(v, M.ev.gracias, proximoEvento(M.clave)); else if (hay.length) feTexto(v, '¡Ganaste un premio!', 'Toca la canasta que brilla'); else feTexto(v, `${que} y gana el premio`, suma);
  hilosFeria(v, M); if (nueva) entraFeria(v);
}
// Al abrir: cae el cartel, sube la mesa, se asoman Heriberto y Nani, y las cometas entran con el viento, una tras otra
function entraFeria(v) {
  const { u } = v._m, px = n => n * u + 'px', reb = 'cubic-bezier(.3,1.4,.5,1)', en = (s, c, ms, d) => v.querySelectorAll(s).forEach((x, k) => animaP(x, c, ms, { delay: d + k * 60, fill: 'backwards', easing: reb }));
  en('.feCartel,.feBander', [{ translate: `0 ${px(-34)}` }, { translate: '0 0' }], 560, 0); en('.feMolino', [{ scale: '0' }, { scale: '1' }], 520, 220); en('.feMesa', [{ translate: `0 ${px(30)}` }, { translate: '0 0' }], 480, 0);
  en('.feHeri', [{ translate: `0 ${px(40)}` }, { translate: '0 0' }], 620, 180); en('.feNani', [{ translate: `${px(20)} ${px(26)}` }, { translate: '0 0' }], 620, 380);
  FERIA.forEach((q, k) => animaP(v.querySelector(`[data-evcob="${k}"]`), [{ opacity: 0, translate: `${px(-16)} ${px(22)}`, scale: '.6' }, { opacity: 1, offset: .5 }, { opacity: 1, translate: '0 0', scale: '1' }], 820, { delay: 160 + k * 90, fill: 'backwards', easing: 'cubic-bezier(.25,1.2,.45,1)' }));
  animaP(v.querySelector('.feHilos'), [{ opacity: 0 }, { opacity: 0, offset: .75 }, { opacity: 1 }], 1500);
}
// Tocar una que todavía no: se sacude y la cinta dice cuánto le falta
function faltaFeria(M, k) {
  const v = $('panel').querySelector('.feriaV'), n = pasosEvento(M.ev, M.E)[k] - M.E.n; SON.toc();
  animaP(v.querySelector(`[data-evcob="${k}"]`), [0, -5, 5, -3, 0].map(g => ({ rotate: g + 'deg' })), 420); feTexto(v, `A esa cometa le falta${n > 1 ? `n ${n} puntos` : ' 1 punto'}`, 'Las de abajo suben primero'); clearTimeout(feDice); feDice = setTimeout(() => ventanaAbierta('.feriaV') === v && pintarFeria(miEvento()), 2600);
}
// Una ráfaga fuerte: los molinetes se aceleran, la grama se acuesta, pasan pétalos volando y cada cometa da un brinco cuando el viento le llega
function vientoFeria(v) {
  const { u } = v._m, mundo = v.querySelector('.feMundo'), azar = (a, b) => a + Math.random() * (b - a); SON.viento(); if (quietaP.matches) return;
  v.querySelectorAll('.feMolino i').forEach(x => { const g = x.getAnimations()[0]; if (g) { g.updatePlaybackRate(7); setTimeout(() => g.updatePlaybackRate(2.6), 1300); setTimeout(() => g.updatePlaybackRate(1), 2200); } });
  v.querySelectorAll('.feGrama').forEach((x, k) => animaP(x, [{ rotate: '0deg' }, { rotate: '9deg', offset: .3 }, { rotate: '-4deg', offset: .65 }, { rotate: '0deg' }], 1100, { delay: FE_GRAMA[k][0] * 5 }));
  FERIA.forEach((q, k) => animaP(v.querySelector(`[data-evcob="${k}"]`), [{ translate: '0 0' }, { translate: `${u * 3}px ${u * -2.6}px`, offset: .3 }, { translate: `${u * -1}px ${u * .8}px`, offset: .68 }, { translate: '0 0' }], 1200, { delay: q.x * 5, easing: 'ease-in-out' }));
  for (let k = 0; k < 12; k++) { const e = document.createElement('i'), y = azar(24, v._m.E - 20) * u; e.className = `fePetalo p${k % 3}`; mundo.append(e);
    const x = e.animate([{ transform: `translate(${-30 * u}px,${y}px) rotate(0deg)` }, { transform: `translate(${40 * u}px,${y - azar(-6, 10) * u}px) rotate(200deg)`, offset: .5 }, { transform: `translate(${125 * u}px,${y - azar(0, 14) * u}px) rotate(430deg)` }], { duration: azar(900, 1700), delay: azar(0, 420), fill: 'both' }); x.onfinish = () => e.remove(); }
}
// Heriberto levanta los brazos y Nani salta, los dos durante ms; los hilos que él sostiene esperan
function celebraFeria(v, ms, brincos) {
  // la pose cambia de golpe, en un solo cuadro y en pleno aplastadito, como en los dibujos animados: si una se funde con la otra se ven dos cabezas
  const cambia = (a, b) => [{ opacity: a }, { opacity: a, offset: 50 / ms }, { opacity: b, offset: 50 / ms }, { opacity: b, offset: 1 - 50 / ms }, { opacity: a, offset: 1 - 50 / ms }, { opacity: a }], sale = cambia(1, 0), entra = cambia(0, 1), { u } = v._m, hop = (alto, n) => { const l = [{ translate: '0 0', scale: '1 1' }]; for (let k = 0; k < n; k++) l.push({ translate: '0 0', scale: '1.05 .93', offset: (k + .12) / n }, { translate: `0 ${-alto * u}px`, scale: '.97 1.04', offset: (k + .5) / n }, { translate: '0 0', scale: '1.03 .96', offset: (k + .92) / n }); return [...l, { translate: '0 0', scale: '1 1' }]; };
  if (quietaP.matches) return; const c = v.querySelector('.feCelebra'), j = v.querySelector('.feSalta');
  animaP(v.querySelector('.feNormal'), sale, ms); animaP(c, entra, ms); animaP(c, hop(1.6, brincos), ms, { easing: 'ease-in-out' }); v.querySelectorAll('.feHilos .suyo').forEach(x => animaP(x, sale, ms));
  animaP(v.querySelector('.feSentada'), sale, ms); animaP(j, entra, ms); animaP(j, hop(9, brincos), ms, { easing: 'ease-in-out' }); SON.guau(Math.min(3, brincos));
}
// Cobrar una: el tirón, el premio salta de la canasta y vuela a su contador, el viento se lleva la nube, la cometa sube contenta y celebran. Ya está todo guardado
function ganaFeria(M, k, p) {
  const v = $('panel').querySelector('.feriaV'), el = v.querySelector(`[data-evcob="${k}"]`), pila = el.querySelector('.fePila'), { u } = v._m, fin = acaboEvento(M), sigue = () => ventanaAbierta('.feriaV') === v, r = pila.getBoundingClientRect(), ms = fin ? 3600 : 1700;
  SON.une(6); animaP(el, [{ scale: '1' }, { scale: '.93 1.06', offset: .3 }, { scale: '1.07 .96', offset: .6 }, { scale: '1' }], 380); animaP(pila, [{ translate: '0 0', scale: '1' }, { translate: '0 8%', scale: '1.1 .85', offset: .3 }, { translate: '0 -70%', scale: '1.35', opacity: 1, offset: .85 }, { translate: '0 -80%', scale: '.5', opacity: 0 }], 430, { fill: 'forwards' });
  setTimeout(() => { premioVuela(p, r); if (!sigue()) return; chispas(-1, r); pintarFeria(miEvento() || M); pila.getAnimations().forEach(x => x.effect.getTiming().fill === 'forwards' && x.cancel());
    animaP(el.querySelector('.feEtq'), [{ rotate: 'x 90deg' }, { rotate: 'x -20deg', offset: .6 }, { rotate: 'x 0deg' }], 420); animaP(el.querySelector('.feEtq i'), [{ scale: '0' }, { scale: '0', offset: .3 }, { scale: '1.6', offset: .7 }, { scale: '1' }], 620);
    vientoFeria(v); SON.nivel(); celebraFeria(v, ms, fin ? 5 : 2); FERIA.forEach((_, j) => (fin || j === k) && alegraFeria(v, j, fin ? j * 180 : 0)); if (fin) confetiFeria(v);
  }, 400);
  setTimeout(() => avisoRecuerdo(p), fin ? 3300 : 1900);
}
function alegraFeria(v, k, d) { const { u } = v._m, s = v.querySelector(`[data-evcob="${k}"] .feSalto`); animaP(s, [{ translate: '0 0', rotate: '0deg', scale: '1' }, { translate: `0 ${1.2 * u}px`, rotate: '6deg', scale: '.97', offset: .14 }, { translate: `${2 * u}px ${-4.5 * u}px`, rotate: '-16deg', scale: '1.1', offset: .42 }, { translate: `${-1 * u}px ${-2 * u}px`, rotate: '9deg', scale: '1.05', offset: .7 }, { translate: '0 0', rotate: '0deg', scale: '1' }], 1250, { delay: d, easing: 'ease-in-out' }); }
function confetiFeria(v) {
  if (quietaP.matches) return; const { u, E } = v._m, m = v.querySelector('.feMundo');
  for (let k = 0; k < 44; k++) { const e = document.createElement('i'); e.className = `feConfeti p${k % 4}`; e.style.left = 4 + Math.random() * 92 + '%'; m.append(e); const g = Math.random() * 720 - 360;
    e.animate([{ transform: 'translateY(0) rotate(0) rotateX(0)' }, { transform: `translate(${(Math.random() * 16 - 4) * u}px,${(E + 8) * u}px) rotate(${g}deg) rotateX(${g * 3}deg)` }], { duration: 2200 + Math.random() * 1700, delay: Math.random() * 1500, fill: 'backwards', easing: 'cubic-bezier(.3,.2,.7,1)' }).onfinish = () => e.remove(); }
}
