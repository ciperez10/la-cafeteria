// La Cafetería · las ventanas como lugares (v3.89, dibujos del dueño, css/escena.css): cada ventana es un sitio dibujado entero (es_<id>_lugar) con sus cosas encima.
// Todo se diseña en px sobre un ancho de 390 y ajustarEscena() agranda o achica la ventana entera para llenar cualquier pantalla sin deslizarse.
// En una pantalla más bajita el dibujo no se aplasta: se le quitan pedazos lisos (el cielo, la tabla de un mostrador), que no se notan. LUGAR dice de cada uno:
//   al: alto del dibujo (todos miden 864 de ancho) · quita: pedazos lisos que se pueden acortar [desde, hasta], en partes del alto · min: hasta qué alto se puede acortar (en px de 390)
//   y: sitios del dibujo que usa su css; cada uno sale como --y-<nombre>, ya con lo que se quitó
const LUGAR = {
  guagua: { al: 1872, quita: [[.13, .22], [.64, .87]], min: 700, y: { calle: .517, barra: .533, frente: .6 } },
  cumple: { al: 1872, quita: [[.437, .5], [.79, .91]], min: 700, y: { mesa: .408, filo: .5, piso: .575, mantel: .7, cae: .785 } },
  faroles: { al: 1872, quita: [[.17, .3], [.8, .92]], min: 700, y: { soga1: .149, soga2: .411, mar: .6, muelle: .69 } },
};
const ESC_AN = 390, ESC_FUNDE = 22;   // ancho de diseño · cuánto se funden dos pedazos donde se juntan
const lugarHtml = id => { const q = LUGAR[id].quita || []; return `<div class="esF">${Array.from({ length: q.length + 1 }, () => `<span class="esP">${pic(`es_${id}_lugar`, '')}</span>`).join('')}</div>`; };
// Una pieza suelta: su dibujo completo, con el alto que le toque (se le pone el ancho). El ancho y el sitio, en css
const pz = (id, cls = '', st = '') => `<span class="pz ${cls}"${st ? ` style="${st}"` : ''}>${pic('es_' + id, '')}</span>`;
// El cartel con el título. CARTEL_E: dónde está la tabla lisa de cada uno [izquierda, arriba, derecha, abajo], en %, y su ancho / alto
const CARTEL_E = { guagua_3: [26, 38, 74, 84, 1.651], cumple_1: [13, 66, 89, 92, 1.246], faroles_1: [22, 55, 78, 91, 1.362], energia_1: [20, 42, 82, 88, 1.4], tienda_1: [41, 18, 94, 86, 1.694], concurso_1: [40, 28, 88, 88, 1.494], camino_1: [10, 29, 88, 66, 1.438], pase_1: [41, 27, 92, 80, 1.757],
  paquete_1: [42, 30, 88, 86, 1.509], resena_6: [36, 32, 92, 80, 1.647], kit_cava_1: [33, 22, 72, 84, 2.095], kit_arma_1: [22, 22, 82, 78, 2.296], kit_amor_1: [29, 36, 70, 86, 1.908], kit_carnaval_1: [38, 45, 84, 73, 1.713], kit_madres_1: [29, 20, 77, 74, 2.331], misiones_1: [15, 16, 87, 50, 1.77] };
const cartelE = (pieza, texto) => { const c = CARTEL_E[pieza];
  return `<h2 class="esT t-${pieza}" style="aspect-ratio:${c[4]}">${pic('es_' + pieza, '')}<span class="esTx" style="left:${c[0]}%;top:${c[1]}%;right:${100 - c[2]}%;bottom:${100 - c[3]}%"><b>${texto}</b></span></h2>`; };
