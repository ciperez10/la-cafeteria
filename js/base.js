// La Cafetería · base: atajos, dibujos con emoji de respaldo, sonidos y parchar() (redibujar sin parpadeos).
// El juego está repartido en js/ y se carga en el orden de index.html: cada parte usa lo de las anteriores.
// Los datos (cadenas, clientes, precios…) están en config.js, que se carga antes. Mapa de qué hay en cada archivo: CLAUDE.md.
const $ = id => document.getElementById(id);
const GUARDADO = 'cafeteria_v2';
// Número de formato de la partida guardada. Si cambias cómo se guarda algo, súbelo y agrega al final de
// leerPartida() su paso:  if (g.formato < 2) { …pasar lo viejo a lo nuevo… }
// Así cada partida hace solo los pasos que le faltan, en orden, y la de Majo nunca se rompe.
const FORMATO_PARTIDA = 19;
let S;
let VISITA = null;   // de visita en la cafetería de otra jugadora (js/visita.js): { mia: tu partida, … } y S es la de ella
const miS = () => VISITA ? VISITA.mia : S;
// ?dia=2026-12-16 en la dirección: el juego cree que es ese día, solo para mirar un evento antes de tiempo (v3.69). No guarda ni toca la nube
const DIA_PRUEBA = new URLSearchParams(location.search).get('dia');
if (DIA_PRUEBA) { const D = Date, corre = new D(DIA_PRUEBA + 'T12:00') - D.now();
  window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + corre); } static now() { return D.now() + corre; } }; }

// ---------- Imágenes con emoji de respaldo ----------
// Qué dibujos hay lo dice DIBUJOS (dibujos.js): así no se prueba si existen y no parpadea el emoji
// Con un tema de evento puesto (js/tema.js), sus dibujos ganan a los de siempre
let TEMA_PIEZAS = {};
const archivoDe = id => TEMA_PIEZAS[id] ? 'imagenes/temas/' + TEMA_PIEZAS[id] : DIBUJOS[id] ? 'imagenes/' + DIBUJOS[id] : '';
// v3.58 (el dueño: «no está cargando completo»): un dibujo que falla se vuelve a pedir solo, cada vez con más calma. Antes, si fallaba, se quedaba faltando
// hasta cerrar el juego (en su iPhone a Tesoros le faltaba el marco). Con ?r=…: en Safari, pedirle otra vez la misma dirección a la misma imagen no hace nada
const FALLAN = new Set();   // los que están esperando otro intento (la pantalla de carga no abre hasta que no quede ninguno)
function insiste(im) {
  if (!im._n) { im._n = 0; im.addEventListener('load', () => FALLAN.delete(im)); }
  if (++im._n > 25) return FALLAN.delete(im);
  FALLAN.add(im); setTimeout(() => { im.src = im.src.split('?')[0] + '?r=' + im._n; }, Math.min(3000, 400 * 2 ** im._n));
}
function picFalla(im) {
  const p = im._p = im._p || im.parentNode; if (im.parentNode) { p.classList.remove('hasimg'); im.remove(); im.onload = () => { if (!p.querySelector('img')) { p.append(im); p.classList.add('hasimg'); } }; }
  if (!im._n || p.isConnected) insiste(im); else FALLAN.delete(im);
}
function pic(id, emo, cls = '') {
  // La energía siempre se ve igual: el rayo con su número dentro de una burbuja dorada
  if (/^energia_\d$/.test(id) && ESPECIALES[id]) return `<span class="pic burbujaE ${cls}"><i>${pic('icono_energia', '⚡')}<b>${ESPECIALES[id].energia}</b></i></span>`;
  if (/^diamante_\d$/.test(id) && ESPECIALES[id]) return `<span class="pic burbujaE dia ${cls}"><i>${pic('icono_diamante', '💎')}<b>${ESPECIALES[id].diamantes}</b></i></span>`;
  const src = archivoDe(id);
  if (!src) return `<span class="pic ${cls}"><span class="emo">${emo}</span></span>`;
  // Si el dibujo no llega (por ejemplo sin internet y sin copia), se ve el emoji mientras se vuelve a pedir
  return `<span class="pic hasimg ${cls}"><span class="emo">${emo}</span><img src="${src}" draggable="false" onerror="picFalla(this)"></span>`;
}
// Foto con vida (v3.63): los del elenco respiran, parpadean y se mecen (imagenes/<id>_anim, un WebP animado que sale de un video del dueño:
// taller/personajes/animar_perfiles.py). Con movimiento reducido, o si no la tiene, va su foto de siempre. Lleva la clase conVida
const pocoMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
const fotoViva = id => { const a = (id === 'jugadora' ? 'majo' : id) + '_anim'; return DIBUJOS[a] && !pocoMovimiento.matches ? a : ''; };
// VIVAS: las que ya bajaron. Mientras una no llega (la primera vez, pesan 4 MB entre todas) va la foto quieta y al llegar toma vida (v3.66, cargarLuego())
const VIVAS = new Set();
const picViva = (id, emo) => { const a = fotoViva(id); return a && VIVAS.has(a) ? pic(a, emo, 'conVida') : pic(id, emo); };
// La moneda dentro de un texto: el emoji 🪙 en iPhone se ve gris (parece una luna), así que va el dibujo del juego
const monedaT = () => pic('icono_moneda', '🪙', 'enTexto'), rayoT = () => pic('icono_energia', '⚡', 'enTexto');
// Experiencia (sube el nivel): la estrella azul del nivel. Reseñas: la carita (llenan la ronda del botón de la carita)
const xpIco = (cls = '') => `<span class="pic xpIco ${cls}">${estrellaSVG}</span>`;
const xpT = () => xpIco('enTexto');
const caritaT = () => pic('icono_carita', '😊', 'enTexto');
// Íconos 3D de la interfaz (v3.14): icono('gota') es el dibujo imagenes/icono_gota; si no llega, se ve su emoji. iconoT: dentro de un texto
const ICONOS = { martillo: '🔨', mano: '✋', ladrillos: '🧱', sofa: '🛋️', escoba: '🧹', encanto: '✨', silla: '🪑', deshacer: '↶', poner: '✓',
  girar: '↻', paleta: '🎨', papelera: '🗑️', cartel: '🏷️', gota: '💧', bolso: '🎒', libro: '📖', llave: '🔑', copa: '🏆', llamita: '🔥',
  ticket: '🎟️', prisa: '⏰', reloj_arena: '⏳', cronometro: '⏱️', candado: '🔒', abierto: '🔓', nube: '☁️', lapiz: '✏️', sonido: '🔊',
  mudo: '🔇', confeti: '🎉', musica: '🎵', vibrar: '📳', copiar: '📋', dormir: '💤', tarea_lista: '✅',
  esponja: '🧽', trapeador: '🧹', camara: '📷', entrega: '📦', estrella: '⭐' };   // v3.68
