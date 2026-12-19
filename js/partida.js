// La Cafetería · la partida: estado, guardado y migraciones, energía y pedidos.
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
// Fotos para elegir: la protagonista y los mismos clientes del mostrador (con sus dibujos). Majo clienta no: Majo ya es la primera
const AVATARES = [JUGADORA, ...CLIENTES.filter(c => c.id !== 'majo')];
// Solo salen los del ELENCO (v3.63): una foto guardada de alguien que está pendiente se ve como Majo (y vuelve sola cuando entre al elenco)
const personaDe = k => { const a = AVATARES[k]; return a && ELENCO.includes(a.id) ? a : JUGADORA; };
// La encargada (v3.01): quien está en la foto del perfil atiende la cafetería y no llega como cliente.
// Si la encargada es otra persona, Majo llega como clienta (id 'majo' en CLIENTES)
const encargado = () => personaDe((S.perfil || {}).avatar).id;
const clientesPosibles = () => { const e = encargado(); return ELENCO.filter(id => id !== e).map(id => CLIENTES.findIndex(c => c.id === (id === 'jugadora' ? 'majo' : id))); };
// Marcos de la foto: el mismo aro dibujado (imagenes/marco_foto) en 4 colores, con el fondo de la foto a juego
const MARCOS = [
  { fondo: '#8fb8ff', filtro: 'none' },                                // dorado
  { fondo: '#a8e58a', filtro: 'hue-rotate(65deg) saturate(1.15)' },   // verde
  { fondo: '#c9a4ff', filtro: 'hue-rotate(225deg) saturate(1.1)' },   // morado
  { fondo: '#ffb08a', filtro: 'hue-rotate(-38deg) saturate(1.35)' },  // coral
];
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
  const pedidos = [{ items: [{ c: 'cafe', l: 2 }], monedas: 8, xp: 2, q: 14 }, null];  // q: quién lo pide (en CLIENTES)
  return { b, energia: ENERGIA_MAX, recarga: Date.now(), monedas: 0, xp: 0, nivel: 1, pedidos, sel: -1, vistos: {}, tuto: GUIA_ACTIVA ? 0 : -1, ...(GUIA_ACTIVA ? { consejos: [] } : {}), premios: 0, regalos: [], tarea: 0, dia: 1, diaProg: 0, obra: obraNueva(), logros: logrosNuevos(), diamantes: 0, perfil: nuevoPerfil(), albumBahia: [], turbo: 1, feliz: 0, max7: true, pan15: true, soloNuevas: true, genUne: true, mar: true, cafe14: true, res: nuevaRonda(0), inv: [], invEsp: INV_GRATIS, mascota: null, regNv: 0, album: albumNuevo(), paq: { ...paqNuevo(), inicio: true } };
}
// La cafetería que se construye (v2.68): al empezar, un cuartico vacío de 5 × 4 m con piso de madera, 3 ventanas y la puerta, en el terreno '1,2'.
// parcelas: terrenos de 8 × 8 m que son tuyos ('columna,fila'); compras: cuántos compraste; paredes: 'u,v,a' (a lo largo de u) o 'u,v,b' (a lo largo de v)
// → { c: color, a: 'puerta' o 'ventana' }; pisos: 'u,v' → piso; cosas: muebles { n, id, u, v, g: giro, e: color }; sig: número del próximo mueble.
// intro: ya vio la bienvenida; devuelto: monedas que se le devolvieron de las tareas viejas (sale en la bienvenida)
const CUARTO = { u0: 10, u1: 15, v0: 18, v1: 22 };
function obraNueva() {
  const E = { parcelas: ['1,2'], compras: 0, paredes: {}, pisos: {}, cosas: [], sig: 1 }, { u0, u1, v0, v1 } = CUARTO;
  for (let u = u0; u < u1; u++) for (let v = v0; v < v1; v++) E.pisos[u + ',' + v] = 'madera';
  for (let u = u0; u < u1; u++) { E.paredes[`${u},${v0},a`] = { c: 'crema' }; E.paredes[`${u},${v1},a`] = { c: 'crema' }; }
  for (let v = v0; v < v1; v++) { E.paredes[`${u0},${v},b`] = { c: 'crema' }; E.paredes[`${u1},${v},b`] = { c: 'crema' }; }
  E.paredes[`11,${v0},a`].a = 'ventana'; E.paredes[`13,${v0},a`].a = 'ventana'; E.paredes[`${u0},19,b`].a = 'ventana';
  E.paredes[`12,${v1},a`].a = 'puerta';
  return E;
}
// Nube (NUBE_URL en config.js): la partida también se guarda en internet con correo y clave, para seguir en cualquier aparato.
// localStorage 'cafeteria_nube' = { correo, token, rev (última versión de la nube que tiene este aparato), sucio (hay cambios sin subir) }
const NUBE = 'cafeteria_nube';
let nube = (() => { try { return NUBE_URL && !DIA_PRUEBA && JSON.parse(localStorage.getItem(NUBE)) || null; } catch (e) { return null; } })();
let recargando = false, tSubir = 0;  // recargando: se está cambiando a la partida de la nube; no se guarda encima
function guardar() {
  if (recargando || DIA_PRUEBA || VISITA) return;   // con ?dia= y de visita solo se mira
  try { S.formato = FORMATO_PARTIDA; puntosSemana(); localStorage.setItem(GUARDADO, JSON.stringify(S)); } catch (e) {}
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
  try { const g = JSON.parse(texto); if (g && g.b && (g.b.length === 63 || g.b.length === 64)) { g.regalos = g.regalos || []; cambiarTablero(g); g.vistos = g.vistos || {}; g.tuto = GUIA_ACTIVA && g.tuto < GUIA.length ? g.tuto : -1; g.premios = g.premios || 0; g.regalos = g.regalos || []; g.tarea = g.tarea || 0; g.dia = g.dia || 1; g.diaProg = g.diaProg || 0; g.estilos = g.estilos || {}; g.diamantes = g.diamantes || 0; g.perfil = g.perfil || nuevoPerfil(); if (g.perfil.nombre === 'Jugadora') g.perfil.nombre = 'Majo';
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
    // Formato 5 (v2.68): la cafetería se construye (S.obra). Las tareas viejas ponían adornos: se devuelven las monedas que costaron
    // (también las renovaciones) y las tareas empiezan de nuevo, ahora para construir. Solo si todavía no tiene obra (nunca se devuelve dos veces)
    if (g.formato < 5 && !g.obra) {
      const viejas = [60, 105, 150, 210, 270, 360, 450, 600, 750, 960, 1200, 1440, 1710, 2010, 2340, 2700, 3090, 3510, 3960];
      let n = 0; for (let k = 0; k < (g.tarea || 0); k++) n += k < viejas.length ? viejas[k] : Math.min(12000, 4500 + (k - viejas.length) * 450);
      g.monedas = (g.monedas || 0) + n; g.tarea = 0; delete g.estilos;
      g.obra = obraNueva(); if (n) g.obra.devuelto = n;
    }
    if (!g.obra || !g.obra.paredes) g.obra = obraNueva();
    // Formato 6 (v2.78): logros. Lo que ya había hecho (muebles puestos y tareas) cuenta: esos logros se dan de una vez, con un solo letrero
    if (g.formato < 6 || !g.logros) {
      g.logros = logrosNuevos(); g.logros.muebles = (g.obra.cosas || []).length;
      const ya = revisarLogros(g, true); if (ya.n) g.logros.atrasados = ya;
    }
    // Formato 7 (v3.13): el perrito (S.mascota). Empieza sin perrito: se adopta la primera vez que se abre su Tamagotchi
    if (g.formato < 7 && g.mascota === undefined) g.mascota = null;
    // Formato 8 (v3.19): la perrita ya no crece y tiene tres barras (comida, higiene, felicidad), popó, racha y tienda.
    // Se queda con su nombre; la pancita pasa a comida y el cariño a felicidad; la higiene empieza casi llena
    if (g.formato < 8 && g.mascota) g.mascota = perritaNueva(g.mascota.nombre, g.mascota.pancita, g.mascota.carino, g.mascota.nace);
    // Formato 9 (v3.21): la comida de la perrita se hace en su cocina (S.mascota.tab, un tablerito aparte). Su Bolsa de croquetas y su
    // comida salen del tablero, del inventario y de la caja de regalos y pasan a la cocina (la bolsa, con el nivel más alto que tenía)
    if (g.formato < 9) {
      let genL = 1; const comida = [];
      const toma = o => { if (!o) return false;
        if (o.t === 'gen' && /^croquetas_\d+$/.test(o.id)) { genL = Math.max(genL, +o.id.split('_')[1]); return true; }
        if (o.t === 'obj' && o.c === 'perro') { comida.push({ l: o.l }); return true; }
        return false; };
      g.b = g.b.map(o => toma(o) ? null : o);
      g.inv = (g.inv || []).filter(o => !toma(o)); g.regalos = (g.regalos || []).filter(o => !toma(o));
      if (g.mascota) {
        const t = Array.isArray(g.mascota.tab) ? g.mascota.tab : cocinaNueva(); t[PGEN] = { gen: Math.max((t[PGEN] && t[PGEN].gen) || 1, genL) };
        for (const o of comida) { const i = t.findIndex(x => !x); if (i >= 0) t[i] = o; }
        g.mascota.tab = t; g.mascota.vista = Math.max(g.mascota.vista || 1, ...t.filter(o => o && o.l).map(o => o.l));
      }
    }
    // Formato 10 (v3.42): el juego da menos energía. La que sobraba guardada (había quien tenía 700) queda, una sola vez, en ENERGIA_TOPE_AJUSTE
    if (g.formato < 10 && g.energia > ENERGIA_TOPE_AJUSTE) g.energia = ENERGIA_TOPE_AJUSTE;
    // Formato 11 (v3.45): regalos de nivel (S.regNv, cuántos se abrieron). Las partidas de antes los reciben desde el primero: los de
    // niveles que ya pasaron salen listos para abrir, uno detrás de otro. La semana (S.semana) y el concurso (S.concurso) se arman solos
    if (g.formato < 11) g.regNv = 0;
    // Formato 12 (v3.46): el álbum. Quien ya pasó de su nivel empieza con 2 sobres de regalo
    if (g.formato < 12) { g.album = albumNuevo(); if (g.nivel >= ALBUM.desde) g.album.sobres = 2; }
    // Formato 13 (v3.50): paquetes de oferta (lo comprado y lo ya mostrado)
    if (g.formato < 13) g.paq = paqNuevo();
    // Formato 14 (v3.57): en Tesoros de la marea el generador es el botón grande de abajo; su casilla queda libre
    if (g.formato < 14 && g.mini && Array.isArray(g.mini.b)) g.mini.b = g.mini.b.map(o => o && o.gen ? null : o);
    // Formato 15 (v3.72, el dueño: «los que tienen más de 150 energías que tengan 150, no como regla, si no para ajustar a todos»): otra vez, una sola vez
    if (g.formato < 15 && g.energia > ENERGIA_TOPE_AJUSTE) g.energia = ENERGIA_TOPE_AJUSTE;
    // Formato 16 (v3.77): la camita y el platito de la perrita son muebles como los demás (antes iban aparte, en S.mascota.cosas).
    // Se quedan donde estaban; si ahí ya hay otro mueble, vuelven a lo de ella para ponerlos otra vez
    if (g.formato < 16 && g.mascota) {
      const llena = (u, v) => g.obra.cosas.some(k => { const d = MUEBLES[k.id]; if (!d || d.piso || d.pared || d.techo || d.encima) return false; const [a, b] = k.g % 2 ? [d.tam[1], d.tam[0]] : d.tam; return u >= k.u && u < k.u + a && v >= k.v && v < k.v + b; });
      for (const [id, p] of Object.entries(g.mascota.cosas || {})) if (p && !llena(...p)) g.obra.cosas.push({ n: g.obra.sig++, id: id + '_nani', u: p[0], v: p[1], g: 0, e: 0, p: 0 });
      delete g.mascota.cosas;
    }
    // Formato 17 (v3.82): Nani también tiene sed y sueño, lo que se le elige en su Tienda (estilo) y su cuarto. A la de antes se le suman el agua y la energía (casi llenas) y lo demás queda igual
    if (g.formato < 17 && g.mascota) { const m = g.mascota; m.agua = m.agua ?? 85; m.energia = m.energia ?? 85; m.siesta = m.siesta || 0; m.estilo = { ...ESTILO_NANI, ...m.estilo }; m.cuartos = m.cuartos || []; m.cuarto = m.cuarto || CUARTO_INICIAL; }
    // Formato 18 (v3.88): cartas por temporada en vez del álbum de cromos. Lo de antes se paga una sola vez: el premio de los grupos llenos sin cobrar y,
    // por cada cromo, sus monedas de repetido (ALBUM.viejo). Los sobres se quedan. album.pago lo cuenta un letrero al abrir (js/dias.js)
    if (g.formato < 18) {
      const A = g.album, r = { energia: 0, monedas: 0, diamantes: 0 };
      for (const [grupo, premio, cromos] of ALBUM.viejo) {
        const ids = Object.keys(cromos), n = ids.filter(id => A.c[id]).length;
        for (const id of ids) if (A.c[id]) r.monedas += cromos[id] * ALBUM.repetida;
        if (A.hechos.includes(grupo) || n < (grupo === 'familia' ? Math.min(ids.length - 1, A.fam || 5) : ids.length)) continue;
        for (const k in r) r[k] += premio[k] || 0;
        if (premio.id) g.regalos.push({ t: 'esp', id: premio.id });
      }
      for (const k in r) g[k] += r[k];
      g.album = { ...albumNuevo(), sobres: A.sobres, ...(r.monedas ? { pago: r } : {}) };
    }
    // Formato 19: las seis recompensas antiguas conservan su cobro en la nueva ruta.
    if (g.formato < 19 && g.semana?.cob && !g.semana.fin) {
      g.semana.cob = g.semana.cob.map(k => HITOS_ANTERIORES[k] - 1);
    }
    // Formato 20. Al sustituir seis metas por pedidos, guardar las que ya se habían ganado.
    if (g.formato < 20 && g.semana?.c) {
      const w = g.semana, nv = w.nv || 1;
      const escala = { monedas: Math.max(1,Math.min(1.5,nv/12)), caritas: Math.max(1,Math.min(5,nv/4)),
        resenas: nv < 6 ? 1 : nv < 16 ? 1.4 : nv < 20 ? 1 : nv < 36 ? .8 : .6, tareas: 1 };
      for (const [i,t,m] of [[4,'monedas',200],[12,'caritas',60],[14,'resenas',6],[22,'monedas',600],[24,'tareas',1],[33,'caritas',150]]) {
        const meta = m*escala[t], paso = meta < 30 ? 1 : meta < 200 ? 5 : 50;
        const n = escala[t] === 1 ? m : Math.round(meta/paso)*paso;
        if (w.c[t] >= n && !w.hechos?.includes(i)) (w.anteriores ||= {})[i] = [t,n];
      }
    }
    // El álbum guarda la clave de cada ilustración. S.recuerdos pertenece a los muebles de evento.
    if (g.formato < 21 || !Array.isArray(g.albumBahia)) g.albumBahia = [];
    // if (g.formato < 22) { … } ← aquí van los pasos nuevos, uno por formato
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
  if (S.recarga > ahora) S.recarga = ahora;   // si atrasaron la hora del aparato, no se queda esperando (v3.61)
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
// Las comidas de un pedido de ese tipo, sin repetir lo que ya se pide (yaPedido). La usan los clientes y las cajas de los eventos (v3.69)
function armarComidas(tipo, yaPedido) {
  const r = PEDIDOS_POR_NIVEL.filter(x => S.nivel >= x.desde).pop();
  const [lo, hi] = DIFICULTAD.filter(x => S.nivel >= x.desde).pop()[tipo];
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
  // Tope firme (TOPE_PEDIDO): nunca más de media barra, o tres cuartos en los niveles altos (se baja la comida más cara hasta que quepa)
  while (costoPedido(items) > TOPE_PEDIDO(S.nivel)) { const m = items.reduce((a, i) => i.l > a.l ? i : a); if (m.l <= 1) break; m.l--; }
  return items;
}
// Lo que pagan unas comidas: varias juntas, un 20 % extra; y la propina por el encanto ✨ de la cafetería, 1 % más por cada punto (hasta ENCANTO_MAX %)
const monedasDe = items => items.reduce((s, i) => s + MONEDAS_COMIDA(i.l), 0) * (items.length > 1 ? 1.2 : 1) * (1 + OBRA.propina() / 100);
function nuevoPedido() {
  const tipo = tipoNuevo(), yaPedido = new Set((S.pedidos || []).concat(S.invitaciones || []).filter(Boolean).flatMap(p => p.items.map(i => `${i.c}_${i.l}`)));   // dos clientes nunca piden lo mismo
  const items = armarComidas(tipo, yaPedido), especial = tipo === 'reto' && S.nivel >= ESPECIAL_DESDE;
  // Cliente con prisa: uno a la vez, nunca el fácil. Tiene reloj, paga más y trae reseñas
  const prisa = S.nivel >= PRISA_DESDE && tipo !== 'facil' && !(S.pedidos || []).some(p => p && p.prisa) && Math.random() < PRISA_PROB
    ? Date.now() + azar(...PRISA_MIN) * 60000 : 0;
  // El reto paga más (RETO_PAGA), y en algunos eventos todos pagan más (efecto.propina)
  const monedas = Math.round(monedasDe(items) * (especial ? RETO_PAGA.monedas : 1) * (prisa ? PRISA_PAGA.monedas : 1) * efectoEvento('propina'));
  const xp = Math.round(items.reduce((s, i) => s + i.l, 0) * (especial ? RETO_PAGA.xp : 1));
  const diamantes = items.reduce((s, i) => s + DIAMANTES_COMIDA(i.l), 0) + (especial ? RETO_PAGA.diamantes : 0) + (prisa ? PRISA_PAGA.diamantes : 0);
  // Reseñas 😊: solo algunos pedidos (el reto siempre, y trae 2)
  const resenas = S.nivel < RESENA_DESDE ? 0 : prisa ? PRISA_PAGA.resenas : Math.random() < RESENA_PROB[tipo] ? RESENA_CANT[tipo] : 0;
  return { items, monedas, xp, diamantes, especial, tipo, gotas: GOTAS_PEDIDO(costoPedido(items)), q: quienLlega(), ...(resenas ? { resenas } : {}), ...(prisa ? { prisa } : {}) };
}
// Los clientes de más (v3.78, p.extra = 'encargo' o 'antojo'): no ocupan el puesto de otro y, al servirlos, su puesto se va con ellos
const propinaCafe = () => (1 + OBRA.propina() / 100) * efectoEvento('propina');
// El gran encargo de este nivel (ENCARGO). Si algo de lo que pide es de una cadena que todavía no tiene, va lo mismo de otra
function nuevoEncargo() {
  const mias = cadenasAbiertas(), ya = new Set(), items = encargoDeNivel(S.nivel).map(({ c, l }) => {
    const otra = mias.filter(x => maxNivel(x) >= l && !ya.has(x)), k = mias.includes(c) ? c : otra[azar(0, otra.length - 1)]; ya.add(k); return k && { c: k, l }; }).filter(Boolean);
  if (!items.length) return null;
  const e = costoPedido(items), P = ENCARGO.paga;
  return { items, extra: 'encargo', tipo: 'encargo', especial: true, monedas: Math.round(e * P.monedas * propinaCafe() / 10) * 10, xp: Math.round(xpNecesaria() * ENCARGO.xp),
    diamantes: Math.max(P.minimo, Math.round(e * P.diamantes)), gotas: Math.min(ENCARGO.gotas, GOTAS_PEDIDO(e)), resenas: ENCARGO.resenas, sobre: S.nivel % 10 ? 1 : 2, q: quienLlega() };
}
// Alguien con antojo de esta comida (ANTOJO)
function nuevoAntojo(c, l) {
  const items = [{ c, l }], e = costoPedido(items);
  return { items, extra: 'antojo', tipo: 'antojo', especial: true, monedas: Math.round(monedasDe(items) * ANTOJO.paga * efectoEvento('propina')), xp: Math.round(l * ANTOJO.paga), diamantes: DIAMANTES_COMIDA(l), gotas: GOTAS_PEDIDO(e), q: quienLlega() };
}
