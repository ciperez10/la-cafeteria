// La Cafetería: cómo funciona el juego (usa los datos de config.js, que se carga antes).
const $ = id => document.getElementById(id);
const GUARDADO = 'cafeteria_v2';
// Número de formato de la partida guardada. Si cambias cómo se guarda algo, súbelo y agrega al final de
// leerPartida() su paso:  if (g.formato < 2) { …pasar lo viejo a lo nuevo… }
// Así cada partida hace solo los pasos que le faltan, en orden, y la de Majo nunca se rompe.
const FORMATO_PARTIDA = 4;
let S;

// ---------- Imágenes con emoji de respaldo ----------
// Qué dibujos hay lo dice DIBUJOS (dibujos.js): así no se prueba si existen y no parpadea el emoji
const archivoDe = id => DIBUJOS[id] ? 'imagenes/' + DIBUJOS[id] : '';
function pic(id, emo, cls = '') {
  // La energía siempre se ve igual: el rayo con su número dentro de una burbuja dorada
  if (/^energia_\d$/.test(id) && ESPECIALES[id]) return `<span class="pic burbujaE ${cls}"><i>${pic('icono_energia', '⚡')}<b>${ESPECIALES[id].energia}</b></i></span>`;
  if (/^diamante_\d$/.test(id) && ESPECIALES[id]) return `<span class="pic burbujaE dia ${cls}"><i>${pic('icono_diamante', '💎')}<b>${ESPECIALES[id].diamantes}</b></i></span>`;
  const src = archivoDe(id);
  if (!src) return `<span class="pic ${cls}"><span class="emo">${emo}</span></span>`;
  // Si el dibujo no llega (por ejemplo sin internet y sin copia), se ve el emoji
  return `<span class="pic hasimg ${cls}"><span class="emo">${emo}</span><img src="${src}" draggable="false" onerror="this.parentNode.classList.remove('hasimg');this.remove()"></span>`;
}
// La moneda dentro de un texto: el emoji 🪙 en iPhone se ve gris (parece una luna), así que va el dibujo del juego
const monedaT = () => pic('icono_moneda', '🪙', 'enTexto');
// Experiencia (sube el nivel): la estrella azul del nivel. Reseñas: la carita (llenan la ronda del botón de la carita)
const xpIco = (cls = '') => `<span class="pic xpIco ${cls}">${estrellaSVG}</span>`;
const xpT = () => xpIco('enTexto');
const caritaT = () => pic('icono_carita', '😊', 'enTexto');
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
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; }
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
const SON = {
  sale: () => nota(380, { f2: 620, d: .09, tipo: 'triangle', vol: .1 }),
  // "Pop" al unir: más agudo mientras más alto el nivel que sale
  une: (l = 2) => { const s = Math.pow(2, (Math.min(l, 9) - 2) / 6); nota(260 * s, { f2: 820 * s, d: .1, vol: .18 }); nota(980 * s, { d: .16, tipo: 'triangle', vol: .07, ret: .07 }); },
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
  subeGen: () => { [659, 880, 1175].forEach((f, k) => nota(f, { d: .18, tipo: 'triangle', vol: .1, ret: k * .08 })); campana(1760, .26, .08); },
};
// El iPhone solo deja sonar después de que ella toca la pantalla
['pointerdown', 'touchend'].forEach(ev => window.addEventListener(ev, audio, { passive: true }));

// ---------- Estado y guardado ----------
const libre = o => !!o && !o.bloq;
const vecinos = i => {
  const r = Math.floor(i / COLS), c = i % COLS, v = [];
  if (r > 0) v.push(i - COLS); if (r < FILAS - 1) v.push(i + COLS);
  if (c > 0) v.push(i - 1); if (c < COLS - 1) v.push(i + 1);
  return v;
};
// Al quedar libre una casilla, las cajas de al lado se abren: si están vacías desaparecen
// (y abren a sus vecinas); si tienen algo, queda a la vista pero envuelto.
function abrirAlrededor(b, i) {
  vecinos(i).forEach(n => {
    const o = b[n]; if (!o || o.bloq !== 'caja') return;
    if (o.t === 'vacia') { b[n] = null; abrirAlrededor(b, n); } else o.bloq = 'envuelto';
  });
}
// Perfil: nombre, ID (se inventa una vez), foto y marco elegidos
const nuevoPerfil = () => ({ nombre: 'Majo', id: Array.from({ length: 7 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[azar(0, 31)]).join(''), avatar: 0, marco: 0 });
// Fotos para elegir: la protagonista y los mismos clientes del mostrador (con sus dibujos)
const AVATARES = [JUGADORA, ...CLIENTES];
const MARCOS = ['#8fb8ff', '#6cc24a', '#a66bff', '#ff7a45'];
function nuevoEstado() {
  const b = Array(COLS * FILAS).fill(null), claves = ['pan', 'papas', 'cafe', 'tefrio'];  // lo de colmado y espresso
  for (let i = 0; i < b.length; i++) {
    if (ZONA_INICIAL.includes(i)) continue;
    const r = Math.random(), q = Math.random();
    if (r < .3) b[i] = { t: 'vacia', bloq: 'caja' };
    else if (r < .88) b[i] = { t: 'obj', c: claves[azar(0, claves.length - 1)], l: q < .5 ? 1 : q < .85 ? 2 : 3, bloq: 'caja' };
    else b[i] = { t: 'esp', id: 'energia_1', bloq: 'caja' };
  }
  // Al empezar solo hay 2 generadores; los demás llegan al subir de nivel (GEN_DESDE)
  b[rc(4, 2)] = { t: 'gen', id: 'colmado_4' };
  b[rc(4, 4)] = { t: 'gen', id: 'espresso_4' };
  b[rc(3, 1)] = { t: 'obj', c: 'cafe', l: 1 };
  b[rc(3, 2)] = { t: 'obj', c: 'cafe', l: 1 };
  b[rc(3, 5)] = { t: 'esp', id: 'energia_1' };
  ZONA_INICIAL.forEach(i => abrirAlrededor(b, i));
  const pedidos = [{ items: [{ c: 'cafe', l: 2 }], monedas: 8, xp: 2, q: 4 }, null];  // q: quién lo pide (en CLIENTES)
  return { b, energia: ENERGIA_MAX, recarga: Date.now(), monedas: 0, xp: 0, nivel: 1, pedidos, sel: -1, vistos: {}, tuto: GUIA_ACTIVA ? 0 : -1, premios: 0, regalos: [], tarea: 0, dia: 1, diaProg: 0, estilos: {}, diamantes: 0, perfil: nuevoPerfil(), turbo: 1, feliz: 0, max7: true, pan15: true, soloNuevas: true, genUne: true, mar: true, cafe14: true, res: nuevaRonda(0), inv: [], invEsp: INV_GRATIS };
}
// Nube (NUBE_URL en config.js): la partida también se guarda en internet con correo y clave, para seguir en cualquier aparato.
// localStorage 'cafeteria_nube' = { correo, token, rev (última versión de la nube que tiene este aparato), sucio (hay cambios sin subir) }
const NUBE = 'cafeteria_nube';
let nube = (() => { try { return NUBE_URL && JSON.parse(localStorage.getItem(NUBE)) || null; } catch (e) { return null; } })();
let recargando = false, tSubir = 0;  // recargando: se está cambiando a la partida de la nube; no se guarda encima
function guardar() {
  if (recargando) return;
  try { S.formato = FORMATO_PARTIDA; localStorage.setItem(GUARDADO, JSON.stringify(S)); } catch (e) {}
  // Con cuenta: se sube a los 15 s (así se juntan muchos cambios en una sola subida) y también al salir de la app
  if (nube && nube.token) { if (!nube.sucio) { nube.sucio = true; guardarNube(); } if (!tSubir) tSubir = setTimeout(() => { tSubir = 0; subirNube(); }, 15000); }
}
function guardarNube() { try { nube ? localStorage.setItem(NUBE, JSON.stringify(nube)) : localStorage.removeItem(NUBE); } catch (e) {} }
// Pasa una partida de 7 × 9 a 8 × 8 (o al revés) sin perder nada: lo que no cabe va a las casillas nuevas;
// si aun así sobra algo suelto, va a la caja de regalos
function cambiarTablero(g) {
  const [oc, of] = g.b.length === 64 ? [8, 8] : [7, 9];
  if (oc === COLS) return;
  const b = Array(COLS * FILAS).fill(null), sobra = [], nuevas = [];
  g.b.forEach((o, i) => { const r = Math.floor(i / oc), c = i % oc; if (r < FILAS && c < COLS) b[rc(r, c)] = o; else if (o) sobra.push(o); });
  for (let i = 0; i < b.length; i++) { const r = Math.floor(i / COLS), c = i % COLS; if (r >= of || c >= oc) nuevas.push(i); }
  nuevas.forEach(i => { b[i] = sobra.shift() || { t: 'vacia', bloq: 'caja' }; });
  sobra.forEach(o => { if (!o.bloq && o.t !== 'vacia') g.regalos.push(o); });
  g.b = b; g.sel = -1;
}
function leerPartida(texto) {
  try { const g = JSON.parse(texto); if (g && g.b && (g.b.length === 63 || g.b.length === 64)) { g.regalos = g.regalos || []; cambiarTablero(g); g.vistos = g.vistos || {}; g.tuto = GUIA_ACTIVA ? (g.tuto ?? -1) : -1; g.premios = g.premios || 0; g.regalos = g.regalos || []; g.tarea = g.tarea || 0; g.dia = g.dia || 1; g.diaProg = g.diaProg || 0; g.estilos = g.estilos || {}; g.diamantes = g.diamantes || 0; g.perfil = g.perfil || nuevoPerfil(); if (g.perfil.nombre === 'Jugadora') g.perfil.nombre = 'Majo';
    // Antes cada puesto de la fila tenía su cliente fijo (8 a la vez): ahora cada pedido dice quién lo pide y la fila crece con el nivel
    g.pedidos = Array.isArray(g.pedidos) ? g.pedidos : [];
    g.pedidos.forEach((p, k) => { if (p && p.q == null) p.q = k % CLIENTES.length; });
    // Un pedido trae como máximo 3 comidas (por si alguna partida vieja tiene más)
    g.pedidos.forEach(p => { if (p && Array.isArray(p.items) && p.items.length > 3) p.items = p.items.slice(0, 3); });
    // …y nunca dos veces lo mismo en un pedido
    g.pedidos.forEach(p => { if (p && Array.isArray(p.items)) p.items = p.items.filter((it, i, a) => a.findIndex(x => x.c === it.c && x.l === it.l) === i); });
    g.turbo = TURBOS.includes(g.turbo) ? g.turbo : 1; g.feliz = g.feliz || 0; g.gotas = g.gotas || 0;
    // Partidas viejas: el cofre y la bolsita de antes pasan a sus versiones nuevas
    const cambio = { cofre: 'cofre_2', monedas_bolsa: 'moneda_3', gen_pan: 'canasta_5' };
    g.b.forEach(o => { if (o && cambio[o.id]) o.id = cambio[o.id]; });
    // La canasta pasó de 9 a 7 niveles: cada una va al nivel guardado más cercano por debajo.
    // El pan es la excepción y tiene 15 niveles (las partidas que nunca bajaron a 7 lo dejan igual).
    // Las que sí bajaron a 7 (max7 sin pan15) vuelven al pan de 15 con su equivalente.
    const remapear = (c, mapa) => {
      const arreglar = o => {
        if (!o) return;
        if (c === 'pan' && o.t === 'obj' && o.c === 'pan' && mapa[o.l]) o.l = mapa[o.l];
        const m = c === 'canasta' && /^canasta_(\d)$/.exec(o.id || ''); if (m) o.id = 'canasta_' + mapa[+m[1]];
      };
      g.b.forEach(arreglar); g.regalos.forEach(arreglar);
      if (c === 'pan') (g.pedidos || []).forEach(p => p && p.items.forEach(it => { if (it.c === 'pan' && mapa[it.l]) it.l = mapa[it.l]; }));
      const vistos = {}, re = new RegExp('^' + c + '_(\\d+)$');
      Object.keys(g.vistos).forEach(k => { const m = re.exec(k); vistos[m ? c + '_' + mapa[+m[1]] : k] = true; });
      g.vistos = vistos;
    };
    if (!g.max7) { remapear('canasta', [0, 1, 1, 2, 3, 4, 5, 5, 6, 7]); g.max7 = true; g.pan15 = true; }
    if (!g.pan15) { remapear('pan', [0, 1, 2, 4, 6, 9, 13, 15]); g.pan15 = true; }
    // Solo quedan pan, papas y té dulce: café y jugo pasan a té del mismo nivel, plátano a papas;
    // la canasta y los generadores viejos pasan a los nuevos (panera, saco de papas, tetera)
    if (!g.soloNuevas) {
      const cadena = { cafe: 'te', jugo: 'te', platano: 'papas' }, gen = { gen_cafe: 'gen_te', gen_jugo: 'gen_papas' };
      const arreglar = o => {
        if (!o) return;
        if (o.t === 'obj' && cadena[o.c]) o.c = cadena[o.c];
        if (o.t === 'gen' && gen[o.id]) o.id = gen[o.id];
        const m = o.t === 'gen' && /^canasta_(\d)$/.exec(o.id || '');
        if (m) { o.id = 'gen_panes'; o.n = Math.min(GEN_NIVEL_MAX, Math.max(1, +m[1] - 2)); o.p = 0; }
      };
      g.b.forEach(arreglar); g.regalos.forEach(arreglar);
      (g.pedidos || []).forEach(p => p && p.items.forEach(it => { if (cadena[it.c]) it.c = cadena[it.c]; }));
      const vistos = {};
      Object.keys(g.vistos).forEach(k => { const m = /^(cafe|jugo|platano)_(\d+)$/.exec(k); if (/^canasta_/.test(k)) return; vistos[m ? cadena[m[1]] + '_' + m[2] : k] = true; });
      g.vistos = vistos; g.soloNuevas = true;
      g.regalos.push({ t: 'gen', id: 'gen_naranja' }, { t: 'gen', id: 'gen_tefrio' });
    }
    // Los generadores de emoji pasan a los dibujados (colmado, espresso, naranjo): nivel 4 + lo que habían subido
    if (!g.genUne) {
      const nuevo = { gen_panes: 'colmado', gen_papas: 'colmado', gen_te: 'espresso', gen_tefrio: 'espresso', gen_naranja: 'naranjo' };
      const arreglar = o => {
        if (!o || o.t !== 'gen' || !nuevo[o.id]) return;
        const k = nuevo[o.id];
        o.id = `${k}_${Math.min(GEN_UNE[k].niveles.length, 3 + (o.n || 1))}`; delete o.n; delete o.p;
      };
      g.b.forEach(arreglar); g.regalos.forEach(arreglar);
      g.genUne = true;
    }
    // El té dulce era en realidad el café: mismo nivel, ahora con los dibujos de café
    if (!g.cafe14) {
      const arreglar = o => { if (o && o.t === 'obj' && o.c === 'te') o.c = 'cafe'; };
      g.b.forEach(arreglar); g.regalos.forEach(arreglar);
      (g.pedidos || []).forEach(p => p && p.items.forEach(it => { if (it.c === 'te') it.c = 'cafe'; }));
      const vistos = {};
      Object.keys(g.vistos).forEach(k => { const m = /^te_(\d+)$/.exec(k); vistos[m ? 'cafe_' + m[1] : k] = true; });
      g.vistos = vistos; g.cafe14 = true;
    }
    // Se quitó el propinero: si ya lo tenía, se cambia por una pila de monedas
    const sinPropinero = o => o && o.t === 'gen' && o.id === 'propinero' ? { t: 'esp', id: 'moneda_2' } : o;
    g.b = g.b.map(sinPropinero); g.regalos = g.regalos.map(sinPropinero); delete g.propinero;
    // Llegaron conchas, mariscos, flotadores y buceo: sus 3 generadores van a la caja de regalos
    if (!g.mar) { g.regalos.push({ t: 'gen', id: 'arrecife_4' }, { t: 'gen', id: 'pesca_4' }, { t: 'gen', id: 'acuatico_4' }); g.mar = true; }
    // Pasos por formato (todo lo de arriba es de antes de que existiera el número; esas partidas son formato 0)
    g.formato = g.formato || 0;
    // Formato 2: Tesoros de la marea nuevo (una serie en 4 fases, reserva, libro). Se conserva la fase en la que iba; el tablero se arma de nuevo
    if (g.formato < 2 && g.mini && !g.mini.v) g.mini = { v: 2, ev: g.mini.ev, fase: g.mini.fase };
    // Formato 3: ronda de reseñas 😊 (empieza en la primera ronda)
    if (g.formato < 3 || !g.res) g.res = g.res || nuevaRonda(0);
    // Formato 4: inventario (empieza vacío, con los espacios gratis)
    if (g.formato < 4 || !Array.isArray(g.inv)) { g.inv = Array.isArray(g.inv) ? g.inv : []; g.invEsp = Math.max(INV_GRATIS, Math.min(INV_MAX, g.invEsp || 0)); }
    // if (g.formato < 5) { … } ← aquí van los pasos nuevos, uno por formato
    g.formato = FORMATO_PARTIDA;
    return g; } } catch (e) {}
  return null;
}
// Al abrir: la partida guardada. Las actualizaciones nunca la borran: si una no la pudiera leer, se aparta
// («_rescate», nunca se pisa) y se usa la última copia buena («_respaldo»); cuando se pueda leer otra vez, vuelve sola
function cargar() {
  const R = GUARDADO + '_rescate', B = GUARDADO + '_respaldo';
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, escribir = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const crudo = leer(GUARDADO);
  if (crudo && !leerPartida(crudo) && !leer(R)) escribir(R, crudo);
  const [g, gr, gb] = [crudo, leer(R), leer(B)].map(t => t ? leerPartida(t) : null), avance = x => x ? (x.nivel || 0) * 1000 + (x.tarea || 0) : -1;
  let mejor = g;
  if (gr && avance(gr) >= avance(mejor)) mejor = gr;  // la apartada ya se puede leer y va igual o más avanzada
  if (!mejor) mejor = gb;
  if (gr) try { localStorage.removeItem(R); } catch (e) {}
  if (mejor) { escribir(B, JSON.stringify(mejor)); return mejor; }
  return nuevoEstado();
}

// ---------- Energía ----------
function actualizarEnergia() {
  const ms = SEGUNDOS_POR_ENERGIA * 1000, ahora = Date.now();
  if (S.energia >= ENERGIA_MAX) { S.recarga = ahora; return; }
  const n = Math.floor((ahora - S.recarga) / ms);
  if (n > 0) { S.energia = Math.min(ENERGIA_MAX, S.energia + n); S.recarga += n * ms; if (S.energia >= ENERGIA_MAX) S.recarga = ahora; }
}

// ---------- Pedidos ----------
const azar = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const xpNecesaria = () => CARITAS_POR_NIVEL(S.nivel);  // en config.js
// Energía aproximada que cuesta armar un pedido (cada nivel pide el doble del anterior)
const costoPedido = (items, nv = S.nivel) => items.reduce((s, i) => s + Math.pow(2, i.l - 1), 0) / RINDE_TOQUE(nv);
// Tipo del pedido nuevo (DIFICULTAD y MEZCLA en config.js). Si en la fila no hay uno fácil, este lo es
function tipoNuevo() {
  if (!(S.pedidos || []).some(p => p && p.tipo === 'facil')) return 'facil';
  const reto = S.nivel >= ESPECIAL_DESDE ? MEZCLA.reto : 0;
  let x = Math.random() * (MEZCLA.facil + MEZCLA.normal + reto);
  return (x -= MEZCLA.facil) < 0 ? 'facil' : (x -= MEZCLA.normal) < 0 ? 'normal' : 'reto';
}
function nuevoPedido() {
  const r = PEDIDOS_POR_NIVEL.filter(x => S.nivel >= x.desde).pop(), tipo = tipoNuevo();
  const [lo, hi] = DIFICULTAD.filter(x => S.nivel >= x.desde).pop()[tipo];
  // Evita que dos clientes pidan exactamente lo mismo
  const yaPedido = new Set((S.pedidos || []).filter(Boolean).flatMap(p => p.items.map(i => `${i.c}_${i.l}`)));
  // Niveles que se pueden pedir: el fácil puede bajar 2, el reto puede subir 2 (4 desde el nivel 10)
  const desde = Math.max(1, r.min - (tipo === 'facil' ? 2 : 0)), hasta = r.max + (tipo === 'reto' ? (S.nivel < 10 ? 2 : 4) : 0);
  // Se arman varios pedidos al azar y se queda el que cuesta lo justo para su tipo
  let items = null, dist = Infinity;
  for (let t = 0; t < 40 && dist > 0; t++) {
    // Cada cosa sale de una cadena distinta: así un cliente nunca pide lo mismo dos veces
    // (si hay pocas cadenas abiertas, el pedido trae menos cosas)
    const cadenas = cadenasAbiertas().sort(() => Math.random() - .5), prueba = [], usados = new Set(yaPedido);
    const cant = Math.min(r.cant[azar(0, r.cant.length - 1)], cadenas.length);
    for (let k = 0; k < cant; k++) {
      let it, intentos = 0;
      do {
        // Los niveles bajos salen más seguido que los altos; nunca más alto de lo que tiene su cadena
        const l = desde + Math.floor(Math.pow(Math.random(), 1.5) * (hasta - desde + 1));
        it = { c: cadenas[k], l: Math.min(l, maxNivel(cadenas[k])) };
      } while (usados.has(`${it.c}_${it.l}`) && ++intentos < 20);
      usados.add(`${it.c}_${it.l}`); prueba.push(it);
    }
    const e = costoPedido(prueba), d = e < lo ? lo - e : e > hi ? e - hi : 0;
    if (d < dist) { dist = d; items = prueba; }
  }
  // Tope firme: nunca más de media barra de energía (se baja la comida más cara hasta que quepa)
  while (costoPedido(items) > ENERGIA_MAX / 2) { const m = items.reduce((a, i) => i.l > a.l ? i : a); if (m.l <= 1) break; m.l--; }
  const cant = items.length, especial = tipo === 'reto' && S.nivel >= ESPECIAL_DESDE;
  // Cliente con prisa: uno a la vez, nunca el fácil. Tiene reloj, paga más y trae reseñas
  const prisa = S.nivel >= PRISA_DESDE && tipo !== 'facil' && !(S.pedidos || []).some(p => p && p.prisa) && Math.random() < PRISA_PROB
    ? Date.now() + azar(...PRISA_MIN) * 60000 : 0;
  // Pedidos de varias cosas pagan un 20 % extra; el reto, un 25 % más
  const monedas = Math.round(items.reduce((s, i) => s + i.l * i.l * 1.5, 0) * (cant > 1 ? 1.2 : 1) * (especial ? 1.25 : 1) * (prisa ? PRISA_PAGA.monedas : 1));
  const xp = items.reduce((s, i) => s + i.l, 0);
  // Lo de nivel 6 en adelante paga diamantes (más mientras más alto)
  const diamantes = items.reduce((s, i) => s + Math.max(0, i.l - 5), 0) + (especial ? 1 : 0) + (prisa ? PRISA_PAGA.diamantes : 0);
  // Reseñas 😊: solo algunos pedidos (el reto siempre, y trae 2)
  const resenas = S.nivel < RESENA_DESDE ? 0 : prisa ? PRISA_PAGA.resenas : Math.random() < RESENA_PROB[tipo] ? RESENA_CANT[tipo] : 0;
  return { items, monedas, xp, diamantes, especial, tipo, gotas: GOTAS_PEDIDO[tipo] || 1, q: quienLlega(), ...(resenas ? { resenas } : {}), ...(prisa ? { prisa } : {}) };
}
// ---------- La fila de clientes ----------
// Cuántos puestos tiene la fila en este nivel (FILA_POR_NIVEL)
const clientesEnFila = (nv = S.nivel) => FILA_POR_NIVEL.filter(x => nv >= x.desde).pop().n;
// Puesto → cliente que acaba de recibir su pedido y se está yendo (salta de alegría y baja)
const saliendo = {};
// Quién llega: alguien que no esté ya en la fila ni se esté yendo
function quienLlega() {
  const estan = new Set([...S.pedidos.filter(Boolean).map(p => p.q), ...Object.values(saliendo)]);
  const libres = CLIENTES.map((_, k) => k).filter(k => !estan.has(k));
  return libres.length ? libres[azar(0, libres.length - 1)] : azar(0, CLIENTES.length - 1);
}
// La fila tiene los puestos que tocan: los que sobran (partidas de antes tenían 8) se van y los nuevos llegan saludando
function ajustarFila(animar = false) {
  const n = clientesEnFila(), antes = S.pedidos.length;
  if (antes > n) S.pedidos = [...S.pedidos.filter(Boolean), ...S.pedidos.filter(p => !p)].slice(0, n);
  for (let k = S.pedidos.length; k < n; k++) { S.pedidos.push(nuevoPedido()); if (animar) llegada(k, 900 + (k - antes) * 400); }
}
function llenarPedidos() { ajustarFila(); S.pedidos.forEach((p, k) => { if (!p) S.pedidos[k] = nuevoPedido(); }); }
// Busca en el tablero un objeto distinto para cada cosa del pedido
function asignar(p) {
  const usados = new Set();
  return p.items.map(it => {
    const i = S.b.findIndex((o, k) => libre(o) && o.t === 'obj' && o.c === it.c && o.l === it.l && !usados.has(k));
    if (i >= 0) usados.add(i);
    return i;
  });
}
// Suma experiencia; si alcanza, sube de nivel y luego sale el premio
function sumarXP(x) {
  S.xp += x; contar('caritas', x); sumarPase(x);
  let subio = 0;
  while (S.xp >= xpNecesaria()) { S.xp -= xpNecesaria(); S.nivel++; subio++; }
  if (subio) { S.premios += subio; ajustarFila(true); setTimeout(mostrarPremio, 900); }
}
function servir(k) {
  const p = S.pedidos[k]; if (!p) return;
  const idx = asignar(p); if (idx.some(i => i < 0)) return;
  const band = $('clientes').children[k]?.querySelector('.bandeja')?.getBoundingClientRect();
  if (band) idx.forEach((i, n) => vuela(picDe(S.b[i]), celdaEl(i).getBoundingClientRect(), band, { tam: 44, grande: 1.3, chico: 1, dur: 380, retraso: n * 60 }));
  idx.forEach(i => { S.b[i] = null; if (S.sel === i) S.sel = -1; });
  if (band) { const dest = $('icoMoneda').getBoundingClientRect();
    // El contador sube a medida que llega cada moneda
    let quedan = p.monedas; enCamino.monedas += p.monedas;
    for (let n = 0; n < 6; n++) {
      const parte = n < 5 ? Math.floor(p.monedas / 6) : quedan; quedan -= parte;
      vuela(pic('icono_moneda', '🪙'), band, dest, { tam: 24, grande: 1.4, chico: .8, arco: 30, dur: 520, retraso: 380 + n * 70 })
        .then(() => { enCamino.monedas -= parte; $('monedas').textContent = S.monedas - enCamino.monedas; saltaPill($('icoMoneda')); });
    }
    xpVuela(band, 460);
    if (p.diamantes) { const dd = $('icoDiamante').getBoundingClientRect();
      for (let n = 0; n < Math.min(5, p.diamantes); n++) vuela(pic('icono_diamante', '💎'), band, dd, { tam: 24, grande: 1.4, chico: .8, arco: 30, dur: 560, retraso: 520 + n * 90 }).then(() => saltaPill($('icoDiamante'))); } }
  S.monedas += p.monedas; S.diamantes += p.diamantes || 0;
  // Propina sorpresa (PROPINA_PROB): no se sabe cuándo llega, por eso da gusto
  let propina = '';
  if (Math.random() < PROPINA_PROB) {
    const t = azar(1, 3);
    if (t === 1) { S.monedas += p.monedas; propina = `<br>¡Propina sorpresa! +${p.monedas} 🪙`; }
    else if (t === 2) { S.regalos.push({ t: 'esp', id: 'energia_2' }); propina = '<br>¡Propina sorpresa! ⚡ en tus regalos'; }
    else { S.diamantes += 1; propina = '<br>¡Propina sorpresa! +1 💎'; }
    setTimeout(SON.sorpresa, 500);
  }
  // Hora feliz: cada cosa del pedido da energía extra (vuela al contador de energía)
  const extraE = felizActiva() ? FELIZ_ENERGIA * p.items.length : 0;
  if (extraE) { S.energia += extraE;
    if (band) for (let n = 0; n < Math.min(4, p.items.length + 1); n++) vuela(pic('icono_energia', '⚡'), band, $('icoEnergia').getBoundingClientRect(), { tam: 24, grande: 1.4, chico: .8, arco: 30, dur: 560, retraso: 600 + n * 90 }).then(() => saltaPill($('icoEnergia'))); }
  // Cada pedido da sus gotas 💧 para el minijuego (1 a 3 según lo difícil, vuelan a su botón)
  const gotas = S.nivel >= MINI_DESDE ? (p.gotas || p.items.length) : 0;
  if (gotas) { miniActual(); S.gotas = (S.gotas || 0) + gotas;
    if (band) vuela(picEmo('💧'), band, $('tarjMini').getBoundingClientRect(), { tam: 24, grande: 1.4, chico: .8, arco: 30, dur: 600, retraso: 700 })
      .then(() => { const b = $('tarjMini'); b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); }); }
  // Reseñas 😊: vuelan al botón de la carita y llenan la ronda
  const res = S.nivel >= RESENA_DESDE ? p.resenas || 0 : 0;
  if (res) sumarResenas(res, band);
  S.pedidos[k] = null; saliendo[k] = p.q;
  SON.sirve(); aviso(`¡Gracias! +${p.monedas} 🪙${p.diamantes ? ` +${p.diamantes} 💎` : ''}${extraE ? ` +${extraE} ⚡` : ''}${gotas ? ` +${gotas} 💧` : ''}${res ? ` +${res} 😊` : ''}${propina}`);
  contar('servir'); contar('monedas', p.monedas);
  sumarXP(p.xp);
  guia('sirve');
  // El que se fue deja el puesto libre un ratito y llega otra persona
  setTimeout(() => { if (!S.pedidos[k] && k < S.pedidos.length) { S.pedidos[k] = nuevoPedido(); llegada(k); } delete saliendo[k]; dibujar(); }, 1800);
  dibujar();
}