const icono = (n, cls = '') => pic('icono_' + n, ICONOS[n], cls);
const iconoT = n => icono(n, 'enTexto');
function datos(o) {
  if (!o) return null;
  if (o.t === 'obj') { const [n, e] = CADENAS[o.c].niveles[o.l - 1]; return { id: `${o.c}_${o.l}`, nombre: n, emo: e }; }
  if (o.t === 'gen') { const g = GENERADORES[o.id]; return { id: o.id, nombre: g.nombre, emo: g.emo }; }
  const e = ESPECIALES[o.id]; return { id: o.id, nombre: e.nombre, emo: e.emo };
}
const picDe = o => { const d = datos(o); return pic(d.id, d.emo); };

// ---------- Sonidos ----------
let AC;
function audio() {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') AC.resume(); return AC; } catch (e) { return null; }
}
// Una nota con subida y caída suaves; f2 hace que el tono se deslice (para el "pop")
// Sonido encendido o apagado (se guarda aparte: «Empezar de cero» no lo cambia)
let mudo = localStorage.getItem('cafeteria_mudo') === '1';
function nota(f, { f2 = f, d = .12, tipo = 'sine', vol = .14, ret = 0 } = {}) {
  if (mudo) return;
  const ac = audio(); if (!ac) return;
  try {
    const t = ac.currentTime + ret, o = ac.createOscillator(), g = ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2, t + d * .7);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .03);
  } catch (e) {}
}
// Campanita: varios armónicos que se apagan despacio
const campana = (f, ret = 0, vol = .1) => [[1, 1, 1.4], [2.76, .35, .7], [5.4, .15, .35]].forEach(([m, v, d]) => nota(f * m, { d, vol: vol * v, ret }));
// Un soplo de ruido filtrado (v3.26): crujir de croquetas, el agua al sacudirse, el aire del ladrido
function ruido({ d = .06, vol = .08, f = 2000, q = 1, ret = 0 } = {}) {
  if (mudo) return;
  const ac = audio(); if (!ac) return;
  try {
    if (!ruido.b || ruido.b.sampleRate !== ac.sampleRate) { const n = ac.sampleRate, b = ac.createBuffer(1, n, n), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; ruido.b = b; }
    const t = ac.currentTime + ret, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = ruido.b; fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    s.connect(fl).connect(g).connect(ac.destination); s.start(t, Math.random() * .8, d + .02);
  } catch (e) {}
}
const SON = {
  sale: () => nota(380, { f2: 620, d: .09, tipo: 'triangle', vol: .1 }),
  // "Pop" al unir: más agudo mientras más alto el nivel que sale
  une: (l = 2) => { const s = Math.pow(2, (Math.min(l, 9) - 2) / 6); nota(260 * s, { f2: 820 * s, d: .1, vol: .18 }); nota(980 * s, { d: .16, tipo: 'triangle', vol: .07, ret: .07 }); },
  viento: () => [0, .14, .3].forEach((r, k) => ruido({ d: .8, vol: .05, f: 480 + k * 240, q: .5, ret: r })),   // una ráfaga (la Feria de cometas)
  sirve: () => { campana(1318); campana(1760, .14); [2093, 2637, 3136].forEach((f, k) => nota(f, { d: .07, tipo: 'triangle', vol: .05, ret: .3 + k * .05 })); },
  toc: () => { nota(200, { f2: 120, d: .06, tipo: 'triangle', vol: .12 }); nota(240, { f2: 140, d: .06, tipo: 'triangle', vol: .1, ret: .1 }); },
  cofre: () => { nota(110, { f2: 70, d: .35, tipo: 'sawtooth', vol: .05 }); [784, 988, 1175, 1568, 1976].forEach((f, k) => nota(f, { d: .25, tipo: 'triangle', vol: .08, ret: .3 + k * .07 })); campana(2093, .7, .07); },
  sorpresa: () => { nota(400, { f2: 1200, d: .18, vol: .08 }); nota(900, { f2: 1300, d: .12, vol: .1, ret: .16 }); },
  monedas: () => [1568, 2093, 2637].forEach((f, k) => nota(f, { d: .09, tipo: 'triangle', vol: .06, ret: k * .06 })),
  error: () => nota(180, { f2: 140, d: .16, tipo: 'square', vol: .04 }),
  nivel: () => { [523, 659, 784, 1046].forEach((f, k) => nota(f, { d: .22, tipo: 'triangle', vol: .1, ret: k * .1 })); campana(1568, .42); },
  // Telón: baja con un "fuuu" grave y sube con uno agudo
  telonBaja: () => { nota(620, { f2: 160, d: .42, vol: .07 }); nota(90, { f2: 60, d: .2, tipo: 'triangle', vol: .12, ret: .4 }); },
  telonSube: () => { nota(180, { f2: 700, d: .45, vol: .06 }); campana(1568, .3, .05); },
  // Cada moneda (o diamante) que llega al contador: un «tin» que sube un poquito
  tin: (k = 0) => nota(1900 + Math.min(k, 9) * 70, { d: .06, tipo: 'triangle', vol: .05 }),
  // La perrita (v3.26): su ladridito (n seguidos), ñam ñam al comer, burbujas del baño, mimos que suben de tono (k: cuántos van seguidos),
  // sacudirse el agua y rebote de juguete
  guau: (n = 1) => { for (let k = 0; k < n; k++) { const r = k * .2, s = 1 - k * .06;
    nota(900 * s, { f2: 1300 * s, d: .05, tipo: 'square', vol: .025, ret: r }); nota(1300 * s, { f2: 700 * s, d: .13, tipo: 'triangle', vol: .1, ret: r + .03 }); ruido({ d: .05, vol: .03, f: 1500, ret: r }); } },
  nam: () => [0, .2, .42, .64].forEach(r => ruido({ d: .05, vol: .08, f: 2200 + Math.random() * 900, q: .9, ret: r })),
  burbuja: () => nota(600 + Math.random() * 500, { f2: 1500 + Math.random() * 500, d: .06, vol: .05 }),
  mimo: (k = 0) => { const s = Math.pow(2, Math.min(k, 12) / 12); nota(660 * s, { f2: 880 * s, d: .1, vol: .05 }); },
  cepilla: () => { for (let k = 0; k < 3; k++) ruido({ d: .05, vol: .03, f: 4200 + k * 300, q: .9, ret: k * .05 }); },
  sacude: () => { for (let k = 0; k < 7; k++) ruido({ d: .045, vol: .05, f: 2800 + k * 150, q: .7, ret: k * .06 }); },
  foto: () => { ruido({ d: .03, vol: .12, f: 3200, q: .8 }); ruido({ d: .05, vol: .1, f: 1800, q: .8, ret: .09 }); },
  // El cuento (v3.70): un globito que sale (o el «bip» de un mensaje), la viñeta que entra de golpe y un recuerdo
  globito: cel => cel ? [1175, 1568].forEach((f, k) => nota(f, { d: .09, vol: .07, ret: k * .09 })) : nota(420, { f2: 640, d: .08, tipo: 'triangle', vol: .09 }),
  golpe: () => { ruido({ d: .16, vol: .09, f: 900, q: .7 }); nota(150, { f2: 80, d: .18, tipo: 'triangle', vol: .12, ret: .1 }); },
  recuerdo: () => [523, 659, 784, 988].forEach((f, k) => campana(f, k * .16, .05)),
  piedra: () => { nota(150 + Math.random() * 40, { f2: 70, d: .1, tipo: 'triangle', vol: .16 }); nota(520, { f2: 240, d: .04, tipo: 'square', vol: .02 }); },
  // v3.92: la campanita de la puerta, un mueble que se asienta (n: lo grande que es) y una baldosa
  puerta: () => { campana(1568, 0, .025); campana(1175, .13, .02); },
  asienta: (n = 1) => { nota(150 - n * 18, { f2: 62, d: .16, tipo: 'triangle', vol: .17 }); ruido({ d: .12, vol: .06, f: 700, q: .6 }); },
  baldosa: () => nota(420 + Math.random() * 180, { f2: 260, d: .05, tipo: 'triangle', vol: .045 }),
  boing: () => { nota(180, { f2: 540, d: .16, tipo: 'triangle', vol: .1 }); nota(540, { f2: 360, d: .1, tipo: 'triangle', vol: .05, ret: .15 }); },
};
// El iPhone solo deja sonar después de que ella toca la pantalla
['pointerdown', 'touchend'].forEach(ev => window.addEventListener(ev, audio, { passive: true }));

