// La Cafetería · arrastrar y tocar en el tablero, y la pista.
// ---------- Arrastrar y tocar ----------
let arr = null;
$('tablero').addEventListener('pointerdown', e => {
  const c = e.target.closest('.celda'); if (!c) return;
  const i = +c.dataset.i;
  arr = { i, x: e.clientX, y: e.clientY, movido: false, tieneAlgo: libre(S.b[i]) };
});
window.addEventListener('pointermove', e => {
  if (!arr || !arr.tieneAlgo) return;
  if (!arr.movido && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) > 8) {
    arr.movido = true;
    const f = $('fantasma'); f.innerHTML = picDe(S.b[arr.i]); f.style.display = 'block';
    $('tablero').children[arr.i].classList.add('arrastre');
  }
  if (arr.movido) { const f = $('fantasma'); f.style.left = e.clientX + 'px'; f.style.top = e.clientY + 'px';
    $('inventario').classList.toggle('sobre', !!document.elementFromPoint(e.clientX, e.clientY)?.closest('#inventario')); }
});
window.addEventListener('pointerup', e => {
  if (!arr) return;
  const a = arr; arr = null;
  $('fantasma').style.display = 'none';
  if (a.movido) {
    $('inventario').classList.remove('sobre');
    const bajo = document.elementFromPoint(e.clientX, e.clientY), destino = bajo?.closest('.celda');
    if (bajo?.closest('#inventario')) guardarInv(a.i);
    else if (destino) soltar(a.i, +destino.dataset.i); else dibujar();
  } else { anillo(a.i); tocar(a.i); }
});
window.addEventListener('pointercancel', () => { arr = null; $('fantasma').style.display = 'none'; $('inventario').classList.remove('sobre'); if (S) dibujar(); });

// ---------- Pista: si no tocas nada unos segundos, dos iguales se asoman una hacia la otra ----------
const PISTA_ESPERA = 3000, PISTA_REPITE = 3000;
let ultimoToque = Date.now(), ultimaPista = 0, tocaEnvuelto = false;
window.addEventListener('pointerdown', () => {
  ultimoToque = Date.now();
  document.querySelectorAll('#tablero .pic').forEach(p => p.getAnimations().forEach(a => a.id === 'pista' && a.cancel()));
}, { passive: true });
// El par más cercano que se puede unir (si hay uno seleccionado, primero con ese).
// También cuenta uno suelto con su igual ENVUELTO: unirlos lo libera.
// conEnvuelto: true = busca primero un par con envuelto, false = primero uno de dos sueltos
function buscarPar(conEnvuelto) {
  const mejor = [null, null], nota = [Infinity, Infinity]; // [dos sueltos, con envuelto]
  for (let i = 0; i < S.b.length; i++) {
    const A = S.b[i]; if (!A || A.bloq === 'caja') continue;
    for (let j = i + 1; j < S.b.length; j++) {
      const B = S.b[j]; if (!B || B.bloq === 'caja') continue;
      if ((A.bloq && B.bloq) || A.bloq === 'pompa' || B.bloq === 'pompa' || !resultadoUnir(A, B)) continue;
      const k = A.bloq || B.bloq ? 1 : 0;
      const n = Math.hypot(i % COLS - j % COLS, Math.floor(i / COLS) - Math.floor(j / COLS)) - (i === S.sel || j === S.sel ? 100 : 0);
      if (n < nota[k]) { nota[k] = n; mejor[k] = [i, j]; }
    }
  }
  return conEnvuelto ? mejor[1] || mejor[0] : mejor[0] || mejor[1];
}
// ---------- Manita (v2.84): si falta algo de un pedido y no hay nada que unir, toca el generador que lo da ----------
// v2.86: si hay dos iguales para unir, primero va la pista de unir (la manita solo cuando ya no queda nada que unir)
// Sale a los 2,5 s sin tocar nada y aprieta una vez por segundo hasta que se toque la pantalla (como en el video de referencia)
const MANO_ESPERA = 2500;
let mano = null;   // { i: casilla del generador, el }
const MANO_SVG = '<svg viewBox="0 0 100 100"><g transform="rotate(-30 50 50)" fill="#fff" stroke="#3b4a6b" stroke-width="3" stroke-linejoin="round">' +
  '<ellipse cx="33" cy="60" rx="8" ry="14" transform="rotate(-30 33 60)"/><rect x="34" y="40" width="40" height="40" rx="15"/>' +
  '<circle cx="64" cy="47" r="9"/><circle cx="71" cy="57" r="8"/><circle cx="72" cy="67" r="7"/><rect x="42" y="8" width="16" height="48" rx="8"/>' +
  '<rect x="36" y="76" width="38" height="14" rx="5" fill="#ff8a72"/></g></svg>';