// El cliente al que ya le tienes su pedido (o casi) pasa adelante en la fila: así se ve enseguida cuál está por terminar.
// Solo cambia el orden en pantalla (CSS order); cada pedido sigue en su puesto. Los que se van o esperan no se mueven.
const ordenFila = [];
function ordenarFila(antesX) {
  const kids = [...$('clientes').children];
  const nota = S.pedidos.map((p, k) => {
    if (!p) return null;
    const idx = asignar(p), hay = idx.filter(i => i >= 0).length;
    return hay === idx.length ? 0 : 2 - hay / idx.length;  // 0 listo · 1..2 según lo que falta
  });
  const orden = S.pedidos.map((_, k) => k).sort((a, b) => {
    const na = nota[a] ?? ordenFila[a] ?? a, nb = nota[b] ?? ordenFila[b] ?? b;
    return na - nb || a - b;
  });
  const nuevo = []; orden.forEach((k, pos) => nuevo[k] = pos);
  // Los que se van o esperan a alguien se quedan donde estaban
  S.pedidos.forEach((p, k) => { if (!p && ordenFila[k] != null) nuevo[k] = ordenFila[k]; });
  const cambio = kids.some((el, k) => String(nuevo[k]) !== el.style.order);
  kids.forEach((el, k) => { el.style.order = nuevo[k]; ordenFila[k] = nuevo[k]; });
  if (!cambio || !antesX || antesX.length !== kids.length) return;
  // Si alguien pasó adelante con su pedido listo, la fila vuelve al principio para verlo
  const fila = $('clientes'); if (fila.scrollLeft > 0 && nota.includes(0)) fila.scrollTo({ left: 0, behavior: 'smooth' });
  // Se deslizan a su lugar nuevo en vez de saltar
  kids.forEach((el, k) => { const dx = antesX[k] - el.getBoundingClientRect().left;
    if (Math.abs(dx) > 2) el.animate([{ transform: `translateX(${dx}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.8,.3,1)' }); });
}

// ---------- Acciones en el tablero ----------
function vecinaLibre(desde) {
  const r0 = Math.floor(desde / COLS), c0 = desde % COLS;
  let mejor = -1, dist = 1e9;
  S.b.forEach((o, i) => {
    if (o) return;
    const d = Math.hypot(Math.floor(i / COLS) - r0, i % COLS - c0);
    if (d < dist) { dist = d; mejor = i; }
  });
  return mejor;
}
// Lo que suelta un generador de nivel n, con su probabilidad (%)
const produce = id => { const g = GENERADORES[id]; return !!(g.cadena || g.produce); };
function tablaGenerador(id, n = 1) {
  const g = GENERADORES[id];
  if (!produce(id)) return [];
  const extra = [{ id: 'energia_1', p: 2 }, { id: 'caja_sorpresa', p: 2 }, { id: 'moneda_1', p: 1 }];
  const resto = 100 - extra.reduce((s, x) => s + x.p, 0);
  const base = g.produce || (GEN_SUELTA[n] || GEN_SUELTA[1]).map((p, k) => ({ c: g.cadena, obj: [k + 1, k + 1], p }));
  return [...base.map(x => ({ ...x, p: x.p * resto / 100 })).filter(x => x.p > 0), ...extra];
}
function sortear(tabla) {
  let r = Math.random() * tabla.reduce((s, x) => s + x.p, 0);
  for (const x of tabla) { if (r < x.p) return x; r -= x.p; }
  return tabla[tabla.length - 1];
}
function crear(x) {
  if (x.gen) {
    // Una pieza de un generador que todavía no llegó se cambia por una de los que ya tiene
    const [k, n] = x.gen.split('_'), ab = tiposAbiertos();
    return { t: 'gen', id: (ab.includes(k) ? k : ab[azar(0, ab.length - 1)]) + '_' + n };
  }
  if (x.id) return { t: 'esp', id: x.id };
  const cs = cadenasAbiertas();
  return { t: 'obj', c: x.c || cs[azar(0, cs.length - 1)], l: azar(x.obj[0], x.obj[1]) };
}
const esCofre = o => !!o && o.t === 'esp' && !!COFRE_TRAE[o.id];
function usarGenerador(i) {
  const gen = S.b[i], g = GENERADORES[gen.id], n = gen.n || 1;
  if (!produce(gen.id)) { S.sel = i; dibujar(); return aviso('Todavía no produce.<br>Une 2 iguales para que crezca'); }
  const t = turboActual();
  if (S.energia < t) { SON.error(); sacudir(i); return abrirSinEnergia(t); }
  const libre = vecinaLibre(i);
  if (libre < 0) { SON.error(); sacudir(i); return aviso('El tablero está lleno.<br>Une o vende algo'); }
  S.energia -= t;
  // Lo que piden los clientes de la fila sale más seguido (PEDIDO_PESA): así no se llena de cosas que nadie pide
  const pedidas = new Set(S.pedidos.filter(Boolean).flatMap(p => p.items.map(it => it.c)));
  const x = crear(sortear(tablaGenerador(gen.id, n).map(y => y.c && pedidas.has(y.c) ? { ...y, p: y.p * PEDIDO_PESA } : y)));
  // Turbo: lo que sale sube 1 nivel (x2) o 2 niveles (x4)
  if (t > 1 && x.t === 'obj') x.l = Math.min(maxNivel(x.c), x.l + (t === 4 ? 2 : 1));
  S.b[libre] = x; contar('generar');
  // Cada toque cuenta para que el generador suba de nivel
  gen.p = (gen.p || 0) + 1;
  if (g.cadena && n < GEN_NIVEL_MAX && gen.p >= GEN_TOQUES[n]) {
    gen.n = n + 1; gen.p = 0;
    SON.subeGen(); dibujar(); salirVolando(i, libre); chispas(i);
    aviso(`¡${g.nombre} subió a nivel ${gen.n}!<br>Ahora suelta cosas mejores`);
    return guia('genera');
  }
  SON.sale(); dibujar(); salirVolando(i, libre); guia('genera');
}
function usarEspecial(i) {
  const o = S.b[i], e = ESPECIALES[o.id], r0 = celdaEl(i)?.getBoundingClientRect();
  if (e.energia) { S.energia += e.energia; recursoVuela('energia', e.energia, r0); SON.une(4); }
  else if (e.diamantes) { S.diamantes += e.diamantes; recursoVuela('diamantes', e.diamantes, r0); SON.monedas(); }
  else if (e.monedas) { S.monedas += e.monedas; recursoVuela('monedas', e.monedas, r0); SON.monedas(); }
  else if (esCofre(o)) {
    if (!o.listo) { o.listo = Date.now() + e.segundos * 1000; SON.toc(); aviso('El cofre se está abriendo ⏳'); return dibujar(); }
    if (Date.now() < o.listo) {
      // Se puede abrir ya pagando diamantes: 1 por cada minuto que falta (tocar dos veces)
      const costo = Math.max(1, Math.ceil((o.listo - Date.now()) / 60000));
      if (S.diamantes < costo) { SON.error(); return aviso(`Faltan ${etqCofre(o)} para abrirlo<br>(o ${costo} 💎 para abrirlo ya)`); }
      if (!(o.pagar > Date.now())) { o.pagar = Date.now() + 3000; SON.toc(); return aviso(`Faltan ${etqCofre(o)}<br>Toca otra vez para abrirlo ya por ${costo} 💎`); }
      S.diamantes -= costo; o.listo = Date.now();
    }
    delete o.pagar;
    const t = COFRE_TRAE[o.id];
    S.b[i] = null; S.sel = -1;
    // Lo que no cabe en el tablero se guarda en la caja de regalos
    for (let k = 0; k < t.cant; k++) { const r = crear(sortear(t.tabla)), j = vecinaLibre(i); if (j >= 0) S.b[j] = r; else S.regalos.push(r); }
    // Los cofres medianos y grandes traen también diamantes
    const dia = { cofre_2: 1, cofre_3: 3 }[o.id] || 0;
    if (dia) { S.diamantes += dia; aviso(`+${dia} 💎`); }
    contar('cofres'); SON.cofre(); dibujar(); return chispas(i);
  }
  else if (o.id === 'caja_sorpresa') {
    S.b[i] = crear({ obj: [2, 4] });
    SON.sorpresa(); return dibujar(i);
  }
  else if (e.adivino) {
    const j = vecinaLibre(i);
    if (j < 0) { SON.error(); sacudir(i); return aviso('El tablero está lleno.<br>Une o vende algo'); }
    S.b[j] = crear(sortear(tablaAdivino(o.id)));
    o.usos = (o.usos ?? e.adivino.usos) - 1;
    if (o.usos <= 0) { S.b[i] = null; S.sel = -1; }
    SON.sale(); dibujar(); salirVolando(i, j);
    if (!S.b[i]) { chispas(i); contar('cofres'); aviso('El cofre adivino se gastó'); }
    return;
  }
  else if (e.suelta) {
    const j = vecinaLibre(i);
    if (j < 0) { SON.error(); sacudir(i); return aviso('El tablero está lleno.<br>Une o vende algo'); }
    S.b[j] = crear(sortear(e.suelta.tabla));
    o.usos = (o.usos ?? e.suelta.usos) - 1;
    if (o.usos <= 0) { S.b[i] = null; S.sel = -1; }
    SON.sale(); dibujar(); salirVolando(i, j);
    if (!S.b[i]) { chispas(i); contar('cofres'); }
    return;
  }
  else if (o.id === 'gema_arcoiris') return aviso('Arrástrala encima de un objeto<br>para subirlo un nivel');
  else if (e.trae) {
    S.energia += e.trae.energia; S.monedas += e.trae.monedas; S.diamantes += e.trae.diamantes;
    S.b[i] = null; S.sel = -1; contar('cofres'); SON.cofre(); dibujar(); chispas(i);
    // Sale todo del cofre y sube a la barra: primero la energía, luego las monedas y los diamantes
    recursoVuela('energia', e.trae.energia, r0);
    setTimeout(() => recursoVuela('monedas', e.trae.monedas, r0), 350);
    return setTimeout(() => recursoVuela('diamantes', e.trae.diamantes, r0), 700);
  }
  S.b[i] = null; S.sel = -1; dibujar();
}
// Cofre adivino: lo que piden los clientes a la vista, en los niveles bajos de esas cadenas (nunca más alto que el pedido)
function tablaAdivino(id) {
  const [lo, hi] = ESPECIALES[id].adivino.niveles, ya = new Set(), t = [];
  pedidosVisibles().forEach(k => {
    const c = k.slice(0, k.lastIndexOf('_')), l = +k.slice(k.lastIndexOf('_') + 1);
    for (let n = Math.min(lo, l); n <= Math.min(hi, l); n++) if (!ya.has(c + n)) { ya.add(c + n); t.push({ c, obj: [n, n], p: 1 }); }
  });
  return t.length ? t : [{ obj: [lo, hi], p: 1 }];
}
// Globo blanco encima del cofre dorado seleccionado, con lo que trae
function globoDorado() {
  const g = $('globoCofre'), o = S.b[S.sel];
  if (!o || o.bloq === 'caja' || o.t !== 'esp' || !ESPECIALES[o.id].trae) return g.classList.remove('ver');
  const t = ESPECIALES[o.id].trae, celda = document.querySelector(`#tablero .celda[data-i="${S.sel}"]`);
  if (!celda) return g.classList.remove('ver');
  g.innerHTML = [['icono_energia', '⚡', t.energia], ['icono_moneda', '🪙', t.monedas], ['icono_diamante', '💎', t.diamantes]].map(([id, em, n]) => `<div><b>${n}x</b>${pic(id, em)}</div>`).join('');
  g.classList.add('ver');
  const r = celda.getBoundingClientRect(), z = $('app').getBoundingClientRect(), w = g.offsetWidth, ancho = $('app').offsetWidth;
  const x = (r.left + r.width / 2 - z.left) / ESC, izq = Math.min(Math.max(x, w / 2 + 4), ancho - w / 2 - 4);
  g.style.left = izq + 'px'; g.style.top = (r.top - z.top) / ESC + 'px';
  g.style.setProperty('--fl', (w / 2 + x - izq) + 'px');
}
// Qué sale al unir A con B (o null si no se pueden unir)
function resultadoUnir(A, B) {
  if (A.t === 'obj' && B.t === 'obj' && A.c === B.c && A.l === B.l && A.l < maxNivel(A.c)) return { t: 'obj', c: A.c, l: A.l + 1 };
  if (A.t === 'esp' && B.t === 'esp' && A.id === B.id && ESPECIALES[A.id].une) return { t: 'esp', id: ESPECIALES[A.id].une };
  if (A.t === 'gen' && B.t === 'gen' && A.id === B.id && GENERADORES[A.id].une) return { t: 'gen', id: GENERADORES[A.id].une };
  return null;
}
function soltar(de, a) {
  if (de === a) return dibujar();
  const A = S.b[de], B = S.b[a];
  if (!B) { S.b[a] = A; S.b[de] = null; S.sel = a; return dibujar(); }
  // Gema arcoíris encima de un objeto: sube un nivel
  if (A.t === 'esp' && A.id === 'gema_arcoiris' && !(B.t === 'esp' && B.id === A.id)) {
    if (B.t === 'obj' && !B.bloq && B.l < maxNivel(B.c)) { S.b[a] = { t: 'obj', c: B.c, l: B.l + 1 }; S.b[de] = null; S.sel = a; SON.une(B.l + 1); dibujar(a); return chispas(a); }
    SON.error(); dibujar(); sacudir(a);
    return aviso(B.t === 'gen' ? 'La gema no sirve con generadores' : B.bloq ? 'Primero hay que liberarlo' : B.t === 'obj' ? 'Ya está en el nivel máximo' : 'Ponla encima de un objeto');
  }
  const R = resultadoUnir(A, B);
  if (B.bloq) {
    // Unir encima de algo envuelto lo libera y abre las cajas de al lado
    if (B.bloq === 'envuelto' && R) {
      S.b[a] = R; S.b[de] = null; S.sel = a; abrirAlrededor(S.b, a);
      SON.une(R.l || 4); dibujar(a); chispas(a); unio(a); return guia('une');
    }
    SON.error(); dibujar(); sacudir(a);
    return aviso(B.bloq === 'caja' ? 'Esta casilla todavía está tapada de arena' : 'Pon encima uno igual para sacarlo');
  }
  if (R) { S.b[a] = R; S.b[de] = null; S.sel = a; SON.une(R.l || 4); dibujar(a); chispas(a); unio(a); return guia('une'); }
  // Si no se pueden unir, se intercambian
  S.b[a] = A; S.b[de] = B; S.sel = a; dibujar();
}
function tocar(i) {
  const o = S.b[i];
  if (!o) { S.sel = -1; return dibujar(); }
  if (o.bloq) { S.sel = i; return dibujar(); }
  if (o.t === 'gen') { S.sel = i; return usarGenerador(i); }
  if (o.t === 'esp' && S.sel === i) return usarEspecial(i);
  S.sel = i; dibujar();
}
// Vender: objetos de las cadenas y piezas de generador que todavía no producen (cofres, monedas y cajas no se botan).
// Durante unos segundos sale «Deshacer» por si fue sin querer.
let ultimaVenta = null, tVenta;
// Las piezas de generador que no producen pagan según su nivel (1, 2 o 3 monedas): así no se quedan ocupando el tablero
const seVende = o => libre(o) && (o.t === 'obj' || (o.t === 'gen' && !produce(o.id)));
const precioVenta = o => o.t === 'obj' ? o.l : familia(o.id, GENERADORES).indexOf(o.id) + 1;
function vender() {
  const i = S.sel, o = S.b[i]; if (!seVende(o)) return;
  const pago = precioVenta(o);
  S.monedas += pago; S.b[i] = null; S.sel = -1; ultimaVenta = { i, o, pago };
  SON.monedas(); dibujar();
  $('deshacer').innerHTML = `<span>Vendido: +${pago} ${monedaT()}</span><button>↩️ Deshacer</button>`;
  $('deshacer').classList.add('ver'); clearTimeout(tVenta);
  tVenta = setTimeout(() => { $('deshacer').classList.remove('ver'); ultimaVenta = null; }, 5000);
}
function deshacerVenta() {
  const v = ultimaVenta; if (!v) return;
  ultimaVenta = null; clearTimeout(tVenta); $('deshacer').classList.remove('ver');
  S.monedas = Math.max(0, S.monedas - v.pago);
  const j = !S.b[v.i] ? v.i : vecinaLibre(v.i);
  if (j >= 0) { S.b[j] = v.o; S.sel = j; } else S.regalos.push(v.o);
  SON.une(v.o.l); dibujar(); if (j >= 0) chispas(j);
}

// ---------- Dibujo ----------
let tAviso, avisoHasta = 0;
function aviso(t) { const a = $('aviso'); a.innerHTML = String(t).replace(/🪙/g, monedaT); a.classList.add('ver'); clearTimeout(tAviso); avisoHasta = Date.now() + 1600; tAviso = setTimeout(() => a.classList.remove('ver'), 1600); }
// Fase de una animación infinita según el reloj, para que no salte al redibujar
const fase = (dur, desfase = 0) => ((Date.now() / 1000 + desfase) % dur).toFixed(2);
// Lo que va volando a la barra de arriba y todavía no se suma al contador (se suma a medida que llega)
const enCamino = { monedas: 0, diamantes: 0, energia: 0 };
// Monedas, diamantes y energía que se cobran en el tablero: salen tantas como valen (hasta 10), se riegan un momento
// alrededor de la casilla y suben una tras otra a su contador, que va sumando con cada una que llega
const RECURSO = { monedas: ['icono_moneda', '🪙', 'icoMoneda'], diamantes: ['icono_diamante', '💎', 'icoDiamante'], energia: ['icono_energia', '⚡', 'icoEnergia'] };
function recursoVuela(tipo, cant, r0) {
  if (!cant || !r0) return;
  const [id, emo, ico] = RECURSO[tipo], n = Math.min(cant, 10), [x0, y0] = centro(r0), [x1, y1] = centro($(ico).getBoundingClientRect());
  const tam = 28 * ESC, h = tam / 2, sale = 280, junta = 140, cada = 75, sube = 560;
  enCamino[tipo] += cant; poner(tipo, S[tipo] - enCamino[tipo]);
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
      v.remove(); enCamino[tipo] -= parte; poner(tipo, S[tipo] - enCamino[tipo]); saltaPill($(ico)); SON.tin(k);
    }, () => v.remove());
  }
}
// Clientes que acaban de llegar: suben desde el mostrador y saludan
const FRASES = ['¡Hola!', '¡Ya llegué!', '¡Qué rico huele!', '¿Me atiendes?', '¡Tengo hambre!', '¡Buenas!'];
let llegadas = {};
function llegada(k, retraso = 0) { llegadas[k] = { desde: Date.now() + retraso, frase: FRASES[azar(0, FRASES.length - 1)] }; }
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
  const a = v.animate([
    { transform: `translate(${x0 - h}px,${y0 - h}px) scale(${chico})` },
    { transform: `translate(${(x0 + x1) / 2 - h}px,${Math.min(y0, y1) - arco - h}px) scale(${grande})`, offset: .45 },
    { transform: `translate(${x1 - h}px,${y1 - h}px) scale(1)` }
  ], { duration: dur, easing: 'ease-in-out', fill: 'backwards' });
  return a.finished.then(() => v.remove(), () => v.remove());
}
const celdaEl = i => $('tablero').children[i];
// Casillas cuya cosa todavía viene volando (se ven vacías hasta que aterriza, aunque el tablero se redibuje)
const enVuelo = new Set();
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
  d.classList.add('llega');
  vuela(picDe(S.b[a]), g.getBoundingClientRect(), d.getBoundingClientRect(), { dur: 420 }).then(() => {
    const c = celdaEl(a); if (!c) return;
    c.classList.remove('llega'); c.classList.add('aterriza');
  });
}
function chispas(i, rect) {
  const r = rect || celdaEl(i).getBoundingClientRect(), [x, y] = centro(r);
  { const b = document.createElement('div');
    b.className = 'resplandor'; b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = b.style.height = Math.min(r.width, 60 * ESC) * 2.3 + 'px';
    document.body.appendChild(b); setTimeout(() => b.remove(), 600); }
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * Math.PI * 2 + Math.random() * .4, d = Math.min(r.width, 60 * ESC) * (.6 + Math.random() * .6), c = document.createElement('span');
    c.className = 'chispa'; c.textContent = '✦'; c.style.fontSize = (10 + Math.random() * 10) * ESC + 'px';
    c.style.left = x + 'px'; c.style.top = y + 'px';
    c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', Math.sin(a) * d + 'px');
    document.body.appendChild(c); setTimeout(() => c.remove(), 750);
  }
}
function sacudir(i) { const c = $('tablero').children[i]; c.classList.remove('sacude'); void c.offsetWidth; c.classList.add('sacude'); }