// ---------- Para que nada parpadee: solo se cambia lo que cambió ----------
// Pone en «cont» un hijo por cada html, pero solo reemplaza los que cambiaron: así los dibujos no parpadean,
// las animaciones no vuelven a empezar a cada toque y la fila de clientes no pierde por dónde iba.
// (Lo que depende del reloj, como el desfase de las animaciones, no cuenta como cambio)
const sinReloj = h => h.replace(/(animation-delay:|--d:|--t:)-?[\d.]+s/g, '$1');
const claseDe = h => (/^<\w+ class="([^"]*)"/.exec(h) || [])[1];
function parchar(cont, htmls) {
  const antes = cont._h;
  // Si solo llegaron más al final (un cliente de más, v3.78), se agregan sin volver a dibujar los que ya estaban
  if (antes && antes.length && htmls.length > antes.length && cont.children.length === antes.length)
    for (const h of htmls.slice(antes.length)) { const t = document.createElement('template'); t.innerHTML = h; cont.append(t.content.firstElementChild); antes.push(sinReloj(h)); }
  if (!antes || antes.length !== htmls.length || cont.children.length !== htmls.length) {
    cont.innerHTML = htmls.join(''); cont._h = htmls.map(sinReloj); return;
  }
  htmls.forEach((h, i) => {
    const k = sinReloj(h), el = cont.children[i];
    if (antes[i] === k) {  // igual: solo se le quitan las clases de un momento (aprieta, aterriza, arrastre…)
      const c = claseDe(h); if (c != null && el.className !== c) el.className = c;
      return;
    }
    const t = document.createElement('template'); t.innerHTML = h;
    el.replaceWith(t.content.firstElementChild); antes[i] = k;
  });
}
