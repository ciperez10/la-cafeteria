// La Cafetería · dibujar la pantalla del tablero (dibujar(), barra, casillas, clientes) y la guía.
// ---------- Dibujo ----------
let tAviso, avisoHasta = 0;
// v3.62 (el dueño: «hay que ambientar ese cartel»): letrero de madera con cayenas que se mecen (css/tablero.css). El primer renglón es el
// título y lo demás va más chiquito debajo. Cae y se balancea; si llega otro mientras se ve, solo late (las flores siguen igual: solo cambia .avT).
// Con cosas (avisoPremio(), js/dias.js) lo ganado va dibujado en grande, con rayos y pétalos, y se queda un poco más
function aviso(t, cosas = '') {
  const a = $('aviso'), yaSeVe = a.classList.contains('ver'), ms = cosas ? 2800 : 1600,
    [tit, ...mas] = String(t).replace(/🪙/g, monedaT).replace(/💎/g, () => pic('icono_diamante', '💎', 'enTexto')).replace(/⚡/g, () => pic('icono_energia', '⚡', 'enTexto')).split('<br>');
  a.querySelector('.avT').innerHTML = `<b>${tit}</b>${cosas && `<div class="avCosas">${cosas}</div>`}${mas.length ? `<small>${mas.join('<br>')}</small>` : ''}`;
  a.querySelector('.avPetalos').innerHTML = cosas && Array.from({ length: 14 }, (_, k) => `<i style="--a:${k * 26 + 8}deg;--l:${150 + k * 37 % 70}px;--g:${k * 97 % 360}deg;--c:${['#ff6b57', '#ffc93c', '#35c4b5', '#ff9db0'][k % 4]}"></i>`).join('');
  a.classList.toggle('premio', !!cosas); a.classList.add('ver');
  if (yaSeVe) animaP(a, [{ scale: '1' }, { scale: '1.06' }, { scale: '1' }], 240);
  else animaP(a, [{ rotate: '-5deg' }, { rotate: '3deg', offset: .35 }, { rotate: '-1.4deg', offset: .62 }, { rotate: '.6deg', offset: .82 }, { rotate: '0deg' }], 900, { easing: 'ease-in-out' });
  clearTimeout(tAviso); avisoHasta = Date.now() + ms; tAviso = setTimeout(() => a.classList.remove('ver'), ms);
}
// Fase de una animación infinita según el reloj, para que no salte al redibujar
const fase = (dur, desfase = 0) => ((Date.now() / 1000 + desfase) % dur).toFixed(2);
// Lo que va volando a la barra de arriba y todavía no se suma al contador (se suma a medida que llega)
const enCamino = { monedas: 0, diamantes: 0, energia: 0 };
// Monedas, diamantes y energía que se cobran en el tablero: salen tantas como valen (hasta 10), se riegan un momento
// alrededor de la casilla y suben una tras otra a su contador, que va sumando con cada una que llega
// v3.58 (el dueño: «esas monedas tienen que ir para el dinero»): con una ventana abierta el contador queda tapado o a oscuras, así que
// sale una copia encima de todo, en su mismo sitio, mientras le va llegando lo que vuela. Devuelve cómo ponerle el número
const asomados = {};
function asomaContador(tipo, dura) {
  if (!$('panel').classList.contains('ver')) return;
  const pl = $(tipo).closest('.pill'), r = pl.getBoundingClientRect(); if (!r.width) return;
  let a = asomados[tipo];
  if (!a) {
    const el = pl.cloneNode(true); el.classList.add('asoma'); el.classList.remove('salta');
    const num = el.querySelector('#' + tipo), ico = el.querySelector('.ico'); el.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); el.removeAttribute('id');
    Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width / ESC + 'px', transform: ESC === 1 ? '' : `scale(${ESC})` });
    document.body.appendChild(el); a = asomados[tipo] = { el, num, ico };
    el.animate([{ opacity: 0, translate: '0 -10px' }, { opacity: 1, translate: '0 0' }], { duration: 200, easing: 'ease-out' });
  }
  clearTimeout(a.t); a.t = setTimeout(() => { delete asomados[tipo]; const f = a.el.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -10px' }], { duration: 260, easing: 'ease-in', fill: 'forwards' }); f.onfinish = () => a.el.remove(); }, dura + 700);
}
// El número del contador de arriba (y de su copia, si está asomada)
function ponerContador(tipo) { const n = S[tipo] - enCamino[tipo]; poner(tipo, n); const a = asomados[tipo]; if (a) a.num.textContent = n; }
const RECURSO = { monedas: ['icono_moneda', '🪙', 'icoMoneda'], diamantes: ['icono_diamante', '💎', 'icoDiamante'], energia: ['icono_energia', '⚡', 'icoEnergia'] };
function recursoVuela(tipo, cant, r0) {
  if (!cant || !r0) return;
  const [id, emo, ico] = RECURSO[tipo], n = Math.min(cant, 10), [x0, y0] = centro(r0), [x1, y1] = centro($(ico).getBoundingClientRect());
  const tam = 28 * ESC, h = tam / 2, sale = 280, junta = 140, cada = 75, sube = 560;
  enCamino[tipo] += cant; asomaContador(tipo, sale + junta + (n - 1) * cada + sube); ponerContador(tipo);
  // «+8» que sube desde la casilla
  const t = document.createElement('div'); t.className = 'masN ' + tipo; t.innerHTML = `+${cant}`;
  t.style.left = x0 + 'px'; t.style.top = y0 + 'px'; t.style.fontSize = 22 * ESC + 'px';
  document.body.appendChild(t); setTimeout(() => t.remove(), 1000);
  let quedan = cant;
  for (let k = 0; k < n; k++) {
    const parte = k < n - 1 ? Math.floor(cant / n) : quedan; quedan -= parte;
    const v = document.createElement('div'); v.className = 'vuela recurso'; v.innerHTML = pic(id, emo);
    v.style.width = v.style.height = tam + 'px'; document.body.appendChild(v);
    // Se riegan alrededor de la casilla (en círculo, un poco al azar), esperan su turno y suben acelerando
    const a = (k / n) * Math.PI * 2 - Math.PI / 2 + Math.random() * .6, d = (n === 1 ? 0 : 20 + Math.random() * 16) * ESC;
    const xs = x0 + Math.cos(a) * d, ys = y0 + Math.sin(a) * d * .8, T = sale + junta + k * cada + sube;
    const p = (x, y, s) => `translate(${x - h}px,${y - h}px) scale(${s})`;
    v.animate([
      { transform: p(x0, y0, .2), opacity: 0 },
      { transform: p(xs, ys - 6 * ESC, 1.2), opacity: 1, offset: sale * .6 / T, easing: 'ease-out' },
      { transform: p(xs, ys, 1), offset: sale / T },
      { transform: p(xs, ys - 3 * ESC, 1.05), offset: (sale + junta + k * cada) / T, easing: 'cubic-bezier(.55,0,.9,.5)' },
      { transform: p(x1, y1, .75), opacity: 1 }
    ], { duration: T, fill: 'both' }).finished.then(() => {
      v.remove(); enCamino[tipo] -= parte; ponerContador(tipo); saltaPill($(ico)); if (asomados[tipo]) saltaPill(asomados[tipo].ico); SON.tin(k);
    }, () => v.remove());
  }
}
// Clientes que acaban de llegar: suben desde el mostrador y saludan
const FRASES = ['¡Hola!', '¡Ya llegué!', '¡Qué rico huele!', '¿Me atiendes?', '¡Tengo hambre!', '¡Buenas!'];
let llegadas = {};
function llegada(k, retraso = 0, frase = fraseLlegada()) { llegadas[k] = { desde: Date.now() + retraso, frase }; }
// v3.41: los clientes notan lo nuevo (el dueño: «cuando pone un mueble, el siguiente cliente lo comenta… en vez de decir que tienen
// hambre, algunos digan cosas así»). Al poner un mueble nuevo (notarMueble, desde js/cafeteria.js), el próximo que llega lo comenta
// («¡Qué linda la lámpara nueva!»); si no hay nada nuevo, a veces alguno elogia algo que ya está puesto. Es un cariño: no da nada
const novedades = [];   // los últimos muebles nuevos (hasta 3), sin repetir
function notarMueble(id) { const i = novedades.indexOf(id); if (i >= 0) novedades.splice(i, 1); novedades.push(id); if (novedades.length > 3) novedades.shift(); }
// Cómo se dice el mueble: su primera palabra («Lámpara de mimbre» → «lámpara») y el/la/los/las, lindo/linda/lindos/lindas…
function formasMueble(id) {
  const w = MUEBLES[id].nombre.split(' ')[0], pl = /s$/.test(w), base = pl ? w.slice(0, -1) : w, fem = /a$/.test(base) || base === 'Fuente';
  const i = (fem ? 1 : 0) + (pl ? 2 : 0);
  return { n: w.charAt(0).toLowerCase() + w.slice(1), pl, el: ['el', 'la', 'los', 'las'][i], un: ['Un', 'Una', 'Unos', 'Unas'][i], ese: ['Ese', 'Esa', 'Esos', 'Esas'][i], o: x => x + ['o', 'a', 'os', 'as'][i] };
}
const DICE_NUEVO = [
  f => `¡Qué ${f.o('lind')} ${f.el} ${f.n} ${f.o('nuev')}!`,
  f => `¡${f.o('Nuev')} ${f.n}! ¡Me encanta${f.pl ? 'n' : ''}!`,
  f => `¡${f.ese} ${f.n} ${f.pl ? 'quedaron' : 'quedó'} ${f.o('precios')}!`,
  f => `¿${f.un} ${f.n} ${f.o('nuev')}? ¡Qué ${f.o('bonit')}!`,
];
const DICE_PUESTO = [
  f => `¡Me encanta${f.pl ? 'n' : ''} ${f.el} ${f.n}!`,
  f => `¡Qué ${f.o('lind')} ${f.el} ${f.n}!`,
  f => `¡${f.ese} ${f.n} ${f.pl ? 'están' : 'está'} ${f.o('precios')}!`,
];
function fraseLlegada() {
  const A = eventoAhora(); if (A && Math.random() < .4) return A.ev.frases[azar(0, A.ev.frases.length - 1)];   // v3.69: hablan de lo que pasa afuera
  const puestos = S.obra ? S.obra.cosas.map(k => k.id).filter(id => MUEBLES[id]) : [];
  while (novedades.length) { const id = novedades.pop(); if (puestos.includes(id)) return DICE_NUEVO[azar(0, DICE_NUEVO.length - 1)](formasMueble(id)); }
  const lindos = puestos.filter(id => MUEBLES[id].encanto >= 2);
  if (lindos.length && Math.random() < .3) return DICE_PUESTO[azar(0, DICE_PUESTO.length - 1)](formasMueble(lindos[azar(0, lindos.length - 1)]));
  if (S.cafe && Math.random() < .12) return CAFE.frases[azar(0, CAFE.frases.length - 1)].replace('{cafe}', sinHtml(S.cafe));   // v3.80
  return FRASES[azar(0, FRASES.length - 1)];
}
const saltaPill = el => { const pl = el.closest('.pill'); pl.classList.remove('salta'); void pl.offsetWidth; pl.classList.add('salta'); };
// La experiencia vuela a la estrella del nivel (en la foto)
function xpVuela(r0, retraso = 0) {
  const dest = $('estrellaNivel').getBoundingClientRect();
  for (let n = 0; n < 3; n++) vuela(xpIco(), r0, dest, { tam: 24, grande: 1.4, chico: .8, arco: 40, dur: 560, retraso: retraso + n * 90 })
    .then(() => $('estrellaNivel').animate([{ scale: '1' }, { scale: '1.3' }, { scale: '1' }], { duration: 260 }));
}
// Las caritas (reseñas) vuelan al botón de la carita
function caritasVuelan(r0, retraso = 0, cuantas = 4) {
  const dest = $('icoCarita').getBoundingClientRect();
  for (let n = 0; n < cuantas; n++) vuela(pic('icono_carita', '😊'), r0, dest, { tam: 26, grande: 1.5, chico: .8, arco: 40, dur: 560, retraso: retraso + n * 90 })
    .then(() => { $('icoCarita').animate([{ scale: '1' }, { scale: '1.25' }, { scale: '1' }], { duration: 260 }); const b = $('nivelBtn'); b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); });
}
// Anillo suave en la casilla que se toca
function anillo(i) {
  const r = celdaEl(i)?.getBoundingClientRect(); if (!r) return;
  const [x, y] = centro(r), a = document.createElement('div');
  a.className = 'toque'; a.style.left = x + 'px'; a.style.top = y + 'px'; a.style.width = a.style.height = r.width * 1.1 + 'px';
  document.body.appendChild(a); setTimeout(() => a.remove(), 420);
}
const centro = r => [r.left + r.width / 2, r.top + r.height / 2];
// Hace volar un dibujo de un rectángulo a otro, en arco, creciendo a mitad de camino
function vuela(html, r0, r1, op = {}) {
  // Cada cosa aparece recién cuando le toca volar: si esperara su turno quieta en el origen, todo se amontona
  // (en la bandeja la gota 💧 quedaba encima de una carita y parecía una carita llorando)
  if (op.retraso > 0) return espera(op.retraso).then(() => vuela(html, r0, r1, { ...op, retraso: 0 }));
  let { dur = 430, tam, grande = 1.5, chico = .45, arco = 46 } = op;
  tam = tam ? tam * ESC : r1.width; arco *= ESC;
  const v = document.createElement('div'); v.className = 'vuela' + (op.cls ? ' ' + op.cls : ''); v.innerHTML = html;
  v.style.width = v.style.height = tam + 'px'; v.style.fontSize = tam * .72 + 'px';
  document.body.appendChild(v);
  const [x0, y0] = centro(r0), [x1, y1] = centro(r1), h = tam / 2;
  if (op.producto) {
    if (pocoMovimiento.matches) { v.remove(); return Promise.resolve(); }
    // Velocidad horizontal constante y gravedad. Sin una pausa artificial en la cima.
    const giro = Math.sign(x1 - x0) || 1, subida = Math.min(tam * .92, Math.abs(y1 - y0) * .15 + tam * .68);
    const cuadros = Array.from({ length: 15 }, (_, j) => {
      const f = j / 14, altura = 4 * f * (1 - f);
      const x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f - subida * altura;
      const escala = 1 - .43 * (1 - f) ** 4 + .13 * altura;
      return { transform: `translate(${x - h}px,${y - h}px) rotate(${giro * 9 * Math.sin(2 * Math.PI * f)}deg) scale(${escala})` };
    });
    const salto = v.animate(cuadros, { duration: dur, easing: 'linear' });
    return salto.finished.then(() => v.remove(), () => v.remove());
  }
  const a = v.animate([
    { transform: `translate(${x0 - h}px,${y0 - h}px) scale(${chico})` },
    { transform: `translate(${(x0 + x1) / 2 - h + (op.lado || 0) * ESC}px,${Math.min(y0, y1) - arco - h}px) scale(${grande})`, offset: .45 },
    { transform: `translate(${x1 - h}px,${y1 - h}px) scale(1)` }
  ], { duration: dur, easing: 'ease-in-out', fill: 'backwards' });
  return a.finished.then(() => v.remove(), () => v.remove());
}
function despejarArena(i) {
  if (pocoMovimiento.matches) return;
  const c = celdaEl(i);
  c.querySelector('.pic')?.animate([{ opacity: 0, scale: '.38' }, { opacity: 1, scale: '1.12', offset: .76 }, { scale: '1' }], { duration: 440, easing: 'ease-out' });
  for (let j = -3; j <= 3; j++) {
    const grano = document.createElement('i'), alto = 13 + Math.random() * 14;
    grano.className = 'arenaSuelta'; c.append(grano);
    grano.animate([{ transform: 'scale(.6)' }, { transform: `translate(${j * 5}px,-${alto}px)`, offset: .38 }, { transform: `translate(${j * 9}px,18px) scale(.4)`, opacity: 0 }], { duration: 410 + alto * 6 }).finished.then(() => grano.remove());
  }
}
const celdaEl = i => $('tablero').children[i];
// Casillas cuya cosa todavía viene volando (se ven vacías hasta que aterriza, aunque el tablero se redibuje)
const enVuelo = new Set();
// La ventana que se ve ahora mismo, si es esa (cerrada, su contenido sigue ahí: mirar solo el contenido la volvía a abrir, v3.61)
const ventanaAbierta = sel => $('panel').classList.contains('ver') && $('panel').querySelector(sel);
// iPad y pantallas grandes: el juego se arma a tamaño de celular (900 de alto, 960 en tableta; hasta 600 de ancho) y se agranda parejo
// hasta llenar la pantalla, así todo conserva sus proporciones. ESC = cuánto se agrandó.
let ESC = 1;
function escalar() {
  const vw = innerWidth, vh = innerHeight, k = Math.min(vw / 480, vh / (TABLETA ? 960 : 900)), app = $('app');
  if (k > 1.05) {
    ESC = k;
    Object.assign(app.style, { position: 'absolute', left: '50%', top: '0', margin: '0', maxWidth: 'none', width: Math.min(TABLETA ? 760 : 600, vw / k) + 'px', height: vh / k + 'px', transformOrigin: 'top center', transform: `translateX(-50%) scale(${k})` });
  } else { ESC = 1; app.removeAttribute('style'); }
  document.documentElement.style.setProperty('--esc', ESC);
  // En la PC el juego es una columna en el centro: ahí los clientes se desvanecen en la orilla en vez de cortarse en línea recta
  document.documentElement.classList.toggle('columna', app.getBoundingClientRect().width < vw - 4);
}
// Lo que sale del generador vuela hasta su casilla y aterriza con un rebote
function salirVolando(de, a) {
  const g = celdaEl(de), d = celdaEl(a); if (!g || !d) return;
  g.classList.remove('aprieta'); void g.offsetWidth; g.classList.add('aprieta');
  enVuelo.add(a); d.classList.add('llega');   // enVuelo: si se vuelve a dibujar mientras vuela, la casilla sigue vacía (v3.61: se veía doble)
  vuela(picDe(S.b[a]), g.getBoundingClientRect(), d.getBoundingClientRect(), { dur: 380, producto: true }).then(() => {
    enVuelo.delete(a); const c = celdaEl(a); if (!c) return;
    c.classList.remove('llega'); c.classList.add('aterriza');
  });
}
// El destino ya pertenece al tablero. Solo la luz y la celebración viven fuera de él.
function destelloUnion(i) {
  if (pocoMovimiento.matches) return;
  const celda = celdaEl(i), o = S.b[i];
  if (!celda || !o) return;
  const l = o.l || 1, tope = o.t === 'obj' && l === maxNivel(o.c);
  const grado = tope ? 3 : o.t === 'gen' || l >= 7 ? 2 : l >= 4 ? 1 : 0;
  const rect = celda.getBoundingClientRect(), [x, y] = centro(rect);
  if (!rect.width) return;
  const luz = document.createElement('div'), lado = rect.width;
  luz.className = 'luzMezcla tono' + grado;
  Object.assign(luz.style, { left: x + 'px', top: y + 'px', width: lado + 'px', height: lado + 'px' });
  const total = [5, 8, 12, 16][grado];
  for (let j = 0; j < total; j++) {
    const a = 2 * Math.PI * j / total + .24, d = lado * (.58 + grado * .135 + (j % 2) * .18);
    const chispa = document.createElement('i');
    chispa.style.setProperty('--vueloX', Math.cos(a) * d + 'px');
    chispa.style.setProperty('--vueloY', Math.sin(a) * d + 'px');
    chispa.style.animationDelay = (j % 3) * 33 + 'ms';
    luz.append(chispa);
  }
  if (tope) {
    // Una sola cinta, incluso al completar dos cadenas seguidas en la primera fila.
    document.querySelector('.luzMezcla b')?.remove();
    const titulo = document.createElement('b');
    titulo.textContent = '¡Nivel máximo!';
    titulo.style.left = Math.max(82 - x, Math.min(0, innerWidth - x - 82)) + 'px';
    titulo.style.fontSize = Math.min(18, Math.max(12, lado * .27)) + 'px';
    luz.append(titulo);
    [784,988,1175,1568].forEach((f,k) => campana(f, .09 + k * .085, .045));
  }
  document.body.append(luz);
  setTimeout(() => luz.remove(), tope ? 1340 : 800);
}
function chispas(i, rect, cantidad = 10) {
  const r = rect || celdaEl(i).getBoundingClientRect(), [x, y] = centro(r);
  { const b = document.createElement('div');
    b.className = 'resplandor'; b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = b.style.height = Math.min(r.width, 60 * ESC) * 2.3 + 'px';
    document.body.appendChild(b); setTimeout(() => b.remove(), 600); }
  for (let k = 0; k < cantidad; k++) {
    const a = k / cantidad * Math.PI * 2 + Math.random() * .4, d = Math.min(r.width, 60 * ESC) * (.6 + Math.random() * .6), c = document.createElement('span');
    c.className = 'chispa'; c.textContent = '✦'; c.style.fontSize = (10 + Math.random() * 10) * ESC + 'px';
    c.style.left = x + 'px'; c.style.top = y + 'px';
    c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', Math.sin(a) * d + 'px');
    document.body.appendChild(c); setTimeout(() => c.remove(), 750);
  }
}
function sacudir(i) { const c = $('tablero').children[i]; c.classList.remove('sacude'); void c.offsetWidth; c.classList.add('sacude'); }

