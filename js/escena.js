// La Cafetería · las ventanas como lugares (v3.89, dibujos del dueño, css/escena.css): cada ventana es un sitio dibujado entero (es_<id>_lugar) con sus cosas encima.
// Todo se diseña en px sobre un ancho de 390 y ajustarEscena() agranda o achica la ventana entera para llenar cualquier pantalla sin deslizarse.
// En una pantalla más bajita el dibujo no se aplasta: se le quitan pedazos lisos (el cielo, la tabla de un mostrador), que no se notan. LUGAR dice de cada uno:
//   al: alto del dibujo (todos miden 864 de ancho) · quita: pedazos lisos que se pueden acortar [desde, hasta], en partes del alto · min: hasta qué alto se puede acortar (en px de 390)
//   y: sitios del dibujo que usa su css; cada uno sale como --y-<nombre>, ya con lo que se quitó
const LUGAR = {
  guagua: { al: 1872, quita: [[.13, .22], [.64, .87]], min: 700, y: { calle: .517, barra: .533, frente: .6 } },
  cumple: { al: 1872, quita: [[.437, .5], [.79, .91]], min: 700, y: { mesa: .408, filo: .5, piso: .575, mantel: .7, cae: .785 } },
  misiones: { al: 1872, quita: [[.2, .78]], min: 655, y: { hoja: .152, pie: .828, taza: .86 } },
  energia: { al: 1872, quita: [[.17, .25], [.365, .41], [.6, .93, .18]], min: 690, y: { hamaca: .262, mesa: .53, pie: .972 } },
  tienda: { al: 1872, quita: [[.115, .15], [.47, .56, .33], [.66, .75, .33], [.843, .91, .9]], min: 715, y: { mostr: .339, tabla: .347, f1: .428, f1b: .603, f2: .62, f2b: .797, zoc: .832, pie: .925 } },
  concurso: { al: 1872, quita: [[.47, .8]], min: 735, y: { alto: .268, medio: .294, bajo: .31, repisa: .375, tabla: .435, pie: .985 } },
  camino: { al: 1872, quita: [[.955, 1]], min: 807, y: { c1: .69, c2: .572, c3: .398, c4: .366, c5: .215 } },
  nivel: { al: 1872, quita: [[.2, .4], [.8, .97]], min: 690, y: { tarima: .6, borde: .735, pie: .985 } },
  pase: { al: 1872, quita: [[.3, .93]], min: 600, y: { agua: .212, base: .949 } },
  vip: { al: 1872, quita: [[.4, .74, .7], [.83, .97]], min: 650, y: { arco: .262, piso: .768, alfo: .8 } },
  paquete: { al: 1872, quita: [[.08, .2, .9], [.585, .642, .8], [.72, .79, .6]], min: 690, y: { estera: .535, borde: .64, tabla: .69, pie: .968 } },
  resenas: { al: 1400 }, estrellas: { al: 1400 }, inventario: { al: 1400 }, receta: { al: 1400 },   // caben enteros en cualquier teléfono: no se les quita nada
  perfil: { al: 1872, quita: [[.495, .86]], min: 722, y: { repisa: .917 } },
  amigos: { al: 1872, quita: [[.26, .69]], min: 680, y: { pared: .216, banco: .862 } },
  cartas: { al: 1872, quita: [[.295, .42], [.505, .635], [.72, .79]], min: 640, y: { pag: .15, fin: .806, arena: .872 } },
  faroles: { al: 1872, quita: [[.17, .3], [.8, .92]], min: 700, y: { soga1: .149, soga2: .411, mar: .6, muelle: .69 } },
};
const ESC_AN = 390, ESC_FUNDE = 22;   // ancho de diseño · cuánto se funden dos pedazos donde se juntan
const lugarHtml = id => { const q = LUGAR[id].quita || []; return `<div class="esF">${Array.from({ length: q.length + 1 }, () => `<span class="esP">${pic(`es_${id}_lugar`, '')}</span>`).join('')}</div>`; };
// Una pieza suelta: su dibujo completo, con el alto que le toque (se le pone el ancho). El ancho y el sitio, en css
const pz = (id, cls = '', st = '') => `<span class="pz ${cls}"${st ? ` style="${st}"` : ''}>${pic('es_' + id, '')}</span>`;
// El cartel con el título. CARTEL_E: dónde está la tabla lisa de cada uno [izquierda, arriba, derecha, abajo], en %, y su ancho / alto
const CARTEL_E = { guagua_3: [26, 38, 74, 84, 1.651], cumple_1: [13, 66, 89, 92, 1.246], faroles_1: [22, 55, 78, 91, 1.362], energia_1: [20, 42, 82, 88, 1.4], tienda_1: [41, 18, 94, 86, 1.694], concurso_1: [40, 28, 88, 88, 1.494], camino_1: [10, 29, 88, 66, 1.438], pase_1: [41, 27, 92, 80, 1.757],
  paquete_1: [42, 30, 88, 86, 1.509], resena_6: [36, 32, 92, 80, 1.647], kit_cava_1: [33, 22, 72, 84, 2.095], kit_arma_1: [22, 22, 82, 78, 2.296], kit_amor_1: [29, 36, 70, 86, 1.908], kit_carnaval_1: [38, 45, 84, 73, 1.713], kit_madres_1: [33, 20, 77, 74, 2.331], misiones_1: [15, 16, 87, 50, 1.77], amigo_letrero: [9, 47, 91, 87, 1.11], cartel_album: [19, 19.6, 80.9, 83.8, 3.46], nivel_5: [10, 18, 90, 80, 1.795] };
