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
window.addEventListener('pointercancel', () => { arr = null; $('fantasma').style.display = 'none'; $('inventario').classList.remove('sobre'); dibujar(); });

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
      if ((A.bloq && B.bloq) || !resultadoUnir(A, B)) continue;
      const k = A.bloq || B.bloq ? 1 : 0;
      const n = Math.hypot(i % COLS - j % COLS, Math.floor(i / COLS) - Math.floor(j / COLS)) - (i === S.sel || j === S.sel ? 100 : 0);
      if (n < nota[k]) { nota[k] = n; mejor[k] = [i, j]; }
    }
  }
  return conEnvuelto ? mejor[1] || mejor[0] : mejor[0] || mejor[1];
}
function pista() {
  const ahora = Date.now();
  if (arr || document.hidden || ahora - ultimoToque < PISTA_ESPERA || ahora - ultimaPista < PISTA_REPITE) return;
  if ($('panel').classList.contains('ver') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Se turnan: una vez un par suelto, la siguiente uno para liberar un envuelto (si hay de los dos)
  const par = buscarPar(tocaEnvuelto); if (!par) return;
  ultimaPista = ahora; tocaEnvuelto = !tocaEnvuelto;
  const celdas = $('tablero').children, a = celdas[par[0]].getBoundingClientRect(), b = celdas[par[1]].getBoundingClientRect();
  const dx = b.left - a.left, dy = b.top - a.top, d = Math.hypot(dx, dy) || 1, paso = a.width * .1 / ESC;  // dentro del juego agrandado los px ya se multiplican
  [[par[0], 1], [par[1], -1]].forEach(([k, s]) => {
    const p = celdas[k].querySelector('.pic'); if (!p) return;
    const base = getComputedStyle(p).transform, ini = base === 'none' ? 'none' : base;
    const ida = `${base === 'none' ? '' : base} translate(${s * dx / d * paso}px, ${s * dy / d * paso}px) scale(1.15)`;
    p.animate([{ transform: ini }, { transform: ida, offset: .35 }, { transform: ida, offset: .65 }, { transform: ini }], { duration: 650, easing: 'ease-in-out', id: 'pista' });
  });
}
setInterval(pista, 250);