// Escribe un texto solo si cambió (menos redibujo cada segundo, nada titila)
const poner = (id, t) => { const el = $(id); if (el && el.textContent !== String(t)) el.textContent = t; };
// v3.46 (videos de referencia: «animaciones a todo movimiento, sutil»): cada tanto un cliente de la fila hace algo solo:
// mira a un lado, da un saltito o se balancea. Con el.animate() y las propiedades rotate/translate/scale, que se suman a su respirar
// (transform) sin cortarlo. Lo llama el reloj de inicio.js
let vidaT = 0;
function vidaClientes() {
  if (document.hidden || enCafe() || Date.now() < vidaT || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  vidaT = Date.now() + 2200 + Math.random() * 2600;
  const caras = [...document.querySelectorAll('#clientes .cliente:not(.feliz,.llega,.lista,.curiosa,.sale,.vacio) .cara .pic')]
    .filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > 0 && r.left < innerWidth; });
  if (!caras.length) return;
  const el = caras[Math.floor(Math.random() * caras.length)], q = Math.random();
  if (q < .45) { const g = (Math.random() < .5 ? -1 : 1) * parseFloat(getComputedStyle(el).getPropertyValue('--inclina'));
    el.animate([{ rotate: '0deg' }, { rotate: g + 'deg', offset: .25 }, { rotate: g + 'deg', offset: .7 }, { rotate: '0deg' }], { duration: 1500, easing: 'ease-in-out' }); }
  else if (q < .75 && !el.closest('[data-rostro=heriberto],[data-rostro=mayer]')) el.animate([{ translate: '0 0', scale: '1 1' }, { translate: '0 0', scale: '1.04 .95', offset: .2 }, { translate: '0 -6%', scale: '.97 1.04', offset: .45 },
    { translate: '0 0', scale: '1.03 .97', offset: .7 }, { translate: '0 0', scale: '1 1' }], { duration: 620, easing: 'ease-out' });
  else el.animate([{ translate: '0 0' }, { translate: '3% 0', offset: .3 }, { translate: '-2% 0', offset: .7 }, { translate: '0 0' }], { duration: 1800, easing: 'ease-in-out' });
}
function dibujarBarra() {
  actualizarEnergia();
  $('app').classList.toggle('sinCarga', S.energia < turboActual());
  poner('energia', S.energia - enCamino.energia);
  $('energia').classList.toggle('demas', S.energia - enCamino.energia > ENERGIA_MAX);
  if (S.energia < ENERGIA_MAX) {
    const falta = Math.max(0, SEGUNDOS_POR_ENERGIA - Math.floor((Date.now() - S.recarga) / 1000));
    poner('reloj', Math.floor(falta / 60) + ':' + String(falta % 60).padStart(2, '0'));
  } else poner('reloj', 'lleno');
  poner('monedas', S.monedas - enCamino.monedas);
  // «!» en la libreta y la casita: la tarea ya se puede cobrar o ya alcanzan las monedas. Si no, la flecha manda a ganar monedas
  const et = estadoTarea();
  $('tareasBtn').classList.toggle('alerta', !!et || misionEspera());
  $('modoBtn').classList.toggle('alerta', !!et || hayVivo());   // v3.68: también si hay algo que atender
  $('cafe').classList.toggle('sinMonedas', !et && !!tareaActual());
  poner('diamantes', S.diamantes - enCamino.diamantes);
  // Un saldo largo se ajusta al hueco entre el icono y el borde de la barra.
  for (const id of ['energia', 'monedas', 'diamantes']) {
    const el = $(id), n = String(el.textContent.length);
    if (el.style.getPropertyValue('--digitos') !== n) el.style.setProperty('--digitos', n);
  }
  poner('nivel', S.nivel);
  dibujarFilaNivel();
  $('avatar').title = `Perfil · Nivel ${S.nivel}`;
}
// Lo que piden los clientes que están a la vista (los de la fila que no se ven no cuentan)
function pedidosVisibles() {
  const fila = $('clientes'), z = $('filaClientes').getBoundingClientRect(), set = new Set(), izq = z.left;
  [...fila.children].forEach((el, k) => {
    const r = el.getBoundingClientRect(), centro = (r.left + r.right) / 2;
    if (S.pedidos[k] && centro > izq && centro < z.right) S.pedidos[k].items.forEach(it => set.add(`${it.c}_${it.l}`));
  });
  pideEvento().forEach(it => set.add(`${it.c}_${it.l}`));   // v3.69: lo que piden las cajas del evento también se marca
  return set;
}
function marcarPedidos() {
  const set = pedidosVisibles();
  document.querySelectorAll('#tablero .celda').forEach(c => {
    const o = S.b[+c.dataset.i];
    c.classList.toggle('ok', !!o && o.t === 'obj' && !o.bloq && set.has(`${o.c}_${o.l}`));
  });
}
// La barra de abajo: se cambia solo si cambió (si se reemplaza la moneda sin motivo, en iPhone parpadea)
function ponerInfo(html) {
  const el = $('info');
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
}
const reaccionPedido = new WeakMap();   // cargar una foto o deslizar la fila no repite el salto
function dibujar(animar = -1) {
  // Pedidos: cada puesto de la fila con quien lo pide (solo se cambia el puesto que cambió: nada parpadea ni salta)
  S.pedidos = S.pedidos.map(p => p || null);
  const pedidosAbiertos = [], ficha = fichaAlServir(miEvento());
  $('clientes').classList.toggle('muchos', S.pedidos.length > 3);
  const antesX = [...$('clientes').children].map(el => el.getBoundingClientRect().left);
  parchar($('clientes'), S.pedidos.map((p, k) => {
    const q = p ? p.q : saliendo[k], cl = CLIENTES[q];
    if (!cl) return `<div class="cliente vacio"><div class="cara">${pic('christian', '👤')}</div><div class="bandeja"><div class="espera">Ya viene alguien</div></div></div>`;
    const visita = p?.visita || (!p && saleExtra[k] === 'postal' && cl.id);
    const retrato = visita && DIBUJOS['visita_' + visita] ? pic('visita_' + visita, cl.emo, 'retratoVisita') : picViva(cl.id, cl.emo);
    const gesto = !p && !visita && DIBUJOS[cl.id + '_agradece'] && !pocoMovimiento.matches ? pic(cl.id + '_agradece', cl.emo, 'recibe') : '';
    const cara = `<div class="cara" data-rostro="${cl.id}" title="${cl.nombre}" style="--d:-${fase(3.2, q * .9)}s;--k:${cl.cara || 1}">${retrato}${gesto}</div>`;
    if (!p) return `<div class="cliente sale${saleExtra[k] ? ' ' + saleExtra[k] : ''}">${cara}${agradece[k] ? `<div class="dice">${agradece[k]}</div>` : ''}<div class="bandeja"></div></div>`;
    const lg = llegadas[k] && Date.now() - llegadas[k].desde < 2600 ? llegadas[k] : null;
    const llega = lg ? ` llega" style="--t:${((lg.desde - Date.now()) / 1000).toFixed(2)}s` : '';
    pedidosAbiertos.push(p);
    const idx = asignar(p), listo = idx.every(i => i >= 0);
    const objs = p.items.map((it, n) => `<div class="obj ${idx[n] >= 0 ? 'ok' : ''}" data-c="${it.c}" data-l="${it.l}" title="${datos({ t: 'obj', ...it }).nombre}">${picDe({ t: 'obj', ...it })}</div>`).join('');
    return `<div class="cliente${listo ? ' lista' : idx.some(i => i >= 0) ? ' curiosa' : ''}${p.especial ? ' especial' : ''}${p.extra ? ' ' + p.extra : ''}${p.prisa ? ' prisa' : ''}${senalado(k) ? ' senalado' : ''}${llega}">${p.extra ? '<i class="solX"></i>' : ''}${cara}${lg && !listo && !p.prisa ? `<div class="dice${lg.frase.length > 16 ? ' larga' : ''}">${lg.frase}</div>` : ''}
      ${listo ? `<button class="servir" data-k="${k}">¡Servir!</button>` : ''}<div class="premios">${p.prisa && !listo ? `<span class="prisaB" title="Tiene prisa: si se acaba el tiempo, se va">${icono('prisa')}<b data-prisa="${k}"></b></span>` : ''}${p.resenas && S.nivel >= RESENA_DESDE ? `<span class="chip xp" title="Reseñas">${pic('icono_carita', '😊')}+${p.resenas}</span>` : ''}<span class="chip monedas${p.monedas >= 100 ? ' grande' : ''}">${pic('icono_moneda', '🪙')}+${p.monedas}</span>${p.diamantes ? `<span class="chip diam">${pic('icono_diamante', '💎')}+${p.diamantes}</span>` : ''}</div>
      <div class="bandeja">${EVENTOS_EXTRA.marea && S.nivel >= MINI_DESDE ? `<span class="gotaB" title="Gotas para Tesoros de la marea">${icono('gota')}<b>${p.gotas || p.items.length}</b></span>` : ''}${objs}${p.visita ? `<button class="postalB" data-visita="${p.visita}" aria-label="${detalleVisita(p.visita)}">${sobreP()}<b>×${VISITAS_CARTAS[p.visita].cartas}</b></button>` : ''}${p.extra === 'encargo' ? `<span class="avanceE" data-avance="${k}" title="Cuánto va hecho"><b></b><i><i></i></i></span>` : ''}${fichaBandeja(ficha, p)}${FEST.bandeja(p)}</div></div>`;
  }));
  S.pedidos.forEach((p, i) => {
    if (!p) return;
    const el = $('clientes').children[i], estado = el.classList.contains('lista') ? 'lista' : el.classList.contains('curiosa') ? 'curiosa' : '';
    if (estado && reaccionPedido.get(p) !== estado && !pocoMovimiento.matches) el.classList.add('reacciona');
    reaccionPedido.set(p, estado);
  });
  ordenarFila(antesX); relojesPrisa(); pintarAvance(); pintarInvitacion();
  // Tablero: el ✓ solo para lo que pide un cliente que se ve ahora en la fila
  const pedidos = pedidosVisibles();
  // Lo que ya apareció en el tablero o en un pedido se marca como descubierto
  pedidosAbiertos.forEach(p => p.items.forEach(it => S.vistos[`${it.c}_${it.l}`] = true));
  S.b.forEach(o => { if (o && o.bloq !== 'caja') S.vistos[o.t === 'obj' ? `${o.c}_${o.l}` : o.id] = true; });
  parchar($('tablero'), S.b.map((o, i) => {
    if (!o) return `<div class="celda" data-i="${i}"></div>`;
    // Arena: 4 dibujos distintos (concha, estrella, caracol, gota) y a veces volteados, para que no se vean todas iguales.
    // Siempre el mismo para la misma casilla (nada cambia ni parpadea al redibujar)
    if (o.bloq === 'caja') { const h = (i % COLS + Math.floor(i / COLS) * 2) % 8;  // nunca dos iguales juntas, ni en diagonal
      return `<div class="celda caja a${h % 4}${h > 4 ? ' v2' : ''}${i === S.sel ? ' sel' : ''}" data-i="${i}"></div>`; }
    let cls = o.t === 'obj' && !o.bloq ? 'celda producto' : 'celda', etq = '';
    if (o.t === 'gen' && produce(o.id)) cls += ' gen';
    if (o.bloq) cls += o.bloq === 'pompa' ? ' pompa' : ' envuelto';
    if (o.t === 'esp') cls += ' esp';
    if (o.t === 'obj' && !o.bloq && pedidos.has(`${o.c}_${o.l}`)) cls += ' ok';
    if (o.t === 'esp' && ESPECIALES[o.id].etq) etq = `<span class="etq gen">${ESPECIALES[o.id].etq}</span>`;
    if (esCofre(o)) etq = `<span class="etq gen" data-cofre="${i}">${etqCofre(o)}</span>`;
    if (o.t === 'esp' && ESPECIALES[o.id].adivino) etq = `<span class="etq gen">${o.usos ?? ESPECIALES[o.id].adivino.usos}</span>`;
    if (o.t === 'esp' && ESPECIALES[o.id].suelta) etq = `<span class="etq gen">${o.usos ?? ESPECIALES[o.id].suelta.usos}</span>`;
    if (i === S.sel) cls += ' sel';
    if (senalaCelda(i)) cls += ' senala';
    if (enVuelo.has(i)) cls += ' llega';
    if (arr && arr.movido && arr.i === i) cls += ' arrastre';   // la que se lleva el dedo sigue apagada aunque se vuelva a dibujar
    if (i === animar) cls += ' pop';
    if (resalto && Date.now() < resalto.hasta && (o.t === 'obj' ? `${o.c}_${o.l}` : o.id) === resalto.id) cls += ' resalta';
    const extra = (i === S.sel ? '<span class="marco"></span>' : '') + (o.t === 'gen' && produce(o.id) && !o.bloq
      ? `<i class="destello" style="animation-delay:-${fase(2.6, i * .37)}s"></i><i class="destello b" style="animation-delay:-${fase(2.6, i * .37 + 1.3)}s"></i><i class="destello c" style="animation-delay:-${fase(2.6, i * .37 + .55)}s"></i>` : '');
    return `<div class="${cls}" data-i="${i}">${picDe(o)}${o.bloq === 'pompa' ? '<span class="pompaB"></span>' : o.bloq ? '<span class="film"></span>' : ''}${etq}${extra}</div>`;
  }));
  // Información
  const o = S.b[S.sel];
  if (!o) {
    // La misión de la historia (js/historia.js), salvo que algo esté a un pelo de cumplirse (js/guia.js)
    const casi = yaCasi(), mision = casi && casi.p >= .8 && !misionLista() ? '' : htmlMision();
    ponerInfo(mision || (casi ? htmlYaCasi(casi) : `<div class="txt sinSeleccion">Toca un objeto para ver más información</div>`));
  } else if (o.bloq === 'caja') {
    ponerInfo(`<div class="txt"><div class="tit"><b>Arena</b></div><span>Se destapa al liberar lo de al lado.</span></div>`);
  } else {
    const d = datos(o); let txt;
    if (o.bloq === 'pompa') txt = `se va en <b id="pompaT">${Math.max(0, Math.ceil((o.hasta - Date.now()) / 1000))}</b> s`;
    else if (o.bloq) txt = 'Arrastra uno igual encima para soltarlo.';
    else if (o.t === 'obj') txt = o.l < maxNivel(o.c) ? '<em>Une 2 iguales</em> para subir de nivel.' : '¡Nivel máximo!';
    else if (esCofre(o)) txt = !o.listo ? `Toca otra vez para abrirlo (${duracion(ESPECIALES[o.id].segundos)}).` : Date.now() < o.listo ? 'Se está abriendo · ábrelo ya con 💎' : '¡Listo! Tócalo para abrirlo.';
    else if (o.t === 'gen' && !produce(o.id)) txt = 'Une 2 para que crezca · produce desde el Nv. 4';
    else if (o.t === 'gen') txt = `<strong class="genActiva">Toca para producir · ${turboActual()} ⚡</strong><strong class="genVacia">Sin energía · espera la recarga</strong>`;   // v3.38: más corto (el dueño lo vio apretado)
    else if (ESPECIALES[o.id].adivino) txt = `Saca algo de los pedidos, sin ⚡ · quedan ${o.usos ?? ESPECIALES[o.id].adivino.usos}`;
    else if (ESPECIALES[o.id].suelta) txt = `Saca sus cosas, sin ⚡ · quedan ${o.usos ?? ESPECIALES[o.id].suelta.usos}` + (ESPECIALES[o.id].une ? ' · une 2 para uno mejor' : '');
    else if (o.id === 'gema_arcoiris') txt = 'Arrástrala sobre un objeto: sube un nivel.';
    else if (o.id === 'caja_elige') txt = 'Tócala otra vez y elige 1 de 3 premios.';
    else if (o.id === 'tijeras') txt = 'Arrástralas sobre un objeto: lo parten en dos.';
    else if (ESPECIALES[o.id].trae) txt = 'Toca otra vez para abrirlo.';
    else { const e = ESPECIALES[o.id]; txt = (e.energia ? `Toca otra vez: +${e.energia} ⚡.` : e.monedas ? `Toca otra vez: +${e.monedas} ${monedaT()}.` : e.diamantes ? `Toca otra vez: +${e.diamantes} 💎.` : 'Tócalo otra vez para abrirla.') + (e.une ? ' Une 2 para más.' : ''); }
    // Título «Nombre (Nv. N)» con el botón i al lado; abajo, qué hacer; a la derecha, vender
    const nv = o.t === 'obj' ? o.l : o.t === 'gen' && familia(o.id, GENERADORES).length > 1 ? familia(o.id, GENERADORES).indexOf(o.id) + 1 : 0;
    ponerInfo(`<div class="txt"><div class="tit"><b title="${d.nombre}">${d.nombre}</b>${nv ? `<i class="nv">Nv. ${nv}</i>` : ''}<button class="ver" data-i="${S.sel}" title="Ver qué da">i</button></div><span>${o.bloq === 'envuelto' ? 'Envuelto · ' : o.bloq === 'pompa' ? 'En una burbuja · ' : ''}${txt}</span></div>
      ${o.bloq === 'pompa' ? `<div class="venta"><small>Reventar</small><button id="reventar" title="Reventar por ${precioPompa(o)} diamantes">${pic('icono_diamante', '💎')}<b>${precioPompa(o)}</b></button></div>` : ''}${seVende(o) ? `<div class="venta"><small>Vender</small><button id="vender" title="Vender por ${precioVenta(o)} monedas">${pic('icono_moneda', '🪙')}<b>+${precioVenta(o)}</b></button></div>` : ''}`);
  }
  // Si el nombre no cabe, se achica el título entero (nombre y nivel) antes de cortarlo
  const tit = document.querySelector('#info .tit'), nom = tit && tit.querySelector('b');
  if (nom && !tit.style.fontSize) for (let f = parseFloat(getComputedStyle(tit).fontSize); nom.scrollWidth > nom.clientWidth && f > 11; ) tit.style.fontSize = (f -= .5) + 'px';
  globoDorado();
  dibujarRegalos();
  dibujarInventario();
  dibujarGuia();
  dibujarBarra();
  guardar();
}

const duracion = s => s < 60 ? `${s} s` : `${Math.round(s / 60)} min`;
function etqCofre(o) {
  if (!o.listo) return 'Abrir';
  const s = Math.ceil((o.listo - Date.now()) / 1000);
  return s <= 0 ? '¡Ya!' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