// Escribe un texto solo si cambió (menos redibujo cada segundo, nada titila)
const poner = (id, t) => { const el = $(id); if (el && el.textContent !== String(t)) el.textContent = t; };
function dibujarBarra() {
  actualizarEnergia();
  poner('energia', S.energia - enCamino.energia);
  if (S.energia < ENERGIA_MAX) {
    const falta = Math.max(0, SEGUNDOS_POR_ENERGIA - Math.floor((Date.now() - S.recarga) / 1000));
    poner('reloj', Math.floor(falta / 60) + ':' + String(falta % 60).padStart(2, '0'));
  } else poner('reloj', 'lleno');
  poner('monedas', S.monedas - enCamino.monedas);
  const t = tareaActual();
  const alcanza = !!t && S.monedas >= t.cuesta;
  $('tareasBtn').classList.toggle('alerta', alcanza);
  $('modoBtn').classList.toggle('alerta', alcanza);
  // Burbuja de la tarea en la cafetería: monedas que tienes / lo que cuesta
  $('cafe').classList.toggle('sinMonedas', !alcanza);
  const mt = $('cafe').querySelector('.marcaT');
  if (mt && t) { mt.classList.toggle('listo', alcanza); { const b = mt.querySelector('b'), v = String(alcanza ? t.cuesta : `${S.monedas}/${t.cuesta}`); if (b.textContent !== v) b.textContent = v; } }
  poner('diamantes', S.diamantes - enCamino.diamantes);
  poner('nivel', S.nivel);
  dibujarFilaNivel();
  $('avatar').title = `Perfil · Nivel ${S.nivel}`;
}
// Lo que piden los clientes que están a la vista (los de la fila que no se ven no cuentan)
function pedidosVisibles() {
  const fila = $('clientes'), z = fila.getBoundingClientRect(), set = new Set(), izq = z.left + Math.max(0, parseFloat(getComputedStyle(fila).paddingLeft) - fila.scrollLeft) * ESC;  // lo que tapan las tarjetas (se van al deslizar)
  [...fila.children].forEach((el, k) => {
    const r = el.getBoundingClientRect(), centro = (r.left + r.right) / 2;
    if (S.pedidos[k] && centro > izq && centro < z.right) S.pedidos[k].items.forEach(it => set.add(`${it.c}_${it.l}`));
  });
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
function dibujar(animar = -1) {
  // Pedidos: cada puesto de la fila con quien lo pide (solo se cambia el puesto que cambió: nada parpadea ni salta)
  S.pedidos = S.pedidos.map(p => p || null);
  const pedidosAbiertos = [];
  $('clientes').classList.toggle('muchos', S.pedidos.length > 3);
  const antesX = [...$('clientes').children].map(el => el.getBoundingClientRect().left);
  parchar($('clientes'), S.pedidos.map((p, k) => {
    const q = p ? p.q : saliendo[k], cl = CLIENTES[q];
    if (!cl) return `<div class="cliente vacio"><div class="cara">${pic('christian', '👤')}</div><div class="bandeja"><div class="espera">Ya viene alguien</div></div></div>`;
    const cara = `<div class="cara${cl.voltear ? ' voltear' : ''}" title="${cl.nombre}" style="--d:-${fase(3.2, q * .9)}s;--k:${cl.cara || 1}">${pic(cl.id, cl.emo)}</div>`;
    if (!p) return `<div class="cliente sale">${cara}<div class="bandeja"></div></div>`;
    const lg = llegadas[k] && Date.now() - llegadas[k].desde < 2600 ? llegadas[k] : null;
    const llega = lg ? ` llega" style="--t:${((lg.desde - Date.now()) / 1000).toFixed(2)}s` : '';
    pedidosAbiertos.push(p);
    const idx = asignar(p), listo = idx.every(i => i >= 0);
    const objs = p.items.map((it, n) => `<div class="obj ${idx[n] >= 0 ? 'ok' : ''}" data-c="${it.c}" data-l="${it.l}" title="${datos({ t: 'obj', ...it }).nombre}">${picDe({ t: 'obj', ...it })}</div>`).join('');
    return `<div class="cliente${p.especial ? ' especial' : ''}${p.prisa ? ' prisa' : ''}${llega}">${cara}${lg ? `<div class="dice">${lg.frase}</div>` : ''}${p.prisa && !listo ? `<span class="prisaB" title="Tiene prisa: si se acaba el tiempo, se va">${picEmo('⏰')}<b data-prisa="${k}"></b></span>` : ''}
      ${listo ? `<button class="servir" data-k="${k}">¡Servir!</button>` : ''}<div class="premios">${p.resenas && S.nivel >= RESENA_DESDE ? `<span class="chip xp" title="Reseñas">${pic('icono_carita', '😊')}+${p.resenas}</span>` : ''}<span class="chip monedas">${pic('icono_moneda', '🪙')}+${p.monedas}</span>${p.diamantes ? `<span class="chip diam">${pic('icono_diamante', '💎')}+${p.diamantes}</span>` : ''}</div>
      <div class="bandeja">${S.nivel >= MINI_DESDE ? `<span class="gotaB" title="Gotas para Tesoros de la marea">${picEmo('💧')}<b>${p.gotas || p.items.length}</b></span>` : ''}${objs}</div></div>`;
  }));
  ordenarFila(antesX); relojesPrisa();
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
    let cls = 'celda', etq = '';
    if (o.t === 'gen' && produce(o.id)) cls += ' gen';
    if (o.bloq) cls += ' envuelto';
    if (o.t === 'esp') cls += ' esp';
    if (o.t === 'obj' && !o.bloq && pedidos.has(`${o.c}_${o.l}`)) cls += ' ok';
    if (o.t === 'esp' && ESPECIALES[o.id].etq) etq = `<span class="etq gen">${ESPECIALES[o.id].etq}</span>`;
    if (esCofre(o)) etq = `<span class="etq gen" data-cofre="${i}">${etqCofre(o)}</span>`;
    if (o.t === 'esp' && ESPECIALES[o.id].adivino) etq = `<span class="etq gen">${o.usos ?? ESPECIALES[o.id].adivino.usos}</span>`;
    if (o.t === 'esp' && ESPECIALES[o.id].suelta) etq = `<span class="etq gen">${o.usos ?? ESPECIALES[o.id].suelta.usos}</span>`;
    if (i === S.sel) cls += ' sel';
    if (enVuelo.has(i)) cls += ' llega';
    if (i === animar) cls += ' pop';
    if (resalto && Date.now() < resalto.hasta && (o.t === 'obj' ? `${o.c}_${o.l}` : o.id) === resalto.id) cls += ' resalta';
    const extra = (i === S.sel ? '<span class="marco"></span>' : '') + (o.t === 'gen' && produce(o.id) && !o.bloq
      ? `<i class="destello" style="animation-delay:-${fase(2.6, i * .37)}s"></i><i class="destello b" style="animation-delay:-${fase(2.6, i * .37 + 1.3)}s"></i>` : '');
    return `<div class="${cls}" data-i="${i}">${picDe(o)}${o.bloq ? '<span class="film"></span>' : ''}${etq}${extra}</div>`;
  }));
  // Información
  const o = S.b[S.sel];
  if (!o) {
    ponerInfo(`<div class="txt"><div class="tit"><b>Tu cafetería</b></div><span>Toca un objeto para ver qué es.</span></div>`);
  } else if (o.bloq === 'caja') {
    ponerInfo(`<div class="txt"><div class="tit"><b>Arena</b></div><span>Se destapa cuando liberas lo que tiene al lado.</span></div>`);
  } else {
    const d = datos(o); let txt;
    if (o.bloq) txt = 'Arrastra uno igual encima para sacarlo.';
    else if (o.t === 'obj') txt = o.l < maxNivel(o.c) ? '<em>Une 2 iguales</em> para llegar al siguiente nivel.' : '¡Nivel máximo!';
    else if (esCofre(o)) txt = !o.listo ? `Toca otra vez para abrirlo (${duracion(ESPECIALES[o.id].segundos)}).` : Date.now() < o.listo ? 'Se está abriendo. Tócalo para abrirlo ya con 💎.' : '¡Listo! Tócalo otra vez para abrirlo.';
    else if (o.t === 'gen' && !produce(o.id)) txt = 'Une 2 iguales para que crezca. Desde el nivel 4 produce.';
    else if (o.t === 'gen' && GENERADORES[o.id].produce) txt = `Toca para sacar cosas (${turboActual()} ⚡${turboActual() > 1 ? ', turbo' : ''}).` + (GENERADORES[o.id].une ? ' Une 2 iguales para que dé más.' : '');
    else if (o.t === 'gen') { const n = o.n || 1; txt = `Toca para sacar ${CADENAS[GENERADORES[o.id].cadena].nombre} (1 ⚡). ` + (n < GEN_NIVEL_MAX ? `Sube de nivel en ${GEN_TOQUES[n] - (o.p || 0)} toques.` : '¡Nivel máximo!'); }
    else if (ESPECIALES[o.id].adivino) txt = `Toca para sacar algo de los pedidos, sin ⚡. Le quedan ${o.usos ?? ESPECIALES[o.id].adivino.usos}.`;
    else if (ESPECIALES[o.id].suelta) txt = `Toca para sacar sus cosas, sin ⚡. Le quedan ${o.usos ?? ESPECIALES[o.id].suelta.usos}.` + (ESPECIALES[o.id].une ? ' Une 2 para uno mejor.' : '');
    else if (o.id === 'gema_arcoiris') txt = 'Arrástrala encima de un objeto para subirlo un nivel.';
    else if (ESPECIALES[o.id].trae) txt = 'Toca otra vez para abrirlo.';
    else { const e = ESPECIALES[o.id]; txt = (e.energia ? `Toca otra vez: +${e.energia} ⚡.` : e.monedas ? `Toca otra vez: +${e.monedas} ${monedaT()}.` : e.diamantes ? `Toca otra vez: +${e.diamantes} 💎.` : 'Tócalo otra vez para abrirla.') + (e.une ? ' Une 2 para más.' : ''); }
    // Título «Nombre (Nv. N)» con el botón i al lado; abajo, qué hacer; a la derecha, vender
    const nv = o.t === 'obj' ? o.l : o.t === 'gen' && GENERADORES[o.id].cadena ? o.n || 1 : o.t === 'gen' && familia(o.id, GENERADORES).length > 1 ? familia(o.id, GENERADORES).indexOf(o.id) + 1 : 0;
    ponerInfo(`<div class="txt"><div class="tit"><b>${d.nombre}</b>${nv ? `<i class="nv">(Nv. ${nv})</i>` : ''}<button class="ver" data-i="${S.sel}" title="Ver qué da">i</button></div><span>${o.bloq ? 'Envuelto · ' : ''}${txt}</span></div>
      ${seVende(o) ? `<div class="venta"><small>Vender</small><button id="vender" title="Vender por ${precioVenta(o)} monedas">${pic('icono_moneda', '🪙')}<b>+${precioVenta(o)}</b></button></div>` : ''}`);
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

// ---------- Guía ----------
function guia(ev) {
  if (S.tuto < 0 || !GUIA[S.tuto] || GUIA[S.tuto].espera !== ev) return;
  S.tuto = S.tuto + 1 < GUIA.length ? S.tuto + 1 : -1;
  dibujarGuia(); guardar();
}
function dibujarGuia() {
  const g = S.tuto >= 0 && GUIA[S.tuto];
  $('guia').classList.toggle('ver', !!g);
  document.querySelectorAll('.celda.marca').forEach(c => c.classList.remove('marca'));
  if (!g) return;
  $('guia').innerHTML = `<div class="cara">${pic(JUGADORA.id, JUGADORA.emo)}</div><div class="globo">${g.txt}${g.espera === 'ok' ? '<button class="ok">¡Entendido!</button>' : ''}</div>`;
  if (g.marca) { const i = S.b.findIndex(o => o && o.id === g.marca); if (i >= 0) $('tablero').children[i].classList.add('marca'); }
}

// ---------- Premio al subir de nivel ----------
// Si en este nivel llega un generador nuevo, se avisa en la ventana del premio
// Ventana de nivel (diseño propio con marco de mar): estrella con el nivel, lo nuevo en recuadros, premios en casillas y Recoger
function mostrarPremio() {
  if (!S.premios || $('estilo').classList.contains('ver')) return;
  SON.nivel();
  // Si subió varios niveles de una vez, se muestran los regalos de todos (los mismos que da «Recoger»)
  const n = S.premios, niveles = Array.from({ length: n }, (_, k) => S.nivel - n + 1 + k), cuenta = new Map();
  niveles.flatMap(nv => regalosDeNivel(nv)).forEach(o => { const id = datos(o).id; cuenta.set(id, { o, n: (cuenta.get(id)?.n || 0) + 1 }); });
  const avisos = niveles.flatMap(avisosDeNivel).map(a => `<div class="nvAviso"><span class="ico">${a.ico}</span><div><small>${a.etq}</small><b>${a.tit}</b>${a.txt}</div></div>`).join('');
  const casilla = (h, q) => `<div class="nvPremio">${h}<b>${q}</b></div>`;
  $('premio').innerHTML = `<div class="escalaNv"><div class="caja ventanaNv"><div class="estrella"><span>${S.nivel}</span></div>
    <div class="nvEtq">Subiste al nivel ${S.nivel}</div>
    <h2>¡Muy buenas reseñas!</h2><div class="sub">¡Tus clientes están felices!</div>
    ${avisos}
    <div class="nvTit">Tus recompensas</div>
    <div class="regalos">${casilla(pic('icono_energia', '⚡'), '+' + ENERGIA_POR_NIVEL * n)}${casilla(pic('icono_diamante', '💎'), '+' + DIAMANTES_POR_NIVEL * n)}${[...cuenta.values()].map(x => casilla(picDe(x.o), '×' + x.n)).join('')}</div>
    <button class="recoger">Recoger</button></div></div>`;
  $('premio').classList.add('ver');
  ajustarPremio();
}
// La ventana mide siempre como el diseño (355 de ancho); si no cabe (iPhone SE, o muchos premios juntos), se achica entera
function ajustarPremio() {
  const w = $('premio').querySelector('.escalaNv'); if (!w) return;
  const caja = w.firstElementChild, P = $('premio');
  const k = Math.min(1, (P.clientWidth - 16) / caja.offsetWidth, (P.clientHeight - 16) / (caja.offsetHeight + 60));
  w.style.transform = k < 1 ? `scale(${k})` : '';
}
addEventListener('resize', ajustarPremio);
$('premio').addEventListener('click', e => {
  if (!e.target.closest('.recoger')) return;
  for (let nv = S.nivel - S.premios + 1; S.premios > 0; S.premios--, nv++) {
    S.energia += ENERGIA_POR_NIVEL; S.diamantes += DIAMANTES_POR_NIVEL;
    S.regalos.push(...regalosDeNivel(nv, true));
  }
  $('premio').classList.remove('ver'); SON.une(); dibujar();
  aviso('Tus regalos están arriba a la izquierda 🎁<br>Tócalos para sacarlos');
});
$('guia').addEventListener('click', e => { if (e.target.closest('.ok')) guia('ok'); });
// Cada toque a la caja de regalos pone uno en el tablero
$('regalos').addEventListener('click', () => {
  if (!S.regalos.length) return;
  const k = vecinaLibre(rc(Math.floor(FILAS / 2), Math.floor(COLS / 2)));
  if (k < 0) { SON.error(); return aviso('El tablero está lleno.<br>Une o vende algo'); }
  const r0 = $('regalos').getBoundingClientRect();
  S.b[k] = S.regalos.shift(); S.manoVista = true;
  SON.sale(); dibujar();
  $('regalos').animate([{ scale: '1' }, { scale: '.8' }, { scale: '1.1' }, { scale: '1' }], { duration: 320, easing: 'ease-out' });
  // Sale volando de la caja hasta su casilla y aterriza
  celdaEl(k).classList.add('llega');
  vuela(picDe(S.b[k]), r0, celdaEl(k).getBoundingClientRect(), { dur: 520, arco: 60 }).then(() => {
    const c = celdaEl(k); if (!c) return;
    c.classList.remove('llega'); c.classList.add('aterriza'); chispas(k);
  });
});

function medir() {
  const z = $('zona'), w = z.clientWidth - 12, h = z.clientHeight - 22;  // quita el relleno de #zona (16 arriba, 6 abajo)
  const cell = Math.floor(Math.min((w - 6 - (COLS - 1)) / COLS, (h - 6 - (FILAS - 1)) / FILAS));  // 3 de relleno por lado y 1 de línea
  document.documentElement.style.setProperty('--cell', Math.max(24, cell) + 'px');
}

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

// ---------- Panel de cadena ----------
const cuantos = id => S.b.filter(o => o && o.bloq !== 'caja' && (o.t === 'obj' ? `${o.c}_${o.l}` : o.id) === id).length;
const burbuja = id => { const n = cuantos(id); return n ? `<b class="cuantos" data-id="${id}" title="Ver dónde están">${n}</b>` : ''; };
let resalto = null, tResalto;
function resaltar(id) {
  $('panel').classList.remove('ver');
  resalto = { id, hasta: Date.now() + 1500 };
  SON.toc(); dibujar();
  clearTimeout(tResalto); tResalto = setTimeout(() => { resalto = null; dibujar(); }, 1500);
}
function abrirCadena(c, actual = 0) {
  const cad = CADENAS[c];
  const pasos = cad.niveles.map(([nombre, emo], k) => {
    const l = k + 1, id = `${c}_${l}`;
    if (!S.vistos[id]) return `<div class="paso oculto"><span class="pic">?</span><div class="n">Nivel ${l}</div></div>`;
    return `<div class="paso ${l === actual ? 'actual' : ''}">${pic(id, emo)}<div class="n">${nombre}</div>${burbuja(id)}</div>`;
  }).join('');
  const da = id => GENERADORES[id].cadena === c || (GENERADORES[id].produce || []).some(x => x.c === c);
  const gens = Object.entries(GENERADORES).filter(([id]) => da(id) && !Object.keys(GENERADORES).some(k => GENERADORES[k].une === id && da(k)))
    .map(([id, g]) => `<span class="gen" title="${g.nombre}">${pic(id, g.emo)}</span>`).join(' ');
  const titulo = actual ? cad.niveles[actual - 1][0] : `Cadena de ${cad.nombre}`;
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button>
    <h2>${titulo}</h2><div class="sub">${actual ? `Nivel ${actual} de ${cad.niveles.length}` : `${cad.niveles.length} niveles`}</div>
    <div class="grilla">${pasos}</div>
    <div class="origen">Producido por:<br>${gens}</div></div>`;
  $('panel').classList.add('ver');
}
// Ficha de cualquier cosa del tablero: su cadena y lo que produce o trae
const clave = x => x.id || x.gen || `${x.c}_${x.obj[0]}`;
function fichaTabla(x) {
  let ico, nombre;
  if (x.id || x.gen) { const id = x.id || x.gen, d = datos({ t: x.gen ? 'gen' : 'esp', id }); ico = pic(id, d.emo); nombre = d.nombre; }
  else if (x.c) {
    const id = `${x.c}_${x.obj[0]}`, [n, emo] = CADENAS[x.c].niveles[x.obj[0] - 1];
    ico = pic(id, emo); nombre = n;  // lo que produce se ve siempre (la cadena sí guarda sus «?»)
  }
  else { ico = '<span class="pic"><span class="emo">🍽️</span></span>'; nombre = `Comida nivel ${x.obj[0]} a ${x.obj[1]}`; }
  return `<div class="paso prod${ico.includes('>?<') ? ' oculto' : ''}">${ico}<div class="n">${nombre}</div>${x.nuevo ? '<span class="nuevo">¡Nuevo!</span>' : ''}</div>`;
}
const seccion = (t, html) => `<div class="seccion">${t}</div><div class="grilla">${html}</div>`;
// Cadena de un especial o de un generador, del primero al último
function familia(id, dic = ESPECIALES) {
  let a = id;
  for (let p; (p = Object.keys(dic).find(k => dic[k].une === a)); ) a = p;
  const f = [a];
  while (dic[f[f.length - 1]].une) f.push(dic[f[f.length - 1]].une);
  return f;
}
const grillaFamilia = (fam, actual, dic) => `<div class="grilla">${fam.map(id => S.vistos[id] || id === actual
  ? `<div class="paso ${id === actual ? 'actual' : ''}">${pic(id, dic[id].emo)}<div class="n">${dic[id].nombre}</div>${burbuja(id)}</div>`
  : '<div class="paso oculto"><span class="pic">?</span><div class="n">Por descubrir</div></div>').join('')}</div>`;
function abrirFicha(o) {
  if (!o) return;
  if (o.t === 'obj') return abrirCadena(o.c, o.l);
  let titulo, sub = '', cuerpo = '';
  if (o.t === 'gen') {
    const g = GENERADORES[o.id], n = o.n || 1, fam = familia(o.id, GENERADORES);
    titulo = g.nombre;
    if (fam.length > 1) { sub = `Nivel ${fam.indexOf(o.id) + 1} de ${fam.length}`; cuerpo = grillaFamilia(fam, o.id, GENERADORES); }
    if (!produce(o.id)) {
      const primero = fam.find(produce);
      cuerpo += `<div class="nota">Une 2 iguales para que crezca.</div>`;
      if (primero) cuerpo += seccion(`Desde el nivel ${fam.indexOf(primero) + 1} produce:`, tablaGenerador(primero).map(x => ({ ...x, nuevo: true })).map(fichaTabla).join(''));
    } else {
      const tabla = tablaGenerador(o.id, n);
      cuerpo += seccion('Produce:', tabla.map(fichaTabla).join(''));
      if (g.cadena) {
        sub = `Nivel ${n} de ${GEN_NIVEL_MAX}`;
        if (n < GEN_NIVEL_MAX) {
          const sig = tablaGenerador(o.id, n + 1), ya = new Set(tabla.map(clave));
          const nuevos = sig.filter(x => !ya.has(clave(x))).map(x => ({ ...x, nuevo: true }));
          cuerpo += seccion(`En el nivel ${n + 1} produce:`, (nuevos.length ? nuevos : sig).map(fichaTabla).join(''));
          cuerpo += `<div class="nota">Sube de nivel en ${GEN_TOQUES[n] - (o.p || 0)} toques</div>`;
        } else cuerpo += '<div class="nota">¡Nivel máximo!</div>';
      } else if (g.une) {
        const ya = new Set(tabla.map(clave));
        const nuevos = tablaGenerador(g.une).filter(x => !ya.has(clave(x))).map(x => ({ ...x, nuevo: true }));
        if (nuevos.length) cuerpo += seccion('En el siguiente nivel produce:', nuevos.map(fichaTabla).join(''));
        cuerpo += '<div class="nota">Une 2 iguales para que crezca</div>';
      } else if (fam.length > 1) cuerpo += '<div class="nota">¡Nivel máximo!</div>';
    }
  } else {
    const e = ESPECIALES[o.id], fam = familia(o.id);
    titulo = e.nombre;
    if (fam.length > 1) { sub = `Nivel ${fam.indexOf(o.id) + 1} de ${fam.length}`; cuerpo = grillaFamilia(fam, o.id, ESPECIALES); }
    if (COFRE_TRAE[o.id]) {
      const t = COFRE_TRAE[o.id];
      cuerpo += seccion(`Trae ${t.cant} regalos (tarda ${duracion(e.segundos)}):`, t.tabla.map(fichaTabla).join(''));
      if (e.une) { const t2 = COFRE_TRAE[e.une]; cuerpo += seccion(`Si unes dos, el ${ESPECIALES[e.une].nombre.toLowerCase()} trae ${t2.cant}:`, t2.tabla.map(fichaTabla).join('')); }
    } else if (o.id === 'caja_sorpresa') cuerpo += seccion('Trae:', fichaTabla({ obj: [2, 4] }));
    else if (e.adivino) {
      cuerpo += `<div class="nota">Saca cosas de lo que te piden ahora los clientes, sin gastar energía. Le quedan ${o.usos ?? e.adivino.usos} usos.${e.une ? ' Une 2 para el plateado, que saca cosas mejores.' : ''}</div>`;
      cuerpo += seccion('Produce ahora:', tablaAdivino(o.id).map(fichaTabla).join(''));
    }
    else if (e.suelta) {
      cuerpo += seccion(`Trae ${e.suelta.usos} cosas (le quedan ${o.usos ?? e.suelta.usos}), sin gastar energía:`, e.suelta.tabla.map(fichaTabla).join(''));
      if (e.une) cuerpo += seccion(`Si unes dos, el siguiente trae ${ESPECIALES[e.une].suelta.usos}:`, ESPECIALES[e.une].suelta.tabla.map(fichaTabla).join(''));
    }
    else if (o.id === 'gema_arcoiris') cuerpo += `<div class="nota">Ponla encima de un objeto y sube un nivel al instante. No sirve con generadores.</div>`;
    else if (e.trae) cuerpo += seccion('Trae:', [['icono_energia', '⚡', e.trae.energia], ['icono_moneda', '🪙', e.trae.monedas], ['icono_diamante', '💎', e.trae.diamantes]].map(([id, em, n]) => `<div class="paso prod">${pic(id, em)}<b class="pct">${n}x</b></div>`).join(''));
    else cuerpo += `<div class="nota">Toca para recoger ${e.energia ? e.energia + ' ⚡' : e.monedas ? e.monedas + ' ' + monedaT() : e.diamantes + ' 💎'}</div>`;
  }
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button>
    <h2>${titulo}</h2><div class="sub">${sub}</div>${cuerpo}</div>`;
  $('panel').classList.add('ver');
}
// ---------- Tareas para arreglar la cafetería ----------
function abrirTareas() {
  const t = tareaActual();
  let cuerpo;
  if (!t) cuerpo = '<div class="nota">¡Arreglaste toda la cafetería! 🎉<br>Pronto habrá más tareas.</div>';
  else {
    const cl = CLIENTES.find(c => c.id === t.quien), alcanza = S.monedas >= t.cuesta;
    cuerpo = `<div class="pide"><div class="retrato">${pic(cl.id, cl.emo)}</div><div class="globo">${t.dice}</div></div>
      <div class="seccion">${t.que} · Premios:</div>
      <div class="grilla"><div class="paso prod">${xpIco()}<b class="pct">+${t.xp}</b></div><div class="paso prod">${pic('icono_diamante', '💎')}<b class="pct">+${t.diamantes || 2}</b></div>${t.premios.map(id => `<div class="paso prod">${pic(id, ESPECIALES[id].emo)}<div class="n">${ESPECIALES[id].nombre}</div></div>`).join('')}</div>
      <button class="hacer${alcanza ? '' : ' falta'}">Hacer ${pic('icono_moneda', '🪙')} ${t.cuesta}</button>
      ${alcanza ? '' : `<div class="nota">Te faltan ${t.cuesta - S.monedas} ${monedaT()}. Gánalas sirviendo pedidos.</div>`}`;
  }
  const barra = Array.from({ length: TAREAS_POR_DIA }, (_, k) => `<i class="${k < S.diaProg ? 'lleno' : ''}"></i>`).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button>
    <h2>Tareas</h2><div class="sub">${S.tarea < TAREAS.length ? `Arregla tu cafetería · ${S.tarea} de ${TAREAS.length}` : `¡Cafetería completa! Renovaciones: ${S.tarea - TAREAS.length}`}</div>${cuerpo}
    <div class="dia"><div class="cal">Día<b>${S.dia}</b></div><div class="barraDia">${barra}</div><div class="premioDia">${pic('cofre_dorado', '🧰')}</div></div></div>`;
  $('panel').classList.add('ver');
}
function hacerTarea() {
  const t = tareaActual();
  if (S.monedas < t.cuesta) { SON.error(); return aviso(`Te faltan ${t.cuesta - S.monedas} 🪙<br>Gánalas sirviendo pedidos`); }
  S.monedas -= t.cuesta; S.tarea++; S.diamantes += t.diamantes || 2;
  t.premios.forEach(id => S.regalos.push({ t: 'esp', id }));
  let extra = '';
  if (++S.diaProg >= TAREAS_POR_DIA) { S.diaProg = 0; S.dia++; S.regalos.push({ t: 'esp', id: 'cofre_dorado' }); extra = '<br>¡Completaste el día! +1 cofre dorado'; }
  $('panel').classList.remove('ver');
  // Primero se elige el color; el premio de nivel (si sube) espera a que se confirme
  elegirEstilo(t, extra);
  SON.nivel(); dibujarDeco(); sumarXP(t.xp); dibujar();
  aparecerDeco(t.deco);
}
// Dónde está cada adorno en la escena
const DECO_SEL = { mostrador: '#mostrador', luces: '#deco .luces', banderitas: '#deco .banderitas', globos: '#deco .globo', plantas: '#deco .planta', letrero: '#deco .letrero', pizarra: '#deco .pizarra',
  gato: '#deco .gato', radio: '#deco .radio', conchas: '#deco .conchas', sombrilla: '#deco .sombrilla', campana: '#deco .campana', pinata: '#deco .pinata', salvavidas: '#deco .salvavidas', flores: '#deco .flores', guitarra: '#deco .guitarra', palmera: '#deco .palmera', gaviotas: '#deco .gaviota' };
const TONOS = [0, 110, 220];  // los 3 colores para elegir (giro de tono)
// El adorno nuevo aparece creciendo con destellos (el mostrador, que ya estaba, solo brilla)
// El toldo no es un elemento: es la franja de arriba de la escena
// En la cafetería grande cada adorno lleva data-d con su nombre
const enCafe = () => $('app').classList.contains('cafe');
const elsDeco = x => enCafe() ? [...document.querySelectorAll(`#cafeVista [data-d="${x}"]`)] : [...document.querySelectorAll(DECO_SEL[x])];
const rectsDeco = x => enCafe() ? elsDeco(x).map(el => el.getBoundingClientRect()) : x === 'toldo' ? [(r => ({ left: r.left, top: r.top, width: r.width, height: 26 }))($('escena').getBoundingClientRect())]
  : [...document.querySelectorAll(DECO_SEL[x])].map(el => el.getBoundingClientRect());
function polvo(r) {
  const x = r.left + r.width / 2, y = r.bottom - 4;
  for (let k = 0; k < 8; k++) {
    const p = document.createElement('i'), a = Math.PI * (k / 7), d = (18 + Math.random() * 16) * ESC;
    p.className = 'polvo'; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.width = p.style.height = (8 + Math.random() * 8) * ESC + 'px';
    p.style.setProperty('--dx', Math.cos(a) * d * 1.6 * (k % 2 ? 1 : -1) + 'px'); p.style.setProperty('--dy', -Math.sin(a) * d * .5 + 'px');
    document.body.appendChild(p); setTimeout(() => p.remove(), 750);
  }
}
function aparecerDeco(x) {
  if (x === 'toldo' && !enCafe()) return rectsDeco(x).forEach(r => chispas(-1, r));
  if (enCafe() && !['mostrador', 'toldo', 'luces', 'banderitas', 'pizarra', 'salvavidas'].includes(x)) return elsDeco(x).forEach((el, n) => {
    el.animate([{ transform: 'translateY(-140px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .55 }, { transform: 'translateY(-18px)', offset: .75 }, { transform: 'translateY(0)' }],
      { duration: 750, delay: n * 150, easing: 'ease-in', fill: 'backwards' });
    setTimeout(() => { const r = el.getBoundingClientRect(); polvo(r); chispas(-1, r); }, n * 150 + 420);
  });
  elsDeco(x).forEach((el, n) => {
    if (x === 'mostrador' || x === 'toldo') el.animate([{ opacity: 1 }, { opacity: .35, offset: .3 }, { opacity: 1 }], { duration: 600 });
    else el.animate([{ scale: '0', opacity: 0 }, { scale: '1.25', opacity: 1, offset: .6 }, { scale: '1' }], { duration: 550, delay: n * 120, easing: 'ease-out', fill: 'backwards' });
    setTimeout(() => chispas(-1, el.getBoundingClientRect()), n * 120 + 250);
  });
}
let estiloPendiente = null;
function elegirEstilo(t, extra) {
  const actual = S.estilos[t.deco] || 0;
  $('estilo').innerHTML = `<b>Elige el color</b><small>${t.que}</small>
    <div class="ops">${TONOS.map((h, n) => `<button class="op${n === actual ? ' sel' : ''}" data-n="${n}" style="--h:${h}deg"><i></i></button>`).join('')}</div>
    <button class="listo">✓</button>`;
  $('estilo').classList.add('ver');
  estiloPendiente = { t, extra };
}
$('estilo').addEventListener('click', e => {
  if (!estiloPendiente) return;
  const { t, extra } = estiloPendiente;
  const op = e.target.closest('.op');
  if (op) {
    // Se ve el cambio en la escena al momento
    S.estilos[t.deco] = +op.dataset.n; guardar(); dibujarDeco(); SON.toc();
    document.querySelectorAll('#estilo .op').forEach(b => b.classList.toggle('sel', b === op));
    rectsDeco(t.deco).forEach(r => chispas(-1, r));
    return;
  }
  if (!e.target.closest('.listo')) return;
  estiloPendiente = null; $('estilo').classList.remove('ver');
  const r = rectsDeco(t.deco)[0];
  if (r) { chispas(-1, r); xpVuela(r); }
  SON.une();
  aviso(`¡${t.que}: listo! ✨${extra}<br>Tus premios están en la caja 🎁`);
  setTimeout(mostrarPremio, 900);
});
// Adornos que ya se ganaron con las tareas
function dibujarDeco() {
  const d = TAREAS.slice(0, S.tarea).map(t => t.deco), hay = x => d.includes(x), e = (x, cls, emo, mas) => hay(x) ? `<span class="${cls}"${h(x, mas)}>${emo}</span>` : '';
  // Cada adorno con el color que se eligió
  const h = (x, mas = 0) => ` style="--h:${TONOS[S.estilos[x] || 0] + mas}deg"`;
  $('escena').className = d.map(x => 'deco-' + x).join(' ');
  $('mostrador').style.setProperty('--h', TONOS[S.estilos.mostrador || 0] + 'deg');
  // El toldo nuevo es coral; los otros colores giran el tono igual que los demás adornos
  if (hay('toldo')) $('escena').style.setProperty('--toldo', `hsl(${7 + TONOS[S.estilos.toldo || 0]} 100% 67%)`);
  $('deco').innerHTML =
    (hay('luces') ? `<span class="luces"${h('luces')}></span>` : '') +
    (hay('banderitas') ? `<span class="banderitas"${h('banderitas')}></span>` : '') +
    (hay('globos') ? `<span class="globo g1"${h('globos')}>🎈</span><span class="globo g2"${h('globos', 160)}>🎈</span>` : '') +
    (hay('plantas') ? `<span class="planta izq"${h('plantas')}>🪴</span><span class="planta der"${h('plantas')}>🪴</span>` : '') +
    (hay('letrero') ? `<span class="letrero"${h('letrero')}>☕ La Cafetería ☕</span>` : '') +
    (hay('pizarra') ? `<span class="pizarra"${h('pizarra')}>Menú</span>` : '') +
    e('gato', 'gato', '🐈') + e('radio', 'radio', '📻') + e('conchas', 'conchas', '🐚') + e('sombrilla', 'sombrilla', '⛱️') + e('campana', 'campana', '🛎️') +
    e('pinata', 'pinata', '🪅') + e('salvavidas', 'salvavidas', '🛟') + e('flores', 'flores', '🌺') + e('guitarra', 'guitarra', '🎸') + e('palmera', 'palmera', '🌴') +
    e('gaviotas', 'gaviota v1', '🕊️') + e('gaviotas', 'gaviota v2', '🕊️');
  dibujarCafe();
}
// ---------- La cafetería grande (taladro): salón visto en perspectiva isométrica ----------
// Piso de U×V baldosas. u corre por la pared de la derecha, v por la de la izquierda, h es la altura.
// La esquina del fondo (u=0, v=0) queda en (x0, y0) del mundo de 760×900.
const ISO = { k: 30, x0: 365, y0: 390, U: 12, V: 11, H: 170 };
const iso = (u, v, h = 0) => [ISO.x0 + (u - v) * ISO.k, ISO.y0 + (u + v) * ISO.k / 2 - h];
const pts = (...ps) => ps.map(p => iso(...p).map(n => n.toFixed(1)).join(',')).join(' ');
const prof = (u, v) => Math.round((u + v) * 10);  // lo que pisa más adelante queda encima
// Dónde va cada adorno [u, v, altura] (ahí sale la burbuja de la tarea). piso: marca el lugar en el suelo
const SITIOS = { mostrador: [6, 4.4, 88], toldo: [8, 0, 190], luces: [0, 4, 172], letrero: [0, 0, 232], banderitas: [6, 0, 155], globos: [2.6, 4.6, 128],
  plantas: [0.9, 0.9, 62, 1], pizarra: [0, 2.6, 148], gato: [5.2, 6.4, 46, 1], radio: [3.8, 0.3, 158], conchas: [5.3, 3.9, 104], sombrilla: [1.6, 12.6, 92, 1],
  campana: [7.8, 3.8, 104], pinata: [8.5, 7, 250], salvavidas: [11, 0, 140], flores: [12.8, 10.6, 50, 1], guitarra: [0.5, 9.6, 60, 1], palmera: [13.4, 1.6, 150, 1], gaviotas: [9, 0, 205] };
// Muñecos de cuerpo entero: dónde pisan (u, v), dónde tienen los ojos en el dibujo y cómo están (de pie, en silla o en el piso).
// REGLA DE TAMAÑO: todos los que están igual tienen los OJOS A LA MISMA ALTURA del piso, aunque cada dibujo venga
// de otro tamaño o con otras proporciones. Así los de pie se ven todos del mismo alto, y los sentados también.
//   ojos: de arriba del dibujo a las pupilas, dividido entre el alto del dibujo (ej.: 122 px en uno de 520 → 122 / 520).
//         El dibujo va recortado: arriba el pelo o el sombrero, abajo la suela. Para uno nuevo, mídelo igual.
//   pose: 'silla' (sentado en silla) o 'piso' (sentado en el piso); sin pose = de pie. nino: niño de pie (más bajito).
const OJOS_ALTO = { pie: 124, silla: 89, piso: 45 }, OJOS_NINO = .7;  // px del mundo, del piso a los ojos
const PERSONAS = [
  { id: 'jugadora', u: 6.4, v: 2.4, ojos: 112 / 868 },   // Majo detrás del mostrador
  { id: 'cliente_2', u: 1.8, v: 9.7, ojos: 128 / 520, pose: 'silla' },  // Don Pedro con su cafecito
  { id: 'mariela', u: 2.2, v: 7.4, ojos: 122 / 520 },
  { id: 'nina', u: 4.6, v: 8.4, ojos: 142 / 350, pose: 'piso' },       // Sofi con sus bloques
  { id: 'christian', u: 7.65, v: 9.85, ojos: 140 / 520, pose: 'silla' },
  { id: 'cliente_1', u: 7.75, v: 7.25, ojos: 115 / 520 },  // Tía Rosa saludando
  { id: 'dona_ines', u: 10, v: 7, ojos: 150 / 520, pose: 'silla' },
  { id: 'nico', u: 10.5, v: 5, ojos: 115 / 520 },
  { id: 'capitan', u: 11.6, v: 3.4, ojos: 98 / 520 },
  { id: 'yaneth', u: 5.2, v: 12.2, ojos: 77 / 520 },     // con su cafecito
  { id: 'fiorella', u: 12.4, v: 8.6, ojos: 110 / 866 },
  { id: 'laura', u: 9.9, v: 9.4, ojos: 117 / 751, pose: 'silla' },      // sentada en su silla, cerca de una mesita
  { id: 'gabriella', u: 12.2, v: 5.6, ojos: 78 / 520 },    // saludando
  { id: 'sasha', u: 3.4, v: 5.4, ojos: 64 / 520 } ];       // saludando, con su medallón
// Alto en pantalla (px del mundo) que pone sus ojos a la altura que le toca
const altoPersona = p => OJOS_ALTO[p.pose || 'pie'] * (p.nino ? OJOS_NINO : 1) / (1 - p.ojos);
const MESITAS = [[3.2, 9.9], [9, 7.9], [6.6, 10.6]];
// El salón es un dibujo (mundo_local.jpg: 1024×1536 = el mundo de 760×900 con 120 px de césped arriba).
// Encima: la sombra del mostrador y brillitos de olas que se mueven en las ventanas
function salaSVG() {
  const olas = (a, b, izq) => { const P = (x, h) => izq ? [0, x, h] : [x, 0, h];
    return `<polyline class="ola" points="${pts(P(a + .25, 96), P(b - .25, 96))}" stroke="#ffffffcc" stroke-width="2.5" stroke-dasharray="7 16" fill="none"/>
      <polyline class="ola b" points="${pts(P(a + .25, 103), P(b - .25, 103))}" stroke="#ffffff99" stroke-width="2" stroke-dasharray="5 19" fill="none"/>`; };
  return `<div class="pieza cesped"></div><img class="pieza fondoLocal" src="imagenes/mundo_local.jpg" alt="">
    <svg class="capa" viewBox="0 0 760 900"><defs><filter id="difuso" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <polygon points="${pts([2.9, 2.9], [9.8, 2.9], [9.8, 5.2], [2.9, 5.2])}" fill="#3a1f0c" opacity=".22" filter="url(#difuso)"/>
    ${olas(5, 8.5, true)}${olas(6, 10, false)}</svg>`;
}
// Una pieza dibujada en su caja exacta del mundo [x, y, ancho, alto] (salió de las plantillas)
const pieza = (cls, [x, y, an, al], z, mas = '', html = '', css = '') => `<${html ? 'span' : 'img'} class="pieza ${cls}" style="left:${x}px;top:${y}px;width:${an}px;height:${al}px;z-index:${z};${css}"${mas}${html ? `>${html}</span>` : ' alt="">'}`;
// Vapor que sale de una taza (x, y del mundo)
const vapor = (x, y, z) => `<span class="vapor" style="left:${x}px;top:${y}px;z-index:${z}"><i></i><i></i><i></i></span>`;
function dibujarCafe() {
  const d = TAREAS.slice(0, S.tarea).map(t => t.deco), hay = x => d.includes(x), tono = x => TONOS[S.estilos[x] || 0];
  // Una cosa puesta en el mundo: se para en (u, v, h); z según dónde pisa
  // Sombra suave en el piso (va debajo de todo lo que está parado)
  const sombra = (u, v, ancho) => { const [px, py] = iso(u, v); return `<span class="sombraP" style="left:${px}px;top:${py}px;width:${ancho}px;height:${ancho * .4}px"></span>`; };
  const w = (x, cls, html, [u, v, h = 0], { z, tam, mas = 0, css = '', sombra: sw } = {}) => {
    if (x && !hay(x)) return '';
    const [px, py] = iso(u, v, h);
    return (sw ? sombra(u, v, sw) : '') + `<span class="w ${cls}"${x ? ` data-d="${x}"` : ''} style="left:${px}px;top:${py}px;z-index:${z ?? prof(u, v)};${tam ? `font-size:${tam}px;` : ''}${x ? `--h:${tono(x) + mas}deg;` : ''}${css}">${html}</span>`;
  };
  const tc = hay('toldo') ? `hsl(${7 + tono('toldo')} 100% 67%)` : '#cfc3b4';  // antes de la tarea: desteñido
  const [ux, vx] = [8, 0], [tx, ty] = iso(ux, vx, 168);
  // La burbuja de la tarea va encima de quien la pide (si no está en el salón, en el sitio del adorno)
  const t = tareaActual(), [mu, mv, mh, enPiso] = SITIOS[t.deco], [sx, sy] = iso(mu, mv), pq = PERSONAS.find(p => p.id === t.quien);
  const [bx, by] = pq ? iso(pq.u, pq.v, altoPersona(pq) + 4) : iso(mu, mv, mh);
  // En el salón: Majo siempre, quien pide la tarea y dos más (cambian con cada tarea)
  const otros = PERSONAS.filter(p => p.id !== 'jugadora' && p.id !== t.quien), k0 = S.tarea * 2 % otros.length;
  const enSalon = PERSONAS.filter(p => p.id === 'jugadora' || p.id === t.quien || p === otros[k0] || p === otros[(k0 + 3) % otros.length]);
  $('mundo').innerHTML = salaSVG() +
    pieza('', [319, 404, 230, 191], prof(9, 4.4), ` data-d="mostrador" src="imagenes/mundo_mostrador_${hay('mostrador') ? 'nuevo_' + (S.estilos.mostrador || 0) : 'viejo'}.png"`) +
    MESITAS.map(([u, v]) => { const [x, y] = iso(u, v); return pieza('', [x - 29, y - 54, 58, 63], prof(u, v), ' src="imagenes/mundo_mesita.png"'); }).join('') +
    `<span class="w pared pd toldoW" data-d="toldo" style="left:${tx}px;top:${ty}px;width:${4.6 * ISO.k}px;z-index:3;--tc:${tc}"></span>` +
    (hay('luces') ? pieza('lucesI', [25, 211, 710, 214], 2, ` data-d="luces" src="imagenes/mundo_luces.png"`, '', `--h:${tono('luces')}deg`) : '') +
    (hay('banderitas') ? pieza('banderitasI', [25, 227, 710, 218], 2, ` data-d="banderitas" src="imagenes/mundo_banderitas.png"`, '', `--h:${tono('banderitas')}deg`) : '') +
    (hay('letrero') ? pieza('letreroI', [249.3, 168, 231.4, 54], 5, ' data-d="letrero"', '<b>☕ La Cafetería ☕</b>', `--h:${tono('letrero')}deg`) : '') +
    (hay('pizarra') ? pieza('pizarraI', [234.6, 252.9, 104.8, 132.2], 3, ' data-d="pizarra"', '<span><b>Menú</b>Café · Pan<br>Té frío</span>', `--h:${tono('pizarra')}deg`) : '') +
    w('salvavidas', 'pared pd', '🛟', [11, 0, 108], { z: 3, tam: 42 }) +
    w('', '', '☕🫖', [2.4, 0.2, 120], { z: 4, tam: 22 }) + (hay('radio') ? w('radio', '', '📻', [3.9, 0.2, 120], { z: 4, tam: 34 }) : w('', '', '🥐🍩', [3.9, 0.2, 120], { z: 4, tam: 22 })) +
    w('plantas', '', '🪴', [0.9, 0.9], { tam: 52, sombra: 44 }) + w('plantas', '', '🪴', [11.1, 0.9], { tam: 52, sombra: 44 }) +
    w('guitarra', 'guitarraW', '🎸', [0.5, 9.6], { tam: 46, sombra: 30 }) + w('gato', 'gatoW', '🐈', [5.2, 6.4], { tam: 40, sombra: 40 }) +
    MESITAS.map(([u, v]) => sombra(u, v, 50) + vapor(...iso(u + .12, v - .12, 52), prof(u, v) + 1)).join('') + vapor(...iso(4.1, 3.5, 128), prof(9, 4.4) + 4) +
    `<img class="maquina" src="imagenes/espresso_9.png" alt="" style="left:${iso(4.1, 3.5, 72)[0]}px;top:${iso(4.1, 3.5, 72)[1]}px;z-index:${prof(9, 4.4) + 1}">` +
    w('conchas', '', '🐚', [5.3, 3.9, 72], { z: prof(9, 4.4) + 2, tam: 26 }) + w('campana', '', '🛎️', [7.8, 3.8, 72], { z: prof(9, 4.4) + 2, tam: 26 }) +
    w('globos', 'globoW', '🎈', [2.6, 4.6, 76], { z: prof(9, 4.4) + 3, tam: 46 }) + w('globos', 'globoW', '🎈', [9.4, 3.6, 76], { z: prof(9, 4.4) + 3, tam: 46, mas: 160 }) +
    w('pinata', 'pinataW', '🪅', [8.5, 7, 200], { tam: 46 }) +
    w('gaviotas', 'gaviotaW', '🕊️', [0, 7.5, ISO.H + 4], { z: 6, tam: 32 }) + w('gaviotas', 'gaviotaW', '🕊️', [9, 0, ISO.H + 4], { z: 6, tam: 28 }) +
    // Afuera, en la grama: árboles y matas (siempre están)
    [[4, 15.5, 110], [17.2, 9.4, 96], [16.4, 4.5, 104], [9.5, 15.5, 44, '🌼'], [15.5, 8.5, 40, '🌿'], [0.5, 15, 40, '🌿']].map(([u, v, tam, e = '🌳']) => w('', '', e, [u, v], { tam, sombra: tam * .7 })).join('') +
    w('sombrilla', '', '⛱️', [1.6, 12.6], { tam: 84, sombra: 70 }) + w('flores', '', '🌺', [12.8, 10.6], { tam: 42, sombra: 34 }) + w('palmera', '', '🌴', [13.4, 1.6], { tam: 140, sombra: 90 }) +
    // Vida afuera: mariposas cerca de las matas y una gaviota que cruza de vez en cuando (con su sombra)
    [[5.5, 15.2, 0], [15.8, 7.2, 2.3]].map(([u, v, r]) => { const [px, py] = iso(u, v, 70); return `<span class="mariposa" style="left:${px}px;top:${py}px;animation-delay:-${r}s">🦋</span>`; }).join('') +
    `<span class="vuelo"><i>🕊️</i></span><span class="vuelo sombraV"><i></i></span>` +
    enSalon.map((p, k) => { const [px, py] = iso(p.u, p.v); return sombra(p.u, p.v, p.pose === 'piso' || p.nino ? 56 : p.pose === 'silla' ? 84 : 68) + `<img class="persona" src="imagenes/cuerpo_${p.id}.png" alt="" onerror="this.remove()" style="left:${px}px;top:${py}px;z-index:${prof(p.u, p.v)};height:${altoPersona(p).toFixed(1)}px;--d:-${(k * .7) % 3.6}s">`; }).join('') +
    (enPiso ? `<div class="sitio" style="left:${sx}px;top:${sy}px"></div>` : '') +
    `<button class="marcaT" title="${t.que}" style="left:${bx}px;top:${by}px">${pic('icono_moneda', '🪙')}<b></b></button>`;
  dibujarBarra();
}
// Cámara: el salón se mueve arrastrando el dedo (sin salirse del mundo).
// Con dos dedos (o la rueda del ratón) se acerca o se aleja: z es cuánto, sobre la vista normal
const cam = { x: 0, y: 0, s: 1, z: 1 }, Z_MAX = 2.5;
function camara(centrar) {
  const W = $('cafe').offsetWidth, H = $('cafe').offsetHeight; if (!W) return;
  const base = Math.min(W / 600, H / 640), zMin = Math.min(W / 760, H / 900) / base;  // lo más lejos: cabe el mundo entero
  if (centrar) cam.z = 1;
  cam.z = Math.min(Z_MAX, Math.max(zMin, cam.z)); cam.s = base * cam.z;
  if (centrar) { cam.x = W / 2 - 385 * cam.s; cam.y = H / 2 - 500 * cam.s; }
  // Si el mundo es más ancho/alto que la pantalla, no se sale de sus bordes; si cabe, queda centrado
  const lim = (v, pant, tam) => tam * cam.s > pant ? Math.min(0, Math.max(pant - tam * cam.s, v)) : (pant - tam * cam.s) / 2;
  cam.x = lim(cam.x, W, 760); cam.y = lim(cam.y, H, 900);
  $('mundo').style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
}
// Punto de la pantalla (clientX/Y) en px de la vista; acercar a z dejando quieto ese punto del mundo
const enVista = (x, y) => { const r = $('cafeVista').getBoundingClientRect(); return [(x - r.left) / ESC, (y - r.top) / ESC]; };
function zoomA(z, fx, fy, w = [(fx - cam.x) / cam.s, (fy - cam.y) / cam.s]) {
  cam.z = z; camara();
  cam.x = fx - w[0] * cam.s; cam.y = fy - w[1] * cam.s; camara();
}
let paseo = null, paseoMovio = false, pinza = null;
const dedos = new Map();
const medio = () => { const [a, b] = [...dedos.values()]; return [...enVista((a.x + b.x) / 2, (a.y + b.y) / 2), Math.hypot(a.x - b.x, a.y - b.y)]; };
$('cafeVista').addEventListener('pointerdown', e => {
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (dedos.size === 1) { paseo = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; paseoMovio = false; }
  else if (dedos.size === 2) { const [mx, my, d] = medio(); pinza = { d, z: cam.z, w: [(mx - cam.x) / cam.s, (my - cam.y) / cam.s] }; paseo = null; paseoMovio = true; }
});
addEventListener('pointermove', e => {
  if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinza && dedos.size >= 2) { const [mx, my, d] = medio(); return zoomA(pinza.z * d / pinza.d, mx, my, pinza.w); }
  if (!paseo) return;
  const dx = (e.clientX - paseo.x) / ESC, dy = (e.clientY - paseo.y) / ESC;
  if (!paseoMovio && Math.hypot(dx, dy) < 8) return;
  paseoMovio = true; cam.x = paseo.cx + dx; cam.y = paseo.cy + dy; camara();
});
// Al soltar: si queda un dedo, sigue arrastrando desde donde está (sin saltos)
const suelta = e => {
  dedos.delete(e.pointerId);
  if (dedos.size < 2) pinza = null;
  const [q] = dedos.values();
  paseo = q ? { x: q.x, y: q.y, cx: cam.x, cy: cam.y } : null;
};
addEventListener('pointerup', suelta);
addEventListener('pointercancel', suelta);
$('cafeVista').addEventListener('wheel', e => { e.preventDefault(); zoomA(cam.z * Math.exp(-e.deltaY * .002), ...enVista(e.clientX, e.clientY)); }, { passive: false });
$('cafeVista').addEventListener('gesturestart', e => e.preventDefault());  // Safari: que no agrande la página entera
addEventListener('resize', () => { if (enCafe()) camara(); });
// Telón propio: toldo de rayas, cosas de la cafetería colgando y burbujas que suben
$('telon').innerHTML = '<div class="tToldo"></div>' +
  ['☕', '🥐', '🍊', '🐚', '🧁', '⭐', '🍹'].map((x, k) => `<div class="cuelga" style="left:${7 + k * 14}%;height:${[22, 40, 14, 32, 20, 46, 26][k]}cqw;--v:${1.8 + k % 3 * .4}s;--r:-${k * .37}s"><b>${x}</b></div>`).join('') +
  Array.from({ length: 14 }, (_, k) => `<i class="burbuja" style="left:${(k * 37) % 100}%;--s:${1.4 + k % 4 * .8}cqw;--v:${3 + k % 5 * .7}s;--r:-${k * .53}s"></i>`).join('') +
  '<div class="tMar"><span class="palma">🌴</span><span class="vela">⛵</span></div>';
let cambiando = false, yaLlegaron = false;
const espera = ms => new Promise(r => setTimeout(r, ms));
// Taladro: tablero → cafetería. Batidor: cafetería → tablero. El telón baja, se cambia la vista detrás y sube
function cambiarModo() {
  if (cambiando) return;
  cambiando = true;
  const tel = $('telon'), aCafe = !enCafe(), lento = matchMedia('(prefers-reduced-motion:reduce)').matches;
  tel.style.display = 'block'; SON.telonBaja();
  tel.animate([{ transform: 'translateY(-102%)' }, { transform: 'translateY(3%)', offset: .78 }, { transform: 'translateY(-1%)', offset: .9 }, { transform: 'translateY(0)' }],
    { duration: lento ? 1 : 400, easing: 'cubic-bezier(.45,0,.7,1)', fill: 'forwards' }).finished
    .then(() => {
      $('panel').classList.remove('ver');
      $('app').classList.toggle('cafe', aCafe);
      if (aCafe) { dibujarCafe(); camara(true); }
      // La primera vez que se ve el tablero, los clientes llegan saludando
      else if (!yaLlegaron) { yaLlegaron = true; S.pedidos.forEach((_, k) => llegada(k, 450 + k * 300)); dibujar(); }
      return espera(lento ? 0 : 160);
    })
    .then(() => {
      SON.telonSube();
      // La vista nueva se acomoda un poquito (como si la cámara se acercara)
      if (!lento) (aCafe ? $('cafeVista') : $('zona')).animate([{ scale: '1.05', opacity: .7 }, { scale: '1', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.3,1)' });
      return tel.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-102%)' }], { duration: lento ? 1 : 420, easing: 'cubic-bezier(.6,0,.8,.45)', fill: 'forwards' }).finished;
    })
    .then(() => { tel.style.display = 'none'; cambiando = false; });
}
$('modoBtn').addEventListener('click', cambiarModo);
$('batidorBtn').addEventListener('click', cambiarModo);
$('cafeVista').addEventListener('click', e => { if (!paseoMovio && e.target.closest('.marcaT')) { SON.toc(); abrirTareas(); } });
$('tareasBtn').addEventListener('click', abrirTareas);
$('deshacer').addEventListener('click', e => { if (e.target.closest('button')) deshacerVenta(); });
$('panel').addEventListener('click', e => { if (e.target.closest('.hacer')) hacerTarea(); });
$('panel').addEventListener('click', e => {
  if ((e.target === $('panel') && Date.now() > noCerrarHasta) || e.target.closest('.cerrar')) $('panel').classList.remove('ver');
  const b = e.target.closest('.cuantos'); if (b) resaltar(b.dataset.id);
});

$('clientes').addEventListener('click', e => {
  if (Date.now() - arrastreFila.fin < 250) return;  // fue un arrastre con el mouse, no un toque
  const b = e.target.closest('.servir'); if (b) return servir(+b.dataset.k);
  const o = e.target.closest('.obj'); if (o) abrirCadena(o.dataset.c, +o.dataset.l);
});
let esperaFila;
// Al deslizar la fila, las tarjetas de eventos se van junto con los clientes (como si estuvieran en la misma fila)
$('clientes').addEventListener('scroll', () => { $('filaClientes').style.setProperty('--corre', $('clientes').scrollLeft); clearTimeout(esperaFila); esperaFila = setTimeout(marcarPedidos, 120); }, { passive: true });
// La fila también se desliza arrastrando: con el mouse en la PC, y con el dedo o el mouse encima de las tarjetas de eventos
// (las tarjetas van por encima de la fila, así que el deslizar normal del teléfono no las mueve)
const arrastreFila = { x: null, izq: 0, movio: false, fin: 0 };
const empiezaArrastre = e => Object.assign(arrastreFila, { x: e.clientX, izq: $('clientes').scrollLeft, movio: false });
$('clientes').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') empiezaArrastre(e); });
$('eventos').addEventListener('pointerdown', e => { if (!$('app').classList.contains('cafe')) empiezaArrastre(e); });
// Si fue un arrastre, al soltar no se abre la tarjeta
$('eventos').addEventListener('click', e => { if (Date.now() - arrastreFila.fin < 250) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('pointermove', e => {
  if (arrastreFila.x === null) return;
  const dx = (e.clientX - arrastreFila.x) / ESC;
  if (Math.abs(dx) > 5) arrastreFila.movio = true;
  if (arrastreFila.movio) $('clientes').scrollLeft = arrastreFila.izq - dx;
});
const sueltaFila = () => { if (arrastreFila.x !== null && arrastreFila.movio) arrastreFila.fin = Date.now(); arrastreFila.x = null; };
addEventListener('pointerup', sueltaFila); addEventListener('pointercancel', sueltaFila);
$('info').addEventListener('click', e => {
  if (e.target.closest('#vender')) return vender();
  const v = e.target.closest('.ver'); if (v) abrirFicha(S.b[+v.dataset.i]);
});
// ---------- Tienda ----------
function precioTienda(i) {
  if (!S.compras || S.compras.dia !== new Date().toDateString()) S.compras = { dia: new Date().toDateString() };
  const a = TIENDA[i]; if (!a.escalera) return a;
  const p = a.escalera[Math.min(S.compras[i] || 0, a.escalera.length - 1)];
  return a.monedas ? { ...a, monedas: p } : { ...a, diamantes: p };
}
const yaHoy = (a, i) => a.porDia && (S.compras[i] || 0) >= a.porDia;
const precioDe = a => a.gratis ? ['Gratis', ''] : a.monedas ? [a.monedas, pic('icono_moneda', '🪙')] : [a.diamantes, pic('icono_diamante', '💎')];
function abrirTienda() {
  const arts = TIENDA.map((_, i) => {
    const a = precioTienda(i), [n, ico] = yaHoy(a, i) ? ['Mañana', ''] : precioDe(a), alcanza = !yaHoy(a, i) && (a.gratis || (a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes));
    const dibujo = a.energia ? pic('icono_energia', '⚡') : picDe({ t: 'esp', id: a.id });
    const nombre = a.energia ? `+${a.energia} de energía` : ESPECIALES[a.id].nombre;
    return `<div class="art">${dibujo}<small>${nombre}</small><button class="compra${alcanza ? '' : ' no'}" data-i="${i}">${n} ${ico}</button></div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>Tienda</h2>
    <div class="sub">Tienes ${S.monedas} ${monedaT()} y ${S.diamantes} 💎</div><div class="tiendaG">${arts}</div>
    <div class="nota">El cofre sencillo es gratis una vez al día y el de energía se puede comprar una vez al día. La energía sube de precio con cada compra; mañana vuelve a su precio normal. Los diamantes se ganan con pedidos de nivel alto, tareas, metas del día ★ y el regalo diario.</div></div>`;
  $('panel').classList.add('ver');
}
function comprar(i) {
  const a = precioTienda(i), tiene = a.gratis || (a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes);
  if (yaHoy(a, i)) { SON.error(); return aviso('Ya lo tomaste hoy<br>Vuelve mañana'); }
  if (!tiene) { SON.error(); return aviso(a.monedas ? 'Te faltan monedas<br>Las ganas sirviendo pedidos' : 'Te faltan diamantes<br>Sirve pedidos de nivel alto 💎'); }
  if (a.monedas) S.monedas -= a.monedas; else if (a.diamantes) S.diamantes -= a.diamantes;
  if (a.escalera || a.porDia) S.compras[i] = (S.compras[i] || 0) + 1;
  if (a.energia) { S.energia += a.energia; aviso(`+${a.energia} ⚡`); }
  else { S.regalos.push({ t: 'esp', id: a.id }); aviso('¡Comprado!<br>Está en tu caja de regalos 🎁'); }
  SON.une(); dibujar();
  if ($('panel').querySelector('.sinE')) $('panel').classList.remove('ver'); else abrirTienda();
}
$('tienda').addEventListener('click', abrirTienda);
$('masEnergia').addEventListener('click', abrirTienda);

// ---------- Perfil de jugadora (al tocar la foto): nombre, ID, nivel, foto, marco y ajustes ----------
let borrarHasta = 0, borrador = null;  // borrador: lo elegido que aún no se guarda
const fotoDe = k => { const a = AVATARES[k] || AVATARES[0]; return a.id ? pic(a.id, a.emo) : `<span class="pic"><span class="emo">${a.emo}</span></span>`; };
// Carita que se ríe a carcajadas (ronda de reseñas llena): ojitos cerrados y boca abierta
const caritaRieSVG = `<svg viewBox="0 0 100 100"><defs><radialGradient id="rieG" cx="40%" cy="32%" r="70%"><stop offset="0" stop-color="#fff27a"/><stop offset=".55" stop-color="#ffd21f"/><stop offset="1" stop-color="#f39a00"/></radialGradient></defs>
<circle cx="50" cy="50" r="46" fill="url(#rieG)" stroke="#e08a00" stroke-width="2"/><ellipse cx="36" cy="22" rx="17" ry="9" fill="#fff" opacity=".55" transform="rotate(-20 36 22)"/>
<ellipse cx="22" cy="58" rx="9" ry="6" fill="#ff7b6b" opacity=".45"/><ellipse cx="78" cy="58" rx="9" ry="6" fill="#ff7b6b" opacity=".45"/>
<path d="M24 40 L38 46 L24 52" fill="none" stroke="#5a2a0c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M76 40 L62 46 L76 52" fill="none" stroke="#5a2a0c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M27 58 Q50 60 73 58 Q71 86 50 87 Q29 86 27 58 Z" fill="#8a1f12"/><path d="M36 77 Q50 70 64 77 Q58 86 50 86 Q42 86 36 77 Z" fill="#ff6f6f"/><path d="M29 58 Q50 61 71 58 L70 63 Q50 66 30 63 Z" fill="#fff"/></svg>`;
const caritaRie = () => `<span class="pic rie">${caritaRieSVG}</span>`;
const estrellaSVG = `<svg viewBox="0 0 50 50"><polygon points="25.0,3.0 32.6,15.5 46.9,18.9 37.4,30.0 38.5,44.6 25.0,39.0 11.5,44.6 12.6,30.0 3.1,18.9 17.4,15.5" fill="url(#azulNivel)" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>`;
function pintarAvatar() {
  $('avatar').innerHTML = fotoDe(S.perfil.avatar) + `<span id="estrellaNivel"><svg viewBox="0 0 50 50"><defs><linearGradient id="azulNivel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb3ff"/><stop offset="1" stop-color="#2468d6"/></linearGradient></defs><polygon points="25.0,3.0 32.6,15.5 46.9,18.9 37.4,30.0 38.5,44.6 25.0,39.0 11.5,44.6 12.6,30.0 3.1,18.9 17.4,15.5" fill="url(#azulNivel)" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg><b id="nivel">${S.nivel}</b></span>`;
  $('avatar').style.setProperty('--marco', MARCOS[S.perfil.marco] || MARCOS[0]);
}
function abrirPerfil() {
  const b = borrador = borrador || { ...S.perfil, tab: 'avatar', globo: false };
  const m = xpNecesaria(), pct = Math.min(100, Math.round(100 * S.xp / m));
  const premios = [pic('icono_energia', '⚡'), pic('icono_diamante', '💎'), ...regalosDeNivel(S.nivel + 1).map(picDe)].join('');
  const opciones = b.tab === 'avatar'
    ? AVATARES.map((_, k) => `<button class="${k === b.avatar ? 'on' : ''}" data-av="${k}" style="--m:${MARCOS[b.marco]}">${fotoDe(k)}</button>`).join('')
    : MARCOS.map((c, k) => `<button class="${k === b.marco ? 'on' : ''}" data-mc="${k}" style="--m:${c}"><span class="silueta">👤</span></button>`).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>Perfil de jugadora</h2>
    <div class="perfil"><div class="foto" style="background:${MARCOS[b.marco]}">${fotoDe(b.avatar)}</div>
      <div class="datos"><label class="campo"><input id="nombreP" maxlength="16" value="${b.nombre.replace(/"/g, '&quot;')}"><button data-p="editar" title="Cambiar nombre">✏️</button></label>
      <div class="campo"><span>ID: ${S.perfil.id}</span><button data-p="copiar" title="Copiar ID">📋</button></div></div></div>
    <div class="nivelP"><span class="est">${estrellaSVG}<b>${S.nivel}</b></span>
      <div class="barraR"><i style="width:${pct}%"></i><b>${S.xp}/${m}</b></div>
      <button class="regaloN" data-p="globo" title="Recompensas">${pic('caja_sorpresa', '🎁')}</button>
      ${b.globo ? `<div class="globoR"><b class="t">Recompensas del nivel ${S.nivel + 1}</b>${premios}</div>` : ''}</div>
    <div class="falta">Te faltan ${m - S.xp} ${xpT()} de experiencia para el nivel ${S.nivel + 1} · <button class="verCamino" data-p="camino">Ver camino ›</button></div>
    <div class="tabs"><button data-p="avatar" class="${b.tab === 'avatar' ? 'on' : ''}">Foto</button><button data-p="marco" class="${b.tab === 'marco' ? 'on' : ''}">Marco</button></div>
    <div class="avs">${opciones}</div>
    <div class="seccion">Ajustes</div>
    <div class="filaAj"><button class="ajuste" data-p="sonido">${mudo ? '🔇 Sonido apagado' : '🔊 Sonido encendido'}</button>
      <button class="ajuste rojo" data-p="borrar">${Date.now() < borrarHasta ? '¿Segura? Toca otra vez' : 'Empezar de cero'}</button></div>
    ${seccionNube()}
    <div class="filaAj"><button class="ajuste" data-p="copiarP">📋 Copiar partida</button><button class="ajuste" data-p="pegarP">📥 Pegar partida</button></div>
    ${b.pegar ? `<div class="pegarP"><textarea id="codigoP" rows="3" placeholder="Pega aquí el código de tu partida"></textarea><button class="ajuste" data-p="cargarP">Cargar esta partida</button></div>` : ''}
    <button class="guardar" data-p="guardar">Guardar</button>
    <div class="version">Versión ${VERSION}</div></div>`;
  $('panel').classList.add('ver');
}
$('avatar').addEventListener('click', () => { borrador = null; abrirPerfil(); });
$('panel').addEventListener('input', e => { if (e.target.id === 'nombreP' && borrador) borrador.nombre = e.target.value; });
$('panel').addEventListener('click', e => {
  const c = e.target.closest('.compra'); if (c) return comprar(+c.dataset.i);
  if (!borrador || !$('panel').querySelector('.perfil')) return;
  const av = e.target.closest('[data-av]'), mc = e.target.closest('[data-mc]'), a = e.target.closest('[data-p]')?.dataset.p;
  if (av) { borrador.avatar = +av.dataset.av; SON.toc(); return abrirPerfil(); }
  if (mc) { borrador.marco = +mc.dataset.mc; SON.toc(); return abrirPerfil(); }
  if (a === 'avatar' || a === 'marco') { borrador.tab = a; return abrirPerfil(); }
  if (a === 'globo') { borrador.globo = !borrador.globo; return abrirPerfil(); }
  if (a === 'camino') { SON.toc(); return abrirCamino(); }
  if (a === 'editar') { e.preventDefault(); const i = $('nombreP'); i.focus(); i.select(); return; }
  if (a === 'copiar') { try { navigator.clipboard.writeText(S.perfil.id).then(() => aviso('ID copiado'), () => aviso(`Tu ID: ${S.perfil.id}`)); } catch (er) { aviso(`Tu ID: ${S.perfil.id}`); } return; }
  if (a === 'sonido') { mudo = !mudo; localStorage.setItem('cafeteria_mudo', mudo ? '1' : '0'); if (!mudo) SON.toc(); return abrirPerfil(); }
  // Copiar partida: un código con todo lo avanzado, para pasarlo a otro teléfono, tableta o a la app
  if (a === 'copiarP') {
    const cod = 'CAFE1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
    const mostrar = () => { borrador.pegar = true; abrirPerfil(); $('codigoP').value = cod; $('codigoP').select(); aviso('Copia este código'); };
    try { navigator.clipboard.writeText(cod).then(() => aviso('Partida copiada ✨<br>Pégala donde quieras seguir jugando'), mostrar); } catch (er) { mostrar(); }
    return;
  }
  if (a === 'pegarP') { borrador.pegar = !borrador.pegar; return abrirPerfil(); }
  if (a === 'nubeCrear' || a === 'nubeEntrar') return entrarNube(a === 'nubeCrear');
  if (a === 'nubeSalir') { if (Date.now() > salirHasta) { salirHasta = Date.now() + 3000; abrirPerfil(); return setTimeout(() => { if ($('panel').querySelector('.perfil')) abrirPerfil(); }, 3100); }
    salirHasta = 0; nube = null; guardarNube(); abrirPerfil(); return aviso('Saliste de la cuenta<br>Tu partida sigue guardada en la nube'); }
  if (a === 'cargarP') {
    const m = /^CAFE1:([A-Za-z0-9+/=\s]+)$/.exec(($('codigoP').value || '').trim());
    let g = null; try { g = m && leerPartida(decodeURIComponent(escape(atob(m[1].replace(/\s/g, ''))))); } catch (er) {}
    if (!g) { SON.error(); return aviso('Ese código no es una partida'); }
    try { localStorage.setItem(GUARDADO + '_anterior', JSON.stringify(S)); } catch (er) {}  // la de antes queda apartada por si acaso
    borrador = null; $('panel').classList.remove('ver');
    S = g; llenarPedidos(); dibujarDeco(); pintarAvatar(); dibujar(); if (enCafe()) dibujarCafe(); guardar(); SON.une();
    return aviso('¡Partida cargada!');
  }
  if (a === 'borrar') {
    if (Date.now() < borrarHasta) { try { localStorage.removeItem(GUARDADO + '_respaldo'); localStorage.removeItem(GUARDADO + '_rescate'); } catch (er) {} borrarHasta = 0; nube = null; guardarNube(); borrador = null; $('panel').classList.remove('ver'); S = nuevoEstado(); llenarPedidos(); dibujarDeco(); pintarAvatar(); dibujar(); return aviso('Partida nueva'); }
    borrarHasta = Date.now() + 3000; abrirPerfil();
    return setTimeout(() => { if ($('panel').querySelector('.perfil')) abrirPerfil(); }, 3100);
  }
  if (a === 'guardar') {
    S.perfil.nombre = borrador.nombre.trim() || S.perfil.nombre; S.perfil.avatar = borrador.avatar; S.perfil.marco = borrador.marco;
    borrador = null; $('panel').classList.remove('ver'); pintarAvatar(); SON.une(); guardar(); aviso('¡Perfil guardado!');
  }
});
// ---------- Nube: entrar, subir y bajar la partida ----------
let salirHasta = 0, subiendo = false, estadoNube = '';
// Cuánto avanzó una partida (para elegir la más avanzada si dos aparatos jugaron a la vez)
const avanceDe = g => g ? (g.nivel || 0) * 1e6 + (g.tarea || 0) * 1e3 + Math.min(999, g.xp || 0) : -1;
function pedirNube(ruta, metodo = 'GET', cuerpo, keepalive = false) {
  const h = { 'Content-Type': 'application/json' }; if (nube && nube.token) h.Authorization = 'Bearer ' + nube.token;
  return fetch(NUBE_URL + ruta, { method: metodo, headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined, keepalive, cache: 'no-store' })
    .then(r => r.json().catch(() => ({})).then(d => ({ status: r.status, d })));
}
function seccionNube() {
  if (!NUBE_URL) return '';
  if (nube && nube.token) {
    const estado = estadoNube || (nube.sucio ? 'Guardando…' : 'Todo guardado ✓');
    return `<div class="seccion">Tu partida en la nube</div><div class="nubeP"><div class="nubeYa">☁️ <b>${nube.correo.replace(/</g, '&lt;')}</b><small>${estado}</small></div>
      <button class="ajuste chico" data-p="nubeSalir">${Date.now() < salirHasta ? '¿Segura? Toca otra vez' : 'Salir de la cuenta'}</button></div>`;
  }
  return `<div class="seccion">Guarda tu partida en la nube</div><div class="nubeP"><p>Con tu correo y una clave, tu partida sigue igual en el iPad, en el teléfono o donde juegues.</p>
    <input id="nubeCorreo" type="email" autocomplete="email" inputmode="email" placeholder="Tu correo" value="${(nube && nube.correo || '').replace(/"/g, '&quot;')}">
    <input id="nubeClave" type="password" autocomplete="current-password" placeholder="Una clave (mínimo 4)">
    <div class="filaAj"><button class="ajuste" data-p="nubeEntrar">Entrar</button><button class="ajuste" data-p="nubeCrear">Crear cuenta</button></div>
    <small>¿Ya jugaste en otro aparato? Usa <b>Entrar</b> con el mismo correo: se queda la partida más avanzada.</small></div>`;
}
// Crear cuenta: sube la partida de este aparato. Entrar: baja la de la nube y se queda la más avanzada (la otra queda apartada en «_anterior»)
async function entrarNube(crear) {
  const correo = ($('nubeCorreo')?.value || '').trim().toLowerCase(), clave = $('nubeClave')?.value || '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) { SON.error(); return aviso('Escribe tu correo'); }
  if (clave.length < 4) { SON.error(); return aviso('La clave debe tener al menos 4 letras o números'); }
  aviso(crear ? 'Creando tu cuenta…' : 'Entrando…');
  guardar();
  let r;
  try { r = await pedirNube(crear ? '/crear' : '/entrar', 'POST', { correo, clave, partida: crear ? localStorage.getItem(GUARDADO) : undefined }); }
  catch (e) { SON.error(); return aviso('No hay internet<br>Inténtalo otra vez'); }
  if (r.status !== 200) { SON.error(); return aviso(r.d.error || 'No se pudo. Inténtalo otra vez'); }
  nube = { correo, token: r.d.token, rev: r.d.rev, sucio: false }; guardarNube(); SON.une();
  if (crear) { abrirPerfil(); return aviso('¡Listo! Tu partida está en la nube ☁️'); }
  const g = r.d.partida && leerPartida(r.d.partida);
  if (g && avanceDe(g) >= avanceDe(S)) return usarPartidaNube(r.d, `¡Hola otra vez!<br>Seguimos donde ibas: nivel ${g.nivel}`);
  // La de este aparato va más avanzada (o la nube está vacía): se sube esta
  nube.sucio = true; guardarNube(); abrirPerfil(); subirNube();
  aviso('¡Listo! Tu partida está en la nube ☁️');
}
// Cambia a la partida de la nube: la de este aparato queda apartada y se recarga el juego
function usarPartidaNube(d, msg) {
  if (!leerPartida(d.partida)) return;
  try { localStorage.setItem(GUARDADO + '_anterior', localStorage.getItem(GUARDADO) || ''); localStorage.setItem(GUARDADO, d.partida); localStorage.setItem(GUARDADO + '_respaldo', d.partida); } catch (e) { return; }
  nube.rev = d.rev; nube.sucio = false; guardarNube();
  recargando = true;
  try { sessionStorage.setItem('cafeteria_msg', msg || ''); } catch (e) {}
  location.reload();
}
// Sube la partida si hay cambios. Si otro aparato guardó antes (409), se queda la más avanzada
async function subirNube(alSalir = false) {
  if (!NUBE_URL || !nube || !nube.token || !nube.sucio || subiendo || recargando) return;
  subiendo = true;
  const datos = localStorage.getItem(GUARDADO);
  try {
    const r = await pedirNube('/partida', 'PUT', { partida: datos, base: nube.rev }, alSalir);
    if (r.status === 200) { nube.rev = r.d.rev; if (localStorage.getItem(GUARDADO) === datos) nube.sucio = false; estadoNube = ''; }
    else if (r.status === 409) {
      if (avanceDe(leerPartida(r.d.partida)) > avanceDe(S)) { subiendo = false; return usarPartidaNube(r.d, 'Seguimos con tu partida más avanzada<br>(la jugaste en otro aparato)'); }
      nube.rev = r.d.rev; setTimeout(subirNube, 500);  // esta va más avanzada: se sube encima
    }
    else if (r.status === 401) { nube.token = null; estadoNube = ''; aviso('Entra otra vez a tu cuenta<br>(Perfil › nube)'); }
    else estadoNube = 'Se subirá cuando haya internet';
  } catch (e) { estadoNube = 'Se subirá cuando haya internet'; }
  subiendo = false; guardarNube();
}
// Al abrir y al volver a la app: si otro aparato guardó una más nueva, se usa esa (o la más avanzada si este también cambió)
async function bajarNube() {
  if (!NUBE_URL || !nube || !nube.token || recargando) return;
  try {
    const r = await pedirNube('/partida');
    if (r.status === 401) { nube.token = null; guardarNube(); return aviso('Entra otra vez a tu cuenta<br>(Perfil › nube)'); }
    if (r.status !== 200 || !(r.d.rev > nube.rev)) return subirNube();
    if (!nube.sucio || avanceDe(leerPartida(r.d.partida)) >= avanceDe(S)) return usarPartidaNube(r.d, 'Tu partida se puso al día ☁️');
    nube.rev = r.d.rev; guardarNube(); subirNube();
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(tSubir); tSubir = 0; subirNube(true); } else bajarNube(); });
addEventListener('pagehide', () => subirNube(true));
// ---------- Para que nada parpadee: solo se cambia lo que cambió ----------
// Pone en «cont» un hijo por cada html, pero solo reemplaza los que cambiaron: así los dibujos no parpadean,
// las animaciones no vuelven a empezar a cada toque y la fila de clientes no pierde por dónde iba.
// (Lo que depende del reloj, como el desfase de las animaciones, no cuenta como cambio)
const sinReloj = h => h.replace(/(animation-delay:|--d:|--t:)-?[\d.]+s/g, '$1');
const claseDe = h => (/^<\w+ class="([^"]*)"/.exec(h) || [])[1];
function parchar(cont, htmls) {
  const antes = cont._h;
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
// Columna a la izquierda de los eventos (arriba): los regalos con una flecha hacia abajo (solo si hay)
// y la libreta de tareas (solo si ya alcanza para hacer una). Si están las dos, una encima de la otra
const flechaAbajo = '<svg class="flechaR" viewBox="0 0 40 40"><path d="M20 38 6 22h9V3h10v19h9z" fill="#fff" stroke="#1d5f66" stroke-width="3" stroke-linejoin="round"/></svg>';
function dibujarRegalos() {
  const g = $('regalos'), nr = S.regalos.length;
  const k = nr ? `${datos(S.regalos[0]).id}|${nr}` : 'vacia';
  g.hidden = !nr;
  if (g.dataset.k !== k) { g.dataset.k = k; g.innerHTML = nr ? picDe(S.regalos[0]) + `<span class="cuenta">${nr}</span>` + flechaAbajo : ''; }
  dibujarColIzq();
}
function dibujarColIzq() {
  const t = tareaActual(), lib = $('libretaBtn');
  lib.hidden = !(t && S.monedas >= t.cuesta);
  if (!lib.innerHTML) lib.innerHTML = pic('icono_tareas', '📋') + '<i class="alertaR">!</i>';
  $('filaClientes').classList.toggle('conIzq', !lib.hidden || !$('regalos').hidden);
}
// La libreta lleva a la cafetería y abre las tareas
$('libretaBtn').addEventListener('click', () => { SON.toc(); if (!enCafe()) { cambiarModo(); setTimeout(abrirTareas, 1150); } else abrirTareas(); });

// ---------- Inventario (abajo a la izquierda) ----------
// Se arrastra algo del tablero encima del botón para guardarlo; se toca en la ventana para sacarlo.
// Trae INV_GRATIS espacios y se compran más con diamantes (INV_PRECIOS, cada uno más caro), hasta INV_MAX
const invSVG = `<svg class="invIco" viewBox="0 0 64 64"><defs><linearGradient id="invG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fe6d8"/><stop offset="1" stop-color="#17a294"/></linearGradient><linearGradient id="invV" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2fdff"/><stop offset="1" stop-color="#a9ddeb"/></linearGradient></defs>
  <path d="M9 21Q9 9 32 9t23 12v34q0 5-5 5H14q-5 0-5-5z" fill="url(#invG)" stroke="#0b6a62" stroke-width="2.6"/>
  <rect x="15.5" y="19" width="33" height="35" rx="4" fill="url(#invV)" stroke="#0b6a62" stroke-width="2.2"/>
  <path d="M15.5 37h33" stroke="#c98b4f" stroke-width="3.2"/><path d="M15.5 53.5h33" stroke="#c98b4f" stroke-width="2"/>
  <circle cx="24" cy="30.5" r="4.6" fill="#ff8a72" stroke="#b9472f" stroke-width="1.4"/><rect x="31" y="25.5" width="10" height="9.5" rx="2" fill="#ffd25a" stroke="#b77d10" stroke-width="1.4"/>
  <path d="M21 50q5-8 11 0z" fill="#f5a623" stroke="#a0560f" stroke-width="1.4"/><circle cx="40" cy="47.5" r="4.3" fill="#7fd8ff" stroke="#2a7fb0" stroke-width="1.4"/>
  <path d="M18 21.5h7l-9 12z" fill="#fff" opacity=".7"/>
  <path d="M25 10.5q7-9 14 0" fill="#ffc2d1" stroke="#0b6a62" stroke-width="2.2"/><path d="M29 9l3-5 3 5" fill="none" stroke="#0b6a62" stroke-width="1.6"/></svg>`;
const invAbierto = () => S.nivel >= INVENTARIO_DESDE;
const precioEspacio = () => S.invEsp < INV_MAX ? INV_PRECIOS[S.invEsp - INV_GRATIS] : 0;
function dibujarInventario() {
  const g = $('inventario'), n = S.inv.length, k = `${invAbierto() ? 1 : 0}|${n}|${S.invEsp}`;
  g.classList.toggle('bloq', !invAbierto());
  g.classList.toggle('lleno', invAbierto() && n >= S.invEsp);
  if (g.dataset.k === k) return;
  g.dataset.k = k;
  g.innerHTML = invSVG + (!invAbierto() ? `<span class="candado">🔒<b>Nv. ${INVENTARIO_DESDE}</b></span>` : n ? `<span class="cuenta">${n}</span>` : '');
}
function guardarInv(i) {
  const o = S.b[i];
  if (!libre(o) || enVuelo.has(i)) return dibujar();
  if (!invAbierto()) { SON.error(); dibujar(); return aviso(`El inventario se abre en el nivel ${INVENTARIO_DESDE}`); }
  if (S.inv.length >= S.invEsp) { SON.error(); dibujar(); return aviso('El inventario está lleno<br>Tócalo para sacar algo o comprar espacio'); }
  const r0 = celdaEl(i).getBoundingClientRect();
  S.inv.push(o); S.b[i] = null; if (S.sel === i) S.sel = -1;
  SON.sale(); dibujar();
  vuela(picDe(o), r0, $('inventario').getBoundingClientRect(), { dur: 380, arco: 20, grande: 1.1, chico: 1 })
    .then(() => $('inventario').animate([{ scale: '1' }, { scale: '1.15' }, { scale: '.94' }, { scale: '1' }], { duration: 320, easing: 'ease-out' }));
}
let confirmaEspacio = 0;
function abrirInventario() {
  const casillas = [];
  for (let k = 0; k < S.invEsp; k++) { const o = S.inv[k];
    casillas.push(o ? `<button class="invC lleno" data-inv="${k}" title="${datos(o).nombre}: toca para sacarlo al tablero">${picDe(o)}</button>` : '<div class="invC vacia"></div>'); }
  if (S.invEsp < INV_MAX) { const p = precioEspacio(), seguro = Date.now() < confirmaEspacio;
    casillas.push(`<div class="invC nuevo"><small>${seguro ? '¿Lo compras?' : 'Espacio nuevo'}</small><button class="compraEsp${seguro ? ' seguro' : ''}" data-espacio="1">${pic('icono_diamante', '💎')}<b>${p}</b></button></div>`); }
  while (casillas.length % 4) casillas.push('<div class="invC"></div>');
  const filas = []; for (let k = 0; k < casillas.length; k += 4) filas.push(`<div class="estante">${casillas.slice(k, k + 4).join('')}</div>`);
  $('panel').innerHTML = `<div class="caja inventarioV"><button class="cerrar" title="Cerrar">✕</button><h2>Inventario</h2>
    <div class="sub">${S.inv.length ? 'Toca algo para sacarlo al tablero.' : 'Arrastra algo del tablero encima del botón para guardarlo.'} <b>${S.inv.length}/${S.invEsp}</b></div>
    <div class="estantes">${filas.join('')}</div></div>`;
  $('panel').classList.add('ver');
}
function sacarInv(k) {
  const o = S.inv[k]; if (!o) return;
  const j = vecinaLibre(rc(Math.floor(FILAS / 2), Math.floor(COLS / 2)));
  if (j < 0) { SON.error(); return aviso('El tablero está lleno.<br>Une o vende algo'); }
  const r0 = $('panel').querySelector(`[data-inv="${k}"]`)?.getBoundingClientRect() || $('inventario').getBoundingClientRect();
  S.inv.splice(k, 1); S.b[j] = o; enVuelo.add(j);
  SON.sale(); dibujar(); abrirInventario();
  vuela(picDe(o), r0, celdaEl(j).getBoundingClientRect(), { dur: 520, arco: 50 }).then(() => {
    enVuelo.delete(j); const c = celdaEl(j); if (!c) return;
    c.classList.remove('llega'); c.classList.add('aterriza'); chispas(j);
  });
}
function comprarEspacio() {
  const p = precioEspacio(); if (!p) return;
  if (S.diamantes < p) { SON.error(); return aviso(`Te faltan ${p - S.diamantes} 💎`); }
  // Dos toques: el primero pregunta (así no se gastan diamantes sin querer)
  if (Date.now() > confirmaEspacio) { confirmaEspacio = Date.now() + 3000; SON.toc(); abrirInventario(); return setTimeout(() => { if ($('panel').querySelector('.compraEsp.seguro')) abrirInventario(); }, 3050); }
  confirmaEspacio = 0; S.diamantes -= p; S.invEsp++;
  SON.cofre(); dibujar(); abrirInventario();
  const nueva = $('panel').querySelectorAll('.invC')[S.invEsp - 1]; if (nueva) chispas(-1, nueva.getBoundingClientRect());
  aviso('¡Espacio nuevo en el inventario!');
}
$('inventario').addEventListener('click', () => {
  if (!invAbierto()) { SON.error(); return aviso(`El inventario se abre en el nivel ${INVENTARIO_DESDE}`); }
  SON.toc(); abrirInventario();
});
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-inv]'); if (c) return sacarInv(+c.dataset.inv);
  if (e.target.closest('[data-espacio]')) comprarEspacio();
});

// ---------- Ronda de reseñas 😊 (botón de la carita) y clientes con prisa ⏰ ----------
// S.res = { n: reseñas juntadas, r: rondas cobradas, sup: hora en que se acaba la súper (0 = normal), supOk: se llenó a tiempo }
function nuevaRonda(r) { return { n: 0, r, sup: (r + 1) % RESENA_SUPER.cada === 0 ? Date.now() + RESENA_SUPER.minutos * 60000 : 0 }; }
const superActiva = () => (S.res.sup || 0) > Date.now();
const premioRonda = () => { const R = S.res, c = RESENA_PREMIO(R.r); return R.supOk ? Math.round(c * RESENA_SUPER.extra) : c; };
function sumarResenas(n, r0) {
  const R = S.res, m = RESENA_META(R.r), antes = R.n;
  R.n += n;
  if (antes < m && R.n >= m) { if (superActiva()) R.supOk = true; avisoLuego('¡Ronda de reseñas completa! 😊<br>Toca la carita para cobrarla', SON.nivel); }
  if (r0) caritasVuelan(r0, 560, Math.min(4, n * 2));
}
// Cosas para lo que piden los clientes: primero un nivel menos de cada cosa pedida, luego dos menos, y así
function cosasParaPedidos(cant) {
  const pide = S.pedidos.filter(Boolean).flatMap(p => p.items).sort((a, b) => b.l - a.l), cosas = [];
  if (!pide.length) cadenasAbiertas().forEach(c => pide.push({ c, l: 3 }));
  for (let k = 0; k < cant; k++) { const it = pide[k % pide.length]; cosas.push({ t: 'obj', c: it.c, l: Math.max(1, it.l - 1 - Math.floor(k / pide.length)) }); }
  return cosas;
}
// Ventana de la carita. Llena: fiesta con la carita que se ríe y lo que trae el premio saltando alrededor
let premioVisto = null;  // lo que se mostró en la ventana: es lo mismo que se cobra
function abrirResenas() {
  const R = S.res, m = RESENA_META(R.r), llena = R.n >= m, pct = Math.min(100, Math.round(100 * R.n / m));
  const sup = superActiva() ? `<div class="superR">${picEmo('⏱️')}<div><b>¡Súper reseñas!</b>Llénala en ${tiempoCorto(R.sup - Date.now())} y el premio trae 60 % más.</div></div>`
    : R.supOk ? `<div class="superR">${picEmo('🌟')}<div><b>¡La llenaste a tiempo!</b>Tu premio trae 60 % más.</div></div>` : '';
  const barra = `<div class="barraRes">${llena ? caritaRie() : pic('icono_carita', '😊')}<div class="barraR"><i style="width:${pct}%"></i><b>${Math.min(R.n, m)}/${m}</b></div>${pic('regalo_1', '🎁')}${llena ? '<i class="excl">!</i>' : ''}</div>`;
  let cuerpo;
  if (llena) {
    premioVisto = cosasParaPedidos(premioRonda());
    const n = premioVisto.length, saltan = premioVisto.map((o, k) => { const a = (k / n) * 360 - 90;
      return `<span class="salta" style="--a:${a}deg;--t:${(k * .9 / n).toFixed(2)}s">${picDe(o)}</span>`; }).join('');
    cuerpo = `${barra}${sup}<div class="fiestaR"><span class="rayos"></span>${saltan}<span class="grande">${caritaRie()}</span><i class="ch c1">✦</i><i class="ch c2">✦</i><i class="ch c3">✦</i><i class="ch c4">✦</i></div>
      <div class="premioR">¡A tus clientes les encantó! Tu premio: <b>${n} cosas</b> listas para lo que piden ahora.</div>
      <button class="cobrar" data-res="1">¡Cobrar!</button>`;
  } else cuerpo = `<div class="sub">Sirve pedidos con ${caritaT()} para llenar la ronda.</div>${barra}${sup}
      <div class="premioR">Premio: <b>${premioRonda()} cosas</b> de lo que piden tus clientes. Cóbralo cuando te convenga: trae lo que pidan en ese momento.</div>`;
  $('panel').innerHTML = `<div class="caja resenas${llena ? ' llena' : ''}"><button class="cerrar" title="Cerrar">✕</button><h2>${llena ? '¡Reseñas completas!' : 'Reseñas'}</h2>${cuerpo}</div>`;
  $('panel').classList.add('ver');
}
// Cobrar: cada cosa sale volando de la carita a una casilla libre (lo que no cabe, a la caja de regalos); luego empieza otra ronda
function cobrarResenas() {
  const R = S.res, m = RESENA_META(R.r); if (R.n < m) return;
  const cosas = premioVisto && premioVisto.length === premioRonda() ? premioVisto : cosasParaPedidos(premioRonda()), sobra = R.n - m;
  premioVisto = null;
  const centroT = rc(Math.floor(FILAS / 2), Math.floor(COLS / 2)), destinos = cosas.map(o => {
    const k = vecinaLibre(centroT); if (k < 0) { S.regalos.push(o); return -1; }
    S.b[k] = o; enVuelo.add(k); return k;
  });
  S.res = nuevaRonda(R.r + 1); S.res.n = Math.min(sobra, RESENA_META(R.r + 1) - 1);
  $('panel').classList.remove('ver'); SON.cofre(); dibujar();
  const r0 = $('icoCarita').getBoundingClientRect(), paso = 170;
  cosas.forEach((o, n) => {
    // En la cafetería el tablero no se ve: vuelan al botón que lleva al tablero
    const k = destinos[n], r1 = enCafe() ? $('modoBtn').getBoundingClientRect() : k < 0 ? $('regalos').getBoundingClientRect() : celdaEl(k).getBoundingClientRect(), op = { dur: 620, arco: 70, grande: 1.6, retraso: n * paso };
    // Estela de luz detrás de cada cosa
    for (let e = 1; e <= 4; e++) vuela('<i class="brillo"></i>', r0, r1, { ...op, tam: 22 - e * 3, cls: 'estela', retraso: op.retraso + e * 30 });
    vuela(picDe(o), r0, r1, { ...op, cls: 'conLuz' }).then(() => {
      if (k < 0) return; enVuelo.delete(k); const c = celdaEl(k); if (!c) return;
      c.classList.remove('llega'); c.classList.add('aterriza'); chispas(k); SON.sale();
    });
  });
  if (destinos.includes(-1)) avisoLuego('No cupo todo en el tablero<br>Lo demás está en la caja de regalos 🎁');
  setTimeout(rondaNuevaAnuncio, cosas.length * paso + 900);
  return cosas;
}
// Anuncio de la ronda nueva: un destello, la carita grande riéndose y luego vuela a su botón
function rondaNuevaAnuncio() {
  const d = document.createElement('div'); d.id = 'rondaNueva';
  d.innerHTML = `<div class="sol"></div><div class="cara">${caritaRie()}</div><div class="tit">¡Nueva ronda de reseñas!</div><i class="ch c1">✦</i><i class="ch c2">✦</i><i class="ch c3">✦</i><i class="ch c4">✦</i>`;
  document.body.appendChild(d); SON.nivel();
  setTimeout(() => {
    const cara = d.querySelector('.cara'), r = cara.getBoundingClientRect(); cara.style.visibility = 'hidden'; d.classList.add('fuera');
    vuela(pic('icono_carita', '😊'), r, $('icoCarita').getBoundingClientRect(), { tam: r.width / ESC, grande: 1, chico: 1, arco: 30, dur: 650, cls: 'conLuz' })
      .then(() => { $('icoCarita').animate([{ scale: '1' }, { scale: '1.35' }, { scale: '1' }], { duration: 320 }); const b = $('nivelBtn'); b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); });
    setTimeout(() => d.remove(), 500);
  }, 1500);
}
$('panel').addEventListener('click', e => { if (e.target.closest('[data-res]')) cobrarResenas(); });
// Reloj de los clientes con prisa (se escribe aparte, así el cliente no se redibuja cada minuto)
function relojesPrisa() {
  document.querySelectorAll('#clientes [data-prisa]').forEach(el => { const p = S.pedidos[+el.dataset.prisa];
    const t = p && p.prisa ? tiempoCorto(p.prisa - Date.now()) : ''; if (el.textContent !== t) el.textContent = t;
    el.parentNode.classList.toggle('poco', !!p && p.prisa - Date.now() < 10 * 60000); });
}
// Si a uno se le acabó el tiempo, se va (sin llevarse nada del tablero) y llega otra persona
function revisarPrisa() {
  S.pedidos.forEach((p, k) => {
    if (!p || !p.prisa || Date.now() < p.prisa) return;
    S.pedidos[k] = null; saliendo[k] = p.q;
    aviso(`${CLIENTES[p.q].nombre} no pudo esperar más y se fue 😢`);
    setTimeout(() => { if (!S.pedidos[k] && k < S.pedidos.length) { S.pedidos[k] = nuevoPedido(); llegada(k); } delete saliendo[k]; dibujar(); }, 1800);
    dibujar();
  });
  relojesPrisa();
}

// ---------- Días: metas, regalo diario y hora feliz ----------
const claveDia = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const claveAyer = () => { const d = new Date(); d.setDate(d.getDate() - 1); return claveDia(d); };
const textoDuracion = min => min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
// Cuánto falta para la medianoche (ahí se renuevan las metas)
const faltaManana = () => { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return textoDuracion(Math.ceil((m - d) / 60000)); };
// Un premio { energia, monedas, diamantes, id, feliz }: los contadores se suman al momento; los objetos van a la caja de regalos
function darPremio(r) {
  if (r.energia) S.energia += r.energia;
  if (r.monedas) S.monedas += r.monedas;
  if (r.diamantes) S.diamantes += r.diamantes;
  if (r.gotas) S.gotas = (S.gotas || 0) + r.gotas;
  if (r.id) S.regalos.push({ t: 'esp', id: r.id });
  if (r.feliz) empezarFeliz();
}
// Los dibujitos de un premio con su cantidad: [[html, cantidad], …]
const picsPremio = r => [r.energia && [pic('icono_energia', '⚡'), '+' + r.energia], r.monedas && [pic('icono_moneda', '🪙'), '+' + r.monedas],
  r.diamantes && [pic('icono_diamante', '💎'), '+' + r.diamantes], r.gotas && [picEmo('💧'), '+' + r.gotas], r.id && [picDe({ t: 'esp', id: r.id }), ''], r.feliz && ['<span class="pic"><span class="emo">🎉</span></span>', '']].filter(Boolean);
const textoPremio = r => [r.energia && `+${r.energia} ⚡`, r.monedas && `+${r.monedas} ${monedaT()}`, r.diamantes && `+${r.diamantes} 💎`, r.gotas && `+${r.gotas} 💧`,
  r.id && ESPECIALES[r.id].nombre.toLowerCase(), r.feliz && `hora feliz 🎉`].filter(Boolean).join(' · ');
// Un aviso que espera a que se vaya el que está en pantalla
const avisoLuego = (t, son) => setTimeout(() => { aviso(t); son && son(); }, Math.max(0, avisoHasta - Date.now()) + 150);

// Hora feliz: mientras dura, cada pedido da energía extra
const felizActiva = () => (S.feliz || 0) > Date.now();
function empezarFeliz() { S.feliz = Math.max(Date.now(), S.feliz || 0) + FELIZ_MINUTOS * 60000; }

// Metas del día
function metasDeHoy() {
  const hoy = claveDia();
  if (!S.metas || S.metas.dia !== hoy) {
    const otras = Object.keys(METAS).filter(k => !METAS_FIJAS.includes(k)).sort(() => Math.random() - .5).slice(0, 5 - METAS_FIJAS.length);
    S.metas = { dia: hoy, lista: [...METAS_FIJAS, ...otras].map(t => ({ t, meta: METAS[t].meta(S.nivel), n: 0, cobrada: false })), cofre: false };
  }
  return S.metas;
}
const estrellasMetas = () => metasDeHoy().lista.filter(x => x.cobrada).length;
const metasPorCobrar = () => { const m = metasDeHoy(); return m.lista.some(x => x.n >= x.meta && !x.cobrada) || (!m.cofre && m.lista.every(x => x.cobrada)); };
// Suma a una meta (servir, unir, generar, monedas, caritas, cofres)
function contar(t, n = 1) {
  const x = metasDeHoy().lista.find(y => y.t === t);
  if (!x || x.n >= x.meta || !(n > 0)) return;
  x.n = Math.min(x.meta, x.n + n);
  if (x.n >= x.meta) avisoLuego(`¡Meta cumplida! ⭐<br>${METAS[t].txt(x.meta)}<br><small>Cóbrala en Metas del día, arriba</small>`, () => SON.nivel());
}
function abrirMetas() {
  const m = metasDeHoy(), est = estrellasMetas(), todas = m.lista.every(x => x.cobrada);
  const filas = m.lista.map((x, k) => {
    const d = METAS[x.t], pct = Math.round(100 * x.n / x.meta);
    const fin = x.cobrada ? '<span class="hecho">✔</span>' : x.n >= x.meta ? `<button class="cobrar" data-meta="${k}">¡Cobrar!</button>`
      : `<span class="premioM">${picsPremio(d.premio).map(([h, n]) => h + n).join('')}</span>`;
    return `<div class="meta${x.cobrada ? ' cobrada' : ''}">${d.pic === 'xp' ? xpIco() : pic(...d.pic)}<div class="t">${d.txt(x.meta)}<div class="barraR"><i style="width:${pct}%"></i><b>${x.n}/${x.meta}</b></div></div>${fin}</div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>Metas del día</h2>
    <div class="sub">Metas nuevas en ${faltaManana()}</div>
    <div class="estrellas5">${[0, 1, 2, 3, 4].map(k => `<span class="${k < est ? 'on' : ''}">★</span>`).join('')}</div>${filas}
    <div class="cofreMetas${todas && !m.cofre ? '' : ' no'}">${pic(COFRE_METAS.id, '🧰')}<div><b>${m.cofre ? '¡Ya abriste el cofre de hoy!' : 'Cofre del día'}</b>${m.cofre ? 'Mañana hay metas nuevas.'
      : `Junta las 5 estrellas: trae ${textoPremio(ESPECIALES[COFRE_METAS.id].trae)} y ${FELIZ_MINUTOS} min de hora feliz 🎉`}</div><button class="cobrar" data-cofre="1">¡Abrir!</button></div></div>`;
  $('panel').classList.add('ver');
}
$('tarjMetas').addEventListener('click', () => { SON.toc(); abrirMetas(); });

// Regalo por entrar cada día seguido
function revisarRacha() {
  const hoy = claveDia();
  if (S.racha && S.racha.dia === hoy) return;
  // Si tiene una ventana abierta (minijuego, tienda, premio…), el regalo espera a que la cierre
  if ($('panel').classList.contains('ver') || $('premio').classList.contains('ver') || $('estilo').classList.contains('ver')) { clearTimeout(revisarRacha.t); revisarRacha.t = setTimeout(revisarRacha, 1500); return; }
  const dias = S.racha && S.racha.dia === claveAyer() ? S.racha.dias % RACHA.length + 1 : 1;
  S.racha = { dia: hoy, dias };
  darPremio(RACHA[dias - 1]); dibujar();
  abrirRacha();
}
function abrirRacha() {
  const d = S.racha.dias, r = RACHA[d - 1];
  const cajas = RACHA.map((x, k) => `<div class="dRacha${k === RACHA.length - 1 ? ' d7' : ''}${k + 1 < d ? ' ya' : ''}${k + 1 === d ? ' hoy' : ''}">Día ${k + 1}
    <div class="ps">${picsPremio(x).map(([h, n]) => `<span>${h}${n ? `<b>${n}</b>` : ''}</span>`).join('')}</div></div>`).join('');
  $('panel').innerHTML = `<div class="caja"><h2>¡Regalo de hoy!</h2>
    <div class="sub">${d > 1 ? `¡Llevas ${d} días seguidos! 🔥 Vuelve mañana por el siguiente` : 'Entra cada día seguido: los regalos crecen hasta el día 7'}</div>
    <div class="racha">${cajas}</div>
    <div class="nota">Hoy: ${textoPremio(r)}${r.id ? '<br>(lo que no es energía, monedas o diamantes está en tu caja de regalos 🎁)' : ''}</div>
    <button class="ajuste" data-racha="1">¡Recoger!</button></div>`;
  $('panel').classList.add('ver'); SON.nivel();
}

// Turbo de los generadores: x1 → x2 (desde TURBO_DESDE) → x4 (desde TURBO4_DESDE)
const turbosAbiertos = () => TURBOS.filter(t => t === 1 || S.nivel >= (t === 2 ? TURBO_DESDE : TURBO4_DESDE));
const turboActual = () => turbosAbiertos().filter(t => t <= (S.turbo || 1)).pop();
$('turboBtn').addEventListener('click', () => {
  if (S.nivel < TURBO_DESDE) { SON.error(); return aviso(`Turbo x2 ⚡<br>Se abre en el nivel ${TURBO_DESDE}`); }
  const ab = turbosAbiertos(); S.turbo = ab[(ab.indexOf(turboActual()) + 1) % ab.length];
  SON.toc(); dibujar();
  aviso(S.turbo === 1 ? 'Turbo apagado<br>Cada toque gasta 1 ⚡' : `Turbo x${S.turbo} ⚡<br>Cada toque gasta ${S.turbo} ⚡ y saca cosas<br>${S.turbo === 2 ? '1 nivel' : '2 niveles'} más alto${S.turbo === 2 && S.nivel < TURBO4_DESDE ? `<br>El x4 llega en el nivel ${TURBO4_DESDE}` : ''}`);
});

// Sin energía: cuánto falta para que se llene y la energía de la tienda a la mano
function abrirSinEnergia(falta = 1) {
  actualizarEnergia();
  const sg = Math.max(0, SEGUNDOS_POR_ENERGIA - Math.floor((Date.now() - S.recarga) / 1000));
  const llena = textoDuracion(Math.ceil(((ENERGIA_MAX - S.energia - 1) * SEGUNDOS_POR_ENERGIA + sg) / 60));
  const arts = [0, 1].map(i => {
    const a = precioTienda(i), [n, ico] = precioDe(a), alcanza = a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes;
    return `<div class="art">${pic('icono_energia', '⚡')}<small>+${a.energia} de energía</small><button class="compra${alcanza ? '' : ' no'}" data-i="${i}">${n} ${ico}</button></div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>${S.energia < 1 ? '¡Sin energía!' : 'Falta energía'}</h2>
    <div class="sub">${falta > 1 ? `El turbo x${falta} gasta ${falta} ⚡ por toque y tienes ${S.energia}.<br>` : ''}+1 ⚡ en ${Math.floor(sg / 60)}:${String(sg % 60).padStart(2, '0')} · se llena en ${llena}</div>
    <div class="sinE">${arts}</div>
    ${falta > 1 ? '<button class="ajuste" data-sinturbo="1">Apagar el turbo</button>' : ''}
    <div class="nota">También ganas energía con las metas del día ★, el regalo diario y la hora feliz 🎉</div></div>`;
  $('panel').classList.add('ver');
}

// Botones de las ventanas nuevas
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-meta]');
  if (c) {
    const x = metasDeHoy().lista[+c.dataset.meta]; if (!x || x.cobrada || x.n < x.meta) return;
    const r = c.getBoundingClientRect();
    x.cobrada = true; darPremio(METAS[x.t].premio); SON.monedas(); dibujar(); abrirMetas(); chispas(-1, r);
    return aviso(`⭐ ${estrellasMetas()}/5<br>${textoPremio(METAS[x.t].premio)}`);
  }
  const f = e.target.closest('[data-cofre]');
  if (f) {
    const m = metasDeHoy(); if (m.cofre || !m.lista.every(x => x.cobrada)) return;
    const r = f.getBoundingClientRect();
    m.cofre = true; darPremio(COFRE_METAS); SON.cofre(); $('panel').classList.remove('ver'); dibujar(); chispas(-1, r);
    return aviso('¡Cofre del día! 🎁 Está en tu caja de regalos<br>¡Empezó la hora feliz! 🎉<br>Cada pedido te da energía');
  }
  if (e.target.closest('[data-racha]')) { const r = e.target.closest('[data-racha]').getBoundingClientRect(); $('panel').classList.remove('ver'); SON.cofre(); chispas(-1, r); return; }
  if (e.target.closest('[data-sinturbo]')) { S.turbo = 1; $('panel').classList.remove('ver'); SON.toc(); dibujar(); return aviso('Turbo apagado<br>Cada toque gasta 1 ⚡'); }
});

// ¡Combo! Unir una vez tras otra sin parar (cada 5 seguidas, +2 de energía)
const combo = { n: 0, hasta: 0 };
function unio(i) {
  contar('unir');
  const ahora = Date.now();
  combo.n = ahora < combo.hasta ? combo.n + 1 : 1; combo.hasta = ahora + 2500;
  if (combo.n < 3) return;
  const bono = combo.n % 5 === 0 ? 2 : 0;
  if (bono) { S.energia += bono; dibujarBarra(); }
  const r = celdaEl(i)?.getBoundingClientRect(); if (!r) return;
  const t = document.createElement('div'); t.className = 'combo';
  t.textContent = `¡Combo x${combo.n}!${bono ? ` +${bono} ⚡` : ''}`;
  t.style.left = r.left + r.width / 2 + 'px'; t.style.top = r.top + 'px';
  document.body.appendChild(t); setTimeout(() => t.remove(), 950);
}

// ---------- Línea de nivel y camino de niveles ----------
// Lo nuevo que llega con un nivel (además de los regalos)
// Lo nuevo que trae un nivel: etiqueta, título, texto y dibujo (la ventana de nivel los muestra en recuadros; el camino, en una línea)
function avisosDeNivel(nv) {
  const t = [], k = Object.keys(GEN_DESDE).find(x => GEN_DESDE[x] === nv && nv > 1);
  if (k) { const g = GENERADORES[k + '_4'], que = cadenasDe(k).map(c => CADENAS[c].nombre).join(' y ');
    t.push({ etq: 'Generador nuevo', tit: g.nombre, txt: `Te pedirán ${que}.`, ico: pic(k + '_4', g.emo), linea: `¡Generador nuevo: ${g.nombre}! Te pedirán ${que}.` }); }
  if (nv > 1 && FILA_POR_NIVEL.some(x => x.desde === nv)) t.push({ etq: 'Novedad', tit: '¡Un cliente más!', txt: 'Llega un cliente más a la fila.', ico: pic('cliente_1', '🧑'), linea: '¡Llega un cliente más a la fila!' });
  if (nv === ESPECIAL_DESDE) t.push({ etq: 'Novedad', tit: 'Pedidos especiales', txt: 'Algunos clientes pagan con diamantes.', ico: pic('icono_diamante', '💎'), linea: 'Pedidos especiales que pagan 💎' });
  if (nv === MINI_DESDE) t.push({ etq: 'Minijuego', tit: 'Tesoros de la marea', txt: 'Gana gotas al servir y úsalas para unir piezas.', ico: pic('aviso_minijuego', '🐚'), linea: '¡Minijuego: Tesoros de la marea! 🐚 Une con las gotas 💧 que ganas sirviendo' });
  if (nv === RESENA_DESDE) t.push({ etq: 'Novedad', tit: 'Reseñas', txt: 'Algunos clientes dejan reseñas. Llena la carita y gana cosas.', ico: pic('icono_carita', '😊'), linea: 'Reseñas 😊: llena la carita y gana cosas' });
  if (nv === TURBO_DESDE) t.push({ etq: 'Novedad', tit: 'Turbo x2', txt: 'Los generadores sacan cosas 1 nivel más alto.', ico: pic('icono_energia', '⚡'), linea: 'Turbo x2 para los generadores ⚡' });
  if (nv === PRISA_DESDE) t.push({ etq: 'Novedad', tit: 'Clientes con prisa', txt: 'Pagan más, pero si tardas se van.', ico: picEmo('⏰'), linea: 'Clientes con prisa ⏰: pagan más, pero si tardas se van' });
  if (nv === TURBO4_DESDE) t.push({ etq: 'Novedad', tit: 'Turbo x4', txt: 'Los generadores sacan cosas 2 niveles más alto.', ico: pic('icono_energia', '⚡'), linea: 'Turbo x4 para los generadores ⚡⚡' });
  return t;
}
const novedadesDeNivel = nv => avisosDeNivel(nv).map(a => a.linea);
function dibujarFilaNivel() {
  // Botón de la carita: la ronda de reseñas (el nivel se ve en el perfil)
  // Tarjeta de metas: tiempo hasta medianoche y estrellas
  poner('tarjMetasT', tiempoCorto(periodo(1).fin - Date.now()));
  poner('tarjMetasN', metasPorCobrar() ? '!' : `${estrellasMetas()}/5`);
  $('tarjMetas').classList.toggle('alerta', metasPorCobrar());
  const tb = $('turboBtn'), t = turboActual();
  tb.classList.toggle('bloq', S.nivel < TURBO_DESDE); tb.classList.toggle('x2', t === 2); tb.classList.toggle('x4', t === 4);
  poner('turboBtn', `x${t}`);  // apagado o bloqueado dice x1
  // Minijuego: reloj del evento y las gotas que tienes
  const bloq = S.nivel < MINI_DESDE; $('tarjMini').classList.toggle('bloq', bloq);
  if (bloq) { poner('tarjMiniT', `Nv ${MINI_DESDE}`); poner('tarjMiniN', ''); }
  else { const M = miniActual(), g = S.gotas || 0; poner('tarjMiniT', tiempoCorto(periodo(MINI_DIAS).fin - Date.now()));
    poner('tarjMiniN', M.fase > MINI_FASES.length || !g ? '' : g > 99 ? '99+' : g); }
  // Pase de temporada: reloj y «!» si hay premios por cobrar
  const cobrarPase = porCobrarPase().length > 0;
  poner('tarjPaseT', tiempoCorto(periodo(PASE_DIAS).fin - Date.now()));
  poner('tarjPaseN', cobrarPase ? '!' : ''); $('tarjPase').classList.toggle('alerta', cobrarPase);
  // Ronda de reseñas en la carita: cuántas lleva; «súper» brilla mientras le queda tiempo; llena, avisa para cobrar
  const rb = $('nivelBtn'), R = S.res, abierta = S.nivel >= RESENA_DESDE;
  rb.classList.toggle('bloq', !abierta);
  if (!abierta) poner('nivelXP', `Nv ${RESENA_DESDE}`);
  else { const m = RESENA_META(R.r), llena = R.n >= m;
    rb.classList.toggle('super', superActiva() || (llena && !!R.supOk)); rb.classList.toggle('alerta', llena);
    rb.style.setProperty('--p', Math.min(100, Math.round(100 * R.n / m)) + '%');
    poner('nivelXP', `${Math.min(R.n, m)}/${m}`); }
  // Llena: la carita se ríe (se cambia solo cuando cambia, así no parpadea)
  const rie = abierta && R.n >= RESENA_META(R.r);
  if (rb.dataset.rie !== String(rie)) { rb.dataset.rie = rie; $('icoCarita').innerHTML = rie ? caritaRie() : pic('icono_carita', '😊'); }
  const fz = $('felizChip'), quedan = Math.ceil(((S.feliz || 0) - Date.now()) / 1000);
  fz.classList.toggle('ver', quedan > 0);
  if (quedan > 0) poner('felizT', `${Math.floor(quedan / 60)}:${String(quedan % 60).padStart(2, '0')}`);
}
// Camino de niveles: lo que trae cada uno de los próximos niveles
function abrirCamino() {
  const m = xpNecesaria(), pct = Math.min(100, Math.round(100 * S.xp / m));
  const filas = Array.from({ length: 8 }, (_, k) => S.nivel + 1 + k).map((nv, k) => {
    const regs = [[pic('icono_energia', '⚡'), '+' + ENERGIA_POR_NIVEL], [pic('icono_diamante', '💎'), '+' + DIAMANTES_POR_NIVEL], ...regalosDeNivel(nv).map(o => [picDe(o), ''])]
      .map(([h, n]) => `<span>${h}${n ? `<small>${n}</small>` : ''}</span>`).join('');
    const nov = novedadesDeNivel(nv).map(x => `<span class="nov">${x}</span>`).join('');
    return `<div class="paradaN${k ? '' : ' prox'}"><span class="est">${estrellaSVG}<b>${nv}</b></span><div class="regs">${k ? '' : `<div class="barraR"><i style="width:${pct}%"></i><b>${S.xp}/${m}</b></div>`}${regs}${nov}</div></div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>Camino de niveles</h2>
    <div class="sub">Nivel ${S.nivel} · te faltan ${m - S.xp} ${xpT()} de experiencia para el ${S.nivel + 1}</div>
    <div class="camino">${filas}</div>
    <div class="nota">La experiencia ${xpT()} se gana sirviendo pedidos y arreglando la cafetería.</div></div>`;
  $('panel').classList.add('ver');
}
$('nivelBtn').addEventListener('click', () => { SON.toc(); if (S.nivel < RESENA_DESDE) return aviso(`Las reseñas 😊 llegan en el nivel ${RESENA_DESDE}`); abrirResenas(); });

// ---------- Eventos con reloj: el minijuego (cada 3 días) y el pase de temporada (cada 14 días) ----------
const INICIO_EVENTOS = new Date(2026, 0, 5);  // un lunes: de ahí se cuentan los turnos
function periodo(dias) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const id = Math.floor(Math.round((hoy - INICIO_EVENTOS) / 864e5) / dias);
  const fin = new Date(INICIO_EVENTOS); fin.setDate(fin.getDate() + (id + 1) * dias);
  return { id, fin: +fin };
}
// "2d 5h", "13h 59m" o "45m" (como los relojitos de los botones)
const tiempoCorto = ms => { const m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };
const picEmo = e => `<span class="pic"><span class="emo">${e}</span></span>`;

// ---------- Minijuego: Tesoros de la marea ----------
// Un tablerito aparte con una sola serie, los flotadores, en 4 fases. El generador gasta gotas 💧 (se ganan sirviendo
// pedidos) y tiene multiplicador: ×2, ×4 y ×8 sacan de una vez la pieza que valen. Cada fase pide un flotador más alto
// (la llave 🔑); al pasar, lo que sobra va a la reserva 🎒 y sale primero del generador. La arena esconde cosas (se destapa
// uniendo al lado) y las piezas medio enterradas se liberan llevándoles una igual. Unir flotadores grandes a veces suelta
// una concha: es la segunda colección, que termina en la Concha con perla. El libro 📖 da un premio por cada cosa nueva.
// En el tablero: { c, l } pieza (c = MINI_SERIE o 'concha'; en las conchas, l es el paso de MINI_CONCHAS),
// { e: id } cosa de ESPECIALES (se toca para cobrarla), atr: 1 = medio enterrada, { arena: 1, x: lo que esconde }, { gen: 1 }.
const MINI_COLS = 6, MINI_FILAS = 7, MINI_GEN = 3 * MINI_COLS + 2;
function miniActual() {
  const p = periodo(MINI_DIAS);
  if (!S.mini || S.mini.ev !== p.id) {
    // Al terminar una marea se cobra lo que quedó ganado (monedas, energía, diamantes y cofres sueltos)
    if (S.mini && S.mini.b) cobrarExtrasMini([...S.mini.b.filter(o => o && !o.arena), ...(S.mini.reserva || [])]);
    S.mini = { v: 2, ev: p.id, fase: 1 };
    S.gotas = (S.gotas || 0) + MINI_GOTAS_INICIO;
  }
  const M = S.mini;
  if (!M.b || (!M.b.length && M.fase <= MINI_FASES.length)) M.b = M.fase <= MINI_FASES.length ? tableroMini(M.fase) : [];
  M.vistos = M.vistos || []; M.cob = M.cob || []; M.reserva = M.reserva || []; M.multi = M.multi || 1;
  return M;
}
const faseMini = () => MINI_FASES[S.mini.fase - 1];
function tableroMini(f) {
  const F = MINI_FASES[f - 1], b = Array(MINI_COLS * MINI_FILAS).fill(null);
  b[MINI_GEN] = { gen: 1 };
  const al = () => { const l = b.map((o, i) => o ? -1 : i).filter(i => i >= 0); return l[azar(0, l.length - 1)]; };
  const serie = l => ({ c: MINI_SERIE, l });
  F.atrapadas.forEach(l => { b[al()] = { ...serie(l), atr: 1 }; });
  // La arena esconde flotadores chicos, una concha y las cosas propias de la fase
  [serie(1), serie(1), serie(1), serie(1), serie(2), serie(2), { c: 'concha', l: 1 }, ...F.extra.map(e => ({ e }))]
    .forEach(x => { b[al()] = { arena: 1, x }; });
  for (let n = 0; n < 3; n++) b[al()] = serie(1);
  return b;
}
const nivelReal = o => o.c === 'concha' ? MINI_CONCHAS[o.l - 1] : o.l;
const idMini = o => o.e || `${o.c}_${nivelReal(o)}`;
const nombreMini = o => o.e ? ESPECIALES[o.e].nombre : CADENAS[o.c].niveles[nivelReal(o) - 1][0];
const picMini = o => o.e ? picDe({ t: 'esp', id: o.e }) : pic(idMini(o), CADENAS[o.c].niveles[nivelReal(o) - 1][1]);
// El libro: los flotadores hasta la última llave y las conchas
const LIBRO_MINI = [...Array.from({ length: MINI_FASES[MINI_FASES.length - 1].llave }, (_, k) => ({ c: MINI_SERIE, l: k + 1 })),
  ...MINI_CONCHAS.map((_, k) => ({ c: 'concha', l: k + 1 }))];
const totalMini = () => LIBRO_MINI.length;
const porCobrarLibro = () => LIBRO_MINI.filter(o => S.mini.vistos.includes(idMini(o)) && !S.mini.cob.includes(idMini(o)));
function verMini(o) {  // anota lo descubierto (para el libro)
  if (!o || !o.c) return false;
  const M = S.mini, id = idMini(o);
  if (M.vistos.includes(id)) return false;
  M.vistos.push(id); return true;
}
// Qué sale al unir dos iguales (null = ya no sube más)
function siguienteMini(A) {
  if (A.e) return ESPECIALES[A.e].une ? { e: ESPECIALES[A.e].une } : null;
  if (A.c === 'concha') return A.l < MINI_CONCHAS.length ? { c: 'concha', l: A.l + 1 } : null;
  return A.l < faseMini().llave ? { c: A.c, l: A.l + 1 } : null;
}
const igualesMini = (A, B) => A.e ? A.e === B.e : !B.e && A.c === B.c && A.l === B.l;
// Multiplicadores que se pueden usar en esta fase (nunca uno que saque la llave de un toque)
const multisMini = () => MINI_MULTI.filter(n => Math.log2(n) + 1 < faseMini().llave);
function cobrarExtrasMini(lista) {
  const r = {};
  lista.forEach(o => { if (!o || !o.e) return; const e = ESPECIALES[o.e];
    if (e.energia || e.monedas || e.diamantes) ['energia', 'monedas', 'diamantes'].forEach(k => { if (e[k]) r[k] = (r[k] || 0) + e[k]; });
    else S.regalos.push({ t: 'esp', id: o.e }); });
  darPremio(r); return r;
}
function celdaMini(o, i) {
  if (!o) return `<div class="mc" data-i="${i}"></div>`;
  if (o.gen) { const F = faseMini(), M = S.mini;
    return `<div class="mc gen" data-i="${i}">${pic(F.gen, GENERADORES[F.gen].emo)}<b>${M.reserva.length ? '🎒' + M.reserva.length : '×' + M.multi}</b></div>`; }
  if (o.arena) return `<div class="mc arena" data-i="${i}"></div>`;
  const cls = o.atr ? ' atr' : o.e ? ' esp' : o.c === 'concha' ? ' concha' : o.l === faseMini().llave - 1 ? ' casi' : '';
  return `<div class="mc${cls}" data-i="${i}">${picMini(o)}</div>`;
}
const cadenaMini = (lista, fin) => lista.map(o => `<span class="${S.mini.vistos.includes(idMini(o)) ? '' : 'no'}">${picMini(o)}</span>`).join('') + fin;
function abrirMini() {
  const M = miniActual(), p = periodo(MINI_DIAS);
  M.b.forEach(o => { if (o && !o.arena) verMini(o); });  // lo que ya está a la vista cuenta para el libro
  const pend = porCobrarLibro().length;
  const fases = MINI_FASES.map((_, k) => `<span class="${k + 1 < M.fase ? 'ya' : k + 1 === M.fase ? 'hoy' : ''}">${k + 1 < M.fase ? '🔑' : k + 1}</span>`).join('');
  const libroB = `<button class="mLibroB" data-mlibro="1">📖 <b id="mCol">${M.vistos.length}/${totalMini()}</b>${pend ? '<i>!</i>' : ''}</button>`;
  if (M.fase > MINI_FASES.length) {
    $('panel').innerHTML = `<div class="caja mini"><button class="cerrar" title="Cerrar">✕</button><h2>Tesoros de la marea</h2>
      <div class="mFase"><div class="dots">${fases}</div>${libroB}</div>
      <div class="mFin">${pic('cofre_girasol', '🧰')}<b>¡Encontraste todos los tesoros!</b>Vuelve en ${tiempoCorto(p.fin - Date.now())}: llega una marea nueva con más tesoros.</div></div>`;
    return $('panel').classList.add('ver');
  }
  const F = faseMini(), top = { c: MINI_SERIE, l: F.llave };
  const serie = Array.from({ length: F.llave }, (_, k) => ({ c: MINI_SERIE, l: k + 1 })), conchas = MINI_CONCHAS.map((_, k) => ({ c: 'concha', l: k + 1 }));
  $('panel').innerHTML = `<div class="caja mini"><button class="cerrar" title="Cerrar">✕</button><h2>Tesoros de la marea</h2>
    <div class="mFase"><div class="dots">${fases}</div>${libroB}<span>⏱ ${tiempoCorto(p.fin - Date.now())}</span></div>
    <div class="mObj">${picMini(top)}<div><b>Fase ${M.fase} de ${MINI_FASES.length}</b>Une flotadores hasta «${nombreMini(top)}» y saca la llave 🔑</div></div>
    <div class="mCadena" id="mCadena">${cadenaMini(serie, '<span class="llave">🔑</span>')}</div>
    <div class="mCadena conchas" id="mConchas">${M.perla ? '<span class="perlaYa">🐚 ¡Concha con perla lista!</span>' : cadenaMini(conchas, `<span class="llave">${pic('cofre_dorado', '🧰')}</span>`)}</div>
    <div id="mTab"></div>
    <div class="mAbajo"><span class="mGotas">💧 <b id="mGotas">${S.gotas || 0}</b></span><button class="mMulti" data-mmulti="1" title="Multiplicador">×<b id="mMulti">${M.multi}</b></button>
      <span class="mInfo" id="mInfo">${M.reserva.length ? `Toca el generador: primero salen tus ${M.reserva.length} piezas de la reserva 🎒` : `Toca el generador: ×${M.multi} gasta ${M.multi} 💧`}</span>
      <button class="mComprar" data-mcomprar="1">+${MINI_COMPRA.gotas} 💧<br>${MINI_COMPRA.diamantes} ${pic('icono_diamante', '💎')}</button></div></div>`;
  $('panel').classList.add('ver');
  if (!multisMini().includes(M.multi)) M.multi = 1;
  dibujarMini(); ajustarMini();
  if (M.b.some(o => o && o.c === MINI_SERIE && !o.arena && !o.atr && o.l >= F.llave)) setTimeout(faseLista, 500);
}
function dibujarMini() {
  const t = $('mTab'); if (!t || !S.mini) return;
  const M = S.mini;
  parchar(t, M.b.map(celdaMini));
  $('mGotas').textContent = S.gotas || 0;
  $('mMulti').textContent = M.multi;
  $('mCol').textContent = `${M.vistos.length}/${totalMini()}`;
  const F = faseMini(); if (!F) return;
  [...$('mCadena').children].forEach((el, k) => { if (k < F.llave) el.className = M.vistos.includes(`${MINI_SERIE}_${k + 1}`) ? '' : 'no'; });
  if (!M.perla) [...$('mConchas').children].forEach((el, k) => { if (k < MINI_CONCHAS.length) el.className = M.vistos.includes(idMini({ c: 'concha', l: k + 1 })) ? '' : 'no'; });
}
// Si la ventana no cabe en la pantalla, el tablerito se achica lo justo (así nunca hay que desplazar mientras se arrastra)
function ajustarMini() {
  const t = $('mTab'), caja = t && t.closest('.caja'); if (!caja) return;
  t.style.width = '';
  const sobra = caja.scrollHeight - caja.clientHeight;
  if (sobra > 0) { t.style.width = Math.max(180, t.offsetWidth * (t.offsetHeight - sobra - 2) / t.offsetHeight) + 'px'; t.style.margin = '0 auto'; }
}
const mcEl = i => $('mTab')?.children[i];
function mMarca(i, cls) { const c = mcEl(i); if (!c) return; c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls); }
function mInfo(t) { const el = $('mInfo'); if (el) el.innerHTML = t; }
// La casilla libre más cerca de una casilla (-1 si no hay)
function libreCercaMini(desde) {
  const r0 = Math.floor(desde / MINI_COLS), c0 = desde % MINI_COLS; let mejor = -1, dist = 1e9;
  S.mini.b.forEach((o, i) => { if (o) return; const d = Math.hypot(Math.floor(i / MINI_COLS) - r0, i % MINI_COLS - c0) + Math.random() * .3; if (d < dist) { dist = d; mejor = i; } });
  return mejor;
}
function mGenerar() {
  const M = S.mini, F = faseMini(); if (!F) return;
  const lugar = libreCercaMini(MINI_GEN);
  if (lugar < 0) { SON.error(); mMarca(MINI_GEN, 'sacude'); return mInfo('¡No hay espacio! Une cosas iguales'); }
  let o, txt;
  if (M.reserva.length) { o = M.reserva.shift(); txt = `De tu reserva 🎒 ${M.reserva.length ? `(quedan ${M.reserva.length})` : '(ya no queda)'}`; }
  else {
    const n = M.multi;
    if ((S.gotas || 0) < n) { SON.error(); mMarca(MINI_GEN, 'sacude');
      return mInfo(S.gotas > 0 ? `Te faltan gotas para ×${n}: baja el multiplicador` : '¡Sin gotas! 💧 Sirve pedidos para ganar más'); }
    S.gotas -= n;
    const l = Math.log2(n) + 1, extra = Math.random() < MINI_NIVEL2 && l + 1 < F.llave ? 1 : 0;
    o = { c: MINI_SERIE, l: l + extra };
  }
  M.b[lugar] = o; const nuevo = verMini(o);
  SON.sale(); dibujarMini(); mMarca(lugar, 'pop'); mMarca(MINI_GEN, 'aprieta');
  mInfo(nuevo ? `¡Nuevo! ${nombreMini(o)} ✨ ${verLibro()}` : txt || `${nombreMini(o)}${o.c === MINI_SERIE ? ` (${o.l} de ${F.llave})` : ''}`);
  guardar();
}
const verLibro = () => porCobrarLibro().length ? '· premio en el 📖' : '';
// Unir al lado de la arena la destapa: sale lo que escondía
function destaparMini(b) {
  const M = S.mini, r = Math.floor(b / MINI_COLS), c = b % MINI_COLS, dest = [];
  [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([y, x]) => {
    if (y < 0 || x < 0 || y >= MINI_FILAS || x >= MINI_COLS) return;
    const j = y * MINI_COLS + x, q = M.b[j];
    if (q && q.arena) { M.b[j] = q.x; verMini(q.x); dest.push(j); }
  });
  return dest;
}
function mSoltar(a, b) {
  const M = S.mini, A = M.b[a], B = M.b[b], F = faseMini();
  if (a === b || !A || A.gen || A.arena || A.atr) return dibujarMini();
  if (B && (B.gen || B.arena)) { SON.error(); mMarca(b, 'sacude'); return dibujarMini(); }
  const o = B && igualesMini(A, B) ? siguienteMini(A) : null;
  if (o) {
    const libero = !!B.atr;
    M.b[a] = null; M.b[b] = o;
    const nuevo = verMini(o), dest = destaparMini(b);
    // Unir flotadores grandes a veces suelta una concha (al lado, o a la reserva si no hay espacio)
    let concha = null;
    if (o.c === MINI_SERIE && o.l >= 3 && !M.perla && Math.random() < MINI_CONCHA_PROB) {
      concha = { c: 'concha', l: Math.min(MINI_CONCHAS.length - 1, Math.max(1, o.l - 3)) };
      const j = libreCercaMini(b); if (j >= 0) { M.b[j] = concha; dest.push(j); } else M.reserva.push(concha);
      verMini(concha);
    }
    SON.une(Math.min(o.l || 1, 9)); dibujarMini(); mMarca(b, 'pop'); dest.forEach(j => mMarca(j, 'pop'));
    if (dest.length) SON.sorpresa();
    const paso = o.c === MINI_SERIE ? ` (${o.l} de ${F.llave})` : '';
    mInfo(o.c === MINI_SERIE && o.l >= F.llave ? `¡${nombreMini(o)}! 🔑 ¡Sacaste la llave!`
      : o.c === 'concha' && o.l >= MINI_CONCHAS.length ? `¡${nombreMini(o)}! 🐚 ¡Completaste las conchas!`
      : (libero ? '¡La sacaste de la arena! ' : '') + (nuevo ? `¡Nuevo! ${nombreMini(o)} ✨${paso} ${verLibro()}` : `${nombreMini(o)}${paso}`) + (concha ? ' · ¡salió una concha! 🐚' : ''));
    if (o.c === MINI_SERIE && o.l >= F.llave) setTimeout(faseLista, 700);
    if (o.c === 'concha' && o.l >= MINI_CONCHAS.length) setTimeout(() => perlaLista(b), 700);
  } else if (B && B.atr) { SON.error(); mMarca(b, 'sacude'); mInfo('Está medio enterrada: tráele una igual para sacarla'); return dibujarMini(); }
  else if (!B) { M.b[b] = A; M.b[a] = null; dibujarMini(); }
  else { M.b[b] = A; M.b[a] = B; dibujarMini(); }
  guardar();
}
// Tocar una moneda, energía, diamante o cofre del tablerito: se cobra
function recogerMini(i) {
  const M = S.mini, o = M.b[i]; if (!o || !o.e) return;
  M.b[i] = null; const r = cobrarExtrasMini([o]);
  SON.monedas(); dibujarMini(); dibujar(); guardar();
  mInfo(Object.keys(r).length ? `¡${textoPremio(r)}!` : `${ESPECIALES[o.e].nombre}: está en tu caja de regalos 🎁`);
}
// La segunda colección completa: la Concha con perla se cambia por su premio
function perlaLista(i) {
  const M = S.mini, o = M.b[i]; if (!o || o.c !== 'concha' || o.l < MINI_CONCHAS.length) return;
  M.b[i] = null; M.perla = true; darPremio(MINI_PERLA); SON.cofre(); guardar(); dibujar();
  aviso(`¡Concha con perla! 🐚<br>${textoPremio(MINI_PERLA)}`);
  abrirMini();
}
function faseLista() {
  const M = S.mini, F = faseMini(); if (!F) return;
  const k = M.b.findIndex(o => o && o.c === MINI_SERIE && !o.arena && !o.atr && o.l >= F.llave); if (k < 0) return;
  M.b[k] = null;
  // Lo que sobra a la vista pasa a la reserva (lo más alto sale primero)
  const pasa = M.b.filter(o => o && !o.gen && !o.arena && !o.atr).sort((x, y) => (y.e ? 0 : y.l) - (x.e ? 0 : x.l));
  darPremio(F.premio); M.fase++;
  const ultima = M.fase > MINI_FASES.length;
  let extra = '';
  if (ultima) { const r = cobrarExtrasMini([...pasa, ...M.reserva]); M.reserva = []; M.b = []; if (Object.keys(r).length) extra = `<br>Lo que quedó en el tablero: ${textoPremio(r)}`; }
  else { M.reserva.push(...pasa); M.b = tableroMini(M.fase); if (M.reserva.length) extra = `<br>Tus ${M.reserva.length} piezas sueltas pasan a la reserva 🎒: salen primero del generador.`; }
  SON.cofre(); guardar(); dibujar();
  $('panel').innerHTML = `<div class="caja mini"><h2>${ultima ? '¡Tesoros completos!' : `¡Fase ${M.fase - 1} lista!`}</h2>
    <div class="mFin">${picMini({ c: MINI_SERIE, l: F.llave })}<b>🔑 ¡Abriste el cofre de la fase!</b></div>
    <div class="premioFase">${picsPremio(F.premio).map(([h, n]) => `<span>${h}${n ? `<b>${n}</b>` : ''}</span>`).join('')}</div>
    <div class="nota">${textoPremio(F.premio)}${F.premio.id ? '<br>(lo que no es energía, monedas o diamantes está en tu caja de regalos 🎁)' : ''}${extra}</div>
    <button class="ajuste" data-mseguir="1">${ultima ? '¡Genial!' : `¡A la fase ${M.fase}!`}</button></div>`;
  chispas(-1, $('panel').querySelector('.mFin').getBoundingClientRect());
}
// El libro: cada cosa descubierta trae un premio que se cobra una vez
function abrirLibroMini() {
  const M = miniActual(), pend = porCobrarLibro();
  const precio = r => picsPremio(r).map(([h, n]) => `${h}<b>${n}</b>`).join('');
  const item = o => { const id = idMini(o), visto = M.vistos.includes(id), r = MINI_LIBRO(o.c, o.l);
    const fin = M.cob.includes(id) ? '<span class="hecho">✔</span>' : visto ? `<button class="cobrar" data-mcob="${id}">${precio(r)}</button>` : `<span class="lPremio">${precio(r)}</span>`;
    return `<div class="lItem${visto ? '' : ' no'}">${picMini(o)}<small>${visto ? nombreMini(o) : '¿…?'}</small>${fin}</div>`; };
  $('panel').innerHTML = `<div class="caja mini libro"><button class="cerrar" title="Cerrar">✕</button><h2>Libro de tesoros</h2>
    <div class="sub">${M.vistos.length} de ${totalMini()} descubiertos · cada cosa nueva trae un premio</div>
    ${pend.length > 1 ? `<button class="ajuste" data-mcobtodo="1">¡Cobrar todo! (${pend.length})</button>` : ''}
    <h3>Flotadores</h3><div class="lGrid">${LIBRO_MINI.filter(o => o.c === MINI_SERIE).map(item).join('')}</div>
    <h3>Conchas</h3><div class="lGrid">${LIBRO_MINI.filter(o => o.c === 'concha').map(item).join('')}</div>
    <button class="ajuste" data-mseguir="1">Volver al tablero</button></div>`;
  $('panel').classList.add('ver');
}
function cobrarLibroMini(ids, rect) {
  const M = S.mini, r = {};
  ids.forEach(id => { const o = LIBRO_MINI.find(x => idMini(x) === id);
    if (!o || !M.vistos.includes(id) || M.cob.includes(id)) return;
    M.cob.push(id); const p = MINI_LIBRO(o.c, o.l); darPremio(p); Object.entries(p).forEach(([k, v]) => r[k] = (r[k] || 0) + v); });
  SON.monedas(); guardar(); dibujar(); abrirLibroMini(); if (rect) chispas(-1, rect);
  if (Object.keys(r).length) aviso(`¡Premio del libro! 📖<br>${textoPremio(r)}`);
}
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-mcob]'); if (c) return cobrarLibroMini([c.dataset.mcob], c.getBoundingClientRect());
  const t = e.target.closest('[data-mcobtodo]'); if (t) return cobrarLibroMini(porCobrarLibro().map(idMini), t.getBoundingClientRect());
  if (e.target.closest('[data-mlibro]')) { SON.toc(); return abrirLibroMini(); }
  if (e.target.closest('[data-mmulti]')) {
    const M = S.mini, ns = multisMini(); M.multi = ns[(ns.indexOf(M.multi) + 1) % ns.length]; SON.toc(); guardar(); dibujarMini();
    return mInfo(M.multi === 1 ? '×1: cada toque gasta 1 💧' : `×${M.multi}: gasta ${M.multi} 💧 y saca de una vez «${nombreMini({ c: MINI_SERIE, l: Math.log2(M.multi) + 1 })}»`);
  }
});
// Arrastrar en el tablerito (el dedo lleva una copia; al soltar se une, se mueve o se cambia de lugar). Tocar cobra monedas y demás
let mArr = null, noCerrarHasta = 0;
$('panel').addEventListener('pointerdown', e => {
  const c = e.target.closest('#mTab .mc'); if (!c) return;
  const i = +c.dataset.i, o = S.mini.b[i];
  if (!o) return;
  if (o.gen) return mGenerar();
  if (o.arena) { mMarca(i, 'sacude'); return mInfo('Arena: une algo al lado para destaparla 🏖️'); }
  if (o.atr) { mMarca(i, 'sacude'); return mInfo(`${nombreMini(o)} medio enterrada: tráele una igual para sacarla`); }
  e.preventDefault();
  const r = c.getBoundingClientRect();
  mArr = { i, x0: e.clientX, y0: e.clientY, movio: false, tam: r.width };
  mInfo(o.e ? `${nombreMini(o)}: tócala para cobrarla${ESPECIALES[o.e].une ? ' o une 2 iguales' : ''}` : o.c === 'concha' ? `${nombreMini(o)} (${o.l} de ${MINI_CONCHAS.length} conchas)` : `${nombreMini(o)} (${o.l} de ${faseMini().llave})`);
});
addEventListener('pointermove', e => {
  if (!mArr) return;
  if (!mArr.movio && Math.hypot(e.clientX - mArr.x0, e.clientY - mArr.y0) < 6) return;
  if (!mArr.movio) {
    mArr.movio = true;
    const f = mArr.f = document.createElement('div'); f.className = 'mFantasma';
    f.style.width = f.style.height = mArr.tam + 'px'; f.style.fontSize = mArr.tam * .7 + 'px';
    f.innerHTML = picMini(S.mini.b[mArr.i]); document.body.appendChild(f);
    mcEl(mArr.i)?.classList.add('lleva');
  }
  mArr.f.style.left = e.clientX + 'px'; mArr.f.style.top = e.clientY + 'px';
});
addEventListener('pointerup', e => {
  if (!mArr) return;
  const a = mArr; mArr = null;
  if (!a.movio) { if (S.mini.b[a.i]?.e) recogerMini(a.i); return; }
  a.f.remove(); noCerrarHasta = Date.now() + 400;
  const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('#mTab .mc');
  if (!c) return dibujarMini();
  mSoltar(a.i, +c.dataset.i);
});
addEventListener('pointercancel', () => { if (mArr) { mArr.f && mArr.f.remove(); mArr = null; dibujarMini(); } });
$('tarjMini').addEventListener('click', () => {
  if (S.nivel < MINI_DESDE) { SON.error(); return aviso(`Tesoros de la marea 🐚<br>Se abre en el nivel ${MINI_DESDE}`); }
  SON.toc(); abrirMini();
});

// ---------- Pase de temporada: cada PASE_COSTO de experiencia abren un premio ----------
function paseActual() {
  const p = periodo(PASE_DIAS);
  if (!S.pase || S.pase.t !== p.id) S.pase = { t: p.id, pts: 0, cob: [] };
  return S.pase;
}
const escalonPase = () => Math.min(PASE.length, Math.floor(paseActual().pts / PASE_COSTO));
const porCobrarPase = () => { const P = paseActual(), e = escalonPase(); return Array.from({ length: e }, (_, k) => k + 1).filter(k => !P.cob.includes(k)); };
function sumarPase(x) {
  const antes = escalonPase(); paseActual().pts += x;
  if (escalonPase() > antes) { const b = $('tarjPase'); b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); }
}
function abrirPase() {
  const P = paseActual(), e = escalonPase(), p = periodo(PASE_DIAS), cob = porCobrarPase();
  const en = P.pts - e * PASE_COSTO, pct = e >= PASE.length ? 100 : Math.round(100 * en / PASE_COSTO);
  const filas = PASE.map((r, k) => {
    const n = k + 1, listo = n <= e, hecho = P.cob.includes(n);
    const regs = picsPremio(r).map(([h, q]) => `<span>${h}${q ? `<small>${q}</small>` : ''}</span>`).join('');
    const fin = hecho ? '<span class="hecho">✔</span>' : listo ? `<button class="cobrar" data-pase="${n}">¡Cobrar!</button>` : '<span class="candado">🔒</span>';
    const barra = n === e + 1 ? `<div class="barraR"><i style="width:${pct}%"></i><b>${en}/${PASE_COSTO}</b></div>` : '';
    return `<div class="paradaN${n === e + 1 ? ' prox' : ''}${hecho ? ' cobrado' : ''}${listo && !hecho ? ' listo' : ''}${n % 10 === 0 ? ' grande' : ''}" data-n="${n}"><span class="est">${estrellaSVG}<b>${n}</b></span><div class="regs">${barra}${regs}</div>${fin}</div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>Pase de temporada</h2>
    <div class="sub">Termina en ${tiempoCorto(p.fin - Date.now())} · cada ${PASE_COSTO} ${xpT()} de experiencia abren un premio</div>
    ${cob.length > 1 ? `<button class="ajuste" data-pasetodo="1">¡Cobrar todo! (${cob.length})</button>` : ''}
    <div class="camino pase">${filas}</div>
    <div class="nota">La experiencia se gana sirviendo pedidos y arreglando la cafetería. Al terminar la temporada empieza otra con premios nuevos.</div></div>`;
  $('panel').classList.add('ver');
  const ir = $('panel').querySelector('.paradaN.listo') || $('panel').querySelector('.paradaN.prox');
  if (ir) ir.scrollIntoView({ block: 'center' });
}
$('tarjPase').addEventListener('click', () => { SON.toc(); abrirPase(); });
function cobrarPase(ns, rect) {
  const P = paseActual(), r = {};
  ns.forEach(n => { if (P.cob.includes(n) || n > escalonPase()) return; P.cob.push(n); darPremio(PASE[n - 1]);
    Object.entries(PASE[n - 1]).forEach(([k, v]) => { if (typeof v === 'number') r[k] = (r[k] || 0) + v; else if (k === 'id') r.id = r.id ? r.id : v; else r[k] = v; }); });
  SON.monedas(); dibujar(); abrirPase(); if (rect) chispas(-1, rect);
  aviso(`¡Premio del pase! 🎟️<br>${textoPremio(r)}${ns.length > 1 ? '<br><small>Los cofres están en tu caja de regalos 🎁</small>' : ''}`);
}
$('panel').addEventListener('click', e => {
  const a = e.target.closest('[data-pase]'); if (a) return cobrarPase([+a.dataset.pase], a.getBoundingClientRect());
  const t = e.target.closest('[data-pasetodo]'); if (t) return cobrarPase(porCobrarPase(), t.getBoundingClientRect());
  if (e.target.closest('[data-mseguir]')) { SON.toc(); return abrirMini(); }
  if (e.target.closest('[data-mcomprar]')) {
    if (S.diamantes < MINI_COMPRA.diamantes) { SON.error(); return mInfo(`Te faltan ${MINI_COMPRA.diamantes - S.diamantes} 💎`); }
    S.diamantes -= MINI_COMPRA.diamantes; S.gotas = (S.gotas || 0) + MINI_COMPRA.gotas; SON.monedas(); guardar(); dibujar(); dibujarMini();
    return mInfo(`+${MINI_COMPRA.gotas} 💧 ¡A seguir uniendo!`);
  }
});

// Al abrir, poco a poco se cargan todos los dibujos: así nada sale primero como emoji, y quedan guardados para jugar sin internet
function precalentar() {
  const ids = [...Object.entries(CADENAS).flatMap(([c, x]) => x.niveles.map((_, k) => `${c}_${k + 1}`)), ...Object.keys(GENERADORES),
    ...Object.keys(ESPECIALES).filter(id => !/^(energia|diamante)_\d$/.test(id)), ...CLIENTES.map(c => c.id),
    'ventana_marco', 'ventana_estrella', 'ventana_aviso', 'ventana_casilla', 'boton_verde', 'aviso_minijuego', 'toldo', 'fondo_marina', 'mostrador_teca', 'ventana_cinta', 'boton_cerrar', 'boton_precio', 'pestana_on', 'pestana_off', 'tarjeta_producto', 'barra_capsula', 'marco_foto', 'boton_tienda', 'boton_redondo'].map(archivoDe).filter(Boolean);
  let k = 0;
  const sig = () => {
    if (k >= ids.length) return;
    const im = new Image();
    im.onload = im.onerror = sig;
    im.src = ids[k++];
  };
  for (let n = 0; n < 6; n++) sig();
}

// ---------- Inicio ----------
S = cargar();
llenarPedidos();
pintarAvatar();
$('tienda').innerHTML = pic('icono_tienda', '🛒');
$('icoCarita').innerHTML = pic('icono_carita', '😊');
$('icoEnergia').innerHTML = pic('icono_energia', '⚡');
$('icoMoneda').innerHTML = pic('icono_moneda', '🪙');
$('icoDiamante').innerHTML = pic('icono_diamante', '💎');
dibujarDeco(); dibujar(); medir();
$('tareasBtn').innerHTML = pic('icono_tareas', '📋') + '<small>Tareas</small>';
$('modoBtn').innerHTML = pic('boton_taladro', '🛠️');
$('batidorBtn').innerHTML = pic('boton_batidor', '🥄');
document.body.appendChild($('fantasma'));  // fuera del juego agrandado: sigue al dedo en coordenadas de pantalla
document.documentElement.style.setProperty('--cols', COLS);
escalar(); addEventListener('resize', escalar);
new ResizeObserver(medir).observe($('zona'));
if (document.fonts) document.fonts.ready.then(medir);
setInterval(() => {
  const antes = S.energia; dibujarBarra(); if (S.energia !== antes) guardar();
  revisarPrisa();
  document.querySelectorAll('[data-cofre]').forEach(el => { const o = S.b[+el.dataset.cofre]; if (esCofre(o)) el.textContent = etqCofre(o); });
}, 1000);
mostrarPremio();
// Como app instalada: guarda una copia para jugar sin internet y pide que el teléfono no borre la partida
if ('serviceWorker' in navigator && isSecureContext) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Si un dibujo cambió en internet, el service worker avisa y se cambia en pantalla sin recargar
  navigator.serviceWorker.addEventListener('message', e => {
    if (!e.data || e.data.tipo !== 'dibujoNuevo') return;
    const ruta = new URL(e.data.url).pathname;
    document.querySelectorAll('img').forEach(im => { const u = new URL(im.src, location.href); if (u.pathname === ruta) { u.searchParams.set('n', Date.now()); im.src = u.href; } });
  });
}
try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {}
// Versión nueva: al abrir el juego y cada vez que se vuelve a él, pregunta a internet qué versión hay.
// Si es otra, guarda la partida y recarga sola (una sola vez por versión, para no quedarse recargando).
let ultimaRevision = 0;
function revisarVersion() {
  if (!navigator.onLine || Date.now() - ultimaRevision < 30000) return;
  ultimaRevision = Date.now();
  // La versión vive en config.js: se pide ese archivo (sin copia guardada) y se compara
  fetch('config.js', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
    const v = (t.match(/const VERSION = '([^']*)'/) || [])[1];
    if (!v || v === VERSION || sessionStorage.getItem('recargaPara') === v) return;
    sessionStorage.setItem('recargaPara', v); guardar(); location.reload();
  }).catch(() => {});
}
revisarVersion();
document.addEventListener('visibilitychange', () => { if (!document.hidden) revisarVersion(); });
// ---------- Pantalla de inicio: el estudio, la portada (dibujo de la usuaria) con la barra de carga y luego se abre en la cafetería (como el original) ----------
(async () => {
  const c = $('carga'), barra = c.querySelector('.barraC i'), txt = c.querySelector('.barraC b'),
    lento = matchMedia('(prefers-reduced-motion:reduce)').matches;
  c.querySelector('.verC').textContent = 'v' + VERSION.split(' ')[0];
  // La cafetería se arma detrás de la portada, así sus dibujos ya se van cargando
  $('app').classList.add('cafe'); dibujarCafe(); camara(true);
  await espera(lento ? 300 : 700);
  c.querySelector('.estudio').classList.add('fuera');
  // La barra sigue a los dibujos que de verdad ya cargaron (dura al menos 2 s; si algo tarda más de 10 s, sigue igual)
  const t0 = performance.now(); let p = 0;
  await new Promise(fin => (function paso() {
    const imgs = [...document.images], real = imgs.length ? imgs.filter(i => i.complete).length / imgs.length : 1, t = (performance.now() - t0) / 1000;
    const tope = t > 8 ? 1 : Math.min(real, t / (lento ? .3 : 1.2));
    p += (tope - p) * .2; if (tope - p < .004) p = tope;
    barra.style.width = p * 100 + '%';
    txt.textContent = Math.floor(p * 100) + '%';
    if (p >= 1) fin(); else setTimeout(paso, 33);
  })());
  await espera(250);
  c.classList.add('fuera');
  if (!lento) $('cafeVista').animate([{ scale: '1.05', opacity: .7 }, { scale: '1', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.3,1)' });
  setTimeout(() => c.remove(), 500);
  // Regalo del día (si es el primer rato de hoy) y, por detrás, el resto de los dibujos
  setTimeout(() => { revisarRacha(); precalentar(); }, 300);
  bajarNube();
  { let m = ''; try { m = sessionStorage.getItem('cafeteria_msg'); sessionStorage.removeItem('cafeteria_msg'); } catch (e) {} if (m) setTimeout(() => aviso(m), 900); }
})();
// Al volver a la app (otro día o después de un rato): regalo del día, metas nuevas y la energía al día
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('carga')) { revisarRacha(); dibujar(); } });