const cartelE = (pieza, texto) => { const c = CARTEL_E[pieza];
  return `<h2 class="esT t-${pieza}" style="aspect-ratio:${c[4]}">${pic(archivoDe('es_' + pieza) ? 'es_' + pieza : pieza, '')}<span class="esTx" style="left:${c[0]}%;top:${c[1]}%;right:${100 - c[2]}%;bottom:${100 - c[3]}%"><b>${texto}</b></span></h2>`; };
// El marco propio de un evento (v3.89, dibujos del dueño es_kit_<evento>_*; css/fechas.css): la tira alrededor, el cartel, un adorno arriba y otro abajo (volteados del otro lado) y su reloj
const kitE = ev => `<div class="kiMarco"><i></i><i></i><i></i><i></i><i></i></div>${['ar', 'ar der', 'ab', 'ab der'].map(c => `<span class="kiAd ${c}">${pz(`kit_${ev.id}_${c[1] === 'r' ? 2 : 3}`)}</span>`).join('')}${cartelE(`kit_${ev.id}_1`, ev.nombre.replace('en la ', 'en&nbsp;la&nbsp;'))}`;
const relojKit = (ev, ms) => `<span class="evReloj">${pic(`es_kit_${ev.id}_4`, '⏱️')} ${tiempoCorto(ms)}</span>`;
// Arma la ventana y la abre. clase: las de siempre de esa ventana (las pruebas y lo demás del juego la buscan por ahí); cartel: [pieza, título] (null: el título va escrito en el dibujo); dentro: lo que cambia;
// fijo: lo que vive en el lugar (personas, humo). Si esa ventana ya estaba abierta solo cambia lo de dentro: el lugar y la gente siguen como iban, sin parpadear
function abrirLugar(id, clase, cartel, dentro, fijo = '', p = $('panel')) {
  let v = p.classList.contains('ver') && p.querySelector(`.escV[data-esc="${id}"]`); const nueva = !v;
  if (nueva) { p.innerHTML = `<div data-esc="${id}">${lugarHtml(id)}${cartel ? cartelE(...cartel) : ''}${fijo}<div class="esD"></div>${p.id === 'panel' ? '<button class="cerrar" title="Cerrar">✕</button>' : ''}</div>`; v = p.firstElementChild; }
  v.className = `caja escV e-${id} ${clase}`; v.querySelector('.esD').innerHTML = dentro; if (cartel) v.querySelector('.esTx>b').innerHTML = cartel[1];
  p.classList.add('ver'); ajustarEscena(p); if (nueva) entraE(v); return v;
}
// Al abrir: el cartel baja con rebote y lo demás llega una cosa detrás de la otra. ENTRA: qué y cómo entra en cada ventana [selector, desde dónde, cuánto espera]
const ENTRA = {
  misiones: [['.hiFoto', { rotate: '-14deg', scale: '.6', opacity: 0 }, 120], ['.hiPaso', { scale: '0' }, 220, 45], ['.pide,.hiQue,.lleva>div,.hiPremio', { translate: '-26px 0', opacity: 0 }, 300, 60], ['.hacer', { scale: '.5', opacity: 0 }, 520]],
  energia: [['.enHam', { translate: '0 -60px', rotate: '5deg', opacity: 0 }, 80], ['.art', { translate: '0 60px', opacity: 0 }, 220, 90], ['.mientras button', { scale: '0' }, 420, 70]],
  tienda: [['.esG', { translate: '0 40%', opacity: 0 }, 120], ['.hojaT:not([hidden]) .art', { scale: '.4', opacity: 0 }, 200, 45]],
  camino: [['.caClaro', { scale: '.5', opacity: 0 }, 380, 90], ['.caPie', { scale: '0' }, 260, 90], ['.caBase', { translate: '0 60px', opacity: 0 }, 300]],
  pase: [['.g-majo', { translate: '-80px 0', opacity: 0 }, 160], ['.paVip', { translate: '90px 0', opacity: 0 }, 260], ['.paEtq', { scale: '0' }, 320, 90], ['.paseProx', { translate: '0 60px' }, 320]],
  vip: [['.vipOp', { translate: '0 60px', opacity: 0 }, 260, 140], ['.vipCosa', { scale: '0' }, 480, 60], ['.vipVuela', { scale: '0', translate: '0 60px' }, 420, 70]],
  resenas: [['.rsNota', { translate: '0 -46px', rotate: '22deg', opacity: 0 }, 260, 45], ['.rsBuzon', { translate: '0 -60px', opacity: 0 }, 180], ['.rsRegalo,.rsRie', { scale: '0' }, 420], ['.rsPared>*', { translate: '40px 0', opacity: 0 }, 320, 80], ['.cobrar', { scale: '.4', opacity: 0 }, 900]],
  estrellas: [['.esNombre', { translate: '0 -70px', opacity: 0 }, 60], ['.esFila>span', { scale: '0', rotate: '-120deg' }, 260, 90], ['.elPiz>*', { opacity: 0, translate: '-14px 0' }, 420, 80]],
  inventario: [['.invC.lleno,.invC.nuevo', { translate: '0 -34px', opacity: 0 }, 620, 35]],
  receta: [['.reGrande', { scale: '0', rotate: '-24deg' }, 180], ['.paso', { scale: '0', rotate: '-10deg' }, 140, 22], ['.origen', { opacity: 0, translate: '0 18px' }, 420]],
  perfil: [['.perfil .foto', { rotate: '-26deg', opacity: 0 }, 120], ['.avs button', { scale: '0' }, 260, 30], ['.rutaPerfil', { translate: '0 -40px', opacity: 0 }, 420, 60]],
  amigos: [['.amTarj,.amMom', { scale: '.6', opacity: 0 }, 180, 45], ['.amMios>*', { translate: '0 -40px', opacity: 0 }, 460, 60]],
  cartas: [['.ctGran', { scale: '.6', opacity: 0 }, 200], ['.ctTema,.carta', { translate: '0 -30px', rotate: '6deg', opacity: 0 }, 260, 55], ['.ctAbrir', { translate: '0 60px', opacity: 0 }, 480]],
  concurso: [['.coPod', { translate: '0 -90px', opacity: 0 }, 260, 130], ['.esG', { translate: '-70px 0', opacity: 0 }, 180], ['.cDe>div', { scale: '0' }, 380, 60], ['.coLista .cFila', { translate: '0 30px', opacity: 0 }, 460, 50]],
};
function entraE(v) {
  if (v.querySelector('.esT')) animaP(v.querySelector('.esT'), [{ translate: '0 -140%' }, { translate: '0 0' }], 620, { fill: 'backwards', easing: 'cubic-bezier(.3,1.35,.5,1)' });
  for (const [s, de, ms, cada = 0] of ENTRA[v.dataset.esc] || []) v.querySelectorAll(s).forEach((x, k) => animaP(x, [de, {}], 460, { delay: ms + k * cada, fill: 'backwards', easing: 'cubic-bezier(.3,1.3,.5,1)' }));
}
// Lo mismo para las ventanas de marco (las que no son un lugar). Lo llama rebotarVentanas() (js/sentidos.js) al abrirse una o al pasar de una a otra
const ENTRA_V = [['.grandeV:is(.sesionV,.deCeroV,.visperaV)>:not(h2,.cerrar,.evEsc)', { translate: '0 20px', opacity: 0 }, 140, 80],
  ['.ajustesV .ajOpciones button', { translate: '0 12px', opacity: 0 }, 80, 50],
  ['.construyeV>div', { scale: '.5', opacity: 0 }, 140, 90], ['.construyeV~.hacer', { scale: '.5', opacity: 0 }, 560],
  ['.bsNota', { translate: '-30px 0', rotate: '-5deg', opacity: 0 }, 140], ['.bsCarta', { translate: '0 40px', rotate: '8deg', opacity: 0 }, 320, 90],
  ['.amNivel', { scale: '.8', opacity: 0 }, 240], ['.amReg', { scale: '0' }, 320, 60], ['.amPaso', { translate: '46px 0', opacity: 0 }, 480, 45],
  ['.kitV>.esT', { translate: '0 -140%' }, 0], ['.kitV>.kiAd', { scale: '0' }, 260, 70], ['.kitV .evCosa', { scale: '.4', opacity: 0 }, 260, 60], ['.kitV .evCaja', { translate: '0 34px', opacity: 0 }, 320, 80], ['.kitV .evRonda', { scale: '0' }, 420, 60],
  ['.ayudaM .mrCarta>div', { translate: '-28px 0', opacity: 0 }, 180, 100], ['.libro .lItem', { scale: '.5', opacity: 0 }, 140, 26], ['.avisoM .mrBoton', { scale: '.5', opacity: 0 }, 520],
  ['.perroV .barraP', { translate: '0 -14px', opacity: 0 }, 120, 50]];