function quitarMano() { if (mano) { mano.el.remove(); mano = null; } }
window.addEventListener('pointerdown', quitarMano, { passive: true });
window.addEventListener('resize', quitarMano);
const daCadena = (id, c) => (GENERADORES[id].produce || []).some(x => x.c === c);
// El generador para lo primero que falte en la fila (de adelante hacia atrás)
function generadorQueFalta() {
  for (const p of S.pedidos) {
    if (!p) continue;
    const idx = asignar(p);
    for (let n = 0; n < p.items.length; n++) {
      const it = p.items[n]; if (idx[n] >= 0) continue;
      const i = S.b.findIndex(o => o && o.t === 'gen' && !o.bloq && produce(o.id) && daCadena(o.id, it.c));
      if (i >= 0) return i;
    }
  }
  return -1;
}
function ponerMano(i) {
  const celda = $('tablero').children[i]; if (!celda) return;
  const z = $('zona').getBoundingClientRect(), r = celda.getBoundingClientRect(), el = document.createElement('div');
  el.id = 'mano'; el.innerHTML = MANO_SVG;
  const lado = r.width / ESC * 1.25;   // la punta del dedo (29 %, 14 % del dibujo) cae en el centro de la casilla, un poco abajo
  el.style.left = ((r.left - z.left) / ESC + r.width / ESC * .5 - lado * .29) + 'px';
  el.style.top = ((r.top - z.top) / ESC + r.height / ESC * .55 - lado * .14) + 'px';
  $('zona').append(el); mano = { i, el };
}
function pista() {
  const ahora = Date.now(); if (pasoGuia()) { quitarMano(); return; }   // con la guía, la manita es la suya
  const quieto = !arr && !document.hidden && !$('panel').classList.contains('ver') && !$('app').classList.contains('cafe') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!quieto) { quitarMano(); return; }
  if (ahora - ultimoToque < MANO_ESPERA) { quitarMano(); return; }
  const g = buscarPar(false) ? -1 : generadorQueFalta();   // con algo para unir, primero la pista de unir
  if (mano) { if (g === mano.i) return; quitarMano(); }   // si ya no falta nada (o falta otra cosa), se va
  if (g >= 0) { ponerMano(g); return; }
  if (ahora - ultimoToque < PISTA_ESPERA || ahora - ultimaPista < PISTA_REPITE) return;
  // Se turnan: una vez un par suelto, la siguiente uno para liberar un envuelto (si hay de los dos)
  const par = buscarPar(tocaEnvuelto); if (!par) return;
  ultimaPista = ahora; tocaEnvuelto = !tocaEnvuelto;
  const celdas = $('tablero').children, a = celdas[par[0]].getBoundingClientRect(), b = celdas[par[1]].getBoundingClientRect();
  const dx = b.left - a.left, dy = b.top - a.top, d = Math.hypot(dx, dy) || 1, paso = a.width * .1 / ESC;  // dentro del juego agrandado los px ya se multiplican
  [[par[0], 1], [par[1], -1]].forEach(([k, s]) => {
    const p = celdas[k].querySelector('.pic'); if (!p) return;
    const base = getComputedStyle(p).transform, ini = base === 'none' ? 'none' : base;
    const ida = `${base === 'none' ? '' : base} translate(${s * dx / d * paso}px, ${s * dy / d * paso}px) scale(1.15)`;
    p.animate([{ transform: ini }, { transform: ida, offset: .35 }, { transform: ida, offset: .65 }, { transform: ini }], { duration: 650, iterations: 2, easing: 'ease-in-out', id: 'pista' });   // se acercan dos veces seguidas (v2.94)
  });
}
