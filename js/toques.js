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
function quitarPistaTablero() {
  quitarMano();
  document.querySelectorAll('#tablero .pic').forEach(p => p.getAnimations().forEach(a => a.id === 'pista' && a.cancel()));
}
// Si la caja resuelve un pedido, el siguiente toque es para bajarlo. El tablero
// lleno, las ventanas y las lecciones siempre conservan sus propios controles.
function pideBajarRegalo() {
  const p = $('pistaRegalos');
  return !p.hidden && p.classList.contains('pedido') && !enCafe() && !cambiando && nadaAbierto();
}
for (const tipo of ['pointerdown', 'click']) $('app').addEventListener(tipo, e => {
  if (pideBajarRegalo() && !e.target.closest('#regalos,#atajoRegalo')) {
    e.preventDefault(); e.stopPropagation();
  }
}, true);
window.addEventListener('pointerdown', e => {
  ultimoToque = Date.now();
  quitarPistaTablero();
  if (!$('pistaRegalos').hidden && !e.target.closest('#regalos,#atajoRegalo')) cerrarPistaRegalos(ultimoToque);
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
const MANO_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <defs><radialGradient id="guanteG" cx=".38" cy=".32" r=".68"><stop offset=".42" stop-color="#fff"/><stop offset=".83" stop-color="#e3f0ff"/><stop offset="1" stop-color="#99b9e4"/></radialGradient></defs>
  <g transform="rotate(-30 50 50)" stroke="#355a8e" stroke-width="3" stroke-linejoin="round">
    <path fill="url(#guanteG)" d="M35 77C25 67 16 51 23 45Q29 40 39 52V16C39 3 56 3 56 16V35Q68 30 71 42Q84 41 83 54Q92 61 81 73L70 83Z"/>
    <path d="M56 35v10m15-3v8m12 4-3 5M39 52l3 5" stroke="#9baece" fill="none" stroke-linecap="round"/>
    <rect x="31" y="75" width="46" height="16" rx="7" fill="#36c1ee"/><path d="M39 80H68" stroke="#beffff" stroke-linecap="round"/>
  </g></svg>`;
function quitarMano() { if (mano) { mano.el.remove(); mano = null; } }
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
// El consejo de bienvenida se aprende una vez. Este recordatorio vuelve incluso
// en partidas antiguas, sin guardar nada ni mover la fila de clientes.
const esperaRegalos = { desde: 0, hasta: 0, proxima: 0, fin: 0, pedido: null, sinHueco: null };
function etiquetaRegalos() {
  const n = S.regalos.length, pedido = esperaRegalos.pedido;
  if (pedido) return 'Baja ' + datos(pedido.obj).nombre + ' para ' + pedido.nombre + '. Premios pendientes: ' + n;
  return (n === 1 ? 'Un premio pendiente' : n + ' premios pendientes') + '. Toca para bajar al tablero: ' + datos(S.regalos[0]).nombre;
}
function consejoEspacio(breve = false) {
  if (buscarPar(false)) return 'Une dos iguales';
  if (S.pedidos.some(p => p && asignar(p).every(i => i >= 0))) return 'Sirve un pedido';
  if (S.b.some(o => libre(o) && o.t === 'esp' && (ESPECIALES[o.id].energia || ESPECIALES[o.id].monedas || ESPECIALES[o.id].diamantes))) return breve ? 'Cobra un recurso' : 'Toca dos veces las monedas, los diamantes o la energía';
  if (invAbierto() && S.inv.length < S.invEsp && S.b.some(libre)) return breve ? 'Usa el inventario' : 'Arrastra una pieza al inventario';
  return S.b.some(seVende) ? (breve ? 'Vende una pieza' : 'Vende una pieza que te sobre') : 'Libera una casilla';
}
function alBajarRegalo(origen) {
  const ahora = Date.now();
  // Si tocó el atajo, lo dejamos a mano para seguir bajando de uno en uno.
  esperaRegalos.hasta = !esperaRegalos.pedido && origen === $('atajoRegalo') ? ahora + 5000 : 0;
  esperaRegalos.proxima = ahora + 22000;
}
function cerrarPistaRegalos(ahora) {
  const p = $('pistaRegalos');
  if (p.hidden) return;
  esperaRegalos.fin = ahora;
  esperaRegalos.hasta = 0;
  p.hidden = true;
}
// La luz sigue la caja real. Si quedó fuera de la fila, se ofrece junto al mensaje.
function situarPistaRegalos() {
  const p = $('pistaRegalos');
  if (p.hidden) return;
  const a = p.getBoundingClientRect(), r = $('regalos').getBoundingClientRect();
  const fuera = !r.width || r.left < $('filaClientes').getBoundingClientRect().left - 1;
  $('atajoRegalo').hidden = !fuera;
  p.classList.toggle('conAtajo', fuera);
  if (fuera) return;
  Object.assign($('luzRegalos').style, {
    left: (r.left - a.left) / ESC - 3 + 'px', top: (r.top - a.top) / ESC - 4 + 'px',
    width: r.width / ESC + 8 + 'px', height: r.height / ESC + 9 + 'px'
  });
}
$('filaClientes').addEventListener('scroll', situarPistaRegalos, { passive: true });
window.addEventListener('resize', situarPistaRegalos);
function pistaRegalos(ahora, redibuja = false) {
  const n = S.regalos.length, p = $('pistaRegalos'), t = esperaRegalos;
  const pedido = t.pedido, lleno = !!n && S.b.every(Boolean);
  let obligatorio = false;
  if (!n) t.proxima = 0;
  if (!pedido || !lleno) t.sinHueco = null;
  if (!n || enCafe() || document.hidden || cambiando || $('carga') || pasoGuia() || !nadaAbierto() || (!pedido && conCalma.regalos > ahora)) {
    t.desde = t.hasta = 0;
  } else if (pedido) {
    // No espera a que el jugador deje de tocar ni vence a los seis segundos.
    t.desde = 0;
    if (!lleno) {
      t.hasta = 0;
      obligatorio = !arr && !Object.keys(saliendo).length;
    } else if (t.sinHueco !== pedido.obj && !arr) {
      t.sinHueco = pedido.obj;
      t.hasta = ahora + 6000;
    }
  } else {
    if (!t.desde) t.desde = ahora;
    const muchos = n >= 5;
    const quieto = ahora - ultimoToque >= 3500;
    const demora = quieto ? 3500 : muchos ? 7000 : 12000;
    if (ahora >= t.proxima && ahora - t.desde >= demora && !arr && ahora >= avisoHasta && !Object.keys(saliendo).length) {
      t.hasta = ahora + 6000;
      t.proxima = t.hasta + (muchos ? 22000 : 40000);
    }
  }
  if (!obligatorio && ahora >= t.hasta) return cerrarPistaRegalos(ahora);
  if (!redibuja && !p.hidden && p.classList.contains('pedido') === obligatorio) return;
  if (p.hidden) {
    quitarPistaTablero();
    p.querySelector('.gMajo').innerHTML = caraH(guiaH(), !pocoMovimiento.matches);
    $('luzRegalos').innerHTML = FLECHA_G;
  }
  p.hidden = false;
  p.classList.toggle('pedido', obligatorio);
  const obj = pedido?.obj || S.regalos[0];
  const accion = lleno ? consejoEspacio(true) : pedido ? 'Toca la caja para bajar <strong>«' + datos(obj).nombre + '»</strong>' :
    n === 1 ? 'Toca la caja para bajarlo al tablero' : 'Toca la caja para bajar uno al tablero';
  const clave = $('regalos').dataset.k + accion;
  if (p.dataset.k !== clave) {
    p.dataset.k = clave;
    p.classList.toggle('lleno', lleno);
    const titulo = pedido ? (lleno ? '¡Haz sitio para el pedido de ' + pedido.nombre + '!' : '¡Es para ' + pedido.nombre + '!') :
      lleno ? '¡Tus premios están a salvo!' : n === 1 ? '¡Te espera un premio!' : '¡Te esperan ' + n + ' premios!';
    p.querySelector('.gGlobo').innerHTML = `<b>${titulo}</b>${accion}${lleno ? ' para hacer espacio' : ''}.`;
    const atajo = $('atajoRegalo');
    atajo.innerHTML = picDe(obj) + `<span class="cuenta">${n}</span>` + flechaAbajo;
    atajo.setAttribute('aria-label', lleno ? 'Tablero lleno. ' + accion : etiquetaRegalos());
  }
  situarPistaRegalos();
}
function pista() {
  const ahora = Date.now();
  pistaRegalos(ahora);
  // Deja terminar la pista de unión (1,3 s) antes del aviso. También con el tablero lleno.
  const t = esperaRegalos;
  const avisoProximo = t.desde && ahora + 1500 >= Math.max(t.desde + 3500, t.proxima);
  if (pasoGuia() || !$('pistaRegalos').hidden || avisoProximo) { quitarMano(); return; }
  const quieto = !arr && !document.hidden && !$('panel').classList.contains('ver') && !$('app').classList.contains('cafe') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!quieto) { quitarMano(); return; }
  // Al cerrar el aviso se espera de nuevo, sin simular un toque del jugador.
  const sinPista = ahora - Math.max(ultimoToque, t.fin);
  if (sinPista < MANO_ESPERA) { quitarMano(); return; }
  const g = !S.b.some(o => !o) || buscarPar(false) ? -1 : generadorQueFalta();   // no señalar un generador sin espacio
  if (mano) { if (g === mano.i) return; quitarMano(); }   // si ya no falta nada (o falta otra cosa), se va
  if (g >= 0) { ponerMano(g); return; }
  if (sinPista < PISTA_ESPERA || ahora - ultimaPista < PISTA_REPITE) return;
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