function entraV(v) { for (const [s, de, ms, cada = 0] of ENTRA_V) v.parentElement.querySelectorAll(s).forEach((x, k) => animaP(x, [de, {}], 440, { delay: ms + k * cada, fill: 'backwards', easing: 'cubic-bezier(.3,1.3,.5,1)' })); }
// Si lo de dentro no cabe en su sitio (textos largos en una pantalla bajita), se achica entero en vez de deslizarse
function cabeE(v, s) {
  const x = v.querySelector(s); if (!x) return; x.style.cssText = ''; const a = x.clientHeight, w = x.clientWidth, k = Math.max(.6, Math.min(1, a / x.scrollHeight));
  if (k < .995) x.style.cssText = `width:${w / k}px;height:${a / k}px;right:auto;bottom:auto;transform:scale(${k.toFixed(3)});transform-origin:0 0`;
}
function ajustarEscena(p = $('panel')) {
  const v = p.querySelector('.escV'); if (!v) return;
  const L = LUGAR[v.dataset.esc], e = getComputedStyle(p), an = p.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight), al = p.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom);
  const todo = ESC_AN * L.al / 864, q = L.quita || [], min = L.min || todo, s = Math.min(an / ESC_AN, al / min), A = Math.max(min, Math.min(todo, al / s));
  const largo = q.reduce((t, [a, b, w = 1]) => t + (b - a) * w, 0) * todo, F = q.map(([, , w = 1]) => largo ? Math.min(1, w * (todo - A) / largo) : 0);   // F: qué parte de cada pedazo liso se quita (el tercer número: cuánto más o menos que los otros)
  const y = x => todo * x - q.reduce((t, [a, b], k) => t + Math.max(0, Math.min(x, b) - a) * F[k], 0) * todo;
  const pon = (k, x) => v.style.setProperty('--' + k, x);
  pon('s', s.toFixed(4)); pon('al', A.toFixed(1) + 'px'); Object.entries(L.y || {}).forEach(([k, x]) => pon('y-' + k, y(x).toFixed(1) + 'px'));
  // Los pedazos: cada uno empieza donde se quitó algo, un poquito antes para fundirse con el de arriba
  v.querySelectorAll('.esP').forEach((t, k) => { const a = k ? q[k - 1][0] + (q[k - 1][1] - q[k - 1][0]) * F[k - 1] : 0, b = k < q.length ? q[k][0] : 1, g = k && F[k - 1] ? ESC_FUNDE : 0, arriba = k ? y(q[k - 1][0]) : 0;
    t.style.cssText = `top:${(arriba - g).toFixed(1)}px;height:${((b - a) * todo + g + (k < q.length ? ESC_FUNDE : 0)).toFixed(1)}px`; t.firstElementChild.style.cssText = `top:${(g - a * todo).toFixed(1)}px;height:${todo.toFixed(1)}px`; t.classList.toggle('fun', !!g); });
  encajaCartel(v);
}
// El título del cartel: la letra más grande que quepa en su tabla
// Nunca en más de dos renglones («Paquete de / bienvenida»): antes, con tal de que la letra fuera más grande, se partía en tres
function encajaCartel(v) {
  const s = v.querySelector('.esTx'); if (!s) return; const b = s.firstElementChild;
  for (let t = 27; t > 11; t--) { s.style.fontSize = t + 'px'; if (Math.max(b.offsetWidth, b.scrollWidth) <= s.clientWidth + 1 && b.offsetHeight <= Math.min(s.clientHeight + 2, parseFloat(getComputedStyle(b).fontSize) * 2.2)) break; }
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

// Invitación ilustrada. La portada solo explica, la acción se hace en la pantalla real.
function cartelBahia({ titulo, sello, fondo, quien, objeto, texto, accion }, alEntrar) {
  const p = $('panel');
  const retrato = quien === 'fiorella' ? 'es_fiorella_4' : 'es_' + quien + '_1';   // La pose 1 de Fiorella necesita el brazo aparte de la tienda.
  p.innerHTML = `<div class="caja estrenoB" style="--paisaje:url('${new URL(archivoDe(fondo), document.baseURI).href}')">
    <div class="pbEscena"><i></i>${pic(retrato, '', 'pbCara')}<span class="pbObjeto">${objeto}</span></div>
    <div class="pbTitulo">${titulo}</div><span class="pbSello">${sello}</span>
    <section>${texto}<button class="pbIr">${accion}</button></section>
    <button class="cerrar" aria-label="Cerrar">✕</button></div>`;
  p.classList.add('ver');
  p.querySelector('.pbIr').onclick = () => { SON.toc(); alEntrar(); };
}