// Arma la ventana y la abre. clase: las de siempre de esa ventana (las pruebas y lo demás del juego la buscan por ahí)
function abrirLugar(id, clase, cartel, dentro) {
  $('panel').innerHTML = `<div class="caja escV e-${id} ${clase}" data-esc="${id}">${lugarHtml(id)}${cartel}${dentro}<button class="cerrar" title="Cerrar">✕</button></div>`;
  $('panel').classList.add('ver'); ajustarEscena(); return $('panel').firstElementChild;
}
function ajustarEscena() {
  const p = $('panel'), v = p.querySelector('.escV'); if (!v) return;
  const L = LUGAR[v.dataset.esc], e = getComputedStyle(p), an = p.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight), al = p.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom);
  const todo = ESC_AN * L.al / 864, q = L.quita || [], min = L.min || todo, s = Math.min(an / ESC_AN, al / min), A = Math.max(min, Math.min(todo, al / s));
  const largo = q.reduce((t, [a, b]) => t + b - a, 0) * todo, f = largo ? (todo - A) / largo : 0;   // f: qué parte de cada pedazo liso se quita
  const y = x => todo * x - q.reduce((t, [a, b]) => t + Math.max(0, Math.min(x, b) - a) * f, 0) * todo;
  const pon = (k, x) => v.style.setProperty('--' + k, x);
  pon('s', s.toFixed(4)); pon('al', A.toFixed(1) + 'px'); Object.entries(L.y || {}).forEach(([k, x]) => pon('y-' + k, y(x).toFixed(1) + 'px'));
  // Los pedazos: cada uno empieza donde se quitó algo, un poquito antes para fundirse con el de arriba
  v.querySelectorAll('.esP').forEach((t, k) => { const a = k ? q[k - 1][0] + (q[k - 1][1] - q[k - 1][0]) * f : 0, b = k < q.length ? q[k][0] : 1, g = k && f ? ESC_FUNDE : 0, arriba = k ? y(q[k - 1][0]) : 0;
    t.style.cssText = `top:${(arriba - g).toFixed(1)}px;height:${((b - a) * todo + g + (k < q.length ? ESC_FUNDE : 0)).toFixed(1)}px`; t.firstElementChild.style.cssText = `top:${(g - a * todo).toFixed(1)}px;height:${todo.toFixed(1)}px`; t.classList.toggle('fun', !!g); });
  encajaCartel(v);
}
// El título del cartel: la letra más grande que quepa en su tabla
function encajaCartel(v) {
  const s = v.querySelector('.esTx'); if (!s) return; const b = s.firstElementChild;
  for (let t = 27; t > 11; t--) { s.style.fontSize = t + 'px'; if (b.offsetWidth <= s.clientWidth && b.offsetHeight <= s.clientHeight + 2) break; }
}
// Las personas: es_<quien>_1 sin un brazo, _2 ese brazo, _3 la 1 con los ojos cerrados, _4 celebra. BRAZO: ar y arb = ancho / alto del cuerpo y del brazo; an = ancho del brazo (1 = el del cuerpo);
// p = el hombro en el dibujo del brazo, h = ese mismo punto en el cuerpo, los dos de 0 a 1 (de ahí gira); esp = volteado; atras = por detrás del cuerpo; g = giro de descanso
const BRAZO = {
  odilio: { ar: .884, arb: 1.276, an: .8, p: [.1, .62], h: [.17, .66], esp: 1, g: 0 }, sasha: { ar: .739, arb: .789, an: .8, p: [.14, .62], h: [.22, .47], g: 0 },
  fiorella: { ar: .634, arb: 1.897, an: .82, p: [.09, .12], h: [.09, .52], esp: 1, g: 0 }, mayer: { ar: .803, arb: .753, an: .72, p: [.1, .72], h: [.17, .68], esp: 1, g: 0 },
  majo: { ar: .732, arb: .639, an: .8, p: [.88, .73], h: [.2, .68], g: 0 },
};
const personaE = (q, cls = '') => { const b = BRAZO[q], brazo = pz(q + '_2', 'br', `width:${b.an * 100}%;left:${((b.h[0] - b.an * b.p[0]) * 100).toFixed(2)}%;top:${((b.h[1] - b.an * b.ar / b.arb * b.p[1]) * 100).toFixed(2)}%;transform-origin:${b.p[0] * 100}% ${b.p[1] * 100}%;--g:${b.g}deg${b.esp ? ';scale:-1 1' : ''}`);
  return `<div class="esG g-${q} ${cls}" style="aspect-ratio:${b.ar}"><div class="esN">${b.atras ? brazo : ''}${pz(q + '_1', 'cu')}${pz(q + '_3', 'oj')}${b.atras ? '' : brazo}</div>${pz(q + '_4', 'ce')}</div>`; };
// Salta de alegría un momento (ms = 0: se queda así)
function celebraE(v, ms = 2600) {
  const g = v && v.querySelector('.esG'); if (!g) return; g.classList.add('feliz'); clearTimeout(g._t); if (ms) g._t = setTimeout(() => g.classList.remove('feliz'), ms);
  animaP(g, [{ scale: '1', translate: '0 0' }, { scale: '1.05 .93', translate: '0 0', offset: .25 }, { scale: '.97 1.06', translate: '0 -7%', offset: .55 }, { scale: '1', translate: '0 0' }], 520);
}
