// La Cafetería · la cafetería grande: se construye (paredes, puertas y ventanas, pintura, piso, muebles y terrenos) y el cambio de modo.
// ---------- La cafetería que se construye (v2.68) ----------
// Todo se dibuja en el canvas #lienzo. Lo construido vive en S.obra (obraNueva() en partida.js) y se paga con las monedas.
// Precios, muebles, colores, pisos y tareas: config.js. Medidas: 1 casilla = 1 m, con la misma perspectiva del juego (2 de ancho por 1 de alto):
// u corre hacia abajo a la derecha, v hacia abajo a la izquierda y h es el alto en metros.
// Va todo dentro de OBRA para que sus nombres no choquen con los del juego. Afuera se usa:
// OBRA.pintar() (redibuja), OBRA.centrar(), OBRA.cuanto(clave) (para las tareas), OBRA.propina() (% de más por el encanto),
// OBRA.entrar(herramienta) y OBRA.salir() (construir o solo mirar), OBRA.comprarTerreno('k,f').
const OBRA = (() => {
  const W = 32, H = 16, M = 40;                 // medio ancho y medio alto de una casilla (px del mundo); px por metro de alto
  const PAR = 8, TER_U = 4, TER_V = 3;          // terrenos de 8 × 8 m: 4 a lo largo de u y 3 de v
  const ALTO_PARED = 2.6, ALTO_CORTE = .45, GRUESO = .12;
  const P = (u, v, h = 0) => [(u - v) * W, (u + v) * H - h * M];
  const FRENTE = [[0, 1], [1, 0], [0, -1], [-1, 0]];   // hacia dónde mira algo: 0 abajo-izquierda, 1 abajo-derecha, 2 y 3 hacia atrás
  const ACAB = Object.fromEntries(ACABADOS.map(a => [a.id, a])), PIS = Object.fromEntries(PISOS.map(p => [p.id, p]));
  // Las personas son los dibujos cuerpo_* del juego: solo las del ELENCO (v3.63).
  // Regla de tamaño: los ojos de todos quedan a la misma altura del piso (OJOS, en metros); ojos = dónde están en el dibujo (de arriba, entre el alto)
  // Los dibujos del canvas: al llegar uno se vuelve a pintar; si falla, se pide otra vez (insiste(), js/base.js)
  const PEDIDAS = new Set(), traer = id => { const i = new Image(), u = archivoDe(id); if (u) { i.onload = pedir; i.onerror = () => insiste(i); i.src = u; PEDIDAS.add(i); } return i; };
  // Sentados: sus dibujos NO traen silla; se sientan en la silla del juego, de frente (giros 0 y 1) o de espaldas (2 y 3).
  // pxm = px por metro y [x, y] = el piso bajo el centro de la silla, en su dibujo (taller/personajes/referencias/3d/medidas.txt, a la mitad).
  // Todos salen de la misma plantilla, por eso llevan las mismas medidas
  const familia = [{ id: 'cano' }, { id: 'erito' }, { id: 'jose' }, { id: 'mayi' }];
  const SENTADOS = [
    { id: 'christian' }, { id: 'majo' }, { id: 'mary' }, { id: 'heriberto' }, { id: 'odilio' }, { id: 'mayer' }, { id: 'fiorella' }, { id: 'laura' },   // desde v3.98: en 3D, con sus propias hojas (js/gente3d.js)
    { id: 'yaneth' }, { id: 'gabriella' }, { id: 'sasha' }, ...familia];
  // De pie (v2.79): los clientes de la fila de unir que no encuentran silla esperan de pie frente al mostrador (ojos medidos en cada dibujo)
  const DE_PIE = [
    { id: 'christian' }, { id: 'majo' }, { id: 'mary' }, { id: 'heriberto' }, { id: 'odilio' }, { id: 'mayer' }, { id: 'fiorella' }, { id: 'laura' },   // en 3D (js/gente3d.js)
    { id: 'yaneth' }, { id: 'gabriella' }, { id: 'sasha' }, ...familia];
  const MAJO = { id: 'jugadora' }, OJOS = 1.44;
  // Quién atiende detrás del mostrador (v3.01): la persona de la foto del perfil
  const atiende = () => { const id = encargado(); return id === 'jugadora' ? MAJO : DE_PIE.find(x => x.id === id); };

  // ---------- Lo construido (E = S.obra) y lo que se calcula de ahí ----------
  let E = null, hecho = null;   // hecho: el S.obra con el que se calculó todo lo de abajo (si S cambia, por la nube o al empezar de cero, se recalcula)
  let ocup = {}, porN = {}, mias = new Set(), interior = new Set(), asientos = [], encanto = 0, majo = null, altas = [], cuartos = new Map(), formaCuarto = [], cajaLuz = null, verCuartos = 0, banos = [];
  const pila = [];   // para deshacer: { obra (texto), gasto (monedas) }
  let foto = null, avisada = -1, dijoQuitar = false, dijoPuerta = false;
  function al() { if (S && S.obra !== hecho) { suSilla.clear(); comieron.clear(); filaIba = null; nacen.clear(); reciente = 0; pila.length = 0; foto = null; sel = fant = abre = arrastre = null; rehacer(); banoIba = null; avisaBano(); } }
  function empezar() { foto = { obra: JSON.stringify(E), monedas: S.monedas }; }
  function terminar() {
    if (foto && foto.obra !== JSON.stringify(E)) { pila.push({ obra: foto.obra, gasto: foto.monedas - S.monedas }); if (pila.length > 40) pila.shift(); guardar(); }
    foto = null; rehacer(); pintarArriba(); pedir(); avisaBano(); revisarTarea();
  }
  function pagar(n) {
    if (n > S.monedas) { SON.error(); aviso(`Te faltan ${n - S.monedas} ${monedaT()}<br>Gánalas sirviendo pedidos`); return false; }
    S.monedas -= n; dibujarBarra(); return true;
  }
  const cobrar = n => { S.monedas += n; dibujarBarra(); };
  const precioTerreno = () => TERRENO_PRECIO + TERRENO_SUBE * E.compras;
  const huella = (id, g) => { const [a, b] = MUEBLES[id].tam; return g % 2 ? [b, a] : [a, b]; };
  function celdas(id, u, v, g) { const [du, dv] = huella(id, g), r = []; for (let i = 0; i < du; i++) for (let j = 0; j < dv; j++) r.push([u + i, v + j]); return r; }
  const mia = (u, v) => mias.has(Math.floor(u / PAR) + ',' + Math.floor(v / PAR)) && u >= 0 && v >= 0 && u < PAR * TER_U && v < PAR * TER_V;
  // Las dos casillas que separa una pared: 'u,v,a' corre a lo largo de u (entre v-1 y v); 'u,v,b' a lo largo de v (entre u-1 y u)
  const ladosPared = clave => { const [a, b, e] = clave.split(','), u = +a, v = +b; return e === 'a' ? [[u, v - 1], [u, v]] : [[u - 1, v], [u, v]]; };
  // Una pared se ve bajita solo si lo que tapa (la casilla de atrás) es parte de un cuarto cerrado (v3.07; antes también si tenía piso,
  // y la pared del fondo con una terraza detrás se bajaba y no se veía lo colgado en ella)
  const cortada = clave => { const [[u, v]] = ladosPared(clave); return interior.has(u + ',' + v); };
  // Vista de las paredes (v3.08, botón #paredesBtn): 'arriba' todas altas, 'recorte' (la de siempre: bajitas las que tapan un cuarto cerrado)
  // o 'abajo' todas bajitas. Solo cambia cómo se ven y dónde se tocan: dónde se para Majo o se puede colgar algo sigue con cortada().
  // Se recuerda en el aparato (localStorage 'cafeteria_paredes', como el sonido). Las que no están construidas (miniaturas, vista previa) van con cortada()
  const VISTAS_P = ['arriba', 'recorte', 'abajo'], NOMBRE_VISTA = { arriba: 'Paredes arriba', recorte: 'Paredes recortadas', abajo: 'Paredes abajo' };
  let vistaP = (() => { try { const v = localStorage.getItem('cafeteria_paredes'); return VISTAS_P.includes(v) ? v : 'recorte'; } catch (e) { return 'recorte'; } })();
  const bajita = clave => !E.paredes[clave] ? cortada(clave) : vistaP === 'abajo' || (vistaP === 'recorte' && cortada(clave));
  const ordenPared = clave => { const [a, b, e] = clave.split(','); return e === 'a' ? +a + .5 + +b : +a + +b + .5; };   // orden de dibujo
  // ¿Lo tapa una pared alta que se dibuja delante? (por ejemplo, por fuera del cuarto, detrás de la pared del fondo)
  function tapada(u, v, h, orden) { const [x, y] = P(u, v, h); return altas.some(w => w.k > orden && dentro(w.pol, x, y)); }
  // Huecos en la cara de la pared donde va algo de vidrio (lo de atrás se ve): [desde, hasta] a lo largo y [desde, hasta] de alto, en m
  const HUECOS = { ventana: [.14, .86, .86, 2.02], puerta_vidrio: [.05, .95, 0, 2.2] };
  const esPuerta = a => a === 'puerta' || a === 'puerta_vidrio';   // v3.31: la puerta de vidrio cuenta como puerta
  const paredDe = (a, b, g) => `${a},${b},${g ? 'b' : 'a'}`;   // la pared de la que cuelga algo de pared en la casilla a,b (giro 0: la 'a'; 1: la 'b')
  const paredEntre = (u, v, u2, v2) => u2 !== u ? E.paredes[`${Math.max(u, u2)},${v},b`] : E.paredes[`${u},${Math.max(v, v2)},a`];

  function rehacer() {
    E = S.obra; hecho = S.obra;
    mias = new Set(E.parcelas); ocup = {}; porN = {}; asientos = []; encanto = 0;
    for (const k of E.cosas) {
      porN[k.n] = k; const d = MUEBLES[k.id], capa = d.pared ? 'pared' + k.g : d.techo ? 'techo' : d.piso ? 'piso' : d.encima ? 'encima' : 'normal';
      encanto += d.encanto;
      for (const [a, b] of celdas(k.id, k.u, k.v, k.g)) (ocup[a + ',' + b] = ocup[a + ',' + b] || {})[capa] = k;
    }
    for (const k of E.cosas) {   // una silla cuenta si mira a una mesa (sin pared en medio)
      if (!MUEBLES[k.id].asiento) continue;
      const [fu, fv] = FRENTE[k.g], o = ocup[(k.u + fu) + ',' + (k.v + fv)];
      if (o && o.normal && MUEBLES[o.normal.id].mesa && !paredEntre(k.u, k.v, k.u + fu, k.v + fv)) asientos.push(k);
    }
    // Las casillas encerradas por paredes (desde afuera no se llega sin cruzar una) son de adentro
    interior = new Set(); const visto = new Set(['-1,-1']), cola = [[-1, -1]];
    while (cola.length) {
      const [u, v] = cola.pop();
      for (const [du, dv] of FRENTE) {
        const a = u + du, b = v + dv, k = a + ',' + b;
        if (a < -1 || b < -1 || a > PAR * TER_U || b > PAR * TER_V || visto.has(k) || paredEntre(u, v, a, b)) continue;
        visto.add(k); cola.push([a, b]);
      }
    }
    for (let u = 0; u < PAR * TER_U; u++) for (let v = 0; v < PAR * TER_V; v++) if (!visto.has(u + ',' + v)) interior.add(u + ',' + v);
    // v3.41: los cuartos (casillas de adentro que se tocan sin cruzar una pared) y lo que ocupan en la pantalla, del piso al techo
    // (con el grueso de las paredes): la luz de una lámpara se queda en su cuarto
    cuartos = new Map(); formaCuarto = [];
    for (const k0 of interior) {
      if (cuartos.has(k0)) continue;
      const id = formaCuarto.length, forma = new Path2D(), cola = [k0]; cuartos.set(k0, id);
      while (cola.length) {
        const [u, v] = cola.pop().split(',').map(Number), e = .1, H = ALTO_PARED + .1;
        [P(u - e, v - e, H), P(u + 1 + e, v - e, H), P(u + 1 + e, v - e, 0), P(u + 1 + e, v + 1 + e, 0), P(u - e, v + 1 + e, 0), P(u - e, v + 1 + e, H)]
          .forEach((p, i) => i ? forma.lineTo(...p) : forma.moveTo(...p));
        forma.closePath();
        for (const [du, dv] of FRENTE) { const a = u + du, b = v + dv, k = a + ',' + b; if (interior.has(k) && !cuartos.has(k) && !paredEntre(u, v, a, b)) { cuartos.set(k, id); cola.push(k); } }
      }
      formaCuarto.push(forma);
    }
    banos = hallarBanos();
    // Lo que ocupan los cuartos en el mundo (del piso hasta un poco más arriba del techo, por lo alto que hay adentro): la luz de adentro va ahí
    cajaLuz = null; verCuartos++;
    for (const k0 of interior) {
      const [u, v] = k0.split(',').map(Number);
      for (const [x, y] of [P(u, v, ALTO_PARED), P(u + 1, v, 0), P(u, v + 1, 0), P(u + 1, v + 1, 0)]) {
        if (!cajaLuz) cajaLuz = [x, y, x, y];
        else { cajaLuz[0] = Math.min(cajaLuz[0], x); cajaLuz[1] = Math.min(cajaLuz[1], y); cajaLuz[2] = Math.max(cajaLuz[2], x); cajaLuz[3] = Math.max(cajaLuz[3], y); }
      }
    }
    if (cajaLuz) { cajaLuz[0] -= 10; cajaLuz[1] -= 2 * M; cajaLuz[2] += 10; cajaLuz[3] += 10; }
    altas = Object.keys(E.paredes).filter(clave => !cortada(clave) && E.paredes[clave].a !== 'ventanal').map(clave => ({ k: ordenPared(clave), pol: golpePared(clave, ALTO_PARED) }));
    majo = lugarMajo(); trazarCamino(); situarJardin(); sitioH = undefined;
    if (perro && !libreP(perro.u, perro.v) && !cosaNani(perro.u, perro.v)) perro = null;   // el perrito: si donde estaba ya no se puede, vuelve junto a Majo
  }
  // v3.88: el caminito de la calle a la puerta (js/afuera.js): siempre hay uno y se aparta solo de lo que se ponga. Se busca el más corto y con menos
  // vueltas desde cada puerta que da afuera; por un mueble o una pared solo pasa si no queda otro lado. Cada casilla: [u, v, tiene piso]
  let camino = [], puertaC = null, sitioH;
  function trazarCamino() {
    camino = []; puertaC = null; let mejor = 1e9;
    const MU = PAR * TER_U, MV = PAR * TER_V;
    for (const [clave, w] of Object.entries(E.paredes)) {
      if (!esPuerta(w.a)) continue;
      const [A, B] = ladosPared(clave), ia = interior.has(A.join()), ib = interior.has(B.join()); if (ia === ib) continue;
      const [u0, v0] = ia ? B : A, dir0 = FRENTE.findIndex(([a, b]) => a === u0 - (ia ? A : B)[0] && b === v0 - (ia ? A : B)[1]);
      const costo = new Map([[[u0, v0, dir0].join(), 0]]), de = new Map(), cola = [[0, u0, v0, dir0]], listo = new Set(); let fin = null;
      while (cola.length) {
        let m = 0; for (let i = 1; i < cola.length; i++) if (cola[i][0] < cola[m][0]) m = i;
        const [g, u, v, d] = cola.splice(m, 1)[0], k = [u, v, d].join(); if (listo.has(k)) continue; listo.add(k);
        if (g >= mejor) break;
        if (v >= MV - 1) { fin = k; mejor = g; break; }
        FRENTE.forEach(([a, b], n) => {
          const x = u + a, y = v + b, o = ocup[x + ',' + y] || {}; if (x < -2 || y < -1 || x > MU + 1 || y >= MV || interior.has(x + ',' + y)) return;
          const h = g + 1 + (n === d ? 0 : .6) + (o.normal ? 30 : o.encima ? 5 : 0) + (paredEntre(u, v, x, y) ? (esPuerta(paredEntre(u, v, x, y).a) ? 2 : 200) : 0), q = [x, y, n].join();
          if (h < (costo.get(q) ?? 1e9)) { costo.set(q, h); de.set(q, k); cola.push([h, x, y, n]); }
        });
      }
      if (!fin) continue;
      camino = []; for (let k = fin; k; k = de.get(k)) { const [u, v] = k.split(',').map(Number); camino.push([u, v, !!E.pisos[u + ',' + v]]); }   // de la calle a la puerta
      const [a, b, e] = clave.split(','); puertaC = e === 'a' ? [+a + .5, +b - (ia ? .3 : -.3)] : [+a - (ia ? .3 : -.3), +b + .5];
    }
  }
  // Dos casillas contiguas en la grama, junto al camino y fuera de la acera.
  const enJardin = (u, v) => v === Math.floor(LETRERO[1]) && Math.abs(u + .5 - LETRERO[0]) < 1;
  function situarJardin() {
    const v = PAR * TER_V - 1, entrada = (camino[0]?.[0] ?? 12) + .5;
    const libres = [], piedras = new Set(camino.filter(x => x[1] === v).map(x => x[0]));
    for (let u = -2; u <= PAR * TER_U + 2; u++) {
      if (Math.abs(u - entrada) < 2) continue;
      const bien = [-1, 0].every(i => {
        const x = u + i, k = x + ',' + v;
        return !ocup[k] && !E.pisos[k] && !interior.has(k) && !piedras.has(x) && !FRENTE.some(([a, b]) => paredEntre(x, v, x + a, v + b));
      });
      if (bien) libres.push(u);
    }
    const distancia = u => Math.abs(u - entrada) + (u < entrada ? 1 : 0);
    LETRERO[0] = libres.sort((a, b) => distancia(a) - distancia(b))[0] ?? -3;
  }
  // v3.92: por dónde camina alguien de un sitio a otro [u, v] (js/pasos.js): el más corto y con menos vueltas, por las puertas, sin cruzar paredes ni muebles.
  // La última fila es la acera. A una silla se llega por delante o por un lado, no por el respaldo. null = no hay por dónde
  function ruta(de, a) {
    const MU = PAR * TER_U, MV = PAR * TER_V, corta = ([u, v]) => [Math.max(-2, Math.min(MU + 1, Math.floor(u))), Math.max(-1, Math.min(MV, Math.floor(v)))], [a0, b0] = corta(de), [a1, b1] = corta(a);
    const piedras = new Set(camino.map(q => q[0] + ',' + q[1])), suelta = (u, v) => (u === a0 && v === b0) || (u === a1 && v === b1), flor = new Set(FLORES.filter(([u, v]) => !mia(u, v)).map(([u, v]) => Math.floor(u) + ',' + Math.floor(v)));
    const espalda = (u, v, x, y) => { const k = (ocup[u + ',' + v] || {}).normal; return k && MUEBLES[k.id].asiento && x === u - FRENTE[k.g][0] && y === v - FRENTE[k.g][1]; };
    const banoDe = new Set([enBano(a0, b0) && cuartos.get(a0 + ',' + b0), enBano(a1, b1) && cuartos.get(a1 + ',' + b1)]);
    const costo = new Map([[[a0, b0, -1].join(), 0]]), viene = new Map(), cola = [[0, a0, b0, -1, 0]], listo = new Set(); let fin = null;
    while (cola.length) {
      let m = 0; for (let i = 1; i < cola.length; i++) if (cola[i][0] < cola[m][0]) m = i;
      const [, u, v, d, g] = cola.splice(m, 1)[0], k = [u, v, d].join(); if (listo.has(k)) continue; listo.add(k);
      if (u === a1 && v === b1) { fin = k; break; }
      FRENTE.forEach(([p, q], n) => {
        const x = u + p, y = v + q, c0 = x + ',' + y, o = ocup[c0] || {}; if (x < -2 || y < -1 || x > MU + 1 || y > MV) return;
        if (!suelta(x, y) && (enJardin(x, y) || o.normal || (majo && majo[0] === x && majo[1] === y) || (enBano(x, y) && !banoDe.has(cuartos.get(c0))))) return;
        const w = paredEntre(u, v, x, y); if (w && !esPuerta(w.a)) return;
        const h = g + (piedras.has(c0) || E.pisos[c0] || y === MV ? 1 : 1.35) + (d < 0 || n === d ? 0 : .55) + (espalda(x, y, u, v) || espalda(u, v, x, y) ? 5 : 0) + (flor.has(c0) ? 3 : 0), s = [x, y, n].join();
        if (h < (costo.get(s) ?? 1e9)) { costo.set(s, h); viene.set(s, k); cola.push([h + Math.abs(x - a1) + Math.abs(y - b1), x, y, n, h]); }
      });
    }
    if (!fin) return null;
    const cs = []; for (let k = fin; k; k = viene.get(k)) { const [u, v] = k.split(',').map(Number); cs.unshift([u + .5, v === MV ? ACERA : v + .5]); }
    const r = [de, ...cs.slice(1, -1), a]; for (const i of [1, r.length - 2]) if (r[i] && i > 0 && i < r.length - 1) { const o = i === 1 ? r[0] : r[r.length - 1], p = r[i]; if (Math.abs(o[0] - p[0]) < .6 && Math.abs(o[1] - p[1]) >= .6) p[0] = p[0] * .4 + o[0] * .6; }   // sale y llega sin quebrarse de golpe
    return r.filter((p, i) => !i || i === r.length - 1 || Math.abs((p[0] - r[i - 1][0]) * (r[i + 1][1] - p[1]) - (p[1] - r[i - 1][1]) * (r[i + 1][0] - p[0])) > 1e-6);
  }
  // Un pedazo de grama libre para lo de cada hora (3 × 2 casillas): lo más cerca posible de donde llega el caminito, sin taparse con nada
  // v3.92: cuánto tapa lo de adelante a una casilla del piso (0 = se ve entera; con 4 ya casi no se ve). Lo del techo tapa más atrás, porque cuelga alto
  const ADELANTE = [[0, 0, 9], [1, 1, 4], [1, 0, 2], [0, 1, 2], [2, 2, 2], [2, 1, 1], [1, 2, 1]], CUELGA = [[1, 1, 1], [2, 2, 3], [3, 3, 2]];
  function estorbo(u, v) {
    let n = tapada(u + .5, v + .5, .1, u + v + 1) ? 9 : 0;
    for (const [a, b, p] of ADELANTE) if ((ocup[(u + a) + ',' + (v + b)] || {}).normal || majo && majo[0] === u + a && majo[1] === v + b) n += p;
    if (paredEntre(u, v, u + 1, v)) n += 3; if (paredEntre(u, v, u, v + 1)) n += 3;   // el murito de adelante le tapa la orilla
    for (const [a, b, p] of CUELGA) if ((ocup[(u + a) + ',' + (v + b)] || {}).techo) n += p;
    return n;
  }
  function sitioLibre() {
    if (sitioH !== undefined) return sitioH;
    const cu = camino.length ? camino[0][0] : 12, piedras = new Set(camino.map(q => q[0] + ',' + q[1])), l = [];
    const libre = (u, v) => { const k = u + ',' + v; return !ocup[k] && !E.pisos[k] && !interior.has(k) && !piedras.has(k) && !FRENTE.some(([a, b]) => paredEntre(u, v, u + a, v + b)); };
    for (let v = 12; v < PAR * TER_V - 1; v++) for (let u = -4; u < PAR * TER_U + 2; u++) {
      let bien = true; for (let a = 0; a < 3 && bien; a++) for (let b = 0; b < 2; b++) if (!libre(u + a, v + b)) { bien = false; break; }
      const x = u + 1.8, y = v + .9; if (!bien || Math.abs(x - LETRERO[0]) < 2.8 && y > 20 || tapada(x, y, 1, x + y)) continue;
      if (PALMAS.some(([a, b]) => Math.hypot(a - x, b - y) < 2.4) || FLORES.some(([a, b]) => !mia(a, b) && Math.hypot(a - x, b - y) < 1.9)) continue;
      l.push([x, y, Math.abs(x - cu - 6) + (PAR * TER_V - 2 - v) * 1.3 + (x < cu ? 4 : 0)]);
    }
    return sitioH = l.sort((a, b) => a[2] - b[2])[0] || [PAR * TER_U + 3, 22.4];
  }
  // v3.68: los baños: un cuarto cerrado y chiquito (BANO.max casillas) con inodoro, lavamanos y una puerta
  function hallarBanos() {
    const r = [];
    for (const k of E.cosas) {
      const q = k.id === 'inodoro' && cuartos.get(k.u + ',' + k.v); if (q == null || q === false || r.some(b => b.q === q)) continue;
      const cs = [...cuartos].filter(x => x[1] === q).map(x => x[0].split(',').map(Number)), es = ([a, b]) => cuartos.get(a + ',' + b) === q;
      if (cs.length > BANO.max || !E.cosas.some(x => x.id === 'lavamanos' && es([x.u, x.v])) || !Object.keys(E.paredes).some(w => esPuerta(E.paredes[w].a) && ladosPared(w).some(es))) continue;
      const vacia = cs.filter(([a, b]) => !(ocup[a + ',' + b] || {}).normal), medio = i => cs.reduce((s, x) => s + x[i], 0) / cs.length + .5;
      r.push({ q, u: medio(0), v: medio(1), libre: vacia[0] || cs[0] });
    }
    return r;
  }
  // El baño hecho a mano (v3.70, el dueño: «yo puedo poner las paredes, todas las cosas»): qué tiene ya el que está a medias.
  // Se mira el cuartico cerrado que tiene un inodoro o un lavamanos y todavía no es baño; si no hay, uno vacío
  function banoAMano() {
    const de = c0 => (ocup[c0] || {}).normal, suyo = k => !!k && /^(inodoro|lavamanos)$/.test(k.id), por = new Map();
    for (const [c0, q] of cuartos) if (!banos.some(b => b.q === q)) por.set(q, [...(por.get(q) || []), c0]);
    const chicos = [...por.values()].filter(cs => cs.length <= BANO.max).sort((a, b) => a.length - b.length), cs = chicos.find(cs => cs.some(c0 => suyo(de(c0)))) || chicos.find(cs => !cs.some(de)), cerrado = !!cs, es = (u, v) => cerrado && cs.includes(u + ',' + v);
    const tiene = id => E.cosas.some(x => x.id === id && (cerrado ? es(x.u, x.v) : !enBano(x.u, x.v)));
    const alSalon = w => { const [p, q] = ladosPared(w); return es(...p) !== es(...q) && interior.has(p.join()) && interior.has(q.join()); };   // las que dan al salón: ahí va su puerta
    return { cs: cs || [], empezo: cerrado || E.cosas.some(x => suyo(x) && !enBano(x.u, x.v)), paraPuerta: cerrado ? Object.keys(E.paredes).filter(alSalon) : [], partes: [['pared', 'Paredes', cerrado], ['puertas', 'Puerta', cerrado && Object.keys(E.paredes).some(w => esPuerta(E.paredes[w].a) && ladosPared(w).some(([a, b]) => es(a, b)))],
      ['inodoro', 'Inodoro', tiene('inodoro')], ['lavamanos', 'Lavamanos', tiene('lavamanos')]] };
  }
  // Al terminar cada paso: avisa cuando ya es un baño y, al poner el inodoro, el lavamanos, las paredes o la puerta, lo que le falta
  let banoIba = null;   // [cuántos baños, cuántas partes llevaba]; null = recién abierto
  function avisaBano() {
    const b = banoAMano(), va = b.partes.filter(x => x[2]).length, antes = banoIba; banoIba = [banos.length, b.empezo ? va : 0]; if (!antes) return; const [n0, v0] = antes;
    if (banos.length > n0) { SON.une(); return aviso('¡Ya es un baño!<br>Tus clientes lo van a usar'); }
    if (b.empezo && va > v0 && b.partes.some(x => x[2] && MUEBLES[x[0]])) aviso(`Va quedando el baño<br>Falta: ${b.partes.filter(x => !x[2]).map(x => x[0] === 'pared' ? `paredes alrededor (hasta ${BANO.max} casillas)` : x[1].toLowerCase()).join(', ')}`);
  }
  const enBano = (u, v) => banos.some(b => b.q === cuartos.get(u + ',' + v));   // ahí no se para nadie
  // Majo se para detrás del mostrador; si detrás no se puede (pared, otro mueble o terreno que no es tuyo), a un lado del mostrador.
  // Si no hay mostrador, en el cuartico. Nunca donde una pared la tape
  let puntoCobro = null;
  function lugarMajo() {
    puntoCobro = null;
    const libre = (u, v) => mia(u, v) && !(ocup[u + ',' + v] || {}).normal && !enBano(u, v) && !tapada(u + .5, v + .5, 1.2, u + v + 1.01);
    const junto = (a, b, du, dv) => {
      if (!libre(a + du, b + dv) || paredEntre(a, b, a + du, b + dv)) return null;
      puntoCobro = [a, b];   // Mira al mostrador desde que llega, aunque todavía no haya fila.
      return [a + du, b + dv];
    };
    const barras = E.cosas.filter(k => k.id === 'mostrador');
    for (const k of barras) {   // detrás
      const [fu, fv] = FRENTE[k.g];
      for (const [a, b] of celdas(k.id, k.u, k.v, k.g)) { const p = junto(a, b, -fu, -fv); if (p) return p; }
    }
    for (const k of barras) {   // a un lado (en las puntas del mostrador)
      const cs = celdas(k.id, k.u, k.v, k.g), [eu, ev] = FRENTE[k.g][0] ? [0, 1] : [1, 0], [a0, b0] = cs[0], [a1, b1] = cs[cs.length - 1];
      const p = junto(a1, b1, eu, ev) || junto(a0, b0, -eu, -ev); if (p) return p;
    }
    for (const [a, b] of [[14, 18], [13, 18], [14, 19], [12, 18]]) if (libre(a, b)) return [a, b];
    return null;
  }
  // Cuánto hay de algo (para las tareas): un mueble, mesas, asientos, encanto, pintada (m de pared de otro color), ventanas, piso (m²) o terrenos
  function cuanto(clave) {
    al();
    if (MUEBLES[clave]) return E.cosas.filter(k => k.id === clave).length;
    if (TIPOS_PIDE[clave]) return E.cosas.filter(k => TIPOS_PIDE[clave].ids.includes(k.id)).length;   // v3.41: cualquiera de ese tipo
    const ps = Object.values(E.paredes);
    return { mesas: E.cosas.filter(k => MUEBLES[k.id].mesa).length, asientos: asientos.length, encanto,
      pintada: ps.filter(w => w.c && w.c !== 'crema').length, ventanas: ps.filter(w => w.a === 'ventana').length,
      piso: Object.keys(E.pisos).length, terrenos: E.parcelas.length,
      banos: banos.length, limpiezas: vivo().limpiezas, sucesos: vivo().sucesos, estrellas: vivo().estrellas }[clave] || 0;   // v3.68
  }

  // ---------- Dibujo ----------
  const cv = $('lienzo'), ctx = cv.getContext('2d');
  // v3.41: la luz de la tarde y la noche va en un lienzo encima, que el navegador multiplica sobre el dibujo (mix-blend-mode, sin
  // gastar en cada cuadro). Construyendo, en cambio, se multiplica en el mismo lienzo: lo que se dibuja después (el mueble en la mano,
  // los carteles de los terrenos) no se oscurece
  const cvLuz = document.createElement('canvas'); cvLuz.id = 'luzLienzo'; cv.after(cvLuz);
  const solTarde = document.createElement('div'); solTarde.id = 'solTarde'; cvLuz.after(solTarde);   // el sol de la tarde sobre el mar
  let c = ctx, K = 1, LW = 1, ancho = 0, alto = 0, cam = { x: 0, y: 0, z: 1 }, golpes = [], letreros = [], pendiente = false, letra = '';
  const sombras = new Map();
  function sombra(hex, k) {   // k > 0 oscurece, k < 0 aclara (devuelve #rrggbb: se puede volver a oscurecer)
    const clave = hex + k; let r = sombras.get(clave);
    if (r) return r;
    const n = parseInt(hex.slice(1), 16), f = x => Math.max(0, Math.min(255, Math.round(k >= 0 ? x * (1 - k) : x + (255 - x) * -k)));
    r = '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1); sombras.set(clave, r); return r;
  }
  function poly(pts, relleno, borde) {
    c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (relleno) { c.fillStyle = relleno; c.fill(); }
    if (borde) { c.lineWidth = LW; c.strokeStyle = borde; c.stroke(); }
  }
  function caja(u0, u1, v0, v1, h0, h1, col, tapa) {
    const linea = sombra(col, .4);
    poly([P(u0, v1, h0), P(u1, v1, h0), P(u1, v1, h1), P(u0, v1, h1)], sombra(col, .1), linea);
    poly([P(u1, v0, h0), P(u1, v1, h0), P(u1, v1, h1), P(u1, v0, h1)], sombra(col, .25), linea);
    poly([P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1), P(u0, v1, h1)], tapa || sombra(col, -.08), linea);
  }
  function esquinas(u0, u1, v0, v1, h0, h1) { const r = []; for (const u of [u0, u1]) for (const v of [v0, v1]) for (const h of [h0, h1]) r.push(P(u, v, h)); return r; }
  function envoltura(pts) {   // contorno convexo (para saber qué se tocó)
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const x = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), abajo = [], arriba = [];
    for (const p of pts) { while (abajo.length > 1 && x(abajo[abajo.length - 2], abajo[abajo.length - 1], p) <= 0) abajo.pop(); abajo.push(p); }
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (arriba.length > 1 && x(arriba[arriba.length - 2], arriba[arriba.length - 1], p) <= 0) arriba.pop(); arriba.push(p); }
    return abajo.slice(0, -1).concat(arriba.slice(0, -1));
  }
  function dentro(pol, x, y) {
    let si = false;
    for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) {
      const [xi, yi] = pol[i], [xj, yj] = pol[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) si = !si;
    }
    return si;
  }
  // Dentro del polígono o a menos de r de su borde
  function cerca(pol, x, y, r) {
    if (dentro(pol, x, y)) return true;
    return pol.some(([ax, ay], i) => {
      const [bx, by] = pol[(i + 1) % pol.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(x - ax - t * dx, y - ay - t * dy) < r;
    });
  }
  // Cada sitio usa su lado de la mesa y deja libre el centro para el florero.
  function ponerServicio(k, sillas, ahora, alfa) {
    const h = MUEBLES[k.id].sup || .77;
    for (const [n, i] of sillas) {
      if (!i || mesaDe(n) !== k.n) continue;
      const id = SENTADOS[i - 1].id, p = merienda(id, ahora);
      if (!p || p.mesa !== k.n || p.desde > ahora) continue;
      if (ronda?.servir && ronda.con === id && ronda.fase === 'va' && ronda.mesa === k.n) continue;
      if (p.invita && ahora - p.desde < 6800 && !quieto()) {
        const im = imgFoto(COSTUMBRES3D.mesa.f), [cx, cy] = P(k.u + .5, k.v + .5, h);
        if (im) {
          const t = ahora - p.desde, f = Math.min(1,t/450,(6800-t)/520);
          c.save(); c.globalAlpha *= alfa*f; c.translate(cx,cy-6-5*(1-f)); c.scale(f,f);
          objetoBahia(c, im, p.invita, 0, 0, 32); c.restore();
        }
      }
      const [a, b] = FRENTE[porN[n].g], [x, y] = P(k.u + .5 - a * .32, k.v + .5 - b * .32, h);
      const im = imgFoto(COSTUMBRES3D.mesa.f);
      if (!im) continue;
      c.save(); c.translate(x, y); c.globalAlpha *= alfa;
      const servido = p.tipo !== 'taza' || quieto() || !imgFoto(SERVICIO3D[id].f);
      objetoBahia(c, im, servido ? 'servido' : 'plato', 0, -4, 29);
      if (servido) {
        const t = (ahora - p.desde) / 1000;
        if (!quieto() && t < 15) {
          c.lineCap = 'round'; c.lineWidth = .98;
          for (let j = 0; j < 3; j++) {
            const r = (t * .64 + j / 3) % 1, u = 2 + j + 1.6 * Math.sin(5 * r + j), v = -5 - r * 14;
            c.strokeStyle = 'rgba(255,255,250,' + .71 * Math.sin(r * Math.PI) * Math.min(1, (15 - t) / 4) + ')';
            c.beginPath(); c.moveTo(u, v); c.bezierCurveTo(u - 3, v - 3, u + 3, v - 4, u, v - 7); c.stroke();
          }
        }
      }
      c.restore();
    }
  }
  function persona(s, u, v, mira) {
    const uc = u + .5, vc = v + .5;
    if (en3D(s.id)) {
      const du = mira ? mira[0] - u : 0, dv = mira ? mira[1] - v : 0;
      return dePie3D(pincel, s.id, uc, vc, { hacia: Math.sign(du - dv), deEspaldas: du + dv < 0 });
    }
    if (!s.img) s.img = traer('cuerpo_' + s.id);
    if (!s.img.complete || !s.img.naturalWidth) return;
    const alt = OJOS * M / (1 - s.ojos) * (s.grande || 1), anch = alt * s.img.naturalWidth / s.img.naturalHeight, [x, y] = P(uc, vc);
    c.beginPath(); c.ellipse(x, y, anch * .42, anch * .17, 0, 0, 2 * Math.PI); c.fillStyle = 'rgba(60,40,20,.18)'; c.fill();
    c.save(); c.translate(x, y); if (posaParaFoto(s.id)) c.rotate(-.09);
    c.drawImage(s.img, -anch / 2, -alt, anch, alt); c.restore();
  }

  // ---------- Paredes ----------
  function cajaPared(clave) {
    const [a, b, e] = clave.split(','), u = +a, v = +b, t = GRUESO / 2;
    return e === 'a' ? { eje: 'a', u, v, u0: u - t, u1: u + 1 + t, v0: v - t, v1: v + t } : { eje: 'b', u, v, u0: u - t, u1: u + t, v0: v - t, v1: v + 1 + t };
  }
  function dPared(clave, w) {
    const q = cajaPared(clave), baja = bajita(clave), h = baja ? ALTO_CORTE : ALTO_PARED, ac = ACAB[w.c] || ACAB.crema;
    const TAPA = '#efe3cc', t = GRUESO / 2, L = 1 + 2 * t, k = q.eje === 'a' ? .05 : .17, linea = sombra(ac.c, .42);
    const f = q.eje === 'a' ? (m, hh) => P(q.u0 + m, q.v1, hh) : (m, hh) => P(q.u1, q.v0 + m, hh);
    const cuad = (m0, m1, h0, h1, col, borde) => poly([f(m0, h0), f(m1, h0), f(m1, h1), f(m0, h1)], col, borde);
    // En una esquina, la cara no se mete dentro de la pared que la cruza (si esa es igual de alta o más): así el borde empata
    const cruza = clave2 => E.paredes[clave2] && (bajita(clave2) ? ALTO_CORTE : ALTO_PARED) >= h;
    const ini = cruza(q.eje === 'a' ? `${q.u},${q.v},b` : `${q.u},${q.v},a`), fin = cruza(q.eje === 'a' ? `${q.u + 1},${q.v},b` : `${q.u},${q.v + 1},a`);
    const m0 = ini ? 2 * t : 0, m1 = fin ? L - 2 * t : L;
    if (w.a === 'ventanal' && !baja) { dVentana(clave, w); return; }   // pared de vidrio: la imagen trae todo (zócalo, tope y postes)
    // La cara no se pinta en el vidrio: se ve lo de atrás. v3.31: también la puerta de vidrio (HUECO_PUERTA, del piso a 2,2 m)
    const hq = HUECOS[w.a], hueco = hq && !baja && fotoVentana(clave, w);
    if (hueco) { c.save(); c.beginPath(); c.rect(-1e5, -1e5, 2e5, 2e5); const hp = [f(t + hq[0], hq[2]), f(t + hq[1], hq[2]), f(t + hq[1], hq[3]), f(t + hq[0], hq[3])]; c.moveTo(...hp[0]); hp.slice(1).forEach(p => c.lineTo(...p)); c.closePath(); c.clip('evenodd'); }
    if (esPuerta(w.a) && baja) {   // en la pared bajita, la puerta es un hueco con su umbral
      const tramo = (m0, m1, h0, h1, col) => q.eje === 'a' ? caja(q.u0 + m0, q.u0 + m1, q.v0, q.v1, h0, h1, col, TAPA) : caja(q.u0, q.u1, q.v0 + m0, q.v0 + m1, h0, h1, col, TAPA);
      tramo(t + .12, t + .88, 0, .03, '#c9b79c'); tramo(0, t + .12, 0, h, ac.c); tramo(t + .88, L, 0, h, ac.c);
      return;
    }
    if (q.eje === 'a') poly([P(q.u1, q.v0, 0), P(q.u1, q.v1, 0), P(q.u1, q.v1, h), P(q.u1, q.v0, h)], sombra(TAPA, .22), sombra(TAPA, .45));
    else poly([P(q.u0, q.v1, 0), P(q.u1, q.v1, 0), P(q.u1, q.v1, h), P(q.u0, q.v1, h)], sombra(TAPA, .1), sombra(TAPA, .45));
    cuad(m0, m1, 0, h, sombra(ac.c, k));
    if (ac.m || ac.e) texturaPared(q, ac, k, m0, m1, h, f, cuad);   // v3.31: cemento, yeso y azulejo en espiga
    if (ac.r) for (let m = .06; m < m1; m += .25) if (m + .12 > m0) cuad(Math.max(m0, m), Math.min(m1, m + .12), 0, h, sombra(ac.r, k));
    if (ac.z) {
      const zt = Math.min(h, .95);
      cuad(m0, m1, 0, zt, sombra(ac.z, k));
      if (ac.zt) {
        c.lineWidth = LW; c.strokeStyle = sombra(ac.z, k + .18); c.beginPath();
        for (let m = .2; m < m1; m += .2) if (m > m0) { c.moveTo(...f(m, 0)); c.lineTo(...f(m, zt)); }
        for (let hh = .19; hh < zt; hh += .19) { c.moveTo(...f(m0, hh)); c.lineTo(...f(m1, hh)); }
        c.stroke();
      } else { c.lineWidth = LW; c.strokeStyle = sombra(ac.z, k + .2); c.beginPath(); for (let m = .14; m < m1; m += .14) if (m > m0) { c.moveTo(...f(m, 0)); c.lineTo(...f(m, zt)); } c.stroke(); }
      if (zt < h) cuad(m0, m1, zt - .03, zt + .03, sombra('#fbf8f1', k));
    }
    if (!ac.z && !baja) {   // v3.34: zócalo blanco abajo, moldura a media altura y cornisa arriba (pinturas lisas)
      const blanco = sombra('#fbf8f1', k), raya = sombra(ac.c, k + .1);
      cuad(m0, m1, 0, .12, sombra('#fbf8f1', k + .05)); cuad(m0, m1, .12, .14, raya);
      cuad(m0, m1, .9, .95, blanco); cuad(m0, m1, .95, .965, raya);
      cuad(m0, m1, h - .1, h, blanco); cuad(m0, m1, h - .12, h - .1, raya);
    }
    cuad(m0, m1, 0, h, null, linea);
    if (hueco) c.restore();
    if (w.a === 'ventana') {
      if (baja) cuad(t + .2, t + .8, h - .1, h - .03, '#8fd3ec');
      else if (hueco) { /* la ventana 3D se pega después de la tapa */ }
      else {
        cuad(t + .14, t + .86, .86, 2.02, sombra('#fbf8f1', k), linea);
        cuad(t + .2, t + .8, .92, 1.96, sombra('#a8dcef', k * .5));
        cuad(t + .22, t + .4, 1.5, 1.94, 'rgba(255,255,255,.35)');
        cuad(t + .49, t + .51, .92, 1.96, sombra('#fbf8f1', k)); cuad(t + .2, t + .8, 1.42, 1.46, sombra('#fbf8f1', k));
        cuad(t + .1, t + .9, .82, .88, sombra('#ffffff', k + .04), linea);
      }
    } else if (w.a === 'puerta') {
      cuad(t + .1, t + .9, 0, 2.2, sombra('#fbf8f1', k), linea);
      cuad(t + .16, t + .84, 0, 2.14, sombra('#9a6a3f', k), sombra('#9a6a3f', .45));
      cuad(t + .24, t + .76, 1.22, 2.02, sombra('#b5814f', k)); cuad(t + .24, t + .76, .18, 1.06, sombra('#b5814f', k));
      const [x, y] = f(t + .72, 1.08); c.beginPath(); c.arc(x, y, 2.2, 0, 2 * Math.PI); c.fillStyle = '#f2c230'; c.fill();
    }
    const a0 = q.eje === 'a' ? q.u0 + m0 : q.u0, a1 = q.eje === 'a' ? q.u0 + m1 : q.u1;   // en la esquina, la tapa de la otra pared cubre el cuadrito
    poly([P(a0, q.v0, h), P(a1, q.v0, h), P(a1, q.v1, h), P(a0, q.v1, h)], TAPA, sombra(TAPA, .45));
    if (hueco) dVentana(clave, w);
  }
  // Pinturas con textura (v3.31): m = manchitas suaves (cemento, yeso), siempre en el mismo sitio de cada pared; e = azulejo en espiga
  function texturaPared(q, ac, k, m0, m1, h, f, cuad) {
    if (ac.m) {
      let sem = ((q.u * 73856093) ^ (q.v * 19349663) ^ (q.eje === 'a' ? 83492791 : 2971215073)) >>> 0;
      const azar = () => (sem = (Math.imul(sem, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (let i = 0; i < 14; i++) {
        const m = m0 + azar() * (m1 - m0 - .2), hh = azar() * (h - .14), w = .08 + azar() * .14, ah = .05 + azar() * .09, t = (azar() - .5) * .1;
        cuad(m, Math.min(m1, m + w), hh, hh + ah, sombra(ac.c, k + t));
      }
    }
    if (ac.e) {
      c.lineWidth = LW * .8; c.strokeStyle = sombra(ac.e, k); c.beginPath();
      for (let hh = .1; hh < h; hh += .2) {
        let arriba = false; c.moveTo(...f(m0, hh));
        for (let m = m0 + .1; m <= m1 + .001; m += .1) { arriba = !arriba; c.lineTo(...f(Math.min(m, m1), Math.min(h, hh + (arriba ? .1 : 0)))); }
      }
      c.stroke();
    }
  }
  // Ventana o ventanal 3D (VENTANAS en config.js): g0 = pared 'a' de la casilla, g1 = la 'b'; el apoyo es el centro de esa casilla
  function fotoVentana(clave, w) {
    const f = FOTOS[w.a]; if (!f) return null;
    const [a, b, e] = clave.split(','), g = e === 'b' ? 1 : 0;
    return { nombre: `m3d_${w.a}_${f.colores[(w.e || 0) % f.colores.length]}_g${g}`, medidas: f.giros[g], u: +a + .5, v: +b + .5 };
  }
  function dVentana(clave, w) {
    const x = fotoVentana(clave, w), im = x && imgFoto(x.nombre), s = FOTO_ESCALA; if (!im) return;
    const [ww, hh, ax, ay] = x.medidas, [px, py] = P(x.u, x.v, 0);
    c.drawImage(enMascara ? marcoDe(im) : im, px - ax / s, py - ay / s, ww / s, hh / s);
  }
  // v3.41: para saber qué es de adentro (la luz de las lámparas), la ventana cuenta sin su vidrio: por el vidrio se ve lo de atrás
  let enMascara = false;
  const soloMarco = new Map();
  function marcoDe(im) {
    let m = soloMarco.get(im); if (m) return m;
    m = document.createElement('canvas'); m.width = im.naturalWidth; m.height = im.naturalHeight;
    try {
      const x = m.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, m.width, m.height), q = d.data;
      for (let i = 3; i < q.length; i += 4) q[i] = q[i] > 200 ? 255 : 0;
      x.putImageData(d, 0, 0);
    } catch (e) { m = im; }
    soloMarco.set(im, m); return m;
  }
  // Con una puerta o ventana en la mano (v2.96): donde estaba se ve la pared lisa y donde está, como quedaría
  const verPared = (clave, w) => !abre || (clave !== abre.clave && clave !== abre.de) ? w : clave === abre.clave ? Object.assign({}, w, { a: abre.a, e: abre.e }) : { c: w.c };
  function golpePared(clave, h = bajita(clave) ? ALTO_CORTE : ALTO_PARED) {   // h: el alto (las altas de verdad, para tapada(), siempre ALTO_PARED)
    const q = cajaPared(clave);
    return envoltura(esquinas(q.u0 - .08, q.u1 + .08, q.v0 - .12, q.v1 + .12, 0, Math.max(h, .7)));
  }

  // ---------- Muebles ----------
  // Muebles 3D (v2.70): imágenes hechas en Blender con la misma vista y escala (taller/muebles_3d; las pasa herramientas/muebles3d.py).
  // FOTOS (muebles3d.js) dice, por giro, el tamaño de la imagen y dónde cae el centro de la huella en el piso: ahí se pega.
  const FOTO_IMG = {};
  function nombreFoto(id, e, g) { const d = MUEBLES[id], f = FOTOS[d.foto], gg = g < f.giros.length ? g : 0; return [`m3d_${d.foto}_${(d.tonos || f.colores)[e || 0]}_g${gg}`, f.giros[gg]]; }
  // Las hojas animadas grandes dejan de ocupar la caché del lienzo tras un minuto sin usarse.
  const usoHojas = new Map();
  let revisarHojas = 0;
  // Una hoja en uso nunca se expulsa. Presupuesto de píxeles decodificados, no de bytes del WebP.
  function soltarHojas(t, enTablero = false) {
    const limite = (enTablero ? 28 : navigator.deviceMemory <= 4 ? 72 : 112) * 1024 * 1024;
    let bytes = 0;
    const viejas = [];
    for (const [id, ultima] of usoHojas) {
      const im = FOTO_IMG[id];
      if (!im?.complete) continue;
      const peso = im.naturalWidth * im.naturalHeight * 4;
      bytes += peso;
      if (enTablero || t - ultima > 3200) viejas.push({ id, im, ultima, peso });
    }
    for (const { id, im, ultima, peso } of viejas.sort((a,b) => a.ultima - b.ultima)) {
      if (bytes <= limite && t - ultima < (enTablero ? 8000 : 28000)) break;
      PEDIDAS.delete(im); delete FOTO_IMG[id]; usoHojas.delete(id); bytes -= peso;
    }
  }
  function imgFoto(nombre) {
    if (es3D(nombre)) {
      const t = Date.now();
      usoHojas.set(nombre, t);
      if (t > revisarHojas) {
        revisarHojas = t + 2400;
        soltarHojas(t);
      }
    }
    let im = FOTO_IMG[nombre];
    if (!im) im = FOTO_IMG[nombre] = traer(nombre);
    return im.complete && im.naturalWidth ? im : null;
  }
  function dFoto(k) {
    if (k.sentado) { sentar(k); return; }
    let [nombre, [w, h, ax, ay]] = nombreFoto(k.id, k.e, k.g), im = imgFoto(nombre), s = FOTO_ESCALA;
    // v3.33: lo que gira (el ventilador): pasa por sus cuadros (<foto>_c1…cN, hechos en Blender) unas 10 veces por segundo.
    // Si un cuadro todavía no cargó, se queda el de siempre (nunca parpadea)
    const d = MUEBLES[k.id];
    if (d.gira && !quieto()) {
      const q = Math.floor(Date.now() / 100) % (d.gira + 1), f2 = q && FOTOS[d.foto + '_c' + q];
      if (f2) { const im2 = imgFoto(`m3d_${d.foto}_c${q}_${(d.tonos || f2.colores)[k.e || 0]}_g0`); if (im2) { im = im2; [w, h, ax, ay] = f2.giros[0]; } }
    }
    if (!im) return;
    const [x, y] = P(k.u + k.du / 2, k.v + k.dv / 2, k.h0);
    c.drawImage(im, x - ax / s, y - ay / s, w / s, h / s);
    // v3.41: al atardecer y de noche, lo que alumbra se ve encendido. La luz va solo sobre la lámpara misma, no en un halo encima de
    // la gente (el dueño: «que se vea que alumbra pero que no me afecte la vista de los personajes»). Las del techo (luz) ya brillan
    // así desde v3.33 y de noche se quedan igual (el dueño, al verlas como de día: «así me encantó»)
    const L = encendido && !enMascara && !d.luz && LUCES[k.id];
    if (L) {
      let ub = k.u + k.du / 2, vb = k.v + k.dv / 2;
      if (d.pared) { if (k.g % 2) ub = k.u + .1; else vb = k.v + .1; }   // (donde está su luz: como en fuentesDeLuz)
      const [bx, by] = P(ub, vb, k.h0 + L[0]), r = (L[1] > 2.3 ? .42 : .32) * W * Math.SQRT2 * s;
      const m = brilloDe(im, (bx - x) * s + ax, (by - y) * s + ay, r, L[3] || '255,226,175'), g0 = c.globalAlpha, op = c.globalCompositeOperation;
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = g0 * encendido;
      c.drawImage(m, bx - r / s, by - r / s, m.width / s, m.height / s);
      c.globalAlpha = g0; c.globalCompositeOperation = op;
    }
  }
  // La luz de una lámpara encendida: un cuadrito alrededor de su bombillo con la luz recortada a la forma de la lámpara
  // (bx, by, r: en puntos de su foto). Se hace una vez y se guarda
  let encendido = 0;   // qué tan encendidas están las luces (0 de día; 1 de noche): lo pone pintar()
  const brillos = new Map();
  function brilloDe(im, bx, by, r, col) {
    const clave = [im.src, Math.round(bx), Math.round(by), Math.round(r), col].join('|');
    let m = brillos.get(clave); if (m) return m;
    const n = Math.max(1, Math.ceil(2 * r)), x = (m = document.createElement('canvas')).getContext('2d');
    m.width = m.height = n;
    // (dos veces la lámpara: lo que es medio transparente, como los huecos del mimbre, casi no se enciende y deja ver lo de atrás)
    x.drawImage(im, r - bx, r - by); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, r - bx, r - by); x.globalCompositeOperation = 'source-in';
    const g = x.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, 'rgba(255,240,214,.42)'); g.addColorStop(.4, `rgba(${col},.28)`); g.addColorStop(.8, `rgba(${col},.07)`); g.addColorStop(1, `rgba(${col},0)`);
    x.fillStyle = g; x.fillRect(0, 0, n, n);
    brillos.set(clave, m); return m;
  }
  // Los clientes van y vienen (v2.74; v3.92, como ahora entran y salen caminando, cada quien a su hora): cada persona se queda 7 de cada 10 partes de
  // RATO y el resto no está. suSilla: dónde se sentó cada quien, para que nadie cambie de silla porque otro llegó o se fue
  const RATO = 150e3, suSilla = new Map(), comieron = new Map();   // comieron: quién acaba de comer → hasta cuándo no vuelve (se va de verdad)
  let filaIba = null;
  // v3.92: en los bancos del jardín también se sientan los que pasean (no cuentan como asientos); si llueve, nadie se queda afuera
  const esBanco = k => /^banco/.test(k.id);
  const centroSilla = k => { const [du, dv] = huella(k.id, k.g), [a, b] = MUEBLES[k.id].asiento ? acercaSilla(k) : [0, 0]; return [k.u + du / 2 + a, k.v + dv / 2 + b]; };
  // Quién está en la cafetería (v2.79): primero los clientes que esperan en la fila de unir (sentados si tienen dibujo sentado y hay silla;
  // si no, de pie frente al mostrador); en las sillas que sobran, los que van y vienen (nunca uno que ya está en la fila)
  // globos: dónde está cada cliente de la fila (k = su puesto en S.pedidos), para ponerle encima la burbuja con su pedido
  function mesaDe(n) {
    const k = porN[n]; if (!k || !MUEBLES[k.id].asiento) return;
    const [a, b] = FRENTE[k.g], mesa = ocup[(k.u + a) + ',' + (k.v + b)]?.normal;
    if (mesa && MUEBLES[mesa.id].mesa) return mesa.n;
  }
  const afinidad = new Map();
  for (const [peso, ...grupo] of [[3, ...CHICAS_MESA], ...GRUPOS_MESA]) {
    for (const a of grupo) for (const b of grupo) if (a !== b) {
      const clave = a + ':' + b;
      afinidad.set(clave, Math.max(peso === 3 && (a === 'mayer' || b === 'mayer') ? 6 : peso, afinidad.get(clave) || 0));
    }
  }
  function mesaPreferida(id, opciones, ocupadas, pendientes, mantener, extra) {
    if (opciones.length < 2) return opciones[0];
    const afecto = q => afinidad.get(id + ':' + q) || 0;
    const cerca = new Map(), plazas = new Map();
    for (const [n, indice] of ocupadas) if (indice) {
      const m = mesaDe(n); if (m == null) continue;
      cerca.set(m, (cerca.get(m) || 0) + afecto(SENTADOS[indice - 1].id) - 1);
    }
    for (const k of opciones) {
      const m = mesaDe(k.n);
      if (m != null) plazas.set(m, (plazas.get(m) || 0) + 1);
    }
    const juntos = pendientes.filter(q => afecto(q) >= 6).length;
    let mejor, max = -Infinity;
    for (const k of opciones) {
      const m = mesaDe(k.n);
      const nota = (cerca.get(m) || 0) * 8 + Math.min(juntos, (plazas.get(m) || 1) - 1) * 4
        + (mantener.has(k.n) ? 2 : 0) + (extra ? extra(k) : k.g < 2 ? .5 : 0);
      if (nota > max) { max = nota; mejor = k; }
    }
    return mejor;
  }
  function quienEsta(t) {
    // Quien tiene dos pedidos (v3.63: hay más puestos que personas) está una sola vez, con el que le falte menos
    const falta = p => { const i = asignar(p); return i.filter(x => x < 0).length / i.length; };
    const fila = S.pedidos.map((p, k) => p && { k, id: (CLIENTES[p.q] || {}).id, f: falta(p) }).filter(Boolean)
      .filter((x, n, a) => !a.some((y, m) => y.id === x.id && (y.f < x.f || (y.f === x.f && m < n)))), ids = fila.map(x => x.id);
    for (const id of filaIba || []) if (!ids.includes(id)) comieron.set(id, t + RATO * .5);
    filaIba = ids;
    const sillas = new Map(), pie = [], globos = [];
    const libres = asientos.slice().sort((a, b) => (a.g > 1) - (b.g > 1) || a.n - b.n);   // v3.64: primero las sillas donde se les ve la cara
    const esperados = ids.slice(0, libres.length);
    const reservas = new Set(esperados.map(q => suSilla.get(q)));
    // Las reservas orientan a los nuevos incluso cuando el familiar está al final de la fila.
    for (const q of esperados) {
      const n = suSilla.get(q);
      if (n && asientos.some(s => s.n === n)) sillas.set(n, SENTADOS.findIndex(s => s.id === q) + 1);
    }
    const ocupadasAntes = new Set(suSilla.values()), otros = new Set(libres.map(s => s.n).filter(n => !ocupadasAntes.has(n)));
    for (const { k, id } of fila) {
      const i = SENTADOS.findIndex(x => x.id === id);
      let s = i >= 0 && libres.find(k => k.n === suSilla.get(id));
      if (!s && i >= 0 && libres.length) {
        const posibles = libres.filter(k => !reservas.has(k.n));
        s = mesaPreferida(id, posibles.length ? posibles : libres, sillas, esperados, otros);
      }
      if (s) libres.splice(libres.indexOf(s), 1);
      if (s) { const [cu, cv2] = centroSilla(s); suSilla.set(id, s.n); sillas.set(s.n, i + 1); globos.push({ k, id, n: s.n, u: cu, v: cv2 + .05, h: 1.5, cuello: 1 }); continue; }   // (la silla se dibuja más cerca de su mesa)
      const x = DE_PIE.find(x => x.id === id); if (x) pie.push([x, k]);
    }
    const enc = encargado(), usados = new Set(ids);   // la encargada tampoco se sienta (si es Majo, tampoco llega Majo clienta); nadie en dos sillas
    if (enc === 'jugadora') usados.add('majo');
    const bancos = E.cosas.filter(esBanco), llueve = climaDe(t, horaAhora()).llueve > .2, aqui = k => !llueve || interior.has(k.u + ',' + k.v), sitiosV = [...libres, ...bancos].filter(aqui);
    for (const k of [...libres, ...bancos]) sillas.set(k.n, 0);
    if (pasajeroBahia && (pasajeroBahia.obra !== S.obra || t > pasajeroBahia.hasta || usados.has(pasajeroBahia.id))) pasajeroBahia = null;
    const delCarro = pasajeroBahia?.id;
    // Una mesa se despide junta. Quien sigue esperando un pedido conserva su sitio.
    const despedidas = new Set();
    for (const [id, n] of suSilla) {
      const i = SENTADOS.findIndex(s => s.id === id), mesa = mesaDe(n);
      if (mesa && id !== delCarro && !usados.has(id) && (comieron.get(id) > t || (t / RATO + i * .37) % 1 >= .7)) despedidas.add(mesa);
    }
    for (const [id, n] of suSilla) if (despedidas.has(mesaDe(n)) && !usados.has(id)) {
      comieron.set(id, t + RATO * .5);
      if (id === delCarro) pasajeroBahia = null;
    }
    const visitas = SENTADOS.map((s, i) => { const x = t / RATO + i * .37; return { i, id: s.id, n: Math.floor(x), va: x % 1 }; }).filter(x => (x.va < .7 && !(comieron.get(x.id) > t) || x.id === pasajeroBahia?.id) && !usados.has(x.id) && x.id !== enc && !paseo.some(p => p.plan && (p.id === x.id || p.anfitrion === x.id))).sort((a, b) => (b.id === pasajeroBahia?.id) - (a.id === pasajeroBahia?.id) || b.va - a.va).slice(0, Math.ceil(libres.length * .8) + bancos.length);
    const fuera = q => !interior.has(q.u + ',' + q.v);
    const reservasV = new Set(visitas.map(x => suSilla.get(x.id)));
    for (const x of visitas) {
      let k = sitiosV.find(q => q.n === suSilla.get(x.id));
      if (!k) {
        const hay = [...sillas].some(([n, i]) => i && fuera(porN[n]));
        const l = sitiosV.filter(q => !reservasV.has(q.n));
        const nota = q => azar(q.n * 7 + x.i * 13 + x.n) + (!hay && fuera(q) ? 2 : 0);
        k = mesaPreferida(x.id, l.length ? l : sitiosV, sillas, visitas.map(v => v.id), reservasV, nota);
      }
      if (!k) continue;
      sitiosV.splice(sitiosV.indexOf(k), 1); sillas.set(k.n, x.i + 1); suSilla.set(x.id, k.n); usados.add(x.id);
    }
    for (const id of [...suSilla.keys()]) if (!SENTADOS.some((s, i) => s.id === id && sillas.get(suSilla.get(id)) === i + 1)) suSilla.delete(id);
    const ocupado = alBano(t, sillas, globos);   // v3.68: uno se levantó al baño
    const sitios = frenteMostrador(pie.length);
    sitios.forEach(([u, v], i) => globos.push({ k: pie[i][1], id: pie[i][0].id, u: u + .5, v: v + .5, h: 1.82 * (pie[i][0].grande || 1), cuello: 1.22 }));   // el globo sube con el que es más grande (v3.12)
    // caras: la cabeza de cada persona, para que las burbujas no las tapen (ve: si mira para acá)
    const caras = [...asientos, ...bancos].filter(s => sillas.get(s.n)).map(s => { const [cu, cv2] = centroSilla(s); return { u: cu, v: cv2 + .05, h: 1.46, cuello: 1, ve: s.g < 2, id: SENTADOS[sillas.get(s.n) - 1].id }; });
    (majo ? [...sitios, majo] : sitios).forEach(([u, v], i) => caras.push({ u: u + .5, v: v + .5, h: 1.75, cuello: 1.22, ve: true, id: i < sitios.length ? pie[i][0].id : encargado() }));
    return { sillas, pie: sitios.map((p, i) => [pie[i][0], ...p]), globos, caras, ocupado };
  }
  // Cada BANO.cada segundos alguien que está sentado va al baño y vuelve (mejor uno que no esté en la fila: el que sí, se lleva su burbuja un ratico)
  let ida = { k: 0, n: 0 };
  function alBano(t, sillas, globos) {
    if (!banos.length || estadoBano() === 'sucio') return false;
    const c = BANO.cada * 1000, k = Math.floor(t / c), va = t - k * c;
    if (ida.k !== k) { const s = asientos.filter(a => sillas.get(a.n)), otros = s.filter(a => !globos.some(g => g.n === a.n)), l = otros.length ? otros : s; ida = { k, n: s.length > 1 && va < 2000 ? l[k % l.length].n : 0 }; }
    if (!ida.n || va > BANO.dura * 1000 || !sillas.get(ida.n)) return false;
    const quien = SENTADOS[sillas.get(ida.n) - 1].id; sillas.set(ida.n, 0); const g = globos.findIndex(x => x.n === ida.n); if (g >= 0) globos.splice(g, 1);
    return quien;
  }
  // Casillas libres frente a los mostradores (del lado de los clientes; si no caben, una fila más atrás)
  function frenteMostrador(n) {
    const r = [], usado = new Set(majo ? [majo.join()] : []), barras = E.cosas.filter(k => k.id === 'mostrador');
    const libre = (a, b) => mia(a, b) && !(ocup[a + ',' + b] || {}).normal && !enBano(a, b) && !usado.has(a + ',' + b) && !tapada(a + .5, b + .5, 1.2, a + b + 1.01);
    for (const paso of [1, 2]) for (const k of barras) {
      const [fu, fv] = FRENTE[k.g];
      for (const [a, b] of celdas(k.id, k.u, k.v, k.g)) {
        const u = a + fu * paso, v = b + fv * paso;
        if (r.length < n && libre(u, v) && !paredEntre(a, b, a + fu, b + fv) && (paso === 1 || !paredEntre(a + fu, b + fv, u, v))) { usado.add(u + ',' + v); r.push([u, v]); }
      }
    }
    return r;
  }
  // Para que nadie aparezca ni se vaya de golpe: lo que se vio antes en cada silla y quién está de pie (se desvanecen en CRUZA ms, lo mismo que tarda quien caminaba en irse: js/pasos.js)
  const vistoSilla = new Map(), vistoPie = new Map();
  function cambioSilla(n, s, t) {
    let v = vistoSilla.get(n);
    if (!v) vistoSilla.set(n, v = { s, antes: s, desde: 0 }); else if (v.s !== s) Object.assign(v, { antes: v.s, s, desde: t });
    return v;
  }
  function dePie(pie, t) {   // [{ s, u, v, al }]: al = qué tan visible (aparece o se va)
    const hoy = new Set(pie.map(([s]) => s.id));
    for (const [s, u, v] of pie) { const x = vistoPie.get(s.id); if (!x || x.hasta) vistoPie.set(s.id, { s, u, v, desde: t, hasta: 0 }); else Object.assign(x, { u, v }); }
    const r = [];
    for (const [id, x] of vistoPie) {
      if (!hoy.has(id) && !x.hasta) x.hasta = t;
      const al = x.hasta ? 1 - (t - x.hasta) / CRUZA : Math.min(1, (t - x.desde) / CRUZA);
      if (x.hasta && al <= 0) vistoPie.delete(id); else r.push({ ...x, al: Math.max(0, al) });
    }
    return r;
  }
  // Al construir, las personas (clientes y Majo) se desvanecen para ver bien los muebles y vuelven al terminar (v2.90)
  let gente = { de: 1, a: 1, t: 0 };
  const alfaGenteEn = t => gente.de + (gente.a - gente.de) * Math.min(1, (t - gente.t) / 350);
  function alfaGente(t) {
    const a = herr ? 0 : 1;
    if (a !== gente.a) gente = { de: alfaGenteEn(t), a, t };
    return alfaGenteEn(t);
  }
  let firmaSillas = '';
  const firmaDe = t => { const q = quienEsta(t); return encargado() + q.ocupado + estadoBano() + '|' + [...q.sillas].join(';') + '|' + q.pie.map(([s, u, v]) => s.id + u + ',' + v).join(); };
  // El reloj de inicio.js pregunta cada segundo: si alguien llegó o se fue, se vuelve a pintar
  function revisarSillas() { if (enCafe() && E && firmaDe(Date.now()) !== firmaSillas) pedir(); }
  // ---------- La perrita (v3.13; v3.19 con sus cosas, js/mascota.js): pasea por tus terrenos de una casilla a la de al lado ----------
  // Si está en el piso de la cafetería, se queda adentro; triste o dormida no se mueve. De noche va a su camita y, después de comer, a su
  // platito (si los compró y los puso). Su popó y su regalo salen en las casillas de al lado. Sin su dibujo todavía, se ve el emoji
  let perro = null;   // { u, v, de: [u, v] (de dónde viene), t0 (cuándo salió), dur (lo que tarda), sig (próximo paso), mira (1 a la derecha, -1 a la izquierda) }
  // v3.82: su cuerpo animado, con su ropa y su barro (js/nani.js). Aquí tiene el suyo; nunca empieza a caminar sin la hoja de caminar lista
  const PASO_P = 1000;   // ms por casilla: un ciclo de caminar
  let naniAqui = null; const cuerpoP = () => naniAqui || (naniAqui = cuerpoNani());
  const perroImgs = {};
  const libreP = (u, v) => mia(u, v) && !enJardin(u, v) && !(ocup[u + ',' + v] || {}).normal && !enBano(u, v) && !(majo && majo[0] === u && majo[1] === v);
  // v3.38 (el dueño: «donde se ponga la cama ahí dormirá»); v3.77: su camita y su platito son muebles como los demás (`nani` en MUEBLES).
  // Despierta no se sube (su casilla está ocupada, como la de cualquier mueble)
  const deNani = que => E.cosas.find(k => MUEBLES[k.id].nani === que);   // 'camita' o 'platito', si está puesto
  const cosaNani = (u, v) => { const k = (ocup[u + ',' + v] || {}).normal; return k ? MUEBLES[k.id].nani : undefined; };
  function lugarPerro() {
    // Al entrar, busca el lado de los clientes. Detrás de la barra puede quedar encerrada entre la caja y Majo.
    if (!durmiendo() && !VISITA && S.tuto < 0 && !herr) {
      for (const k of asientos) {
        if (mesaDe(k.n) == null) continue;
        for (const [a, b] of FRENTE) {
          const u = k.u + a, v = k.v + b;
          if (E.pisos[u + ',' + v] && libreP(u, v) && !paredEntre(u, v, k.u, k.v)) return [u, v];
        }
      }
    }
    // Si no hay sitio, al lado de Majo, primero en el piso y después en la grama.
    for (const piso of [true, false]) if (majo) for (const [du, dv] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const u = majo[0] + du, v = majo[1] + dv; if (libreP(u, v) && !paredEntre(majo[0], majo[1], u, v) && (!piso || E.pisos[u + ',' + v])) return [u, v]; }
    for (const k of Object.keys(E.pisos)) { const [u, v] = k.split(',').map(Number); if (libreP(u, v)) return [u, v]; }
    return null;
  }
  // Dónde tiene que estar ahora: en su camita (dormida) o en su platito (el primer minuto después de comer).
  // v3.38: sin camita duerme en el piso de la cafetería (si estaba en la grama, entra; elige el sitio una vez y se queda ahí)
  function sitioPerro(ahora) {
    const q = deNani(durmiendo() ? 'camita' : 'platito');
    if (durmiendo()) {
      if (q) return [q.u, q.v];
      if (!perro.piso || !libreP(...perro.piso)) perro.piso = E.pisos[perro.u + ',' + perro.v] ? [perro.u, perro.v] : lugarPerro() || [perro.u, perro.v];
      return perro.piso;
    }
    perro.piso = null;
    if (q && ahora - (S.mascota.comioT || 0) < 60e3) return [q.u, q.v];
    return null;
  }
  const comiendoAqui = ahora => !!perro && cosaNani(perro.u, perro.v) === 'platito' && ahora - (S.mascota.comioT || 0) < 60e3;
  // Solo juega en el salón, con alguien al alcance y sin atravesar paredes.
  function companiaNani(u, v, ahora, soloCano = false) {
    for (const [id, g] of andando) {
      if (soloCano && id !== 'cano') continue;
      if (g.sale || g.ruta || !/^[sp]/.test(g.visto) || g.diceT > ahora || posaParaFoto(id) || ronda?.con === id) continue;
      const a = Math.floor(g.u), b = Math.floor(g.v), d = Math.abs(a - u) + Math.abs(b - v);
      if (d < 1 || d > 2 || !!E.pisos[a + ',' + b] !== !!E.pisos[u + ',' + v]) continue;
      const i = u + Math.sign(a - u), j = i === u ? v + Math.sign(b - v) : v;
      if (paredEntre(u, v, i, j) || (d === 2 && (!libreP(i, j) || paredEntre(i, j, a, b)))) continue;
      return { id, g };
    }
  }
  // Mira hasta seis pasos por el suelo libre para encontrar con quién jugar.
  function buscaCompania(ahora, opciones, adentro) {
    if (!opciones.length || perro.descanso > ahora || VISITA || herr || S.tuto >= 0 || !andando.size) return;
    const vistos = new Set([perro.u + ',' + perro.v]), cola = [];
    function anota(u, v, primer, pasos) {
      const k = u + ',' + v;
      if (vistos.has(k) || (adentro && !E.pisos[k]) || !libreP(u, v)) return;
      vistos.add(k); cola.push({ u, v, primer, pasos });
    }
    for (const op of opciones) anota(...op, op, 1);
    const buscaCano = andando.has('cano');
    let alternativa;
    for (const { u, v, primer, pasos } of cola) {
      if (companiaNani(u, v, ahora, buscaCano)) return primer;
      if (!alternativa && companiaNani(u, v, ahora)) alternativa = primer;
      if (pasos < 6) for (const [a, b] of FRENTE) {
        if (!paredEntre(u, v, u + a, v + b)) anota(u + a, v + b, primer, pasos + 1);
      }
    }
    return alternativa;
  }
  function juegaNani(x, ahora, libre) {
    if (!libre || x.anda || herr || VISITA || S.tuto >= 0 || humorPerro() === 'triste' || comiendoAqui(ahora)) { perro.juego = null; return; }
    if (!perro.juego && !(perro.descanso > ahora)) {
      if (perro.revisa > ahora) return;
      const amigo = companiaNani(perro.u, perro.v, ahora, true) || companiaNani(perro.u, perro.v, ahora);
      if (!amigo) { perro.revisa = ahora + 750; return; }
      const { g } = amigo;
      if (!cuerpoP().prepara('saltar')) return;
      perro.juego = { ...amigo, t0: ahora, silla: g.visto };
      perro.mira = g.u - g.v > x.u - x.v ? 1 : -1;
      perro.sig = ahora + 4200; perro.descanso = ahora + 26500;
      g.dice = amigo.id === 'cano' ? '¡Busca la pelota!' : ['¡Atrapa!', '¡A jugar!', '¡Va la pelota!'][(ahora >>> 2) % 3]; g.diceDe = ahora; g.diceT = ahora + 1750;
    }
    const j = perro.juego;
    if (!j) return;
    const t = ahora - j.t0;
    if (j.g.sale || j.g.visto !== j.silla || andando.get(j.id) !== j.g || t >= 3500 || posaParaFoto(j.id)) { perro.juego = null; return; }
    if (t >= 2300 && !j.volvio) {
      j.volvio = true; j.g.dice = '¡Muy bien!'; j.g.diceDe = ahora; j.g.diceT = ahora + 1450;
    }
    if (t > 850 && t < 1660) cuerpoP().prepara('girar');
    if (t < 2300) x.pelota = { g: j.g, a: t / 2300 };
    return t < 380 ? 'sentada' : t < 1660 ? 'saltar' : 'girar';
  }
  function pelotaNani(x) {
    const { g, a } = x.pelota, r = 1 - Math.abs(2 * a - 1);
    const u = g.u + (x.u - g.u) * r, v = g.v + (x.v - g.v) * r;
    const [px, py] = P(u, v, .99 - .43 * r + .75 * Math.sin(Math.PI * r));
    c.save(); c.translate(px, py); c.rotate(a * 12);
    c.beginPath(); c.arc(0, 0, 4.3, 0, 2 * Math.PI); c.fillStyle = '#f4493e'; c.fill();
    c.clip(); c.fillStyle = '#ffde54'; c.fillRect(-5, -1.3, 10, 2.6);
    c.beginPath(); c.arc(-2, -2, 1.2, 0, 2 * Math.PI); c.fillStyle = '#fff'; c.fill(); c.restore();
  }
  function pasoPerro(ahora) {
    if (!perro) { const p = lugarPerro(); if (!p) return null; perro = { u: p[0], v: p[1], de: p, t0: 0, sig: ahora + 2000, mira: 1 }; }
    const sitio = sitioPerro(ahora);
    const cazar = !quieto() && !sitio && !herr && !VISITA && S.tuto < 0 && !durmiendo() && humorPerro() !== 'triste' && !comiendoAqui(ahora) && climaDe(ahora,horaAhora()).llueve <= .2;
    if (!cazar) perro.alas = null;
    const camina = !quieto(), puede = () => !camina || cuerpoP().prepara('caminar');
    const ir = (u, v) => {
      perro.de = [perro.u, perro.v]; perro.u = u; perro.v = v; perro.t0 = ahora;
      perro.dur = camina ? PASO_P * Math.max(1, Math.hypot(u - perro.de[0], v - perro.de[1])) : 450;
      perro.mira = u - v >= perro.de[0] - perro.de[1] ? 1 : -1;
    };
    if (sitio && (perro.u !== sitio[0] || perro.v !== sitio[1]) && puede()) { ir(sitio[0], sitio[1]); perro.sig = ahora + 3000; }
    const baja = !sitio && !!cosaNani(perro.u, perro.v);   // ya despertó o ya comió: se baja de una vez
    if ((baja || ahora >= perro.sig && !quieto() && humorPerro() !== 'triste') && !sitio && !durmiendo() && puede()) {
      const adentro = E.pisos[perro.u + ',' + perro.v];
      const op = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([du, dv]) => [perro.u + du, perro.v + dv])
        .filter(([u, v]) => libreP(u, v) && !paredEntre(perro.u, perro.v, u, v) && (!adentro || E.pisos[u + ',' + v]));
      // En el descanso entre juegos persigue una mariposa, sin atravesar paredes.
      const amistad = !perro.alas && buscaCompania(ahora, op, adentro);
      if (cazar && !perro.alas && op.length && ahora >= (perro.proximoVuelo || 0) &&
          !amistad) {
        perro.alas = { pasos: 3, fin: 0, color: ['azul','naranja','amarilla'][Math.floor(Math.random()*3)] };
        perro.proximoVuelo = ahora + 33000;
      }
      if (!op.length || perro.alas?.fin) perro.alas = null;
      const cerca = !perro.alas && amistad;
      if (op.length) {
        const adelante = op.filter(([u,v]) => u !== perro.de[0] || v !== perro.de[1]);
        const l = perro.alas && adelante.length ? adelante : op;
        const [u, v] = cerca || l[Math.floor(Math.random() * l.length)]; ir(u, v);
      }
      if (perro.alas) {
        const f = perro.alas;
        f.hasta = ahora + perro.dur;
        perro.sig = f.hasta + 70;
        if (!--f.pasos) { f.fin = f.hasta + 1350; perro.sig = f.fin + 400; cuerpoP().prepara('saltar'); }
      } else perro.sig = ahora + (perro.dur || 450) + (cerca ? 550 : (camina ? 4500 : 1800) + Math.random() * 4500);
    }
    const dur = perro.dur || 450, a = Math.min(1, (ahora - perro.t0) / dur), atras = (u, v) => cosaNani(u, v) === 'platito' ? .37 : .5;   // come detrás de su platito
    const [pu, pv] = perro.de, m0 = atras(pu, pv), m1 = atras(perro.u, perro.v), x = { u: pu + m0 + (perro.u + m1 - pu - m0) * a, v: pv + m0 + (perro.v + m1 - pv - m0) * a, h: 0 };
    // v3.77: a su camita entra (y sale) de un saltito por encima del borde, y ahí se acuesta adentro
    const cama = deNani('camita');
    if (cama) {
      bordeCama(cama);   // (que su dibujo ya esté listo cuando se acueste)
      const cerca = Math.hypot(x.u - cama.u - .5, x.v - cama.v - .5);
      if (cerca < .7) {
        x.k = cama.u + cama.v + 1.005;   // encima de la camita
        if (a < 1) x.h = Math.sin(Math.PI * (1 - cerca / .7)) * .3 + (1 - cerca / .7) * .05;
        else if (durmiendo()) { x.cama = cama; x.t = ahora - perro.t0 - dur; perro.mira = cama.g ? 1 : -1; }   // la cabeza, hacia el moñito
      }
    }
    if (!camina) x.h = Math.max(x.h, Math.sin(Math.PI * a) * .12);
    if (camina && perro.t0 && a < 1) x.anda = 1;
    const f = perro.alas;
    if (f && f.fin && ahora >= f.fin) perro.alas = null;
    if (perro.alas) {
      const aleteo = Math.sin(ahora / 180), sube = Math.max(0,(ahora - f.hasta)/1350);
      x.vuelo = { col: f.color, u: x.u + (perro.u-pu)*.43 + aleteo*.09, v: x.v + (perro.v-pv)*.43,
        h: .75 + .15*aleteo + 1.25*sube, alfa: Math.min(1, (1-sube)*4) };
    }
    const juego = perro.alas ? f.fin && ahora >= f.hasta && 'saltar' : juegaNani(x, ahora, camina && !sitio);
    x.pose = juego || (x.anda ? 'caminar' : comiendoAqui(ahora) ? 'comer' : poseNani()); cuerpoP().poner(x.pose);
    return x;
  }
  const altoPerro = () => MASCOTA.alto * M / .8, altoNani = () => altoPerro() * 1.25;   // altoNani: el de su cuadro de 384 (arriba le sobra sitio para saltar)
  // Dónde se puede tocar: un poco más grande que el dibujo (es chiquito para el dedo)
  function polPerro(x) { const al = altoPerro(), m = M * .3, [px, py] = P(x.u, x.v, x.h); return [[px - al * .4 - m, py - al - m], [px + al * .4 + m, py - al - m], [px + al * .4 + m, py + m], [px - al * .4 - m, py + m]]; }
  const imgPerro = id => { if (!(id in perroImgs)) perroImgs[id] = archivoDe(id) ? traer(id) : null; const i = perroImgs[id]; return i && i.complete && i.naturalWidth ? i : null; };
  // Un dibujo de sus cosas parado en (px, py): con su alto en px, o el emoji si todavía no está
  function dCosaPerro(id, emo, px, py, alto) {
    const img = imgPerro(id);
    if (img) { const w = alto * img.naturalWidth / img.naturalHeight; c.drawImage(img, px - w / 2, py - alto, w, alto); return; }
    c.font = `${Math.round(alto * .9)}px serif`; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = '#000'; c.fillText(emo, px, py);
  }
  // zzz que suben despacito (v3.77: claritas y con borde, para que se vean también de noche)
  function zetas(ahora, al, px, py) {
    if (quieto()) return;
    c.save(); c.font = `bold ${Math.round(al * .2)}px sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = al * .04; c.strokeStyle = '#6f7fe0'; c.fillStyle = '#fff';
    const g0 = c.globalAlpha, lado = perro.mira;
    for (let k = 0; k < 3; k++) { const f = (ahora / 2400 + k / 3) % 1, zx = px + lado * al * (.3 + .2 * f) + Math.sin(f * 7) * al * .03, zy = py - al * (.5 + .5 * f); c.globalAlpha = g0 * Math.sin(Math.PI * f); c.strokeText('z', zx, zy); c.fillText('z', zx, zy); }
    c.restore();
  }
  // Acostada en su camita (v3.77): se hunde al caer, respira, y el borde de adelante le queda encima (se ve adentro, no pegada arriba)
  const bordeCama = k => { const f = FOTOS.camita_nani_frente; return [imgFoto(`m3d_camita_nani_frente_${f.colores[k.e || 0]}_g${k.g}`), f.giros[k.g]]; };
  function dormida(x, ahora, al, px, py) {
    const [im, [w, h, ax, ay]] = bordeCama(x.cama), s = FOTO_ESCALA;
    const cae = Math.max(0, 1 - x.t / 420), hunde = quieto() ? 0 : Math.sin(cae * Math.PI * 1.5) * cae * .16;   // (respira sola: su dibujo se mueve)
    c.save(); c.translate(px, py + 1.75); c.scale(1 + hunde * .5, 1 - hunde); cuerpoP().dibujar(c, 0, 0, altoNani() * 1.15, perro.mira); c.restore();
    if (im) c.drawImage(im, px - ax / s, py - ay / s, w / s, h / s);
    zetas(ahora, al, px, py);
  }
  function dPerro(x, ahora) {
    const al = altoPerro(), [px, py] = P(x.u, x.v), [, py2] = P(x.u, x.v, x.h);
    if (!cuerpoP().listo) return;
    if (x.cama) { dormida(x, ahora, al, px, py); return; }
    c.beginPath(); c.ellipse(px, py, al * .3, al * .12, 0, 0, 2 * Math.PI); c.fillStyle = 'rgba(60,40,20,.18)'; c.fill();
    cuerpoP().dibujar(c, px, py2, altoNani(), perro.mira);
    if (durmiendo() && !x.anda) zetas(ahora, al, px, py2);
  }
  // La popó y el regalo: cada uno en una casilla libre cerca de ella (se elige una vez y se queda ahí)
  const sitios = {};
  function sitioCerca(clave) {
    if (sitios[clave] && libreP(...sitios[clave])) return sitios[clave];
    const usados = new Set(Object.values(sitios).map(p => p + ''));
    const u0 = perro ? perro.u : 0, v0 = perro ? perro.v : 0, cand = [];
    for (let du = -4; du <= 4; du++) for (let dv = -4; dv <= 4; dv++) {
      const u = u0 + du, v = v0 + dv;
      if ((du || dv) && libreP(u, v) && !usados.has([u, v] + '') && (!E.pisos[u0 + ',' + v0] || E.pisos[u + ',' + v])) cand.push([Math.abs(du) + Math.abs(dv) + estorbo(u, v) * 2, u, v]);   // v3.92: donde se vea
    }
    cand.sort((a, b) => a[0] - b[0]);
    return cand.length ? (sitios[clave] = [cand[0][1], cand[0][2]]) : null;
  }
  // Lo de la perrita en el mundo: popó (con moscas si lleva rato) y su regalo (su camita y su platito son muebles)
  function cosasPerro(lista, ahora, ag) {
    const m = S.mascota, ver = f => () => { const g0 = c.globalAlpha; c.globalAlpha = g0 * ag; f(); c.globalAlpha = g0; };
    m.popos.forEach((t, k) => {
      const s = sitioCerca('popo' + t); if (!s) return;
      const [px, py] = P(s[0] + .5, s[1] + .5), viejo = ahora - t > MASCOTA.moscas * 3600e3, al = M * .3;
      lista.push({ k: s[0] + s[1] + .01, o: 2, f: ver(() => {
        dCosaPerro('perro_popo', '💩', px, py, al);
        if (viejo) for (let j = 0; j < 2; j++) { const a = ahora / 260 + j * Math.PI;   // v3.36: la mosquita dibujada (o 🪰 si falta)
          dCosaPerro('perro_mosca', '🪰', px + Math.cos(a) * al * .6, py - al * (.8 + .25 * Math.sin(a * 1.3)), al * .4); }
      }), g: { tipo: 'popoP', k, u: s[0] + .5, v: s[1] + .5, pol: [[px - al, py - al * 1.6], [px + al, py - al * 1.6], [px + al, py + al * .4], [px - al, py + al * .4]] } });
    });
    if (m.regalo) {
      const s = sitioCerca('regalo'); if (!s) return;
      const [px, py] = P(s[0] + .5, s[1] + .5), al = M * .4, sal = quieto() ? 0 : Math.abs(Math.sin(ahora / 300)) * M * .08;
      lista.push({ k: s[0] + s[1] + .01, o: 2, f: ver(() => dCosaPerro('perro_regalo', '🎁', px, py - sal, al)),
        g: { tipo: 'regaloP', pol: [[px - al, py - al * 1.4], [px + al, py - al * 1.4], [px + al, py + al * .3], [px - al, py + al * .3]] } });
    }
  }
  // Un cliente sentado: primero la silla del juego y encima la persona; de espaldas, el respaldo vuelve a ir encima de ella
  function sentar(k) {
    const s = SENTADOS[k.sentado - 1], vacia = { ...k, sentado: 0 }, atras = k.g >= 2, d = atras ? s.espalda : s.frente, cu = k.u + k.du / 2, cv2 = k.v + k.dv / 2, espejo = k.g === 1 || k.g === 3;   // giros 1 y 3: el dibujo en espejo
    dFoto(vacia);
    if (en3D(s.id)) { if (!sentado3D(pincel, s.id, cu, cv2, FRENTE[k.g], atras, espejo)) return; }
    else {
      if (!d.img) d.img = traer('cuerpo_' + d.id);
      if (!d.img.complete || !d.img.naturalWidth) return;
      const [x, y] = P(cu, cv2), e = M / d.pxm, w = d.img.naturalWidth, h = d.img.naturalHeight;
      c.save(); c.translate(x, y); if (espejo) c.scale(-1, 1); if (posaParaFoto(s.id)) c.rotate(.1);
      c.drawImage(d.img, -d.x * e, -d.y * e, w * e, h * e); c.restore();
    }
    if (atras) {   // el respaldo (de .44 a 1.05 m, a .24 m del centro hacia atrás) se vuelve a pintar encima
      const Q = k.g === 2 ? (a, hh) => P(cu + a, cv2 + .24, hh) : (a, hh) => P(cu + .24, cv2 + a, hh);
      c.save(); c.beginPath(); [Q(-.24, .44), Q(.24, .44), Q(.24, 1.05), Q(-.24, 1.05)].forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.clip();
      dFoto(vacia); c.restore();
    }
  }
  // Las sillas se acercan solas a la mesa que tienen al lado (v3.28, pedido de Majo: «que se vea más natural y no queden a tanta
  // distancia»): de frente o de lado se corren hacia ella y en una esquina, en diagonal. Solo cambia dónde se dibujan (la silla sigue en
  // su casilla: la partida no cambia); como se calcula al dibujar, la silla que se arrastra ya se ve donde va a quedar.
  // Con el respaldo hacia la mesa no se mueve. Primero la mesa a la que mira, después una de lado y por último una en la esquina
  const ACERCA = { recta: .26, esquina: .2 };
  function acercaSilla(k) {
    const [fu, fv] = FRENTE[k.g], esMesa = (a, b) => { const o = ocup[a + ',' + b]; return o && o.normal && MUEBLES[o.normal.id].mesa; };
    let mejor = null, nota = -1;
    for (const [du, dv] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const a = k.u + du, b = k.v + dv, mira = fu * du + fv * dv, diag = du && dv;
      if (mira < 0 || !esMesa(a, b)) continue;
      if (diag ? (paredEntre(k.u, k.v, a, k.v) || paredEntre(a, k.v, a, b)) && (paredEntre(k.u, k.v, k.u, b) || paredEntre(k.u, b, a, b)) : paredEntre(k.u, k.v, a, b)) continue;
      const n = diag ? 0 : mira > 0 ? 2 : 1;
      if (n > nota) { nota = n; mejor = [du, dv, diag]; }
    }
    if (!mejor) return [0, 0];
    const d = mejor[2] ? ACERCA.esquina : ACERCA.recta;
    return [mejor[0] * d, mejor[1] * d];
  }
  function dibujarCosa(k) {
    const [du, dv] = huella(k.id, k.g), kk = Object.assign({}, k, { du, dv, h0: k.h0 || 0 });
    if (MUEBLES[k.id].asiento) { const [a, b] = acercaSilla(k); kk.u += a; kk.v += b; }
    const d = MUEBLES[k.id], cae = brota && brota.n === k.n && brota.cae, t = brota && brota.n === k.n ? (performance.now() - brota.t0) / (cae ? 640 : 420) : 1;
    if (t >= 1) return dFoto(kk);
    if (cae) {   // v3.92 (el dueño: «que se note cuando construyes»): cae de arriba, se aplasta al tocar el piso, levanta polvo y se asienta
      const [x, y] = P(kk.u + du / 2, kk.v + dv / 2, kk.h0), p = Math.min(1, t / .42), q = Math.max(0, (t - .42) / .58), s = q ? Math.sin(q * Math.PI * 2.2) * Math.pow(1 - q, 1.6) * .2 : -.06 * p;
      if (q && !brota.polvo) { brota.polvo = true; if (!d.encima) soltarPolvo(kk.u + du / 2, kk.v + dv / 2, Math.max(du, dv) * .55); SON.asienta(Math.max(du, dv)); }
      c.save(); c.globalAlpha *= Math.min(1, t * 8); c.translate(x, y - 1.9 * M * (1 - p * p)); c.scale(1 + s * .75, 1 - s); c.translate(-x, -y); dFoto(kk); c.restore(); pedir(); return;
    }
    // Recién puesto (v2.71): sale del piso con un rebote (crece, se pasa un poquito y se asienta), estirándose al subir
    const [x, y] = P(kk.u + du / 2, kk.v + dv / 2, kk.h0 + (MUEBLES[k.id].cuelga || 0)), q = t - 1, u = 1 + 3.5 * q * q * q + 2.5 * q * q, s = .55 + .45 * u, e = Math.sin(t * Math.PI) * .09;
    c.save(); c.translate(x, y); c.scale(s * (1 - e * .6), s * (1 + e)); c.translate(-x, -y); dFoto(kk); c.restore(); pedir();
  }
  // El mueble que se acaba de poner o mover: rebota (dibujarCosa) y suelta brillos donde quedó
  let brota = null;
  function brotar(n, nuevo) {   // nuevo: cae de arriba (lo que va en una pared o en el techo, no)
    const k = porN[n]; if (!k) return; const d = MUEBLES[k.id];
    brota = { n, t0: performance.now(), cae: nuevo && !quieto() && !d.pared && !d.techo && !d.piso }; pedir();
    if (brota.cae) return void setTimeout(() => brillos2(k), 280); brillos2(k);
  }
  function brillos2(k) {   // los brillos de donde quedó
    const [du, dv] = huella(k.id, k.g), b = cv.getBoundingClientRect(), f = b.width / ancho, w = 46 * cam.z * f;
    const [x, y] = aPantalla(k.u + du / 2, k.v + dv / 2, MUEBLES[k.id].cuelga || (k.h0 || 0) + Math.min(MUEBLES[k.id].alto, 1.4) / 2);
    chispas(-1, { left: b.left + x * f - w / 2, top: b.top + y * f - w / 2, width: w, height: w });
  }
  // v3.92: paredes que salen del piso y pisos que caen casilla por casilla. nacen: clave → cuándo empieza
  const nacen = new Map(), NACE = 340; let reciente = 0;   // reciente: el último mueble nuevo (al terminar, alguien va a verlo: js/pasos.js)
  const nace = (k, espera) => { if (!quieto()) nacen.set(k, performance.now() + espera); };
  const creciendo = k => { const t0 = nacen.get(k); if (t0 == null) return 1; const z = (performance.now() - t0) / NACE; if (z >= 1) { nacen.delete(k); return 1; } return Math.max(0, z); };
  function paredNace(clave, pinta) {
    if (enMascara || !nacen.has(clave)) return pinta();
    const antes = creciendo(clave), z = antes; if (!z) return; if (z >= 1) return pinta();
    const q = 1 + 2.7 * Math.pow(z - 1, 3) + 1.7 * Math.pow(z - 1, 2), h = bajita(clave) ? ALTO_CORTE : ALTO_PARED, w = cajaPared(clave), pol = envoltura(esquinas(w.u0 - .03, w.u1 + .03, w.v0 - .03, w.v1 + .03, 0, h + .5));
    if (!polvos.some(p => p.clave === clave)) { soltarPolvo((w.u0 + w.u1) / 2, (w.v0 + w.v1) / 2, .5); if (polvos.length) polvos[polvos.length - 1].clave = clave; SON.piedra(); }
    c.save(); c.beginPath(); pol.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.clip(); c.translate(0, (1 - q) * h * M); pinta(); c.restore();
  }
  function pisoNace(k, u, v, id) {
    if (!nacen.has(k)) return dPiso(u, v, id);
    const z = creciendo(k); if (!z) return; if (z >= 1) { SON.baldosa(); return dPiso(u, v, id); }
    const [x, y] = P(u + .5, v + .5), s = .4 + .6 * (1 + 2.7 * Math.pow(z - 1, 3) + 1.7 * Math.pow(z - 1, 2));
    c.save(); c.globalAlpha *= Math.min(1, z * 3); c.translate(x, y - (1 - z) * (1 - z) * 26); c.scale(s, s); c.translate(-x, -y); dPiso(u, v, id); c.restore();
  }
  // v3.33 (pedido del dueño): las lámparas del techo están encendidas: un charquito de luz cálida sobre la mesa que tienen
  // debajo (o en el piso si no hay mesa) y un resplandor suave alrededor del bombillo. luz = alto del bombillo (m)
  function luzCalida(k, d, que) {
    const b = (ocup[k.u + ',' + k.v] || {}).normal, sup = b ? MUEBLES[b.id].sup || 0 : 0;
    const enMesa = sup > 0, h = que === 'foco' ? d.luz : enMesa ? sup : 0, r = que === 'foco' ? .3 : enMesa ? .4 : .85;
    const [x, y] = P(k.u + .5, k.v + .5, h), R = r * W * Math.SQRT2;   // un círculo de radio r en el piso se ve como elipse de r·W·√2 de ancho y la mitad de alto
    const fuerza = que === 'foco' ? .42 : enMesa ? .5 : .36;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, `rgba(255,206,130,${fuerza})`); g.addColorStop(enMesa && que !== 'foco' ? .45 : .55, `rgba(255,190,110,${fuerza * .4})`); g.addColorStop(1, 'rgba(255,180,100,0)');
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); if (que !== 'foco') c.scale(1, .5);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 2 * Math.PI); c.fill(); c.restore();
  }
  // ---------- Atardecer y noche (v3.41) ----------
  // La hora del mundo sigue a la del cuarto de Nani: de 16:30 a 17:30 llega el atardecer (tono cálido), de 18:30 a 19:30 se hace de
  // noche y de 5:30 a 6:30 vuelve el día (cambia despacito, sin saltos). horaFija: para las pruebas
  let horaFija = null, verObra = 0;
  const DIA = [255, 255, 255], TARDE = [255, 208, 168], NOCHE = [84, 96, 158];
  const mezcla = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const horaAhora = () => { const t = new Date(); return horaFija ?? t.getHours() + t.getMinutes() / 60; };
  function tonoMundo() {
    const h = horaAhora(), rampa = (a, b) => Math.min(1, Math.max(0, (h - a) / (b - a)));
    let tarde = 0, noche = 0;
    if (h >= 16.5 && h < 19.5) { noche = rampa(18.5, 19.5); tarde = rampa(16.5, 17.5) * (1 - noche); }
    else if (h >= 19.5 || h < 5.5) noche = 1;
    else if (h < 6.5) noche = 1 - rampa(5.5, 6.5);
    if (!tarde && !noche) return null;
    return { base: mezcla(mezcla(DIA, TARDE, tarde), NOCHE, noche), tarde, noche, on: Math.max(noche, tarde * .45) };
  }
  // Cómo se alumbra: el dibujo se hace como de día y encima va un lienzo de luz que el navegador multiplica (blanco = como de día;
  // azul = noche). Afuera: oscuro, con la luz de los faroles y la que sale por puertas y ventanas. Adentro: la misma oscuridad, más la
  // luz de las lámparas de cada cuarto (no pasa sus paredes; con varias, el cuarto se ve como de día). Qué es de adentro lo dice una
  // máscara que se pinta en el mismo orden que el dibujo: el piso de los cuartos, la cara de adentro de las paredes, los muebles y la
  // gente de adentro la llenan, y lo de afuera (la cara de afuera de las paredes, lo que está en la terraza) la borra. Así lo que está
  // delante manda, y por el vidrio de las ventanas se ve lo de atrás (de noche, afuera). Lo de adentro va en el espacio del mundo
  // (pasear la cámara no lo cambia) y solo se vuelve a hacer cuando algo cambia: un mueble, la hora, alguien que llega o la perrita que
  // camina. Así, de noche casi no pesa
  const capaAfuera = document.createElement('canvas'), luzAdentro = document.createElement('canvas'), mascara = document.createElement('canvas');
  const medir = (x, w, h) => { if (x.width !== w || x.height !== h) { x.width = w; x.height = h; } return x.getContext('2d'); };
  const LUZ_PX = 2;   // la luz es suave: 1 punto por cada 2 de la pantalla
  const enMundo = x => x.setTransform(cam.z / LUZ_PX, 0, 0, cam.z / LUZ_PX, cam.x / LUZ_PX, cam.y / LUZ_PX);
  let luzVisible = false, solAntes = '0', claveAfuera = '', claveAdentro = '', firmaMascara = '', tMascara = 0, camAntes = '', obraAntes = -1, luzLista = false;
  const verLuz = si => { if (si !== luzVisible) { luzVisible = si; cvLuz.style.display = si ? 'block' : 'none'; } };
  const verSol = a => { const s = a.toFixed(2); if (s !== solAntes) { solAntes = s; solTarde.style.opacity = s; } };
  // Lo que alumbra (LUCES en config.js): dónde está la luz (u, v, alto), su radio en casillas, su fuerza, su color y su cuarto
  function fuentesDeLuz() {
    const r = [];
    for (const k of E.cosas) {
      const L = LUCES[k.id], d = MUEBLES[k.id]; if (!L) continue;
      if (d.pared && bajita(paredDe(k.u, k.v, k.g))) continue;   // en una pared bajita no se ve (ni alumbra)
      const [du, dv] = huella(k.id, k.g); let u = k.u + du / 2, v = k.v + dv / 2;
      if (d.pared) { if (k.g % 2) u = k.u + .1; else v = k.v + .1; }   // pegada a su pared
      r.push({ u, v, h: (d.encima ? altoBase(k) : 0) + L[0], R: L[1], s: L[2], col: L[3] || '255,232,200', cuarto: cuartos.get(k.u + ',' + k.v) });
    }
    for (const L of lucesAfuera()) r.push(L);   // v3.88
    for (const [pieza, , u, v] of mundoEvento()) { const L = LUCES[pieza]; if (L) r.push({ u, v, h: L[0], R: L[1], s: L[2], col: L[3] || '255,232,200' }); }   // v3.69: los faroles de un evento
    r.push({ u: LETRERO[0], v: LETRERO[1], h: .7, R: 1.25, s: 1, col: '255,238,209' });   // La tabla y las flores, iluminadas por los farolitos
    return r;
  }
  function charco(x, f, a, soloPiso) {   // la luz de una lámpara: en el piso (un círculo) y en el aire (paredes, muebles y gente cerca)
    const R = f.R * W * Math.SQRT2, partes = [[0, R, .5, 1]];
    if (!soloPiso) partes.push([Math.min(Math.max(f.h * .6, .6), 1.4), R * .85, .8, .85]);
    for (const [hh, rr, esc, k] of partes) {
      const [px, py] = P(f.u, f.v, hh), g = x.createRadialGradient(0, 0, 0, 0, 0, rr), s = Math.min(1, f.s * a * k);
      g.addColorStop(0, `rgba(255,247,235,${s})`); g.addColorStop(.35, `rgba(${f.col},${s * .8})`); g.addColorStop(.7, `rgba(${f.col},${s * .3})`); g.addColorStop(1, `rgba(${f.col},0)`);
      x.save(); x.translate(px, py); x.scale(1, esc); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rr, 0, 2 * Math.PI); x.fill(); x.restore();
    }
  }
  function hacerAfuera(t, fuentes, w, h) {   // la luz de afuera, del tamaño de la pantalla
    const x = medir(capaAfuera, w, h);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgb(${t.base})`; x.fillRect(0, 0, w, h);
    if (t.noche) {   // de noche: las orillas de la pantalla más oscuras y la luna sobre el mar (arriba a la derecha)
      const o = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.hypot(w, h) * .6);
      o.addColorStop(0, 'rgba(10,14,40,0)'); o.addColorStop(1, `rgba(10,14,40,${.35 * t.noche})`); x.fillStyle = o; x.fillRect(0, 0, w, h);
      const l = x.createRadialGradient(w * .95, 0, 0, w * .95, 0, Math.max(w, h) * .7);
      l.addColorStop(0, `rgba(175,195,240,${.4 * t.noche})`); l.addColorStop(1, 'rgba(175,195,240,0)'); x.fillStyle = l; x.fillRect(0, 0, w, h);
    }
    enMundo(x);
    for (const f of fuentes) if (f.cuarto == null) charco(x, f, t.on);   // los faroles y lo que alumbra en la terraza
    // Por las puertas y ventanas de un cuarto alumbrado sale luz al piso de afuera
    for (const [clave, w2] of Object.entries(E.paredes)) {
      if (!w2.a) continue;
      const [A, B] = ladosPared(clave), ia = interior.has(A.join()), ib = interior.has(B.join()); if (ia === ib) continue;
      const [I, X] = ia ? [A, B] : [B, A], id = cuartos.get(I.join()), [u0, v0, e] = clave.split(','), cu = e === 'a' ? +u0 + .5 : +u0, cvv = e === 'a' ? +v0 : +v0 + .5;
      let s = 0; for (const f of fuentes) if (f.cuarto === id) s += f.s * Math.pow(Math.max(0, 1 - Math.hypot(f.u - cu, f.v - cvv) / (f.R + .5)), 1.5);
      if (s < .05) continue;
      const k = esPuerta(w2.a) || w2.a === 'ventanal' ? 1 : .6;
      charco(x, { u: cu + (X[0] - I[0]) * .7, v: cvv + (X[1] - I[1]) * .7, h: 0, R: 1.6, s: Math.min(.8, s) * k, col: '255,226,180' }, t.on, true);
    }
  }
  function hacerAdentro(t, fuentes, es) {   // la luz de los cuartos, en el espacio del mundo (lo que ocupan: cajaLuz)
    const [x0, y0, x1, y1] = cajaLuz, x = medir(luzAdentro, Math.ceil((x1 - x0) * es), Math.ceil((y1 - y0) * es));
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.fillStyle = `rgb(${t.base})`; x.fillRect(0, 0, luzAdentro.width, luzAdentro.height);
    x.setTransform(es, 0, 0, es, -x0 * es, -y0 * es);
    // Un cuarto con lámparas se aclara un poco entero (la luz rebota) y cada lámpara alumbra alrededor, sin pasar sus paredes
    const fuerzaCuarto = new Map();
    for (const f of fuentes) if (f.cuarto != null) fuerzaCuarto.set(f.cuarto, (fuerzaCuarto.get(f.cuarto) || 0) + f.s);
    for (const [id, s] of fuerzaCuarto) { x.fillStyle = `rgba(255,236,212,${Math.min(.4, .12 * s) * t.on})`; x.fill(formaCuarto[id]); }
    for (const f of fuentes) if (f.cuarto != null) { x.save(); x.clip(formaCuarto[f.cuarto]); charco(x, f, t.on); x.restore(); }
  }
  function hacerMascara(lista, es) {   // qué es de adentro (ya con su luz): el piso de los cuartos y, en orden, lo de adentro llena y lo de afuera borra
    const [x0, y0, x1, y1] = cajaLuz, d = medir(mascara, luzAdentro.width, luzAdentro.height);
    d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, mascara.width, mascara.height);
    d.setTransform(es, 0, 0, es, -x0 * es, -y0 * es); d.fillStyle = '#fff'; d.beginPath();
    for (const k of interior) { const [u, v] = k.split(',').map(Number); [P(u, v), P(u + 1, v), P(u + 1, v + 1), P(u, v + 1)].forEach((p, i) => i ? d.lineTo(...p) : d.moveTo(...p)); d.closePath(); }
    d.fill();
    const lejos = pol => { let a = 1e9, b = 1e9, e = -1e9, f = -1e9; for (const [px, py] of pol) { a = Math.min(a, px); b = Math.min(b, py); e = Math.max(e, px); f = Math.max(f, py); } return e < x0 || a > x1 || f < y0 || b > y1; };
    const antes = c; c = d; enMascara = true;
    try {
      for (const x of lista) {
        if (x.mundo || (x.g && x.g.pol && lejos(x.g.pol))) continue;   // lo que no toca los cuartos no cambia nada
        d.globalCompositeOperation = x.dentro ? 'source-over' : 'destination-out'; x.f();
      }
    } finally { c = antes; enMascara = false; }
    d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-in'; d.drawImage(luzAdentro, 0, 0);
  }
  function luzDeNoche(t, lista, ahora, gente) {
    const w = Math.ceil(ancho / LUZ_PX), h = Math.ceil(alto / LUZ_PX), fuentes = fuentesDeLuz(), ff = JSON.stringify(fuentes);
    const es = Math.min(1, Math.max(.5, Math.round(cam.z / LUZ_PX * 4) / 4));   // la máscara, más fina de cerca
    let cambio = !luzLista || cvLuz.width !== w || cvLuz.height !== h;
    const kf = [cam.x, cam.y, cam.z, w, h, t.base, t.on.toFixed(3), verCuartos, ff].join();
    if (kf !== claveAfuera) { hacerAfuera(t, fuentes, w, h); claveAfuera = kf; cambio = true; }
    // Un pedir() que no es de la cámara (llegó un dibujo, se movió algo): la máscara se vuelve a hacer
    const camara = [cam.x, cam.y, cam.z].join(), obra = verObra !== obraAntes && camara === camAntes;
    camAntes = camara; obraAntes = verObra;
    if (cajaLuz) {
      const kd = [t.base, t.on.toFixed(3), verCuartos, ff, es].join(), firma = kd + '|' + gente;
      if (kd !== claveAdentro) { hacerAdentro(t, fuentes, es); claveAdentro = kd; }
      if (firma !== firmaMascara || obra || ahora - tMascara > 1000) { hacerMascara(lista, es); firmaMascara = firma; tMascara = ahora; cambio = true; }
    }
    if (cambio) {   // se junta en el lienzo de encima: la luz de afuera y, donde toca, la de adentro
      const j = medir(cvLuz, w, h);
      j.setTransform(1, 0, 0, 1, 0, 0); j.globalCompositeOperation = 'copy'; j.drawImage(capaAfuera, 0, 0);
      if (cajaLuz) {
        const z = cam.z / LUZ_PX / es;
        j.globalCompositeOperation = 'source-over'; j.setTransform(z, 0, 0, z, (cam.x + cajaLuz[0] * cam.z) / LUZ_PX, (cam.y + cajaLuz[1] * cam.z) / LUZ_PX); j.drawImage(mascara, 0, 0);
      }
      luzLista = true;
    }
    // Construyendo, la luz se multiplica aquí mismo (lo que se dibuja después no se oscurece); si no, la multiplica el navegador
    verLuz(!herr); verSol(t.tarde);
    if (herr) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.drawImage(cvLuz, 0, 0, cv.width, cv.height); c.restore(); }
  }
  const altoBase = k => { const o = ocup[k.u + ',' + k.v]; return o && o.normal ? MUEBLES[o.normal.id].sup || 0 : 0; };
  function golpeCosa(k) {
    if (MUEBLES[k.id].pared || MUEBLES[k.id].techo) {   // lo de pared (y lo del techo, v3.31) se toca en su dibujo
      const [, [w, h, ax, ay]] = nombreFoto(k.id, k.e, k.g), s = FOTO_ESCALA, [du, dv] = huella(k.id, k.g), [x, y] = P(k.u + du / 2, k.v + dv / 2, 0), x0 = x - ax / s, y0 = y - ay / s;
      return [[x0, y0], [x0 + w / s, y0], [x0 + w / s, y0 + h / s], [x0, y0 + h / s]];
    }
    return golpeSuelo(k);
  }
  function golpeSuelo(k) { const d = MUEBLES[k.id], [du, dv] = huella(k.id, k.g), h0 = d.encima ? altoBase(k) : 0; return envoltura(esquinas(k.u, k.u + du, k.v, k.v + dv, h0, h0 + Math.max(d.alto, .3))); }

  // ---------- El fondo: playa, terrenos, calle ----------
  // Texturas del mundo (imagenes/grama.webp, mar.webp y arena.webp, hechas a 2×): se repiten alineadas a la pantalla, no al piso, así las hojitas salen paradas.
  // Se cargan la primera vez que se pintan; mientras llegan se usa el color liso. Un patrón por lienzo (el catálogo pinta en lienzos aparte).
  const TEX_IMG = {}, TEX = new WeakMap();
  function textura(id) {
    let im = TEX_IMG[id];
    if (!im) im = TEX_IMG[id] = traer(id);
    if (!im.complete || !im.naturalWidth) return null;
    let m = TEX.get(c); if (!m) TEX.set(c, m = {});
    if (!m[id]) { m[id] = c.createPattern(im, 'repeat'); m[id].setTransform(new DOMMatrix([.5, 0, 0, .5, 0, 0])); }
    return m[id];
  }
  const grama = () => textura('grama');

  const MATAS = new Set([...TIPOS_PIDE.plantas.ids]);   // v3.92: las plantas que la brisa mece cuando están afuera
  // ---------- El mundo de playa (v2.87, hecho en Blender: taller/muebles_3d/mundo_3d.py) ----------
  // Palmas en la arena y a los lados, cositas de playa, flores silvestres en la grama de afuera (nunca en tus terrenos),
  // gaviotas paradas y volando sobre el mar, mariposas sobre las flores. Medidas en FOTOS (muebles3d.js, «por» = una por color).
  function dMundo(pieza, color, g, u, v, h, voltear, esc = 1) {
    const f = FOTOS[pieza]; if (!f) return;
    const im = imgFoto(`m3d_${pieza}_${color}_g${g}`); if (!im) return;
    const [w, hh, ax, ay] = (f.por ? f.por[color] : f.giros)[g], s = FOTO_ESCALA, [x, y] = P(u, v, h || 0);
    if (!voltear) { c.drawImage(im, x - ax / s * esc, y - ay / s * esc, w / s * esc, hh / s * esc); return; }
    c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(im, -ax / s, -ay / s, w / s, hh / s); c.restore();
  }
  // La base original de Blender mide 4,066 casillas. Al 49 % ocupa 1,99 × 0,54.
  const escalaJardin = .49;
  let puntaJardin;
  function bordeJardin(u, v) {
    const [x, y] = P(u, v);
    return [[-72, -18], [-72, -49], [-47, -62], [-46, -77], [-35, -89], [-3, -85], [47, -58], [55, -40], [55, -26], [72, -21], [72, 26], [62, 35], [38, 34]].map(([a, b]) => [x + a * escalaJardin, y + b * escalaJardin]);
  }
  function dJardin(u, v, color) {
    const im = imgFoto('jardin_cafe_3d');
    if (!im) return dMundo('letrero', color, 0, u, v, 0, false, escalaJardin);
    const [x, y] = P(u, v), t = nombreCafe(), pal = t.split(' ');
    c.save(); c.translate(x, y); c.scale(escalaJardin, escalaJardin); c.translate(-x, -y);
    c.drawImage(im, x - 80, y - 98, 160, 140);
    if (encendido && !enMascara) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= encendido;
      for (const lado of [-1, 1]) {
        const [bx, by] = P(u + lado * 1.758, v + .227, .45);
        const luz = brilloDe(im, (bx - x + 80) * FOTO_ESCALA, (by - y + 98) * FOTO_ESCALA, 11 * FOTO_ESCALA, '255,184,49');
        c.drawImage(luz, bx - 11, by - 11, 22, 22);
      }
      c.restore();
    }
    // Solo la rotulación sigue el plano vertical de la placa. El render ya trae la perspectiva de la cafetería.
    c.save(); c.translate(...P(u, v + .022, 1.285)); c.transform(1, H / W, 0, 1, 0, 0);
    letra = letra || getComputedStyle(document.body).fontFamily;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#642B10'; c.font = `700 100px ${letra}`;
    const ancho = l => Math.max(...l.map(r => c.measureText(r).width));
    const tam = l => Math.min(l.length > 1 ? 9 : 16, 8100 / ancho(l));
    let lineas = [t];
    for (let k = 1; k < pal.length; k++) {
      const l = [pal.slice(0, k).join(' '), pal.slice(k).join(' ')];
      if (lineas.length === 1 ? tam(l) > tam(lineas) : ancho(l) < ancho(lineas)) lineas = l;
    }
    const n = Math.max(tam(lineas), lineas.length === 1 ? 13 : 9); c.font = `700 ${n}px ${letra}`;
    lineas.forEach((r, k) => c.fillText(r, 0, (k - (lineas.length - 1) / 2) * n + n * .045, 81));
    c.restore();
    puntaJardin ||= new Path2D(formaPrestigio);
    c.translate(...P(u - .85, v + .05, .74)); c.transform(1, H / W, 0, 1, 0, 0);
    c.scale(.105, .105); c.lineJoin = 'round'; c.lineWidth = 9;
    const gema = c.createLinearGradient(0, -45, 0, 45); gema.addColorStop(0, '#ffceff'); gema.addColorStop(.5, '#ff51dc'); gema.addColorStop(1, '#b415a5');
    for (let k = 0; k < ESTRELLAS.niveles.length; k++) {
      c.fillStyle = k < vivo().estrellas ? gema : '#115551'; c.strokeStyle = k < vivo().estrellas ? '#ffdf76' : '#eac470';
      c.fill(puntaJardin); c.stroke(puntaJardin); c.translate(.425 * W / .105, 0);
    }
    c.restore();
  }
  function polMundo(pieza, color, u, v) {   // dónde se toca una cosa del mundo: su dibujo y un poquito más (v3.68)
    const f = FOTOS[pieza]; if (!f) return []; const [w, hh, ax, ay] = (f.por ? f.por[color] : f.giros)[0], s = FOTO_ESCALA, [x, y] = P(u, v), m = 8, x0 = x - ax / s - m, y0 = y - ay / s - m;
    return [[x0, y0], [x0 + w / s + 2 * m, y0], [x0 + w / s + 2 * m, y0 + hh / s + 2 * m], [x0, y0 + hh / s + 2 * m]];
  }
  const azar = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // siempre el mismo para el mismo n
  const FORMAS_PALMA = ['recta', 'inclinada', 'doble'];
  const PALMAS = [];
  // Las palmas: en los mismos sitios que las de antes; cambia la forma y algunas van en espejo
  // v3.36: la fila de la playa va justo en la orilla del pasto (antes, en medio de la arena)
  for (let u = -22, i = 0; u < 58; u += 6.5, i++) PALMAS.push([u + (u * 7 % 3), -.9 - (u * 13 % 3) * .35, FORMAS_PALMA[(i * 2 + (i >> 1)) % 3], i % 3 === 1]);
  for (const [u, v, i] of [[-5, 3, 0], [-7, 11, 1], [-4.5, 18, 2], [36, 4, 1], [38.5, 13, 2], [35.5, 20, 0]]) PALMAS.push([u, v, FORMAS_PALMA[i], i === 1]);
  // Flores silvestres: en la grama de afuera y en los terrenos que no son tuyos (al comprar uno, ahí ya no salen: nunca bajo un mueble)
  const FLORES = [], TIPOS_FLOR = ['amarillas', 'blancas', 'lirios', 'hibisco', 'buganvilla'];
  for (let n = 0; FLORES.length < 60 && n < 900; n++) {
    const otroLado = n % 4 === 3, u = -14 + azar(n) * 60, v = otroLado ? 30.8 + azar(n + .5) * 9 : 1 + azar(n + .5) * 22.5;
    if (FLORES.some(([a, b]) => Math.hypot(a - u, b - v) < 2.6) || PALMAS.some(([a, b]) => Math.hypot(a - u, b - v) < 2.2)) continue;
    FLORES.push([u, v, TIPOS_FLOR[FLORES.length % 5]]);
  }
  // Cositas de playa en la arena: más o menos una cada 6 m
  const COSITAS = [], TIPOS_COSITA = ['estrella', 'caracol', 'concha', 'piedra'];
  for (let n = 0; COSITAS.length < 20 && n < 400; n++) {
    const u = -40 + azar(n + 900) * 120, v = -7.5 + azar(n + 950) * 6.5;
    if (COSITAS.some(([a, b]) => Math.hypot(a - u, b - v) < 3) || PALMAS.some(([a, b]) => Math.hypot(a - u, b - v) < 1.6)) continue;
    COSITAS.push([u, v, TIPOS_COSITA[COSITAS.length % 4]]);
  }
  // Gaviotas paradas en la arena, quietas
  const PARADAS = [[3.6, -6.8, 2, 'tranquila'], [5.2, -6.1, 1, 'mirando'], [18, -5.6, 3, 'tranquila']];
  // Gaviotas volando: cruzan el mar y la playa a lo largo de u (giro 1 = hacia +u, 3 = hacia −u), aletean un rato y planean otro.
  // h = a qué alto vuela (m); el cuerpo está a 0,3 m en el dibujo
  const VUELAN = [{ v: -12, h: 7, vel: 2.4, fase: 0 }, { v: -16, h: 6, vel: -2.1, fase: 17 }, { v: -3, h: 8, vel: 2.8, fase: 41 }, { v: -9.5, h: 5.2, vel: -2.6, fase: 63 }];
  const ALETEO = ['arriba', 'medio', 'abajo', 'medio'];
  // Mariposas: revolotean alrededor de una flor
  const FLORES_FUERA = FLORES.filter(([u, v]) => u < -1 || u > 33 || v > 25);   // las mariposas, sobre flores que nunca son de un terreno
  const MARIPOSAS = ['naranja', 'azul', 'amarilla', 'naranja'].map((col, i) => ({ col, flor: FLORES_FUERA[(i * 7 + 2) % FLORES_FUERA.length], fase: i * 2.3 }));
  const ALAS = ['abierta', 'media', 'cerrada', 'media'];
  const menosMovimiento = matchMedia('(prefers-reduced-motion: reduce)'), quieto = () => menosMovimiento.matches;
  function sombraVuela(u, v, r) {   // sombrita suave en el piso debajo de lo que vuela
    const [x, y] = P(u, v); c.save(); c.translate(x, y); c.scale(1, .32);
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(20,60,80,.16)'); gr.addColorStop(1, 'rgba(20,60,80,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, 2 * Math.PI); c.fill(); c.restore();
  }
  function enElAire(t) {   // t en segundos; lo que vuela va encima de todo
    const quedo = quieto();
    for (const b of VUELAN) {
      const tt = quedo ? b.fase : t + b.fase, largo = 120, u = -40 + (((b.vel * tt) % largo) + largo) % largo;
      const ciclo = tt % 5, pose = ciclo < 3.5 ? ALETEO[Math.floor(tt * 8) % 4] : 'planeo', ola = Math.sin(tt * 1.3) * .3;   // 8 poses por segundo; 1,5 s planeando
      sombraVuela(u + .5, b.v + .5, 13); dMundo('gaviota', pose, b.vel > 0 ? 1 : 3, u + .5, b.v + .5, b.h - .3 + ola);
    }
    for (const [col, u, v, h, fase] of cielosEvento()) {   // v3.69: las cometas de la feria, con su hilo que se pierde a lo lejos
      const tt = quedo ? fase : t + fase, du = Math.sin(tt * .5) * .7 + Math.sin(tt * 1.3) * .2, hh = h + Math.sin(tt * .8) * .25, [x, y] = P(u + du, v, hh), [xa, ya] = P(u - 5, v - 2, 0);
      const hilo = c.createLinearGradient(x, y - 62, xa, ya); hilo.addColorStop(0, 'rgba(255,255,255,.75)'); hilo.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = hilo; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x, y - 62); c.quadraticCurveTo(xa + (x - xa) * .35, y + (ya - y) * .75, xa, ya); c.stroke();
      c.save(); c.translate(x, y); c.rotate(Math.sin(tt * .9) * .12); c.translate(-x, -y); dMundo('evento', 'cometa_' + col, 0, u + du, v, hh); c.restore();
    }
    for (const m of MARIPOSAS) {
      if (!m.flor) continue;
      const tt = quedo ? m.fase : t + m.fase, du = Math.sin(tt * .7) * 1.1 + Math.sin(tt * 1.9) * .3, dv = Math.cos(tt * .55) * .9;
      const h = 1.05 + Math.sin(tt * 2.3) * .25, va = Math.cos(tt * .7) < 0;   // vuela de 0,8 a 1,3 m; hacia dónde va (para voltear el dibujo)
      sombraVuela(m.flor[0] + du, m.flor[1] + dv, 5);
      dMundo('mariposa_' + m.col, ALAS[Math.floor(tt * 12) % 4], 0, m.flor[0] + du, m.flor[1] + dv, h - .48, va);   // 12 poses por segundo; el cuerpo, a 0,48 m en el dibujo
    }
  }
  function fondo(t) {
    const mar = textura('mar');   // se corre despacito hacia la orilla (las crestas van paralelas a ella: bajan 1 px por cada 2 a la derecha)
    if (mar && !quieto()) { const d = (t * 3) % 512; mar.setTransform(new DOMMatrix([.5, 0, 0, .5, -d * .447, d * .894])); }
    poly([P(-300, -300), P(300, -300), P(300, -8), P(-300, -8)], mar || '#5cc6e0');   // el mar
    for (let k = 0; k < 10; k++) poly([P(-70, -8 - 3.2 * (k + 1) / 10), P(110, -8 - 3.2 * (k + 1) / 10), P(110, -8), P(-70, -8)], 'rgba(120,226,222,.086)');   // agua bajita
    poly([P(-70, -8), P(110, -8), P(110, 0), P(-70, 0)], textura('arena') || '#f1dba4');   // la playa
    poly([P(-70, -8), P(110, -8), P(110, -7.35), P(-70, -7.35)], 'rgba(196,160,100,.27)');   // arena mojada
    c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [k, dv, a] of [[0, -8.05, .92], [1, -8.9, .59], [2, -10.1, .35]]) {   // espuma: la de la orilla más blanca
      c.beginPath();
      const f = quieto() ? 0 : t * .5;
      for (let u = -70; u <= 110; u += .5) { const [x, y] = P(u, dv + Math.sin(u * .9 + k * 2 + f) * .14 + Math.sin(u * 2.6 - f) * .05); u === -70 ? c.moveTo(x, y) : c.lineTo(x, y); }
      c.globalAlpha = a; c.lineWidth = (5 - k) / 2; c.stroke(); c.globalAlpha = 1;
    }
  }
  // Orilla del pasto (v3.36): en vez de una raya recta, lenguas de arena que entran en el pasto y matas de pasto que salen
  // a la arena (siempre en el mismo sitio), y una franja de arena clarita que se va borrando
  function orilla() {
    const arena = textura('arena') || '#f1dba4', g = grama() || '#80bf5f';
    for (let k = 0; k < 6; k++) { const a = .05 * (k + 1); poly([P(-70, 0), P(110, 0), P(110, a), P(-70, a)], 'rgba(241,219,164,.16)'); }
    for (let u = -70, n = 0; u < 110; n++) {
      const r = .5 + azar(n + 300) * 1.1, entra = azar(n + 400) < .55, cv = entra ? .05 + azar(n + 500) * .25 : -.05 - azar(n + 500) * .25;
      const [x, y] = P(u + r, cv), rx = r * W * .9, ry = r * H * .55;
      c.beginPath(); c.ellipse(x, y, rx, ry * (entra ? .55 : .45), 0, 0, 2 * Math.PI); c.fillStyle = entra ? arena : g; c.fill();
      u += r * (1.2 + azar(n + 600));
    }
  }
  // Sombra de las paredes en el pasto (v3.36): cada pared echa una sombra suave hacia donde la echan los muebles 3D
  const SOL = [-.28, -.8];   // por metro de alto: el sol de taller/muebles_3d (LUZ) le pega de frente (+v) y un poco de +u
  function sombraParedes() {
    c.beginPath();
    for (const clave of Object.keys(E.paredes)) {
      const q = cajaPared(clave), h = bajita(clave) ? ALTO_CORTE : ALTO_PARED, mu = (q.u0 + q.u1) / 2, mv = (q.v0 + q.v1) / 2;
      const [a0, b0, a1, b1] = q.eje === 'a' ? [q.u0, mv, q.u1, mv] : [mu, q.v0, mu, q.v1];
      let pts = [[a0, b0], [a1, b1], [a1 + SOL[0] * h, b1 + SOL[1] * h], [a0 + SOL[0] * h, b0 + SOL[1] * h]];
      const area = pts.reduce((s, [u, v], i) => { const [u2, v2] = pts[(i + 1) % 4]; return s + u * v2 - u2 * v; }, 0);
      if (area < 0) pts = pts.reverse();   // todas para el mismo lado: donde se cruzan no se oscurece dos veces
      pts.forEach(([u, v], i) => i ? c.lineTo(...P(u, v)) : c.moveTo(...P(u, v))); c.closePath();
    }
    c.fillStyle = 'rgba(30,62,22,.24)'; c.fill('nonzero');
    // y alrededor del pie de cada pared, una sombrita suave (de más ancha y clarita a más angosta), la que se ve desde la cámara
    for (const d of [.75, .5, .3, .15]) {
      c.beginPath();
      for (const clave of Object.keys(E.paredes)) {
        const q = cajaPared(clave), u0 = q.u0 - d, u1 = q.u1 + d, v0 = q.v0 - d, v1 = q.v1 + d;
        c.moveTo(...P(u0, v0)); c.lineTo(...P(u1, v0)); c.lineTo(...P(u1, v1)); c.lineTo(...P(u0, v1)); c.closePath();
      }
      c.fillStyle = 'rgba(30,62,22,.085)'; c.fill('nonzero');
    }
  }
  // Acera (v3.34): losas con sus juntas, bordillo del lado de la calle (b0–b1) y una sombrita donde empieza el pasto
  function acera(v0, v1, b0, b1) {
    poly([P(-70, v0), P(110, v0), P(110, v1), P(-70, v1)], '#e4dccb');
    poly([P(-70, b0), P(110, b0), P(110, b1), P(-70, b1)], '#c4baa6');
    c.strokeStyle = 'rgba(150,138,115,.45)'; c.lineWidth = 1; c.beginPath();
    const a0 = Math.max(v0, b0 === v0 ? b1 : v0), a1 = b0 === v0 ? v1 : b0;
    for (let u = -70; u < 110; u += 1.25) { c.moveTo(...P(u, a0)); c.lineTo(...P(u, a1)); }
    c.moveTo(...P(-70, b0)); c.lineTo(...P(110, b0)); c.moveTo(...P(-70, b1)); c.lineTo(...P(110, b1)); c.stroke();
    const borde = b0 === v0 ? v1 : v0;   // donde la acera toca el pasto
    poly([P(-70, borde - .06), P(110, borde - .06), P(110, borde + .06), P(-70, borde + .06)], 'rgba(60,80,30,.18)');
  }
  // v3.33: lo de la tierra (cosas de la playa, pasto, calle) no se mueve: va en la capa del suelo (ver «suelo» abajo)
  function tierra() {
    for (const [u, v, t] of COSITAS) dMundo('playa', t, 0, u, v);
    poly([P(-70, 0), P(110, 0), P(110, 24.2), P(-70, 24.2)], grama() || '#80bf5f');    // el pasto de alrededor
    orilla();
    acera(24.2, 25, 24.88, 25);                                                         // acera de este lado, con su bordillo
    poly([P(-70, 25), P(110, 25), P(110, 29), P(-70, 29)], '#596072');                  // calle
    poly([P(-70, 25), P(110, 25), P(110, 25.35), P(-70, 25.35)], 'rgba(20,24,40,.16)');  // sombrita del bordillo
    poly([P(-70, 25.9), P(110, 25.9), P(110, 26.5), P(-70, 26.5)], 'rgba(20,24,40,.07)'); // huellas de las ruedas
    poly([P(-70, 27.5), P(110, 27.5), P(110, 28.1), P(-70, 28.1)], 'rgba(20,24,40,.07)');
    c.strokeStyle = 'rgba(244,241,232,.75)'; c.lineWidth = 1.2; c.lineCap = 'butt';      // orillas blancas finitas
    for (const v of [25.2, 28.8]) { c.beginPath(); c.moveTo(...P(-70, v)); c.lineTo(...P(110, v)); c.stroke(); }
    c.strokeStyle = '#f4f1e8'; c.lineWidth = 2.4;
    for (let u = -70; u < 110; u += 3) { c.beginPath(); c.moveTo(...P(u, 27)); c.lineTo(...P(u + 1.5, 27)); c.stroke(); }
    acera(29, 29.8, 29, 29.12);                                                         // acera del otro lado
    poly([P(-70, 29.8), P(110, 29.8), P(110, 110), P(-70, 110)], grama() || '#80bf5f');
  }
  const vecina = (a, b) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([x, y]) => mias.has((a + x) + ',' + (b + y)));
  function terrenos(etiquetas) {   // con etiquetas (construyendo): el precio 🏷️ en los terrenos que se pueden comprar
    if (!herr) return;   // v3.36: mirando, el pasto se ve parejo (sin rayitas ni tu terreno más clarito); construyendo, sí
    for (let f = 0; f < TER_V; f++) for (let k = 0; k < TER_U; k++) {
      const u0 = k * PAR, v0 = f * PAR, pts = [P(u0, v0), P(u0 + PAR, v0), P(u0 + PAR, v0 + PAR), P(u0, v0 + PAR)];
      const g = grama();
      if (mias.has(k + ',' + f)) { poly(pts, g || '#98d873'); if (g) poly(pts, 'rgba(255,250,215,.3)'); }   // lo tuyo, más clarito
      else {
        poly(pts, g || '#76ad5b'); if (g) poly(pts, 'rgba(35,70,25,.12)');                                    // en venta, un poco más oscuro
        c.setLineDash([6, 5]); poly(pts, null, 'rgba(255,255,255,.55)'); c.setLineDash([]);
        if (etiquetas && vecina(k, f)) etiquetas.push([...P(u0 + PAR / 2, v0 + PAR / 2), String(precioTerreno()), k, f]);
      }
    }
  }
  function dPiso(u, v, id) {
    const p = PIS[id] || PIS.madera, q = [P(u, v), P(u + 1, v), P(u + 1, v + 1), P(u, v + 1)], tono = ((u * 7 + v * 13) % 5 - 2) * .015;
    if (p.t === 'damero') {
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const a = u + i / 2, b = v + j / 2;
        poly([P(a, b), P(a + .5, b), P(a + .5, b + .5), P(a, b + .5)], (i + j) % 2 ? p.l : p.c);
      }
      return;
    }
    poly(q, sombra(p.c, tono), sombra(p.l, .05));
    if (p.t === 'terrazo' || p.t === 'hidraulica') { pisoDibujo(u, v, p); return; }   // v3.31
    c.lineWidth = LW; c.strokeStyle = p.l; c.beginPath();
    if (p.t === 'losa') return;   // v3.31: una losa por casilla (solo su borde)
    if (p.t === 'espiga') {   // v3.31: tablitas en zigzag
      for (let j = 0; j < 4; j++) { const b = v + j / 4; c.moveTo(...P(u, b)); for (let i = 1; i <= 8; i++) c.lineTo(...P(u + i / 8, b + (i % 2 ? .25 : 0))); }
      for (let i = 1; i < 8; i++) for (let j = 0; j < 4; j++) { const b = v + j / 4 + (i % 2 ? .25 : 0); c.moveTo(...P(u + i / 8, b)); c.lineTo(...P(u + i / 8, v + j / 4 + (i % 2 ? 0 : .25))); }
      c.globalAlpha = .55; c.stroke(); c.globalAlpha = 1; return;
    }
    if (p.t === 'tablas') {
      for (let j = 1; j < 4; j++) { c.moveTo(...P(u, v + j / 4)); c.lineTo(...P(u + 1, v + j / 4)); }
      for (let j = 0; j < 4; j++) { const s = ((u + j) % 2) * .5 + .25; c.moveTo(...P(u + s, v + j / 4)); c.lineTo(...P(u + s, v + (j + 1) / 4)); }
    } else { c.moveTo(...P(u + .5, v)); c.lineTo(...P(u + .5, v + 1)); c.moveTo(...P(u, v + .5)); c.lineTo(...P(u + 1, v + .5)); }
    c.globalAlpha = p.t === 'tablas' ? .7 : .45; c.stroke(); c.globalAlpha = 1;
  }
  // Pisos con dibujo (v3.31): terrazo = puntitos de piedra (siempre los mismos en cada casilla); hidráulica = un rombo en cada baldosa
  function pisoDibujo(u, v, p) {
    if (p.t === 'terrazo') {
      let sem = ((u * 92837111) ^ (v * 689287499)) >>> 0;
      const azar = () => (sem = (Math.imul(sem, 1664525) + 1013904223) >>> 0) / 4294967296;
      for (const [col, n] of [[p.l, 9], ['#f7f4ee', 6], ['#b99f86', 4]]) {
        c.fillStyle = col; c.beginPath();
        for (let i = 0; i < n; i++) { const a = u + .06 + azar() * .88, b = v + .06 + azar() * .88, r = .025 + azar() * .03; const [x0, y0] = P(a, b); c.moveTo(x0 + r * W, y0); c.ellipse(x0, y0, r * W, r * H, 0, 0, 2 * Math.PI); }
        c.fill();
      }
      return;
    }
    c.fillStyle = p.l; c.beginPath();
    for (const [i, j] of [[0, 0], [.5, 0], [0, .5], [.5, .5]]) {
      const a = u + i + .25, b = v + j + .25, d = .17;
      for (const [x, y] of [[a - d, b], [a, b - d], [a + d, b], [a, b + d]].map(([x, y]) => P(x, y))) c.lineTo(x, y);
      c.closePath();
    }
    c.globalAlpha = .7; c.fill(); c.globalAlpha = 1;
    c.lineWidth = LW; c.strokeStyle = p.l; c.beginPath(); c.moveTo(...P(u + .5, v)); c.lineTo(...P(u + .5, v + 1)); c.moveTo(...P(u, v + .5)); c.lineTo(...P(u + 1, v + .5));
    c.globalAlpha = .4; c.stroke(); c.globalAlpha = 1;
  }
  function cuadricula() {
    c.lineWidth = LW; c.strokeStyle = 'rgba(255,255,255,.4)'; c.beginPath();
    for (const id of mias) {
      const [k, f] = id.split(',').map(Number), u0 = k * PAR, v0 = f * PAR;
      for (let i = 0; i <= PAR; i++) { c.moveTo(...P(u0 + i, v0)); c.lineTo(...P(u0 + i, v0 + PAR)); c.moveTo(...P(u0, v0 + i)); c.lineTo(...P(u0 + PAR, v0 + i)); }
    }
    c.stroke();
  }

  function pintar() {
    pendiente = false;
    if (!S || !S.obra || !enCafe() || !ancho) return;
    al();
    c = ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#5cc6e0'; c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(K * cam.z, 0, 0, K * cam.z, K * cam.x, K * cam.y); LW = 1 / cam.z;
    const etiquetas = [], tono = tonoMundo();   // v3.41: atardecer y noche, con la luz de las lámparas
    encendido = tono ? tono.on : 0;
    fondo(Date.now() / 1000);
    // v3.33: el suelo (pasto, calle, terrenos y pisos) se guarda en una capa mientras la cámara está quieta y nada cambia: así,
    // 20 veces por segundo (el mar, la gente, la perrita) solo se pega esa capa en vez de volver a pintar cientos de pedacitos.
    // Construyendo no se usa (ahí cambia a cada rato y lleva los precios de los terrenos). Cualquier pedir() la vuelve a armar
    const pintaSuelo = () => { tierra(); terrenos(herr ? etiquetas : null); sombraParedes(); for (const [k, id] of Object.entries(E.pisos)) { const [u, v] = k.split(',').map(Number); pisoNace(k, u, v, id); } pintaCaminito(pincel, 0, true); };
    const clave = herr ? '' : [cam.x, cam.y, cam.z, cv.width, cv.height, Object.keys(E.pisos).length, mias.size].join();
    const pegar = () => { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(capaSuelo, 0, 0); c.setTransform(K * cam.z, 0, 0, K * cam.z, K * cam.x, K * cam.y); };
    if (clave && sueloVale && clave === sueloClave) pegar();
    else if (clave && clave === clavePrevia) {   // la cámara se quedó quieta: se arma la capa
      if (capaSuelo.width !== cv.width || capaSuelo.height !== cv.height) { capaSuelo.width = cv.width; capaSuelo.height = cv.height; }
      const x = capaSuelo.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      x.setTransform(K * cam.z, 0, 0, K * cam.z, K * cam.x, K * cam.y);
      c = x; pintaSuelo(); c = ctx; sueloClave = clave; sueloVale = true; pegar();
    } else pintaSuelo();
    clavePrevia = clave;
    const tiempo = climaDe(Date.now(), pincel.hora = horaAhora()); pintaMojado(pincel, Date.now(), tiempo);   // v3.88: lo de afuera (js/afuera.js)
    if (!herr) { pincel.ancho = ancho; pincel.alto = alto; pincel.quieto = quieto(); pintaNubes(pincel, Date.now(), (tono ? 1 - tono.noche - tono.tarde * .5 : 1) * (1 - tiempo.llueve), cam, formaCuarto); }   // v3.92
    if (herr && herr !== 'mirar') cuadricula();
    if (arrastre && arrastre.rect) {   // vista previa del piso (un rectángulo en el suelo)
      const { u0, u1, v0, v1 } = arrastre.rect;
      poly([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], 'rgba(255,255,255,.35)', '#ffffff');
    }
    for (const k of E.cosas) if (MUEBLES[k.id].piso && !(fant && fant.n === k.n)) dibujarCosa(k);
    // Lo que tiene alto se ordena de atrás hacia adelante
    const lista = [];
    for (const [clave, w] of Object.entries(E.paredes)) lista.push({ k: ordenPared(clave), o: 0, dentro: interior.has(ladosPared(clave)[1].join()), f: () => paredNace(clave, () => dPared(clave, verPared(clave, w))), g: { tipo: 'pared', ref: clave, pol: golpePared(clave) } });
    const ahora = Date.now(), ag = alfaGente(ahora);
    let funde = ag !== (herr ? 0 : 1);
    // v3.32 (el dueño: «si hay algún personaje y por ahí está el ventilador, que se ponga medio transparente»; solo el ventilador,
    // no las lámparas): dónde hay personas [u, v, qué tan visibles], para que lo que lleva `transluce` y les queda delante deje verlas
    const hayGente = [];
    pincel.quieto = quieto(); pincel.construye = !!herr;
    const esta = caminan(pincel, quienEsta(ahora), ahora, ag, lista, hayGente);   // v3.92: los que todavía vienen caminando no están en su silla
    let perroMov = '';   // (para la luz de la noche: si la perrita se movió)
    const tapaGente = (k, clave) => {
      const pol = golpeCosa(k), xs = pol.map(q => q[0]), ys = pol.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      let a = 0;
      for (const [u, v, al] of hayGente) {
        if (u + v >= clave) continue;   // la que está delante ya se pinta encima
        const [px, pie] = P(u, v, 0), cabeza = P(u, v, 1.9)[1];
        if (px + 16 > x0 && px - 16 < x1 && cabeza < y1 && pie > y0) a = Math.max(a, al);
      }
      return a;
    };
    for (const k of E.cosas) {
      const d = MUEBLES[k.id];
      if (d.piso || (fant && fant.n === k.n)) continue;
      const [du, dv] = huella(k.id, k.g);
      if (d.pared) {
        const cs = celdas(k.id, k.u, k.v, k.g), xj = P(k.u + (k.g ? 0 : 1), k.v + (k.g ? 1 : 0))[0], pol = golpeCosa(k);
        cs.forEach(([a, b], i) => {
          if (bajita(paredDe(a, b, k.g))) return;   // v3.08: en una pared bajita, lo colgado no se ve (quedaría flotando)
          const izq = P(a + .5, b + .5)[0] < xj;
          const f = cs.length < 2 ? () => dibujarCosa(k) : () => { c.save(); c.beginPath(); c.rect(izq ? xj - 1e4 : xj - .5, -1e5, 1e4 + .5, 2e5); c.clip(); dibujarCosa(k); c.restore(); };
          lista.push({ k: ordenPared(paredDe(a, b, k.g)) + .01, o: 0, dentro: interior.has(a + ',' + b), f,
            g: { tipo: 'cosa', ref: k.n, pol: cs.length < 2 ? pol : pol.map(([x, y]) => [izq ? Math.min(x, xj) : Math.max(x, xj), y]) } });   // cada mitad se toca en su pedazo (v3.61: la derecha quedaba debajo de su pared)
        });
        continue;
      }
      let clv = k.u + du / 2 + k.v + dv / 2, o = 1, h0 = 0;
      if (d.techo) {   // v3.31: lo del techo se dibuja después de lo que hay en el piso de su casilla (mesa, mostrador y lo de encima)
        const b = (ocup[k.u + ',' + k.v] || {}).normal;
        if (b) { const [bu, bv] = huella(b.id, b.g); clv = Math.max(clv, b.u + bu / 2 + b.v + bv / 2); }
        clv += .002; o = 1.8;
      }
      if (d.encima) { const o2 = ocup[k.u + ',' + k.v]; h0 = altoBase(k); if (o2 && o2.normal) { const [bu, bv] = huella(o2.normal.id, o2.normal.g); clv = o2.normal.u + bu / 2 + o2.normal.v + bv / 2 + .001; o = 1.5; } }
      const sienta = esta.sillas.get(k.n), kk = Object.assign({}, k, { h0, sentado: sienta || 0 });
      if (sienta) { const [a, b] = centroSilla(k); hayGente.push([a, b + .05, 1]); }
      const mata = !quieto() && ag > 0 && MATAS.has(k.id) && !interior.has(k.u + ',' + k.v);
      let f = mata ? () => enMascara ? dibujarCosa(kk) : mece(pincel, k.u + du / 2, k.v + dv / 2, k.id === 'palma' ? .055 : .065, () => dibujarCosa(kk)) : () => dibujarCosa(kk);   // v3.92: afuera, la brisa
      if (d.mesa && !herr && ag > 0) {
        const mesa = f;
        f = () => { mesa(); if (!enMascara) ponerServicio(k, esta.sillas, ahora, ag); };
      }
      if (d.luz) { const pinta = f; f = () => { luzCalida(k, d, 'abajo'); pinta(); luzCalida(k, d, 'foco'); }; }   // v3.33
      if (d.transluce && ag > 0) {   // (se mira al pintar: para entonces ya se sabe dónde está toda la gente)
        const pinta = f, clave = clv;
        f = () => { const a = tapaGente(k, clave) * ag; if (!a) return pinta(); const g0 = c.globalAlpha; c.globalAlpha = g0 * (1 - .5 * a); pinta(); c.globalAlpha = g0; };
      }
      if (sienta != null) {   // recién cambió quién está sentado: el de antes se desvanece y el nuevo aparece
        const v = cambioSilla(k.n, sienta, ahora), a = (ahora - v.desde) / CRUZA;
        if (a < 1 && v.antes !== v.s) {
          funde = true;
          const llega = v.s && andando.get(SENTADOS[v.s - 1].id), va = v.antes && andando.get(SENTADOS[v.antes - 1].id);
          // v3.98: en 3D se sienta y se para de verdad, así que no se desvanece: al llegar está entero desde el principio y al irse se queda hasta que el que camina lo tapa
          if (!(llega && llega.sento)) f = va && va.sube ? () => dibujarCosa({ ...kk, sentado: a < .5 ? v.antes : v.s }) : () => { const g0 = c.globalAlpha; c.globalAlpha = g0 * (1 - a); dibujarCosa({ ...kk, sentado: v.antes }); c.globalAlpha = g0 * a; dibujarCosa(kk); c.globalAlpha = g0; };
        }
        // Construyendo, la silla se ve vacía (el dibujo del sentado trae su silla: se funde con la silla sola)
        if (ag === 0) f = () => dibujarCosa({ ...kk, sentado: 0 });
        else if (ag < 1) { const g = f; f = () => { const g0 = c.globalAlpha; c.globalAlpha = g0 * (1 - ag); dibujarCosa({ ...kk, sentado: 0 }); c.globalAlpha = g0 * ag; g(); c.globalAlpha = g0; }; }
      }
      lista.push({ k: clv, o, dentro: interior.has(k.u + ',' + k.v), f, g: { tipo: 'cosa', ref: k.n, pol: golpeCosa(k) } });
    }
    const yo = atiende(), firmaR = [], fuera = pasoRonda(pincel, majo, ahora, ag, lista, hayGente, firmaR), g0yo = gestoAhora(ahora);   // v3.95: a veces sale a hablarle a un cliente (js/gente3d.js)
    if (fuera) esta.mueve = true;
    if (majo && yo && ag > 0 && !fuera) hayGente.push([majo[0] + .5, majo[1] + .5, 1]);
    if (majo && yo && ag > 0 && !fuera) { const [x, y] = P(majo[0] + .5, majo[1] + .5);
      lista.push({ k: majo[0] + majo[1] + 1.01, o: 2, dentro: interior.has(majo[0] + ',' + majo[1]), f: () => { const g0 = c.globalAlpha; c.globalAlpha = g0 * ag; if (!preparaCafe(pincel, yo.id, majo, puntoCobro, ahora)) persona(yo, majo[0], majo[1], puntoCobro); c.globalAlpha = g0; },
        g: !herr && { tipo: 'vivo', ref: 'yo', pol: [[x - 13, y - 70], [x + 13, y - 70], [x + 13, y - 34], [x - 13, y - 34]] } }); }   // tocarla: saluda
    for (const x of dePie(esta.pie, ahora)) {   // los clientes de la fila que esperan de pie
      if (x.al < 1) funde = true;
      if (ag > 0) hayGente.push([x.u + .5, x.v + .5, x.al]);
      if (ag > 0) lista.push({ k: x.u + x.v + 1.01, o: 2, dentro: interior.has(Math.floor(x.u) + ',' + Math.floor(x.v)), f: () => { const g0 = c.globalAlpha; c.globalAlpha = g0 * x.al * ag; persona(x.s, x.u, x.v, majo); c.globalAlpha = g0; } });
    }
    if (S.mascota && ag > 0) {   // la perrita y sus cosas
      horasPerro();
      const x = pasoPerro(ahora);
      if (x) perroMov = [x.u, x.v, x.h, x.pose, ropaNani()].join();
      if (x) lista.push({ k: Math.max(x.u + x.v + .01, x.k || 0), o: 2, dentro: interior.has(Math.floor(x.u) + ',' + Math.floor(x.v)), f: () => { const g0 = c.globalAlpha; c.globalAlpha = g0 * ag; dPerro(x, ahora); if (x.pelota) pelotaNani(x);
      if (x.vuelo) {
        const f = x.vuelo; c.globalAlpha *= f.alfa;
        dMundo('mariposa_' + f.col, ALAS[Math.floor(ahora*.012)%4], 0, f.u, f.v, f.h-.48, perro.mira < 0);
      } c.globalAlpha = g0; }, g: { tipo: 'perro', pol: polPerro(x) } });
      cosasPerro(lista, ahora, ag);
    }
    for (const x of cosasVivas(ahora, !!herr)) {   // v3.68: el letrero, la camioneta, lo derramado… (js/vivo.js)
      if (x.mueve) funde = true;
      lista.push({ k: x.u + x.v + (x.k || 0), o: 1, mundo: x.mundo, dentro: interior.has(Math.floor(x.u) + ',' + Math.floor(x.v)), f: () => x.pieza === 'letrero' ? dJardin(x.u, x.v, x.color) : x.pinta ? x.pinta(pincel) : dMundo(x.pieza, x.color, 0, x.u, x.v, 0, false, x.esc), g: x.toca && { tipo: 'vivo', ref: x.toca, pol: x.pieza === 'letrero' ? bordeJardin(x.u, x.v) : polMundo(x.pieza, x.color, x.u, x.v) } });
    }
    const rueda = pasaCalle(pincel, ahora, ag, lista); lugares(pincel, ahora, lista); gentePasando(pincel, ahora, esta, ag, lista); loDeLaHora(pincel, ahora, esta, ag, lista);
    for (const [u, v, forma, espejo] of PALMAS) lista.push({ k: u + v, o: 1, mundo: 1, f: () => mece(pincel, u, v, .055, () => dMundo('palmera', forma, 0, u, v, 0, espejo)) });
    for (const [u, v, t] of FLORES) if (!mia(u, v) && !enJardin(Math.floor(u), Math.floor(v))) lista.push({ k: u + v, o: 1, mundo: 1, f: () => mece(pincel, u, v, .115, () => dMundo('flores_silvestres', t, 0, u, v)) });
    for (const [u, v, g, pose] of PARADAS) lista.push({ k: u + v, o: 1, mundo: 1, f: () => dMundo('gaviota_parada', pose, g, u, v) });
    lista.sort((a, b) => a.k - b.k || a.o - b.o);
    golpes = [];
    for (const x of lista) { x.f(); if (x.g) golpes.push(x.g); }
    pintaCaminito(pincel, ahora); if (cayendo || pintaPolvo(pincel)) funde = true;
    pintaFaro(pincel, ahora, tono ? tono.noche : 0);
    enElAire(ahora / 1000);
    if (tiempo.llueve) lluvia(tiempo, ahora);
    if (tono) {
      const gente = [ag, funde || (brota && performance.now() - brota.t0 < 500) ? ahora : 0, majo, yo && yo.id, [...esta.sillas].join(), esta.pie.map(([s]) => s.id).join(),
        perroMov, esta.firma, firmaR.join(), yo && g0yo >= 0 ? Math.floor(g0yo * 16) : '', abre ? [abre.clave, abre.a, abre.de].join() : '', vistaP].join('|');
      luzDeNoche(tono, lista, ahora, gente);
    } else { verLuz(false); verSol(0); }
    // Paredes nuevas que se están dibujando
    if (arrastre && arrastre.paredes) { c.globalAlpha = .6; for (const clave of arrastre.paredes) dPared(clave, { c: 'crema' }); c.globalAlpha = 1; }
    if (arrastre && arrastre.punto) { const [x, y] = P(arrastre.punto[0], arrastre.punto[1]); c.beginPath(); c.arc(x, y, 5, 0, 2 * Math.PI); c.fillStyle = '#e9785a'; c.fill(); }
    // El mueble que se está poniendo o moviendo (lo de encima: el cuadrito va en la tapa)
    if (fant) {
      const [du, dv] = huella(fant.id, fant.g), bien = !cabe(fant.id, fant.u, fant.v, fant.g, fant.n), h0 = MUEBLES[fant.id].encima ? altoBase(fant) : 0;
      poly(MUEBLES[fant.id].pared ? golpeCosa(fant) : [P(fant.u, fant.v, h0), P(fant.u + du, fant.v, h0), P(fant.u + du, fant.v + dv, h0), P(fant.u, fant.v + dv, h0)], bien ? 'rgba(90,200,120,.45)' : 'rgba(230,80,80,.45)', bien ? '#2e9a52' : '#c0392b');
      c.globalAlpha = .82; dibujarCosa(Object.assign({}, fant, { h0 })); c.globalAlpha = 1;
    }
    if (abre && herr) { const bien = !porQueNoAbre(abre); poly(golpePared(abre.clave), bien ? 'rgba(90,200,120,.3)' : 'rgba(230,80,80,.35)', bien ? '#2e9a52' : '#c0392b'); }
    if (sel != null && porN[sel]) { c.setLineDash([5 / cam.z, 4 / cam.z]); c.lineWidth = 2.5 / cam.z; c.strokeStyle = '#ffb300'; const pol = golpeCosa(porN[sel]); c.beginPath(); pol.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.stroke(); c.setLineDash([]); }
    // Letreros de los terrenos (a tamaño de pantalla). v3.14: el cartel 3D clavado en el terreno, con el precio escrito en su tabla
    letra = letra || getComputedStyle(document.body).fontFamily;
    c.setTransform(K, 0, 0, K, 0, 0); c.textBaseline = 'middle';
    letreros = [];
    const cartel = imgCartel();
    // v3.28 (pedido de Majo): el cartel se clava en el medio de su terreno (el pie del poste, al 90 % del dibujo, cae en el centro;
    // antes lo que caía ahí era el precio y el poste quedaba más abajo). Si se monta sobre las paredes de un terreno tuyo, un poquito
    // más grande (×1,15) para que se distinga, pero siempre en el medio.
    // v3.29 (Majo: «se ve feo esos carteles así grandes»): el cartel crece y se achica con el zoom, como lo demás del mundo (antes medía
    // siempre lo mismo en la pantalla y de lejos tapaba casi todo el terreno). La misma medida que las burbujas (tamGlobos: zoom^0,75
    // desde 0,55, así el precio se sigue leyendo), y de cerca crece poco
    const zc = Math.max(.55, Math.min(1.25, Math.pow(cam.z, .75)));
    const paredesAltas = Object.keys(E.paredes).filter(clave => !bajita(clave)).map(clave => golpePared(clave));
    const sobreParedes = (x0, y0, x1, y1) => {   // el rectángulo del cartel (en el lienzo) toca alguna pared alta
      const a0 = (x0 - cam.x) / cam.z, b0 = (y0 - cam.y) / cam.z, a1 = (x1 - cam.x) / cam.z, b1 = (y1 - cam.y) / cam.z;
      return paredesAltas.some(pol => pol.some(([px, py]) => px > a0 && px < a1 && py > b0 && py < b1) ||
        [[a0, b0], [a1, b0], [a0, b1], [a1, b1], [(a0 + a1) / 2, (b0 + b1) / 2]].some(([px, py]) => dentro(pol, px, py)));
    };
    for (const [wx, wy, precio, k, f] of etiquetas) {
      const mon = imgMoneda(), x = wx * cam.z + cam.x, pie = wy * cam.z + cam.y;
      if (cartel && mon) {   // la tabla va del 13 % al 56 % del alto del dibujo y casi de lado a lado; lo escrito ocupa el 70 % del ancho
        c.font = `700 15px ${letra}`; const tw = c.measureText(precio).width, L0 = Math.max(64, (tw + 21) / .7), Lz = L0 * zc;
        const e = zc * (sobreParedes(x - Lz * .45, pie - Lz * .88, x + Lz * .45, pie) ? 1.15 : 1), L = L0 * e, y = pie - .557 * L;
        c.save(); c.translate(x, y); c.scale(e, e); c.translate(-x, -y);   // lo escrito crece con el cartel
        const x0 = x - (tw + 21) / 2;
        c.drawImage(cartel, x - L0 / 2, y - .343 * L0, L0, L0);
        c.textAlign = 'left'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#8a4a12'; c.strokeText(precio, x0, y + 1);
        c.fillStyle = '#fff'; c.fillText(precio, x0, y + 1); c.drawImage(mon, x0 + tw + 3, y - 9, 18, 18);
        c.restore();
        letreros.push({ x, y: y + .157 * L, w: .84 * L, h: L, k, f });
        continue;
      }
      const y = pie;
      c.font = `600 14px ${letra}`; c.textAlign = 'center';   // sin el dibujo (todavía no llega): la etiqueta de antes
      const txt = `🏷️ ${precio}`, tw = c.measureText(txt).width, w = tw + 18 + (mon ? 22 : c.measureText(' 🪙').width);
      letreros.push({ x, y, w, h: 30, k, f });
      c.fillStyle = 'rgba(255,248,236,.95)'; c.beginPath();
      if (c.roundRect) c.roundRect(x - w / 2, y - 13, w, 26, 13); else c.rect(x - w / 2, y - 13, w, 26);
      c.fill();
      c.fillStyle = '#4a3426'; c.textAlign = 'left'; c.fillText(mon ? txt : txt + ' 🪙', x - w / 2 + 9, y + 1); c.textAlign = 'center';
      if (mon) c.drawImage(mon, x - w / 2 + 9 + tw + 3, y - 9, 18, 18);
    }
    tamGlobos(); ponerCaja(); ponerAnillo(); ponerPedidos(esta.globos, esta.caras, [...globosVivos(esta), ...globosYo()]); firmaSillas = firmaDe(ahora);
    clearTimeout(reloj);   // un solo reloj (v3.61: cada cuadro de un arrastre dejaba el suyo y después se seguía pintando a toda velocidad)
    if (funde || nacen.size) nacen.size ? pedir() : tic(); else if (!quieto()) reloj = setTimeout(tic, esta.mueve || rueda || paseo.length ? 30 : 50);   // el mar, gaviotas y mariposas: unas 20 veces por segundo; v3.92: con alguien caminando o la guagua pasando, un poco más seguido
  }
  // v3.88: lo que js/afuera.js necesita para pintar (c cambia según en qué lienzo se pinta)
  const pincel = { get c() { return c; }, P, dMundo, polMundo, adentro: (u, v) => interior.has(Math.floor(u) + ',' + Math.floor(v)), pantalla: () => c.setTransform(K, 0, 0, K, 0, 0), construye: false, foto: id => { const i = imgFoto(id); return i || null; }, quieto: false, hora: 12, ancho: 0, alto: 0 };
  const capaLluvia = document.createElement('canvas');
  function lluvia(k, ahora) {   // sobre la pantalla, menos en los cuartos (tienen techo aunque no se vea)
    const antes = c; c = medir(capaLluvia, cv.width, cv.height); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(K, 0, 0, K, 0, 0); pincel.ancho = ancho; pincel.alto = alto; pintaLluvia(pincel, ahora, k);
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.setTransform(K * cam.z, 0, 0, K * cam.z, K * cam.x, K * cam.y); for (const forma of formaCuarto) c.fill(forma);
    c.globalCompositeOperation = 'source-over'; c = antes; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(capaLluvia, 0, 0); c.restore();
  }
  let cartelImg = null;   // el cartel 3D de los terrenos (v3.14)
  function imgCartel() {
    if (!cartelImg) cartelImg = traer('icono_cartel');
    return cartelImg.complete && cartelImg.naturalWidth ? cartelImg : null;
  }
  let monImg = null;   // la moneda del juego para los letreros del canvas
  function imgMoneda() {
    if (!monImg) monImg = traer('icono_moneda');
    return monImg.complete && monImg.naturalWidth ? monImg : null;
  }
  // pedir(): algo cambió (se vuelve a armar la capa del suelo); tic(): solo pasa el tiempo (el mar, la gente que aparece)
  let reloj = 0;
  function tic() { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }
  function pedir() { sueloVale = false; verObra++; tic(); }
  const capaSuelo = document.createElement('canvas');
  let sueloVale = false, sueloClave = '', clavePrevia = '';

  // ---------- Caja: monedas que la cafetería junta sola (CAJA_CAFE en config.js; v2.71) ----------
  // E.cajaT: desde cuándo cuenta. Se ve en una burbuja sobre Majo (solo mirando, no construyendo) y se cobra tocándola
  const topeCaja = () => Math.round((CAJA_CAFE.base + CAJA_CAFE.porAsiento * asientos.length) * bonoCaja());   // v3.68: las estrellas la agrandan
  const msMoneda = () => CAJA_CAFE.horas * 3600e3 / topeCaja();
  function enCaja() {
    if (!E.cajaT) { E.cajaT = Date.now(); guardar(); }
    return Math.max(0, Math.min(topeCaja(), Math.floor((Date.now() - E.cajaT) / msMoneda())));
  }
  const burbuja = document.createElement('button');
  burbuja.id = 'cajaCafe'; burbuja.title = 'Monedas de la cafetería';
  burbuja.innerHTML = `<span class="globo">${pic('icono_moneda', '🪙')}<b></b><i class="excl">!</i></span>`;
  $('cafe').insertBefore(burbuja, $('cafeVista').nextSibling);
  // Las burbujas (pedidos y caja) crecen y se achican con el zoom, como el mundo, un poco más suave y sin hacerse diminutas ni enormes (v3.02;
  // antes medían siempre lo mismo: alejado se veían enormes y de cerca, chiquitas)
  let zbAntes = '';
  function tamGlobos() {
    const z = Math.max(.55, Math.min(2, Math.pow(cam.z, .75))).toFixed(3);
    if (z !== zbAntes) { zbAntes = z; globos.style.setProperty('--zb', z); burbuja.style.setProperty('--zb', z); }
  }
  // ---------- Pedidos sobre los clientes (v2.80) ----------
  // Se toca al cliente para ver su bandeja en Unir. En el salón solo se ven avisos de la cafetería.
  const globos = document.createElement('div');
  globos.id = 'pedidosCafe';
  $('cafe').insertBefore(globos, $('cafeVista').nextSibling);
  // Dónde va cada burbuja (v3.64, el dueño: «que se vean los rostros»): encima de su cabeza o, si ahí le tapa la cara a otro, debajo de la suya
  // (en la espalda o el pecho, con el piquito para arriba); si choca con otra, se corre a un lado. Se queda con el sitio que menos tape
  const SITIOS_G = [0, 1].flatMap(abajo => [0, -.5, .5, -1, 1].map(lado => ({ abajo, lado })));
  function acomodarGlobos(lista, caras) {   // lista: [{ b, x, y (su coronilla), yc (su cuello) }]; a cada una le pone s (su sitio) y r (su caja)
    const zb = +zbAntes, choque = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)) / Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
    const cajaDe = (g, s) => {
      const w = g.b._w * zb, h = g.b._h * zb, y = s.abajo ? g.yc + 4 * zb : g.y - h;
      let x = g.x + s.lado * (w / 2 - 10 * zb);
      if (g.b.classList.contains('diceA') && g.x >= 0 && g.x <= ancho) {
        const margen = Math.min(ancho * .16, alto * .081, 70) + 14;
        const limite = Math.max(0, (ancho - w) / 2);
        const borde = Math.min(limite, margen, Math.max(5, Math.min(g.x, ancho - g.x) - 9 * zb));
        x = Math.max(borde + w / 2, Math.min(ancho - borde - w / 2, x));
      }
      return { x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h };
    };
    const rostros = caras.map(c => { const [x, y0] = aPantalla(c.u, c.v, c.h), y1 = aPantalla(c.u, c.v, c.cuello)[1], m = (y1 - y0) * .45; return { x0: x - m, x1: x + m, y0, y1, peso: c.ve ? 20 : 3 }; });
    for (const g of lista) { g.antes = g.b._s; g.s = g.antes || SITIOS_G[0]; g.r = cajaDe(g, g.s); }
    for (let n = 0; n < 3; n++) for (const g of lista) {
      let mejor = 1e9;
      for (const s of SITIOS_G) {
        const r = cajaDe(g, s); let c = s.abajo * .8 + Math.abs(s.lado) * .2 - (s === g.antes ? .3 : 0);   // el de antes lleva ventaja: no baila al acercar o alejar
        for (const o of rostros) c += choque(r, o) * o.peso;
        for (const o of lista) if (o !== g) c += choque(r, o.r) * 6;
        if (c < mejor) { mejor = c; g.mejor = s; }
      }
      g.s = g.mejor; g.r = cajaDe(g, g.s);
    }
    for (const g of lista) if (g.antes && g.s !== g.antes) { const a = cajaDe(g, g.antes); g.de = [a.x0 - g.r.x0, a.y0 - g.r.y0]; }   // cambió de sitio: se desliza
  }
  function ponerPedidos(lista, caras, vivas) {
    const posa = (vivas.find(g => g.quien) || {}).quien; if (posa) lista = lista.filter(g => CLIENTES[S.pedidos[g.k].q].id !== posa);   // quien quiere la foto: la cámara en vez de su pedido
    const ver = !!(S && S.obra && enCafe() && !herr && ancho && !VISITA);
    globos.classList.toggle('ver', ver); if (!ver) return;
    const hay = new Set(), puestas = [];
    for (const { k, u, v, h, cuello } of lista) {
      const p = S.pedidos[k]; if (!p) continue;
      hay.add(String(k));
      let b = globos.querySelector(`[data-k="${k}"]`);
      if (!b) { b = document.createElement('button'); b.className = 'toqueCliente'; b.dataset.k = k; globos.appendChild(b); }
      b.setAttribute('aria-label', 'Ver el pedido de ' + CLIENTES[p.q].nombre);
      const [x, y] = aPantalla(u, v, h), alto = Math.max(25, aPantalla(u, v, cuello)[1] - y);
      b.style.left = x + 'px'; b.style.top = y + 'px';
      b.style.width = Math.round(alto * 1.18) + 'px'; b.style.height = Math.round(alto * 1.65) + 'px';
    }
    for (const g of vivas) {   // v3.68: las del baño, los imprevistos y el letrero (js/vivo.js), acomodadas junto con las demás
      hay.add(g.k); let b = globos.querySelector(`[data-k="${g.k}"]`);
      if (!b) { b = document.createElement('button'); b.className = 'pedidoCafe vivoB ' + g.cls; b.dataset.k = g.k; globos.appendChild(b); }
      if (b.dataset.f !== g.html) { b.dataset.f = g.html; b.className = 'pedidoCafe vivoB ' + g.cls; b.innerHTML = g.html; b._w = 0; }
      if (!b._w) { b._w = b.offsetWidth; b._h = b.offsetHeight; }
      const [x, y] = aPantalla(g.u, g.v, g.h); puestas.push({ b, x, y, yc: aPantalla(g.u, g.v, g.cuello)[1] });
    }
    acomodarGlobos(puestas, caras);
    for (const { b, x, s, r, de } of puestas) {
      const cx = (r.x0 + r.x1) / 2; b._s = s; b.style.left = cx + 'px'; b.style.top = r.y1 + 'px';
      b.classList.toggle('abajo', !!s.abajo); b.style.setProperty('--cola', (x - cx) / zbAntes + 'px');
      if (de && !quieto()) b.animate([{ translate: `${de[0]}px ${de[1]}px` }, { translate: '0 0' }], { duration: 350, easing: 'ease-out' });
    }
    for (const b of [...globos.children]) if (!hay.has(b.dataset.k)) b.remove();
  }
  globos.addEventListener('click', e => {
    const b = e.target.closest('.toqueCliente,.pedidoCafe'); if (b && b.classList.contains('vivoB')) return tocaVivo(b.dataset.k, b.getBoundingClientRect());
    if (!b || !S.pedidos[+b.dataset.k]) return;
    SON.toc(); const k = +b.dataset.k;
    cambiarModo().then(() => senalarPedido(k));
  });
  function ponerCaja() {
    const ver = !!(S && S.obra && enCafe() && !herr && ancho && !VISITA);
    if (!ver) { burbuja.classList.remove('ver'); return; }
    al();
    const b = E.cosas.find(k => k.id === 'mostrador') || E.cosas[0] || { u: CUARTO.u0, v: CUARTO.v0 }, [mu, mv] = majo || [b.u, b.v];   // v3.61: si Majo no tiene dónde pararse, sobre el mostrador
    const n = enCaja(), t = topeCaja(), [x, y] = aPantalla(mu + .5, mv + .5, 2.05), txt = `${n}/${t}`;
    // Mientras la caja asome en el mapa, mantener entero el botón entre los controles.
    const borde = 30 * (+zbAntes || 1);
    burbuja.classList.toggle('ver', x >= -borde && x <= ancho + borde && y >= 0 && y <= alto + borde);
    burbuja.style.setProperty('--xCaja', x + 'px');
    burbuja.style.setProperty('--yCaja', y + 'px');
    if (burbuja.dataset.t !== txt) { burbuja.dataset.t = txt; burbuja.querySelector('b').textContent = txt; }
    burbuja.classList.toggle('llena', n >= t);
  }
  burbuja.addEventListener('click', () => {
    al(); const n = enCaja(), t = topeCaja();
    if (!n) { SON.toc(); aviso(`La caja se llena sola: ${t} ${monedaT()} cada ${CAJA_CAFE.horas} horas.<br>Más asientos ${iconoT('silla')}, más monedas.`); return; }
    E.cajaT = n >= t ? Date.now() : E.cajaT + n * msMoneda();   // si estaba llena, el tiempo de más no cuenta
    contarHistoria('caja'); S.monedas += n; SON.monedas(); gesto3D('contenta'); recursoVuela('monedas', n, burbuja.querySelector('.pic').getBoundingClientRect());
    burbuja.classList.remove('cobra'); void burbuja.offsetWidth; burbuja.classList.add('cobra');
    guardar(); ponerCaja();
  });

  // ---------- Reglas de construir ----------
  function cabe(id, u, v, g, sin) {   // '' si cabe; si no, por qué. sin = el que se está moviendo
    const d = MUEBLES[id];
    if (d.pared) {   // de pared: en una pared alta, sin puerta ni ventana, y nada más colgado ahí
      if (g > 1) return 'Va colgado en una pared';
      for (const [a, b] of celdas(id, u, v, g)) {
        if (!mia(a, b)) return 'Ese terreno todavía no es tuyo';
        const clave = paredDe(a, b, g), w = E.paredes[clave], ya = (ocup[a + ',' + b] || {})['pared' + g];
        if (!w || cortada(clave)) return 'Va colgado en una pared alta';
        if (d.sobrePuerta) { if (!esPuerta(w.a)) return 'Va encima de una puerta'; }   // v3.31: aleros y techito
        else if (w.a) return esPuerta(w.a) ? 'Ahí hay una puerta' : w.a === 'ventanal' ? 'Ahí hay un ventanal' : 'Ahí hay una ventana';
        if (ya && ya.n !== sin) return 'Ya hay algo colgado ahí';
      }
      const [du, dv] = huella(id, g);
      if ((du > 1 && E.paredes[`${u + 1},${v},b`]) || (dv > 1 && E.paredes[`${u},${v + 1},a`])) return 'Hay una pared en medio';
      return '';
    }
    // v3.31: cuelga del techo, en cualquier casilla del piso que esté adentro (entre las 4 paredes; afuera no hay techo):
    // encima de una mesa, del mostrador o de nada, pero uno solo por casilla
    if (d.techo) {
      for (const [a, b] of celdas(id, u, v, g)) {
        if (!mia(a, b)) return 'Ese terreno todavía no es tuyo';
        if (!interior.has(a + ',' + b)) return 'Va adentro, entre las paredes';
        const ya = (ocup[a + ',' + b] || {}).techo; if (ya && ya.n !== sin) return 'Ya hay algo colgado ahí';
        if (tapada(a + .5, b + .5, ALTO_PARED - d.alto / 2, a + b + 1.002)) return 'Ahí no se vería: lo tapa una pared';
      }
      return '';
    }
    for (const [a, b] of celdas(id, u, v, g)) {
      if (!mia(a, b)) return 'Ese terreno todavía no es tuyo';
      const o = ocup[a + ',' + b] || {};
      if (d.piso) { if (o.piso && o.piso.n !== sin) return `Ya hay ${MUEBLES[o.piso.id].nombre.toLowerCase()} ahí`; }
      else if (d.encima) {
        if (!o.normal || !MUEBLES[o.normal.id].sup) return 'Va encima de un mostrador o una mesa';
        if (o.encima && o.encima.n !== sin) return 'Ya hay algo encima';
      } else if (o.normal && o.normal.n !== sin) return 'Ahí no cabe';
    }
    const [du, dv] = huella(id, g);
    for (let i = 0; i < du; i++) for (let j = 0; j < dv; j++)
      if ((i > 0 && E.paredes[`${u + i},${v + j},b`]) || (j > 0 && E.paredes[`${u + i},${v + j},a`])) return 'Hay una pared en medio';
    if (!d.encima && celdas(id, u, v, g).some(([a, b]) => tapada(a + .5, b + .5, d.alto * .6, u + du / 2 + v + dv / 2))) return 'Ahí no se vería: lo tapa una pared';
    return '';
  }
  // (v3.28: lo de encima no se cuenta a sí mismo; antes la caja registradora, una vez puesta, decía «Tiene algo encima» y nunca se movía ni giraba)
  // (v3.61: solo lo tienen los muebles con `sup`; un cuadro, una lámpara o una alfombra de esa casilla se llevaban lo de la mesa)
  const loDeEncima = k => MUEBLES[k.id].sup ? E.cosas.filter(x => MUEBLES[x.id].encima && celdas(k.id, k.u, k.v, k.g).some(([a, b]) => a === x.u && b === x.v)) : [];
  const tieneEncima = k => loDeEncima(k).length > 0;
  const paredPermitida = clave => ladosPared(clave).some(([a, b]) => mia(a, b));
  function paredCruzaMueble(clave) {   // no se levanta una pared por en medio de un mueble
    const [[a, b], [a2, b2]] = ladosPared(clave), o = ocup[a + ',' + b], o2 = ocup[a2 + ',' + b2];
    return o && o2 && o.normal && o.normal === o2.normal;
  }
  function preguntarTerreno(k, f) {
    $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>Terreno nuevo</h2>
      <div class="sub">Mide 8 × 8 m. Ahí podrás construir lo que quieras.</div>
      <button class="hacer" data-terreno="${k},${f}">Comprar ${pic('icono_moneda', '🪙')} ${precioTerreno()}</button>
      ${S.monedas < precioTerreno() ? `<div class="nota">Te faltan ${precioTerreno() - S.monedas} ${monedaT()}. Gánalas sirviendo pedidos.</div>` : ''}</div>`;
    $('panel').classList.add('ver'); SON.toc();
  }
  function comprarTerreno(kf) {
    al(); const [k, f] = kf.split(',').map(Number);
    if (mias.has(kf) || !vecina(k, f)) return;
    empezar(); if (!pagar(precioTerreno())) return terminar();
    $('panel').classList.remove('ver');
    E.parcelas.push(kf); E.compras++; terminar(); SON.une(); aviso(`¡El terreno es tuyo! ${iconoT('confeti')}`);
  }

  // ---------- Toques: un dedo usa la herramienta (o pasea); dos dedos mueven y acercan ----------
  let herr = null, sel = null, fant = null, arrastre = null, conDedo = true, gesto = null;   // herr: null = solo mirar (sin construir)
  // La puerta o ventana en la mano (v2.96), como un mueble: { a: 'puerta' | 'ventana' | 'ventanal', e: color, clave: la pared donde se ve, de: la pared donde estaba (null si es nueva) }
  let abre = null;
  const opcion = { abertura: 'puerta', acabado: 'coral', piso: 'madera', mueble: null, cat: null };   // cat: la categoría abierta en Muebles
  const punteros = new Map();
  const local = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / ESC, (e.clientY - r.top) / ESC]; };
  const aMundo = (x, y) => [(x - cam.x) / cam.z, (y - cam.y) / cam.z];
  function aCasilla(x, y) { const [wx, wy] = aMundo(x, y), a = wx / W, b = wy / H; return [(a + b) / 2, (b - a) / 2]; }
  const aPantalla = (u, v, h = 0) => { const [x, y] = P(u, v, h); return [x * cam.z + cam.x, y * cam.z + cam.y]; };
  function golpe(x, y, tipos) {
    const [wx, wy] = aMundo(x, y);
    for (let i = golpes.length - 1; i >= 0; i--) if (tipos.includes(golpes[i].tipo) && dentro(golpes[i].pol, wx, wy)) return golpes[i];
    return null;
  }
  function zoomEn(x, y, z) {
    z = Math.max(.3, Math.min(3, z)); const [wx, wy] = aMundo(x, y);
    cam.z = z; cam.x = x - wx * z; cam.y = y - wy * z; pedir();
  }
  // Un dedo (o el mouse) se apoya en el mapa y se mueve
  function apoya(id, x, y, tipo) {
    punteros.set(id, { x, y }); conDedo = tipo !== 'mouse';
    if (punteros.size === 2) {   // empieza a pellizcar: lo que hacía el dedo se cancela
      if (gesto && gesto.tipo === 'uno') cancelarUno();
      const [a, b] = [...punteros.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      gesto = { tipo: 'pinza', d0: Math.hypot(a.x - b.x, a.y - b.y), z0: cam.z, w0: aMundo(mx, my) };
    } else if (punteros.size === 1) { gesto = { tipo: 'uno', id, x0: x, y0: y, movido: false, cam0: { ...cam } }; herrAbajo(x, y); }
  }
  function mueve(id, x, y) {
    punteros.set(id, { x, y });
    if (gesto && gesto.tipo === 'pinza' && punteros.size >= 2) {
      const [a, b] = [...punteros.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const z = Math.max(.3, Math.min(3, gesto.z0 * Math.hypot(a.x - b.x, a.y - b.y) / gesto.d0));
      cam.z = z; cam.x = mx - gesto.w0[0] * z; cam.y = my - gesto.w0[1] * z; pedir();
    } else if (gesto && gesto.tipo === 'uno' && gesto.id === id) {
      if (Math.hypot(x - gesto.x0, y - gesto.y0) > 8) gesto.movido = true;
      herrMueve(x, y);
    } else if (gesto && gesto.tipo === 'pasea' && gesto.id === id) { cam.x = gesto.cam0.x + x - gesto.x0; cam.y = gesto.cam0.y + y - gesto.y0; pedir(); }
  }
  // Después de pellizcar, el dedo que queda solo mueve el mapa (sin usar la herramienta)
  function quedaUno() {
    if (punteros.size !== 1) return { tipo: 'nada' };
    const [[id, { x, y }]] = [...punteros];
    return { tipo: 'pasea', id, x0: x, y0: y, cam0: { ...cam } };
  }
  // v2.85: si quedaba un dedo «colgado» (no llegó el aviso de que se levantó), el siguiente arrastre con un solo dedo
  // se tomaba como pellizco y hacía zoom. Cuando se apoya el primer dedo (ningún otro está apoyado), se olvida lo de antes
  function olvidar() { if (gesto && gesto.tipo === 'uno') cancelarUno(); punteros.clear(); gesto = null; agarre = null; }
  cv.addEventListener('pointerdown', e => {
    if (!S) return; al();
    if (e.isPrimary && punteros.size) olvidar();
    cv.setPointerCapture(e.pointerId); const [x, y] = local(e); apoya(e.pointerId, x, y, e.pointerType);
  });
  cv.addEventListener('pointermove', e => { if (punteros.has(e.pointerId)) { const [x, y] = local(e); mueve(e.pointerId, x, y); } });
  // Un arrastre que empieza sobre una burbuja (pedidos, caja) o un botón del anillo también mueve el mapa; un toque los sigue usando
  let sobre = null;
  for (const el of [globos, burbuja, $('anillo')]) el.addEventListener('pointerdown', e => {
    if (!S || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const [x, y] = local(e); sobre = { id: e.pointerId, x, y, tipo: e.pointerType, primero: e.isPrimary };
  });
  addEventListener('pointermove', e => {
    if (!sobre || e.pointerId !== sobre.id) return;
    const [x, y] = local(e); if (Math.hypot(x - sobre.x, y - sobre.y) <= 8) return;
    const s = sobre; sobre = null;
    try { cv.setPointerCapture(s.id); } catch (err) { return; }   // desde aquí el mapa recibe ese dedo (y la burbuja ya no recibe su toque)
    al(); if (s.primero && punteros.size) olvidar();
    apoya(s.id, s.x, s.y, s.tipo); mueve(s.id, x, y);
  });
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => { if (sobre && e.pointerId === sobre.id) sobre = null; }));
  function soltar(e) {
    if (!punteros.has(e.pointerId)) return;
    punteros.delete(e.pointerId);
    if (gesto && gesto.tipo === 'uno' && gesto.id === e.pointerId) { const g = gesto, [x, y] = local(e); gesto = null; herrArriba(x, y, !g.movido); }
    else if (gesto && gesto.tipo === 'pinza' && punteros.size < 2) gesto = quedaUno();
    if (!punteros.size) gesto = null;
    pedir();   // el anillo de botones vuelve a verse entero
  }
  // El navegador cortó el toque (o el mapa lo perdió): se deshace lo que hacía, sin tomarlo como un toque
  function cortar(e) {
    if (!punteros.has(e.pointerId)) return;
    punteros.delete(e.pointerId);
    if (gesto && gesto.tipo === 'uno' && gesto.id === e.pointerId) { cancelarUno(); gesto = null; agarre = null; }
    else if (gesto && gesto.tipo === 'pinza' && punteros.size < 2) gesto = quedaUno();
    if (!punteros.size) gesto = null;
    pedir();
  }
  cv.addEventListener('pointerup', soltar);
  cv.addEventListener('pointercancel', cortar);
  cv.addEventListener('lostpointercapture', cortar);
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = local(e); zoomEn(x, y, cam.z * Math.exp(-e.deltaY * .0015)); }, { passive: false });
  cv.addEventListener('gesturestart', e => e.preventDefault());   // Safari: que no agrande la página entera

  function cancelarUno() {
    arrastre = null; mostrarCosto();
    if (foto) { S.obra = JSON.parse(foto.obra); S.monedas = foto.monedas; foto = null; rehacer(); dibujarBarra(); pintarArriba(); }
    pedir();
  }
  const rectDe = (a, b) => ({ u0: Math.min(a[0], b[0]), u1: Math.max(a[0], b[0]) + 1, v0: Math.min(a[1], b[1]), v1: Math.max(a[1], b[1]) + 1 });
  const casillaEntera = (x, y) => aCasilla(x, y).map(Math.floor);
  function ponerFantasma(x, y, exacto) {   // con el dedo el mueble va un poquito arriba, para que se vea; con el mouse (o exacto), justo ahí
    if (conDedo && !exacto) y -= 46;
    if (MUEBLES[fant.id].encima) {   // lo de encima se pega a la tapa del mostrador o la mesa que se está señalando
      const gl = golpe(x, y, ['cosa']), k = gl && porN[gl.ref];
      if (k && MUEBLES[k.id].encima) { fant.u = k.u; fant.v = k.v; pedir(); return; }   // señala algo que ya está encima: ahí mismo
      if (k && MUEBLES[k.id].sup) {   // la parte de la tapa que se ve bajo el dedo (si dos se cruzan, la de más adelante)
        const [wx, wy] = aMundo(x, y); let mejor = null;
        for (const [a, b] of celdas(k.id, k.u, k.v, k.g))
          if (dentro(envoltura(esquinas(a, a + 1, b, b + 1, 0, MUEBLES[k.id].sup)), wx, wy) && (!mejor || a + b > mejor[0] + mejor[1])) mejor = [a, b];
        // al pasar a otro mostrador, la caja registradora mira para donde mira él (después se puede girar con ↻)
        if (mejor) { [fant.u, fant.v] = mejor; if (fant.base !== k.n && MUEBLES[fant.id].giros === 4 && MUEBLES[k.id].giros === 4) fant.g = k.g; fant.base = k.n; pedir(); return; }
      }
    }
    if (MUEBLES[fant.id].pared) {   // lo de pared se pega a la pared que se señala (sin pared, a la del fondo de esa casilla)
      const gl = golpe(x, y, ['pared']);
      let u, v, g;
      if (gl) { const [a, b, e] = gl.ref.split(','); u = +a; v = +b; g = e === 'b' ? 1 : 0; }
      else { [u, v] = casillaEntera(x, y); g = E.paredes[paredDe(u, v, 1)] && !E.paredes[paredDe(u, v, 0)] ? 1 : 0; }
      const [du, dv] = huella(fant.id, g), [wx, wy] = aMundo(x, y);
      // el grande (2 casillas) queda centrado en el dedo: empieza en esta casilla o en la de antes
      if (du > 1 && wx < P(u + .5, v)[0] && !cabe(fant.id, u - 1, v, g, fant.n)) u--;
      else if (dv > 1 && wx > P(u, v + .5)[0] && !cabe(fant.id, u, v - 1, g, fant.n)) v--;
      else if ((du > 1 || dv > 1) && cabe(fant.id, u, v, g, fant.n) && !cabe(fant.id, u - (du > 1), v - (dv > 1), g, fant.n)) { u -= du > 1; v -= dv > 1; }
      fant.u = u; fant.v = v; fant.g = g; pedir(); return;
    }
    const [u, v] = aCasilla(x, y), [du, dv] = huella(fant.id, fant.g);
    fant.u = Math.round(u - du / 2); fant.v = Math.round(v - dv / 2); pedir();
  }
  function pinta(clave) {
    const w = E.paredes[clave];
    if (!w || w.c === opcion.acabado) return;
    if (!pagar(PRECIO_OBRA.pintura)) return;
    w.c = opcion.acabado; pedir();
  }
  const colgado = (clave, siPuerta) => E.cosas.some(k => MUEBLES[k.id].pared && !(siPuerta && MUEBLES[k.id].sobrePuerta) && celdas(k.id, k.u, k.v, k.g).some(([a, b]) => paredDe(a, b, k.g) === clave));
  const sobrePuerta = clave => E.cosas.some(k => MUEBLES[k.id].sobrePuerta && paredDe(k.u, k.v, k.g) === clave);   // v3.31: alero o techito
  function porQueNoAbre(m) {   // por qué no se puede dejar ahí la puerta o ventana ('' = sí se puede)
    const w = m.clave && E.paredes[m.clave];
    if (!w) return 'Ponla en una pared';
    if (w.a && m.clave !== m.de) return 'Esa pared ya tiene puerta o ventana';
    if (m.de && m.clave !== m.de && sobrePuerta(m.de)) return 'Primero quita el techito que tiene encima';
    if (colgado(m.clave, esPuerta(m.a))) return 'Primero quita lo que está colgado en esa pared';   // (sobre una puerta sí puede haber un alero)
    return '';
  }
  const centroPared = clave => { const [a, b, e] = clave.split(','); return e === 'a' ? [+a + .5, +b] : [+a, +b + .5]; };
  function llevarAbre(x, y) { const g = golpe(x, y, ['pared']); if (g) abre.clave = g.ref; pedir(); }   // se pega a la pared que se señala
  const deCalle = w => { const [p, q] = ladosPared(w); return w.endsWith('a') && interior.has(p.join()) && !interior.has(q.join()); };   // da a la calle
  function sacarAbre(a) {   // una nueva sale en la pared más cercana al medio de la pantalla donde se pueda poner (si no hay, la más cercana)
    const cx = ancho / 2, cy = (alto - $('obraAbajo').offsetHeight) / 2; let mejor = null, md = Infinity;
    const b = esPuerta(a) && banoAMano(), suyas = b && !b.partes[1][2] && b.paraPuerta.length ? b.paraPuerta : esPuerta(a) && !puertaC && interior.size ? Object.keys(E.paredes).filter(deCalle) : [];   // v3.96: si a la cafetería no se puede entrar, en la pared de la calle   // v3.70: si hay un baño sin puerta, sale en su pared
    for (const clave of Object.keys(E.paredes)) {
      const [x, y] = aPantalla(...centroPared(clave), 1), d = Math.hypot(x - cx, y - cy) + (porQueNoAbre({ a, clave, de: null }) ? 1e6 : 0) - (suyas.includes(clave) ? 1e5 : 0);
      if (d < md) { md = d; mejor = clave; }
    }
    if (!mejor) { aviso(`Primero levanta una pared ${iconoT('ladrillos')}`); return; }
    abre = { a, e: 0, clave: mejor, de: null }; pedir();
  }
  function quita(clave) { const w = E.paredes[clave]; if (!w) return; if (colgado(clave)) { aviso('Primero quita lo que está colgado en esa pared'); return; }
    const antes = E.paredes, adentro = k => interior.has(k.u + ',' + k.v), techo = E.cosas.filter(k => MUEBLES[k.id].techo && adentro(k));
    E.paredes = { ...antes }; delete E.paredes[clave]; rehacer();
    if (!techo.every(adentro)) { E.paredes = antes; rehacer(); aviso('Primero quita lo que cuelga del techo'); return; }   // v3.61: sin cuarto no hay techo
    cobrar(PRECIO_OBRA.pared + (w.a ? PRECIO_OBRA[w.a] : 0)); pedir();
  }

  // Con un mueble en la mano (v2.85): agarrado desde encima, se mueve con el dedo sin saltar (agarre = de dónde lo agarró a su centro);
  // arrastrar en otro lado mueve el mapa, y un toque en otro lado lo trae ahí
  let agarre = null;
  function herrAbajo(x, y) {
    if (abre) {   // la puerta o ventana en la mano se agarra como un mueble
      const [wx, wy] = aMundo(x, y), [fx, fy] = aPantalla(...centroPared(abre.clave), 1.1);
      agarre = cerca(golpePared(abre.clave), wx, wy, (conDedo ? 22 : 6) / cam.z) ? [fx - x, fy - y] : null;
      return;
    }
    if (fant) {
      const [wx, wy] = aMundo(x, y), d = MUEBLES[fant.id], [du, dv] = huella(fant.id, fant.g);
      if (cerca(golpeCosa(fant), wx, wy, (conDedo ? 22 : 6) / cam.z)) { const [fx, fy] = aPantalla(fant.u + du / 2, fant.v + dv / 2, d.pared || d.techo ? d.cuelga : d.encima ? altoBase(fant) : 0); agarre = [fx - x, fy - y]; }
      else agarre = null;
      return;
    }
    if (herr === 'piso') { const a = casillaEntera(x, y); arrastre = { a, rect: rectDe(a, a) }; pedir(); }
    else if (herr === 'pared') { const p = aCasilla(x, y).map(Math.round); arrastre = { a: p, punto: p, paredes: [] }; pedir(); }
    else if (herr === 'pintar') { empezar(); const g = golpe(x, y, ['pared']); if (g) pinta(g.ref); }
    else if (herr === 'quitar') {   // v2.92: si empieza sobre el piso (no sobre un mueble o una pared), quita piso: un toque esa casilla, arrastrando un rectángulo
      empezar();
      const a = casillaEntera(x, y);
      if (E.pisos[a.join()] && !golpe(x, y, ['cosa', 'pared'])) { arrastre = { a, rect: rectDe(a, a), quita: true }; pedir(); }
    }
  }
  function herrMueve(x, y) {
    if (fant && agarre) { ponerFantasma(x + agarre[0], y + agarre[1], true); return; }
    if (abre && agarre) { llevarAbre(x + agarre[0], y + agarre[1]); return; }
    if (fant || abre || !herr || herr === 'mirar' || herr === 'obra' || ((herr === 'muebles' || herr === 'puertas') && gesto.movido)) {   // pasear
      cam.x = gesto.cam0.x + x - gesto.x0; cam.y = gesto.cam0.y + y - gesto.y0; pedir(); return;
    }
    if (arrastre && arrastre.rect) {
      arrastre.rect = rectDe(arrastre.a, casillaEntera(x, y));
      mostrarCosto(x, y, arrastre.quita || opcion.piso === 'quitar' ? 'Quitar piso' : `${planPiso(arrastre.rect).costo} 🪙`);
      pedir();
    } else if (arrastre && arrastre.paredes) {
      const [u, v] = aCasilla(x, y).map(Math.round), [a, b] = arrastre.a, ps = [];
      if (Math.abs(u - a) >= Math.abs(v - b)) { for (let i = Math.min(u, a); i < Math.max(u, a); i++) ps.push(`${i},${b},a`); arrastre.punto = [u, b]; }
      else { for (let j = Math.min(v, b); j < Math.max(v, b); j++) ps.push(`${a},${j},b`); arrastre.punto = [a, v]; }
      arrastre.paredes = ps.filter(k => !E.paredes[k] && paredPermitida(k) && !paredCruzaMueble(k));
      mostrarCosto(x, y, `${arrastre.paredes.length} m · ${arrastre.paredes.length * PRECIO_OBRA.pared} 🪙`); pedir();
    } else if (herr === 'pintar') { const g = golpe(x, y, ['pared']); if (g) pinta(g.ref); }
    else if (herr === 'quitar' && gesto.movido) { const g = golpe(x, y, ['pared']); if (g) quita(g.ref); }
  }
  const dedoEn = (x, y) => { const r = cv.getBoundingClientRect(); return new DOMRect(r.left + (x - 20) * ESC, r.top + (y - 20) * ESC, 40 * ESC, 40 * ESC); };   // un cuadrito donde tocó, en la pantalla
  function herrArriba(x, y, toque) {
    mostrarCosto();
    if (fant) { if (toque && !agarre) ponerFantasma(x, y, true); agarre = null; pedir(); return; }
    if (abre) { if (toque && !agarre) llevarAbre(x, y); agarre = null; pedir(); return; }
    if (!herr) {   // mirando: tocar a la perrita abre su Tamagotchi; su popó se limpia y su regalo se abre
      if (!toque) return;
      if (VISITA) { if (golpe(x, y, ['perro'])) { SON.guau(); chispas(-1, dedoEn(x, y)); } return; }   // de visita solo se saluda a su perrita
      let g = golpe(x, y, ['popoP', 'regaloP', 'perro', 'vivo']);
      if (g && g.ref === 'letrero') g = golpe(x, y, ['popoP', 'regaloP', 'perro']) || g;   // v3.84: junto a la puerta, el letrero se llevaba el toque de la perrita
      if (!g && S.invitaciones?.length) {
        for (const q of quienEsta(Date.now()).caras) {
          const [cx, arriba] = aPantalla(q.u, q.v, q.h), cuello = aPantalla(q.u, q.v, q.cuello)[1];
          if (Math.abs(x - cx) < (cuello - arriba) * .68 && y >= arriba && y <= cuello + (cuello - arriba) && invitaEnMapa(q.id)) return;
        }
      }
      if (!g) { const k = golpe(x, y, ['cosa']); if (k && banos.length && /^(inodoro|lavamanos)$/.test(porN[k.ref].id)) tocaVivo('bano', dedoEn(x, y)); return; }   // v3.68: el baño se abre tocándolo
      if (g.tipo === 'vivo') return tocaVivo(g.ref, dedoEn(x, y));
      if (g.tipo === 'popoP') { barrer(g.u, g.v); return limpiarPopo(g.k); }
      if (g.tipo === 'regaloP') return abrirRegaloPerro(dedoEn(x, y));
      SON.toc(); abrirPerro(); return;
    }
    const t = toque && letreros.find(l => Math.abs(x - l.x) <= l.w / 2 && Math.abs(y - l.y) <= l.h / 2);   // el cartel de un terreno se toca con cualquier herramienta
    if (t) { arrastre = null; if (foto) terminar(); preguntarTerreno(t.k, t.f); pedir(); return; }
    if (herr === 'piso' && arrastre) { const r = arrastre.rect; arrastre = null; ponerPiso(r); }
    else if (herr === 'pared' && arrastre) {
      const ps = arrastre.paredes; arrastre = null;
      if (!ps.length) { if (toque) aviso('Arrastra por las rayas para levantar paredes'); pedir(); return; }
      empezar(); if (pagar(ps.length * PRECIO_OBRA.pared)) ps.forEach((k, i) => { E.paredes[k] = { c: 'crema' }; nace(k, i * 70); }); terminar();
    } else if (herr === 'pintar') terminar();
    else if (herr === 'quitar') {
      if (arrastre && arrastre.rect) { const { cs } = planPiso(arrastre.rect, true); arrastre = null; cs.forEach(k => { delete E.pisos[k]; }); }
      else if (toque) {
        const g = golpe(x, y, ['cosa', 'pared']);
        if (g && g.tipo === 'cosa') vender(g.ref, true); else if (g) quita(g.ref);
      }
      terminar();
    } else if (herr === 'puertas' && toque) {   // v2.96: tocar una pared la trae ahí (sin ponerla: se pone con ✓); tocar una puesta la levanta
      const g = golpe(x, y, ['pared']);
      if (!g) { aviso('Toca una pared'); return; }
      const w = E.paredes[g.ref]; SON.toc();
      abre = w.a ? { a: w.a, e: w.e || 0, clave: g.ref, de: g.ref } : { a: opcion.abertura, e: 0, clave: g.ref, de: null };
      sel = null; pintarPanel(); pedir(); return;
    } else if ((herr === 'mirar' || herr === 'muebles' || herr === 'obra') && toque) {
      const g = golpe(x, y, ['cosa']);
      if (g) {   // tocar un mueble ya puesto: se levanta para moverlo, con su anillo de botones (si tiene algo encima, solo se marca)
        const k = porN[g.ref]; SON.toc();
        if (tieneEncima(k)) sel = g.ref; else { sel = null; fant = { id: k.id, g: k.g, e: k.e || 0, u: k.u, v: k.v, n: k.n, base: ((ocup[k.u + ',' + k.v] || {}).normal || {}).n }; }   // base: sobre qué está (conserva su giro)
        pintarPanel(); pedir(); return;
      }
      const gp = golpe(x, y, ['pared']), wp = gp && E.paredes[gp.ref];
      if (wp && wp.a) { SON.toc(); sel = null; abre = { a: wp.a, e: wp.e || 0, clave: gp.ref, de: gp.ref }; pintarPanel(); pedir(); return; }   // tocar una puerta o ventana: igual que un mueble
      if (sel != null) { sel = null; pintarPanel(); pedir(); }
      const [u, v] = aCasilla(x, y), k = Math.floor(u / PAR), f = Math.floor(v / PAR);
      if (k >= 0 && f >= 0 && k < TER_U && f < TER_V && !mias.has(k + ',' + f)) {
        if (vecina(k, f)) preguntarTerreno(k, f); else aviso('Primero compra un terreno que toque al tuyo');
      }
    }
    pedir();
  }
  function planPiso({ u0, u1, v0, v1 }, quitar = opcion.piso === 'quitar') {
    const cs = [];
    for (let u = u0; u < u1; u++) for (let v = v0; v < v1; v++) if (mia(u, v) && E.pisos[u + ',' + v] !== (quitar ? undefined : opcion.piso)) cs.push(u + ',' + v);
    return { cs, costo: quitar ? 0 : cs.length * PRECIO_OBRA.piso };
  }
  function ponerPiso(r) {
    const p = planPiso(r);
    if (!p.cs.length) { aviso('Arrastra sobre tu terreno'); return; }
    empezar();
    if (opcion.piso === 'quitar') p.cs.forEach(k => { delete E.pisos[k]; });
    else if (pagar(p.costo)) p.cs.forEach(k => { const [u, v] = k.split(',').map(Number); E.pisos[k] = opcion.piso; nace(k, Math.min(900, (Math.abs(u - r.u0) + Math.abs(v - r.v0)) * 45)); });
    terminar();
  }
  function vender(n, sinFoto) {
    const k = porN[n]; if (!k) return;
    if (!sinFoto) empezar();
    const quitar = [k, ...loDeEncima(k)];
    let n2 = 0; for (const x of quitar) { n2 += x.p ?? MUEBLES[x.id].antes; E.cosas.splice(E.cosas.indexOf(x), 1); }
    cobrar(n2); sel = null;
    if (!sinFoto) terminar(); else rehacer();
    const d = MUEBLES[k.id];
    aviso(d.nani ? `Guardado con lo de ${S.mascota.nombre}<br>Ponlo otra vez cuando quieras` : n2 || !d.recuerdo ? `Quitado: te devuelve ${n2} ${monedaT()}` : 'Guardado en Recuerdos'); pintarPanel();
  }

  // ---------- Pantalla: herramientas, panel de abajo, lo de arriba ----------
  // v3.03: cuatro herramientas. Obra junta Pared, Puertas, Pintar y Piso: primero salen esas cuatro (como las categorías de Muebles)
  // y al tocar una, sus tarjetas con ‹ para volver. Por dentro `herr` sigue siendo la de esa parte ('pared', 'puertas', 'pintar' o 'piso');
  // 'obra' es cuando se ven las cuatro (ahí, como con Mirar, se pasea y se toca un mueble o una puerta para moverlo)
  const HERR = [['mirar', 'mano', 'Mirar'], ['obra', 'ladrillos', 'Obra'], ['muebles', 'sofa', 'Muebles'], ['quitar', 'escoba', 'Quitar']];   // v3.14: íconos 3D
  const PARTES_OBRA = [['pared', 'Pared', 'ac:crema'], ['puertas', 'Puertas y ventanas', 'ab:ventana'], ['pintar', 'Pintura', 'ac:coral'], ['piso', 'Piso', 'pi:madera']];
  const deObra = h => h === 'obra' || PARTES_OBRA.some(x => x[0] === h);
  const PISTAS = {
    mirar: `Toca un mueble para moverlo o un ${iconoT('cartel')} para comprar terreno`,   // v3.37: más corto (pasear y acercar se descubren solos)
    quitar: 'Toca para quitar · arrastra para quitar varios',
  };
  const mo = n => `${n} ${monedaT()}`;
  // ¿Ya se puede comprar? (los que abre una tarea, desde que se cobra; v3.42: los de MUEBLES_NIVEL, desde su nivel)
  const porNivel = id => S.nivel < (NIVEL_MUEBLE[id] || 0) && !(S.abiertos || []).includes(id);   // abiertos: los que abrió con diamantes (v3.68)
  // v3.69: los recuerdos se ganan en su evento; quedan = los ganados que no están puestos
  const quedan = id => ((S.recuerdos || {})[id] || 0) - E.cosas.filter(k => k.id === id).length;
  // v3.77: la camita y el platito de la perrita: se compran una vez (aquí o en su tienda) y desde ahí son de ella; hay uno de cada uno
  const suyo = id => S.mascota.tiene.includes(MUEBLES[id].nani);
  const precioDe = id => MUEBLES[id].nani ? (suyo(id) ? 0 : MASCOTA.tienda.cosas[MUEBLES[id].nani][2]) : MUEBLES[id].precio;
  const abierto = id => { if (MUEBLES[id].recuerdo) return quedan(id) > 0; const k = tareaQueAbre(id); return (k < 0 || S.tarea > k) && !porNivel(id); };
  const candadoDe = id => MUEBLES[id].recuerdo ? ((S.recuerdos || {})[id] ? 'Ya puesto' : 'Evento') : porNivel(id) ? `Nivel ${NIVEL_MUEBLE[id]}` : `Tarea ${tareaQueAbre(id) + 1}`;
  // Categorías del catálogo (CATEGORIAS en config.js); un mueble que no está en ninguna sale en Decoración
  const CATS = CATEGORIAS.map(x => ({ ...x, ids: x.ids.filter(id => MUEBLES[id]) }));
  { const hay = new Set(CATS.flatMap(x => x.ids)), resto = Object.keys(MUEBLES).filter(id => !hay.has(id)); if (resto.length) (CATS.find(x => x.id === 'deco') || CATS[0]).ids.push(...resto); }
  function pintarArriba() {
    const pct = Math.min(ENCANTO_MAX, encanto);
    $('cEncanto').innerHTML = `${iconoT('encanto')} ${encanto}<small>+${pct} %</small>`; $('cAsientos').innerHTML = `${iconoT('silla')} ${asientos.length}`;
    $('bDeshacer').disabled = !pila.length;
    const t = tareaActual(), b = $('obraTarea');
    b.hidden = !t;
    if (t) {
      const p = progresoTarea(t);
      b.classList.toggle('lista', p.lista);
      b.innerHTML = p.lista ? `${iconoT('tarea_lista')} <i>¡Tarea lista! </i>Cobrar` : `<b>${p.hay}/${p.total}</b><span>${t.que}</span>`;   // el avance primero y el nombre en dos renglones juntos: antes, en el teléfono, se cortaba («Mostr…»)
    }
  }
  // Si con lo que se construyó se cumplió la tarea, se avisa una vez
  function revisarTarea() {
    dibujarBarra(); if (typeof dibujarColIzq === 'function') dibujarColIzq();
    const t = tareaActual();
    if (t && avisada !== S.tarea && progresoTarea(t).lista) { avisada = S.tarea; SON.une(); aviso(`${iconoT('tarea_lista')} ¡Tarea lista: ${t.que}!<br>Toca «Cobrar» arriba`); }
  }
  $('obraHerr').innerHTML = HERR.map(([id, i, t]) => `<button data-h="${id}"><span class="i">${icono(i)}</span><span class="t">${t}</span></button>`).join('');
  // Botón de las paredes (v3.08): cada toque pasa a la siguiente vista y cambia su dibujo (un cuartico con las paredes así; dibujo propio)
  // v3.37: la bolita crema con el cuartito de la vista que está puesta (dibujos del dueño: recortadas, abajo = solo el piso, arriba = la cajita)
  function ponerBotonParedes() { const b = $('paredesBtn'); b.innerHTML = pic('icono_paredes_' + vistaP, '🧱'); b.title = NOMBRE_VISTA[vistaP]; b.setAttribute('aria-label', NOMBRE_VISTA[vistaP]); b.dataset.v = vistaP; }
  $('paredesBtn').addEventListener('click', () => {
    SON.toc(); vistaP = VISTAS_P[(VISTAS_P.indexOf(vistaP) + 1) % VISTAS_P.length];
    try { localStorage.setItem('cafeteria_paredes', vistaP); } catch (e) {}
    ponerBotonParedes(); pedir();
  });
  ponerBotonParedes();
  $('obraHerr').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { SON.toc(); elegirHerr(b.dataset.h); } });
  function elegirHerr(h) {
    herr = h; sel = null; fant = null; abre = null; arrastre = null; opcion.mueble = null; opcion.cat = null;
    for (const b of $('obraHerr').children) b.classList.toggle('si', b.dataset.h === (deObra(h) ? 'obra' : h));
    pintarPanel(); pedir();
    // Cómo se quita o se cambia lo que ya está puesto (una vez por visita)
    if (h === 'muebles' && E.cosas.length && !dijoQuitar && !leccion) { dijoQuitar = true; aviso(`Toca un mueble que ya pusiste<br>para moverlo, girarlo o quitarlo ${iconoT('papelera')}`); }
    if (h === 'puertas' && Object.values(E.paredes).some(w => w.a) && !dijoPuerta && !leccion) { dijoPuerta = true; aviso(`Toca una puerta o ventana que ya pusiste<br>para moverla o quitarla ${iconoT('papelera')}`); }
  }
  const NOMBRE_ABRE = { puerta: 'Puerta', puerta_vidrio: 'Puerta de vidrio', ventana: 'Ventana', ventanal: 'Ventanal' };
  function pintarPanel() {
    const p = $('obraPanel');
    if (abre) {   // como con un mueble: los botones van en el anillo; abajo, su nombre, el precio (si es nueva) y qué hacer
      p.innerHTML = `<span class="nombre">${NOMBRE_ABRE[abre.a]}</span>` + (abre.de ? '' : `<span class="precio">${mo(PRECIO_OBRA[abre.a])}</span>`) +
        '<span class="pista">Arrastra para moverla de pared · <b>✓</b> para dejarla ahí</span>';
      return;
    }
    if (fant || (sel != null && porN[sel])) {   // los botones van en el anillo, alrededor del mueble; abajo, su nombre y qué hacer
      const k = fant || porN[sel], d = MUEBLES[k.id];
      p.innerHTML = `<span class="nombre">${d.nombre}</span>` + (fant && !fant.n ? `<span class="precio">${d.recuerdo ? 'Recuerdo' : d.nani && suyo(k.id) ? `De ${S.mascota.nombre}` : mo(precioDe(k.id))}</span>` : '') +
        (d.encanto ? `<span class="encanto">${iconoT('encanto')} ${d.encanto}</span>` : '') +
        `<span class="pista">${fant ? 'Arrastra para moverlo · <b>✓</b> para dejarlo ahí' : 'Tiene algo encima: quítalo para moverlo'}</span>`;
      return;
    }
    // Obra (v3.03): las cuatro partes como las categorías de Muebles; dentro de cada una, ‹ vuelve
    if (herr === 'obra') {
      const cuantas = { pared: 0, puertas: Object.keys(NOMBRE_ABRE).length, pintar: ACABADOS.length, piso: PISOS.length };
      p.innerHTML = PARTES_OBRA.map(([id, n, mi]) => `<button class="cat" data-ob="${id}"><canvas width="128" height="128" data-mi="${mi}"></canvas><b>${n}</b>${cuantas[id] ? `<small>${cuantas[id]}</small>` : ''}</button>`).join('');
      p.querySelectorAll('canvas').forEach(miniatura);
      return;
    }
    const volver = deObra(herr) ? `<button class="volver" data-ob="" title="Volver a Obra"><b>‹</b><span>${PARTES_OBRA.find(x => x[0] === herr)[1]}</span></button>` : '';
    // Puertas, pintura, piso y pared (v2.92): tarjetas como las de los muebles, con un pedacito de pared o de piso dibujado
    if (herr === 'puertas') {
      p.innerHTML = volver + Object.entries(NOMBRE_ABRE).map(([id, n]) => carta(`data-ab="${id}"`, opcion.abertura === id, 'ab:' + id, n, mo(PRECIO_OBRA[id]))).join('') +
        '<span class="pista corta">Elige una y muévela a la pared · toca una puesta para moverla</span>';
    } else if (herr === 'pintar') {
      p.innerHTML = volver + ACABADOS.map(a => carta(`data-ac="${a.id}"`, opcion.acabado === a.id, 'ac:' + a.id, a.nombre, mo(PRECIO_OBRA.pintura) + '<small>/m</small>')).join('') +
        '<span class="pista corta">Toca o arrastra sobre las paredes</span>';
    } else if (herr === 'piso') {
      p.innerHTML = volver + PISOS.map(x => carta(`data-pi="${x.id}"`, opcion.piso === x.id, 'pi:' + x.id, x.nombre, mo(PRECIO_OBRA.piso) + '<small>/m²</small>')).join('') +
        carta('data-pi="quitar"', opcion.piso === 'quitar', 'pi:quitar', 'Quitar piso', 'Gratis') + '<span class="pista corta">Arrastra sobre tu terreno para cubrirlo</span>';
    } else if (herr === 'pared') {
      p.innerHTML = volver + carta('', true, 'ac:crema', 'Pared', mo(PRECIO_OBRA.pared) + '<small>/m</small>') + '<span class="pista corta">Arrastra por las rayas para levantar paredes</span>';
    } else if (herr === 'muebles') {
      // Primero las categorías; dentro, primero lo que ya se puede comprar (lo que abre una tarea sale con candado)
      const cats = CATS.filter(x => x.id !== 'nani' || S.mascota), nom = x => x.id === 'nani' ? `De ${S.mascota.nombre}` : x.nombre, cat = cats.find(x => x.id === opcion.cat);
      if (!cat) p.innerHTML = cats.map(x => `<button class="cat" data-cat="${x.id}"><canvas width="128" height="128" data-mi="${x.muestra}"></canvas><b>${nom(x)}</b><small>${x.ids.length}</small></button>`).join('');
      else p.innerHTML = `<button class="volver" data-cat="" title="Volver a las categorías"><b>‹</b><span>${nom(cat)}</span></button>` +
        cat.ids.slice().sort((a, b) => abierto(b) - abierto(a)).map(id => { const d = MUEBLES[id], si = abierto(id);
          return `<button class="carta${opcion.mueble === id ? ' si' : ''}${si ? '' : ' cerrada'}" data-mu="${id}"><canvas width="128" height="128" data-mi="${id}"></canvas>` +
            (d.encanto ? `<i class="enc">${iconoT('encanto')}${d.encanto}</i>` : '') + `<span class="n">${d.nombre}</span><span class="p">${!si ? `${d.recuerdo && (S.recuerdos || {})[id] ? '' : iconoT('candado')} ${candadoDe(id)}` : d.recuerdo ? `Tienes ${quedan(id)}` : d.nani && suyo(id) ? (deNani(d.nani) ? 'Mover' : 'Poner') : mo(precioDe(id))}</span></button>`; }).join('');
    } else p.innerHTML = `<span class="pista">${PISTAS[herr] || ''}</span>`;
    p.querySelectorAll('canvas').forEach(miniatura);
  }
  // Abrir ya un mueble que pide más nivel (v3.68): un toque dice el nivel y cuánto cuesta; otro toque seguido lo abre para siempre
  let quiere = { id: '', t: 0 };
  function abrirYa(id) {
    const n = ABRIR_YA(NIVEL_MUEBLE[id] - S.nivel);
    if (quiere.id !== id || Date.now() - quiere.t > 5000) { quiere = { id, t: Date.now() }; return aviso(`${iconoT('candado')} Se abre en el nivel ${NIVEL_MUEBLE[id]}<br>Toca otra vez para tenerlo ya por ${n} 💎`); }
    if (S.diamantes < n) { SON.error(); return aviso(`Te faltan ${n - S.diamantes} 💎`); }
    S.diamantes -= n; (S.abiertos = S.abiertos || []).push(id); quiere.id = ''; SON.nivel(); dibujarBarra(); guardar(); pintarPanel(); aviso(`${iconoT('abierto')} ¡Ya es tuyo!<br>${MUEBLES[id].nombre}`);
  }
  const carta = (datos, si, mi, nombre, precio) => `<button class="carta${si ? ' si' : ''}" ${datos}><canvas width="128" height="128" data-mi="${mi}"></canvas><span class="n">${nombre}</span><span class="p">${precio}</span></button>`;
  // Un pedacito del mundo dibujado con el mismo código del salón, centrado en la tarjeta (lejos de lo construido: casillas 300)
  function miniMundo(lz, u0, u1, v0, v1, h, dibujar) {
    const x = lz.getContext('2d'), pts = esquinas(u0, u1, v0, v1, 0, h), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const s = Math.min(112 / (Math.max(...xs) - Math.min(...xs)), 112 / (Math.max(...ys) - Math.min(...ys))), antes = [c, LW];
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 128, 128);
    x.setTransform(s, 0, 0, s, 64 - (Math.max(...xs) + Math.min(...xs)) / 2 * s, 64 - (Math.max(...ys) + Math.min(...ys)) / 2 * s);
    c = x; LW = 1.5 / s;
    try { dibujar(); } finally { [c, LW] = antes; }
  }
  function miniPared(lz, w) {   // tres metros de pared; lo de en medio lleva la puerta o la ventana
    const t = GRUESO / 2, f = w.a && fotoVentana('301,300,a', w);
    if (f && !imgFoto(f.nombre)) FOTO_IMG[f.nombre].addEventListener('load', () => miniPared(lz, w), { once: true });
    miniMundo(lz, 300 - t, 303 + t, 300 - t, 300 + t, ALTO_PARED, () => { dPared('300,300,a', { c: w.c }); dPared('301,300,a', w); dPared('302,300,a', { c: w.c }); });
  }
  function miniatura(lz) {
    const [tipo, cual] = lz.dataset.mi.split(':');
    if (tipo === 'ab') return miniPared(lz, { c: 'crema', a: cual });
    if (tipo === 'ac') return miniPared(lz, { c: cual });
    if (tipo === 'pi') return miniMundo(lz, 300, 302, 300, 302, 0, () => {
      if (cual === 'quitar') {   // el piso clarito con una ✕
        c.globalAlpha = .35; for (const [u, v] of [[300, 300], [301, 300], [300, 301], [301, 301]]) dPiso(u, v, 'madera'); c.globalAlpha = 1;
        c.lineWidth = 6 * LW; c.lineCap = 'round'; c.strokeStyle = '#e46f5a'; const [x0, y0] = P(301, 301);
        c.beginPath(); c.moveTo(x0 - 14, y0 - 14); c.lineTo(x0 + 14, y0 + 14); c.moveTo(x0 + 14, y0 - 14); c.lineTo(x0 - 14, y0 + 14); c.stroke();
      } else for (const [u, v] of [[300, 300], [301, 300], [300, 301], [301, 301]]) dPiso(u, v, cual);
    });
    // La imagen 3D del mueble, centrada (si todavía no llegó, se pinta al llegar)
    const id = lz.dataset.mi;
    const x = lz.getContext('2d'), [nombre] = nombreFoto(id, 0, 0), im = imgFoto(nombre);
    if (!im) { FOTO_IMG[nombre].addEventListener('load', () => miniatura(lz), { once: true }); return; }
    const iw = im.naturalWidth, ih = im.naturalHeight, s = Math.min(120 / iw, 120 / ih);
    x.drawImage(im, 64 - iw * s / 2, 64 - ih * s / 2, iw * s, ih * s);
  }
  $('obraPanel').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    SON.toc();
    if (b.dataset.ab) { opcion.abertura = b.dataset.ab; sel = null; sacarAbre(b.dataset.ab); pintarPanel(); }   // como un mueble: sale en una pared para moverla y ✓
    else if (b.dataset.ac) { opcion.acabado = b.dataset.ac; pintarPanel(); }
    else if (b.dataset.pi) { opcion.piso = b.dataset.pi; pintarPanel(); }
    else if ('ob' in b.dataset) { elegirHerr(b.dataset.ob || 'obra'); $('obraPanel').scrollLeft = 0; }
    else if ('cat' in b.dataset) { opcion.cat = b.dataset.cat || null; pintarPanel(); $('obraPanel').scrollLeft = 0; }
    else if (b.dataset.mu) {   // elegir un mueble: aparece en el sitio libre más cercano al medio de la pantalla, para arrastrarlo
      const id = b.dataset.mu;
      if (!abierto(id) && MUEBLES[id].recuerdo) { SON.toc(); return aviso((S.recuerdos || {})[id] ? 'Ya lo pusiste<br>Ganas otro la próxima vez' : `Es un recuerdo<br>${MUEBLES[id].gana || `Se gana en «${EVENTO.lista.find(e => e.id === MUEBLES[id].recuerdo).nombre.replace(/[¡!]/g, '')}»`}`); }
      if (!abierto(id)) { const k = tareaQueAbre(id);
        if (porNivel(id)) abrirYa(id); else aviso(`${iconoT('candado')} Se abre con la tarea ${k + 1}:<br>${TAREAS[k].que}`); return; }
      tomarMueble(id);
    }
  });
  function tomarMueble(id) {
    const ya = MUEBLES[id].nani && deNani(MUEBLES[id].nani); opcion.mueble = id; sel = null;
    if (ya) {   // lo de la perrita que ya está puesto: se levanta ese mismo (hay uno solo) y el mapa se corre hasta él si no se ve
      fant = { id, g: ya.g, e: ya.e || 0, u: ya.u, v: ya.v, n: ya.n };
      const [x, y] = aPantalla(ya.u + .5, ya.v + .5, 0), abajo = alto - $('obraAbajo').offsetHeight;
      if (x < 90 || x > ancho - 90 || y < 190 || y > abajo - 90) { cam.x += ancho / 2 - x; cam.y += abajo / 2 + 40 - y; }
    } else {
      fant = { id, g: 0, e: 0, u: 0, v: 0 };
      const dedo = conDedo; conDedo = false; ponerFantasma(ancho / 2, (alto - $('obraAbajo').offsetHeight) / 2 + 20); conDedo = dedo; buscarSitio(fant);
    }
    pintarPanel(); pedir();   // (el panel de abajo dice que se arrastra; un aviso encima taparía los botones del anillo)
  }
  {   // El panel de abajo se desliza arrastrando: con el mouse en la PC y, desde v3.31, también con el dedo.
    // (En el iPhone el deslizar propio del navegador casi no se movía: el dedo en arco o empezando sobre una tarjeta avanzaba
    // a saltitos y rebotaba. Ahora lo mueve el juego: sigue al dedo para cualquier lado y al soltar sigue corriendo y frena solo)
    const pn = $('obraPanel'); let ar = null, sigue = 0;
    pn.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cancelAnimationFrame(sigue); ar = { x: e.clientX, s: pn.scrollLeft, movido: false, dedo: e.pointerType !== 'mouse', pasos: [[e.timeStamp, e.clientX]] };
    });
    addEventListener('pointermove', e => {
      if (!ar) return;
      if (Math.abs(e.clientX - ar.x) > (ar.dedo ? 8 : 6)) ar.movido = true;
      if (!ar.movido) return;
      pn.scrollLeft = ar.s - (e.clientX - ar.x) / ESC;
      ar.pasos.push([e.timeStamp, e.clientX]); while (ar.pasos.length > 2 && e.timeStamp - ar.pasos[0][0] > 90) ar.pasos.shift();
    });
    let dedoMovio = false;
    const soltar = e => {
      if (ar) dedoMovio = ar.dedo && ar.movido;
      if (ar && ar.movido) {   // si arrastró, soltar no cuenta como tocar un botón (con el dedo lo decide el touchend de abajo)
        const parar = ev => { ev.stopPropagation(); ev.preventDefault(); };
        if (!ar.dedo) { pn.addEventListener('click', parar, { capture: true, once: true }); setTimeout(() => pn.removeEventListener('click', parar, true), 0); }
        // con impulso: la velocidad de los últimos 90 ms del dedo (no se usa dónde se suelta: en algunos aparatos llega en 0), que se va frenando
        const [t0, x0] = ar.pasos[0], [t1, x1] = ar.pasos[ar.pasos.length - 1];
        let v = t1 > t0 && e.timeStamp - t1 < 60 ? (x1 - x0) / (t1 - t0) : 0, antes = performance.now();
        const correr = ahora => {
          const paso = Math.min(40, ahora - antes); antes = ahora; v *= Math.pow(.995, paso);
          const izq = pn.scrollLeft; pn.scrollLeft -= v * paso / ESC;
          if (Math.abs(v) > .03 && pn.scrollLeft !== izq) sigue = requestAnimationFrame(correr);
        };
        if (Math.abs(v) > .15) sigue = requestAnimationFrame(correr);
      }
      ar = null;
    };
    addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
    // Con el dedo el toque lo decide el juego: el navegador, sin su deslizar, a veces no daba el click del primer toque después de arrastrar.
    // Arrastrar nunca escoge; un toque sin moverse siempre escoge la tarjeta
    pn.addEventListener('touchend', e => {
      if (e.touches.length) return;
      e.preventDefault();
      const b = !dedoMovio && e.target.closest && e.target.closest('button'); dedoMovio = false;
      if (b && pn.contains(b)) b.click();
    }, { passive: false });
    pn.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { pn.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  }
  const deMesa = id => MUEBLES[id].asiento && MUEBLES[id].giros === 4 && MUEBLES[id].tam.join() === '1,1';   // una silla: cuenta si mira a una mesa
  const pisaPuerta = (u, v) => puertaC && Math.hypot(u + .5 - puertaC[0], v + .5 - puertaC[1]) < 1.6 ? 6 : 0;
  function sitioSilla(f) {   // v3.96: la silla nueva sale al lado de la mesa que menos sillas tiene (la más cerca) y mirándola
    let mejor = null, md = Infinity;
    for (const m of E.cosas) if (MUEBLES[m.id].mesa) for (const [a, b] of celdas(m.id, m.u, m.v, m.g)) FRENTE.forEach(([du, dv], g) => {
      const u = a - du, v = b - dv; if (paredEntre(u, v, a, b) || cabe(f.id, u, v, g, f.n)) return;
      const d = asientos.filter(k => Math.abs(k.u - m.u) + Math.abs(k.v - m.v) < 3 && (ocup[(k.u + FRENTE[k.g][0]) + ',' + (k.v + FRENTE[k.g][1])] || {}).normal === m).length * 100 + Math.hypot(u - f.u, v - f.v) + (g > 1 ? 2 : 0) + estorbo(u, v) + pisaPuerta(u, v);
      if (d < md) { md = d; mejor = [u, v, g]; }
    });
    return mejor;
  }
  function buscarSitio(f) {   // el mueble nuevo sale en el sitio libre más cercano, mejor adentro (sobre piso) que afuera
    let mejor = deMesa(f.id) ? sitioSilla(f) : null, md = Infinity;
    if (mejor) { [f.u, f.v, f.g] = mejor; return pedir(); }
    const x = MUEBLES[f.id], suelto = !x.pared && !x.techo && !x.encima && !x.piso;   // v3.96: lo que va en el piso sale donde se vea (antes, detrás del mostrador) y sin tapar la puerta
    const suCuarto = /^(inodoro|lavamanos)$/.test(f.id) ? banoAMano().cs : [];   // v3.96: si ya hay un cuartico para el baño, adentro
    for (const g of MUEBLES[f.id].pared ? [0, 1] : [f.g]) for (let du = -8; du <= 8; du++) for (let dv = -8; dv <= 8; dv++) {
      const u = f.u + du, v = f.v + dv;
      if (cabe(f.id, u, v, g, f.n)) continue;
      const d = du * du + dv * dv + (celdas(f.id, u, v, g).every(([a, b]) => E.pisos[a + ',' + b]) ? 0 : 1000) - (suCuarto.includes(u + ',' + v) ? 1e4 : 0) + (suelto ? celdas(f.id, u, v, g).reduce((s, [a, b]) => Math.max(s, estorbo(a, b) * 4 + pisaPuerta(a, b) * 4), 0) : 0);
      if (d < md) { md = d; mejor = [u, v, g]; }
    }
    if (mejor) [f.u, f.v, f.g] = mejor;
    const b = MUEBLES[f.id].encima && (ocup[f.u + ',' + f.v] || {}).normal;   // la caja nueva sobre un mostrador mira para donde mira él
    if (b && MUEBLES[f.id].giros === 4 && MUEBLES[b.id].giros === 4) { f.g = b.g; f.base = b.n; }
    pedir();
  }
  const coloresAbre = a => VENTANAS[a] ? FOTOS[a].colores.length : 1;
  function accionAbre(a) {
    if (a === 'color') abre.e = (abre.e + 1) % coloresAbre(abre.a);
    else if (a === 'listo') abre = null;   // ✕: la nueva no se pone; la que se movía se queda donde estaba
    else if (a === 'vender' && abre.de) {
      if (sobrePuerta(abre.de)) { SON.error(); aviso('Primero quita el techito que tiene encima'); return; }
      empezar(); const w = E.paredes[abre.de], n = PRECIO_OBRA[w.a]; delete w.a; delete w.e; abre = null; cobrar(n); terminar();
      aviso(`Quitada: te devuelve ${n} ${monedaT()}`);
    } else if (a === 'poner') {
      const por = porQueNoAbre(abre);
      if (por) { SON.error(); aviso(por); return; }
      empezar();
      if (!abre.de && !pagar(PRECIO_OBRA[abre.a])) return terminar();
      if (abre.de) { const v = E.paredes[abre.de]; delete v.a; delete v.e; }
      const w = E.paredes[abre.clave]; w.a = abre.a; if (abre.e) w.e = abre.e; else delete w.e;
      abre = null; SON.une(); terminar();
    }
  }
  function accion(a) {
    if (abre) { accionAbre(a); pintarPanel(); pedir(); return; }
    if (!fant && (a === 'girar' || a === 'color' || a === 'poner')) return;   // ya no hay mueble en la mano
    if (a === 'girar') fant.g = (fant.g + 1) % MUEBLES[fant.id].giros;
    else if (a === 'color') fant.e = (fant.e + 1) % nColores(fant.id);
    else if (a === 'vender' && fant && fant.n) { const n = fant.n; fant = null; vender(n); }
    else if (a === 'poner') {
      const por = cabe(fant.id, fant.u, fant.v, fant.g, fant.n);
      if (por) { SON.error(); aviso(por); return; }
      const d = MUEBLES[fant.id], compra = d.nani && !suyo(fant.id);
      if (compra) {   // se paga antes del paso: deshacer la guarda (sigue siendo de ella), no devuelve las monedas
        if (!pagar(precioDe(fant.id))) return;
        S.mascota.tiene.push(d.nani); SON.monedas(); pintarPerroBtn();
      }
      empezar();
      if (fant.n) { Object.assign(porN[fant.n], { u: fant.u, v: fant.v, g: fant.g, e: fant.e }); const n = fant.n; fant = null; terminar(); pintarPanel(); brotar(n); return; }
      if (!pagar(d.precio)) return terminar();
      if (!d.nani || compra) notarMueble(fant.id); if (!d.nani) reciente = E.sig;   // v3.41: el próximo cliente que llega lo comenta
      E.cosas.push({ n: E.sig++, id: fant.id, u: fant.u, v: fant.v, g: fant.g, e: fant.e, p: d.precio }); fant = null; SON.une(); if (!d.nani) sumarLogro('muebles'); terminar(); brotar(E.sig - 1, true);   // vuelve el catálogo (p: lo que costó, para devolver lo mismo)
    } else if (a === 'listo') { fant = null; opcion.mueble = null; pintarPanel(); }
    else if (sel != null) {
      const k = porN[sel];
      if (a === 'soltar') sel = null;
      else if (a === 'vender') vender(sel);
      else if (a === 'colorSel') { empezar(); k.e = ((k.e || 0) + 1) % nColores(k.id); terminar(); }
    }
    pintarPanel(); pedir();
  }
  // ---------- Anillo de botones alrededor del mueble que se pone o se mueve (v2.81) ----------
  // Arriba ✓ ponerlo; a los lados ✕ no ponerlo y 🎨 color; abajo a la izquierda 🗑️ quitarlo (si ya estaba puesto);
  // abajo ↻ girar. Si tiene algo encima: solo ✕, 🎨 y 🗑️
  const nColores = id => { const d = MUEBLES[id]; return (d.tonos || FOTOS[d.foto].colores).length; };
  let anilloClave = '';
  function ponerAnillo() {
    const el = $('anillo'), k = herr && (fant || (sel != null && porN[sel])), m = herr && !k && abre;
    if (!k && !m) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; anilloClave = ''; } return; }
    const d = k && MUEBLES[k.id], mueve = !!fant || !!m, n = m ? coloresAbre(m.a) : nColores(k.id), gira = !!fant && !d.pared && d.giros > 1;
    const clave = m ? ['abre', m.a, !!m.de, m.e].join() : [mueve, k.id, mueve && !!fant.n, k.e || 0, d.pared ? k.g : -1].join();
    if (clave !== anilloClave) {   // los botones se arman solo cuando cambia lo que se muestra (no en cada cuadro)
      anilloClave = clave;
      const e = m ? m.e : k.e || 0, quita = m ? !!m.de : !mueve || fant.n, vale = m ? PRECIO_OBRA[m.a] : d.precio;
      el.innerHTML = '<i class="aro"></i>' + (mueve ? `<button class="b si" data-a="poner" title="${m ? 'Ponerla' : 'Ponerlo'} ahí">${icono('poner')}</button>` : '') +
        `<button class="b no" data-a="${mueve ? 'listo' : 'soltar'}" title="${mueve ? (m ? 'No ponerla' : 'No ponerlo') : 'Listo'}">✕</button>` +
        (n > 1 ? `<button class="b color" data-a="${mueve ? 'color' : 'colorSel'}" title="Cambiar el color">${icono('paleta')}<i>${e + 1}/${n}</i></button>` : '') +
        (quita ? `<button class="b quita" data-a="vender" title="${m ? 'Quitarla' : 'Quitarlo'} (${vale ? `te devuelve ${vale} monedas` : 'se guarda'})">${icono('papelera')}</button>` : '') +
        (gira ? `<button class="b gira" data-a="girar" title="Girarlo">${icono('girar')}</button>` : '');
      el.hidden = false;
    }
    el.classList.toggle('mueve', !!(mueve && gesto && gesto.tipo === 'uno'));   // mientras se arrastra, casi no se ve
    // Dónde: alrededor del mueble (o de la pared con la puerta), sin salirse de la pantalla (entre lo de arriba y el panel de abajo)
    const pol = (m ? golpePared(m.clave) : golpeCosa(k)).map(([x, y]) => [x * cam.z + cam.x, y * cam.z + cam.y]), xs = pol.map(q => q[0]), ys = pol.map(q => q[1]);
    const R = Math.max(64, Math.min(130, Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 28));
    const arriba = $('obraArriba').getBoundingClientRect().bottom, base = $('cafe').getBoundingClientRect().top;
    const y0 = (arriba - base) / ESC + 30, y1 = alto - $('obraAbajo').offsetHeight - 34, lado = .87 * R + 26;
    const fija = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));
    const cx = fija((Math.max(...xs) + Math.min(...xs)) / 2, lado + 4, ancho - lado - 4), cy = fija((Math.max(...ys) + Math.min(...ys)) / 2, y0 + R, y1 - R);
    const lugar = { poner: -90, listo: -150, soltar: -150, color: -30, colorSel: -30, vender: 150, girar: 30 };   // grados alrededor del aro
    for (const b of el.children) {
      if (b.classList.contains('aro')) { b.style.cssText = `left:${cx - R}px;top:${cy - R}px;width:${2 * R}px;height:${2 * R}px`; continue; }
      const a = lugar[b.dataset.a] * Math.PI / 180, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      b.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;   // translate (no transform): al apretarlo se achica en su sitio, sin correrse del dedo
    }
  }
  function usarAnillo(b) { SON.toc(); accion(b.dataset.a); }
  // Responde al soltar el dedo encima del botón: el «click» a veces no llega si se toca justo después de arrastrar el mueble.
  // El «click» cuenta solo si no vino de ese mismo toque (por ejemplo, con el teclado): así nunca cuenta doble
  let apretado = null, usadoEn = 0;
  $('anillo').addEventListener('pointerdown', e => { apretado = e.target.closest('button'); });
  $('anillo').addEventListener('pointerup', e => {
    const b = apretado, aca = document.elementFromPoint(e.clientX, e.clientY); apretado = null;
    if (b && aca && aca.closest('button') === b) { usadoEn = Date.now(); usarAnillo(b); }
  });
  $('anillo').addEventListener('click', e => { const b = e.target.closest('button'); if (b && Date.now() - usadoEn > 700) usarAnillo(b); });
  function mostrarCosto(x, y, t) { const e = $('costo'); if (!t) { e.style.display = 'none'; return; } e.innerHTML = t.replace(/🪙/g, monedaT); e.style.display = 'block'; e.style.left = x + 'px'; e.style.top = (y - 34) + 'px'; }
  function deshacer() {
    const x = pila.pop(); if (!x) return;
    if (S.monedas + x.gasto < 0) { pila.push(x); SON.error(); return aviso('No te alcanzan las monedas para deshacer eso'); }
    const t = E.cajaT; SON.toc(); S.obra = JSON.parse(x.obra); S.monedas += x.gasto;
    if (t) S.obra.cajaT = t;   // las monedas de la caja que ya se recogieron no vuelven (v3.61)
    guardar(); sel = null; fant = null; abre = null; rehacer(); dibujarBarra(); pintarArriba(); pintarPanel(); pedir(); avisaBano();
  }
  $('bDeshacer').addEventListener('click', deshacer);
  $('bListo').addEventListener('click', () => { SON.toc(); salir(); });
  $('obraTarea').addEventListener('click', () => { SON.toc(); abrirMisiones(); });

  // ---------- Tamaño, cámara, entrar y salir de construir ----------
  function medirLienzo() {
    const v = $('cafeVista'), w = v.offsetWidth, h = v.offsetHeight; if (!w) return false;
    const k = ESC * Math.min(2, devicePixelRatio || 1);
    if (w !== ancho || h !== alto || k !== K) { ancho = w; alto = h; K = k; cv.width = Math.round(w * K); cv.height = Math.round(h * K); cv.style.width = w + 'px'; cv.style.height = h + 'px'; cvLuz.style.width = w + 'px'; cvLuz.style.height = h + 'px'; luzLista = false; }
    // Lo de arriba de construir va justo debajo de la barra de monedas
    const b = $('barra').getBoundingClientRect(), r = $('cafe').getBoundingClientRect();
    $('app').style.setProperty('--bajoBarra',   // en #app: también lo usa #aviso, que está fuera de #cafe
      Math.round((b.bottom - r.top) / ESC + 6) + 'px');
    pedir(); return true;
  }
  // El salón llena la pantalla (entre la barra de arriba y los botones de abajo)
  function centrar() {
    if (!S || !medirLienzo()) return; al();
    const arriba = (b => b.bottom - $('cafe').getBoundingClientRect().top)($('barra').getBoundingClientRect()) / ESC + (herr ? 50 : 84);
    const abajo = herr ? $('obraAbajo').offsetHeight + 10 : 96, alt = Math.max(120, alto - arriba - abajo);
    const cs = [...Object.keys(E.pisos), ...Object.keys(E.paredes)].map(k => k.split(',').map(Number));
    const us = cs.map(x => x[0]), vs = cs.map(x => x[1]);
    const u0 = cs.length ? Math.min(...us) : CUARTO.u0, u1 = cs.length ? Math.max(...us) + 1 : CUARTO.u1, v0 = cs.length ? Math.min(...vs) : CUARTO.v0, v1 = cs.length ? Math.max(...vs) + 1 : CUARTO.v1;
    const pts = esquinas(u0 - .4, u1 + .4, v0 - .4, v1 + .4, 0, ALTO_PARED), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    cam.z = Math.max(.3, Math.min(2.2, ancho / w, alt / h));
    cam.x = ancho / 2 - (Math.max(...xs) + Math.min(...xs)) / 2 * cam.z;
    cam.y = arriba + alt / 2 - (Math.max(...ys) + Math.min(...ys)) / 2 * cam.z; pedir();
  }
  addEventListener('resize', () => requestAnimationFrame(() => { if (enCafe()) medirLienzo(); }));   // después de escalar()
  function entrar(h = 'mirar') {
    if (!S) return; al();
    $('app').classList.add('obra'); $('panel').classList.remove('ver');
    elegirHerr(h); pintarArriba(); medirLienzo();
    if (h === 'muebles') {   // si la tarea pide un mueble (o mesas y asientos), el catálogo abre en su categoría
      const t = tareaActual(), id = t && Object.keys(t.pide).map(x => x === 'mesas' || x === 'asientos' ? 'mesa' : x).find(x => MUEBLES[x]);
      const tipo = t && Object.keys(t.pide).find(x => TIPOS_PIDE[x]);   // v3.41: si pide un tipo (luces, plantas, pared), en su categoría
      if (id) { opcion.cat = (CATS.find(x => x.ids.includes(id)) || {}).id || null; pintarPanel(); }
      else if (tipo) { opcion.cat = TIPOS_PIDE[tipo].cat; pintarPanel(); }
      else if (t && t.pide.banos) { opcion.cat = 'bano'; pintarPanel(); }
    }
    if (!E.intro && GUIA_ACTIVA && !E.devuelto) { E.intro = 1; guardar(); }   // se aprende haciéndolo, con las clases (js/clases.js)
    if (!E.intro) {   // la primera vez: cómo se construye (y, si venía de las tareas viejas, las monedas que se le devolvieron)
      E.intro = 1; guardar();
      $('panel').innerHTML = `<div class="caja grandeV"><button class="cerrar" title="Cerrar">✕</button><h2>¡A construir!</h2>
        <div class="construyeV">${[['Muebles', 'Sienta a tus clientes'], ['Paredes', 'Pinta y pon puertas'], ['Encanto', 'Lo lindo paga más'], ['Tareas', 'Te dan premios']].map(([t, d], k) => `<div><span class="sueltaV s${k + 1}">${pz('suelta_' + (k + 1))}</span><b>${t}</b><small>${d}</small></div>`).join('')}</div>
        ${E.devuelto ? `<div class="nota">${monedaT()} Te devolví las <b>${E.devuelto}</b> monedas de tus adornos de antes.</div>` : ''}<button class="hacer" data-cerrar="1">¡A construir!</button></div>`;
      $('panel').classList.add('ver'); $('construirBtn').classList.remove('nuevo');
    }
  }
  function salir() {
    const k = reciente && porN[reciente]; reciente = 0;
    herr = null; sel = null; fant = null; abre = null; arrastre = null; mostrarCosto(); verNoche(false);
    $('app').classList.remove('obra'); pedir(); revisarTarea();
    if (k) { verNuevo(k.id, alLado(k)); gesto3D('contenta', 500); }   // v3.92: alguien va a ver lo que se puso
  }
  // Una casilla libre al lado de un mueble, para pararse a verlo: mejor donde no lo tape (adelante) y adentro si él está adentro
  function alLado(k) {
    const cs = celdas(k.id, k.u, k.v, k.g), l = [], dentroK = interior.has(cs[0].join());
    for (const [a, b] of cs) for (const [du, dv] of [[0, 0], [0, 1], [1, 0], [-1, 0], [0, -1]]) { const u = a + du, v = b + dv; if (libreP(u, v) && !paredEntre(a, b, u, v) && !tapada(u + .5, v + .5, 1.2, u + v + 1.01)) l.push([u, v, (interior.has(u + ',' + v) === dentroK ? 0 : 5) + (du + dv < 0 ? 1 : 0)]); }
    return l.sort((a, b) => a[2] - b[2])[0] || null;
  }
  // ¿Está oscuro donde está esa silla? De noche: adentro, si en su cuarto no hay ninguna luz; afuera, si no le llega ninguna
  function oscuro(n) {
    const k = porN[n], t = tonoMundo(); if (!k || !t || t.noche < .6) return false;
    const q = cuartos.get(k.u + ',' + k.v), l = fuentesDeLuz(); return q != null ? !l.some(f => f.cuarto === q) : !l.some(f => f.cuarto == null && Math.hypot(f.u - k.u - .5, f.v - k.v - .5) < f.R * 1.15);
  }
  // ---------- Para las clases de construir (v3.96, js/clases.js) ----------
  // La primera luz se estrena de noche: anochece en un momento y después vuelve la hora de verdad
  let deDia = null, cuadroNoche = 0;
  function verNoche(si) {
    if (si === !!deDia) return;
    if (si) deDia = { fija: horaFija, h: horaAhora() };
    const { fija, h } = deDia, desde = performance.now(), de = horaAhora(), a = si ? 21 : h, dura = pocoMovimiento.matches ? 1 : si ? 1700 : 900; if (!si) deDia = null;
    cancelAnimationFrame(cuadroNoche);
    const paso = t => { const p = Math.min(1, (t - desde) / dura), q = p * p * (3 - 2 * p); horaFija = p < 1 || si ? de + (a - de) * q : fija; pedir(); if (p < 1) cuadroNoche = requestAnimationFrame(paso); };
    cuadroNoche = requestAnimationFrame(paso);
  }
  function tramoLargo(claves) {   // de esas paredes, el pedazo derecho más largo, en orden
    const filas = {}; let mejor = [];
    for (const k of claves) { const [a, b, e] = k.split(','), [i, f] = e === 'a' ? [+a, b] : [+b, a]; (filas[e + f] = filas[e + f] || []).push([i, k]); }
    for (const l of Object.values(filas)) { let va = []; for (const x of l.sort((p, q) => p[0] - q[0])) { if (va.length && x[0] !== va[va.length - 1][0] + 1) va = []; va.push(x); if (va.length > mejor.length) mejor = [...va]; } }
    return mejor.map(x => x[1]);
  }
  const puntas = l => { if (!l.length) return null; const [a, b] = l[0].split(',').map(Number), [p, q, e] = l[l.length - 1].split(','); return [[a, b, 0], e === 'a' ? [+p + 1, +q, 0] : [+p, +q + 1, 0]]; };   // de esquina a esquina, por el piso
  const sePuede = w => !E.paredes[w] && paredPermitida(w) && !paredCruzaMueble(w), alcanzan = p => Math.max(1, Math.floor(S.monedas / p));
  function tocable(k) {   // dónde tocar ese mueble para que le llegue a él y no al de adelante (null = no se le llega)
    const pol = golpeCosa(k), xs = pol.map(p => p[0]), ys = pol.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, l = [];
    for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) { const x = x0 + w * i / 8, y = y0 + h * j / 8, g = golpe(x * cam.z + cam.x, y * cam.z + cam.y, ['cosa']); if (g && g.ref === k.n) l.push([x, y]); }
    if (l.length < 5) return null; const mx = l.reduce((s, p) => s + p[0], 0) / l.length, my = l.reduce((s, p) => s + p[1], 0) / l.length;
    const [x, y] = l.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0]; return [(x / W + y / H) / 2, (y / H - x / W) / 2, 0];
  }
  const CLASE = {
    // qué herramienta hay y qué tiene en la mano (por = por qué no cabe ahí; junto y mira: una silla al lado de una mesa y mirándola)
    estado() {
      al(); const m = fant, mesa = (u, v, g) => { const a = u + FRENTE[g][0], b = v + FRENTE[g][1], o = (ocup[a + ',' + b] || {}).normal; return !!o && !!MUEBLES[o.id].mesa && !paredEntre(u, v, a, b); };
      return { herr, cat: opcion.cat, abre: abre && { por: porQueNoAbre(abre) }, mano: m && { id: m.id, n: m.n, en: m.u + ',' + m.v, nueva: !m.n, por: cabe(m.id, m.u, m.v, m.g, m.n), silla: !!deMesa(m.id), junto: [0, 1, 2, 3].some(g => mesa(m.u, m.v, g)), mira: mesa(m.u, m.v, m.g) } };
    },
    // cómo está todo, para saber si ya hizo lo que se le enseña
    cuenta() { al(); const w = Object.entries(E.paredes); return { cosas: E.cosas.length, paredes: w.length, puertas: w.filter(x => x[1].a).map(x => x[0] + x[1].a).join(), colores: w.map(x => x[1].c).join(), piso: Object.keys(E.pisos).length, luces: cuanto('luces'), banos: banos.length, terrenos: E.parcelas.length }; },
    cerrado: () => { al(); return interior.size > 0; }, entrada: () => { al(); return !interior.size || !!puertaC; },
    precio: id => precioDe(id), abierto: id => abierto(id), terreno: precioTerreno,
    // Los sitios por donde pasa la manita, en casillas [u, v, alto]: uno = se toca; dos = se arrastra del primero al segundo
    llevar() {   // lo que tiene en la mano, a un sitio libre cerca
      const f = fant, d = MUEBLES[f.id], [du, dv] = huella(f.id, f.g), c0 = (u, v) => [u + du / 2, v + dv / 2, d.pared || d.techo ? d.cuelga : (d.encima ? altoBase({ ...f, u, v }) : 0) + Math.min(d.alto, 1) / 2]; let mejor = null, md = 1e9;
      for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const q = Math.abs(Math.hypot(a, b) - 2) + (interior.has((f.u + a) + ',' + (f.v + b)) ? 0 : 5) + estorbo(f.u + a, f.v + b) / 2; if ((a || b) && q < md && !cabe(f.id, f.u + a, f.v + b, f.g, f.n)) { md = q; mejor = [f.u + a, f.v + b]; } }
      return mejor ? [c0(f.u, f.v), c0(...mejor)] : null;
    },
    orilla() {   // el borde del piso donde falta pared
      const l = new Set(); for (const k of Object.keys(E.pisos)) { const [u, v] = k.split(',').map(Number);
        for (const [w, a, b] of [[`${u},${v},a`, u, v - 1], [`${u},${v + 1},a`, u, v + 1], [`${u},${v},b`, u - 1, v], [`${u + 1},${v},b`, u + 1, v]]) if (!E.pisos[a + ',' + b] && sePuede(w)) l.add(w); }
      return puntas(tramoLargo([...l]).slice(0, alcanzan(PRECIO_OBRA.pared)));
    },
    rayas() {   // tres metros libres cerca del medio de la pantalla, para probar
      const [u0, v0] = aCasilla(ancho / 2, (alto - $('obraAbajo').offsetHeight) / 2 + 20).map(Math.round); let mejor = null, md = 1e9;
      for (let u = u0 - 6; u < u0 + 5; u++) for (let v = v0 - 6; v < v0 + 7; v++) { const l = [0, 1, 2].map(i => `${u + i},${v},a`), d = Math.hypot(u + 1.5 - u0, v - v0); if (d < md && l.every(sePuede)) { md = d; mejor = l; } }
      return mejor && puntas(mejor);
    },
    pintar() {   // una pared alta de otro color
      const l = Object.keys(E.paredes).filter(k => E.paredes[k].c !== opcion.acabado), altas = l.filter(k => !bajita(k)), t = tramoLargo(altas.length ? altas : l).slice(0, Math.min(6, alcanzan(PRECIO_OBRA.pintura)));
      return t.length ? [t[0], t[t.length - 1]].map(k => [...centroPared(k), bajita(k) ? .3 : 1.5]) : null;
    },
    piso() {   // un pedazo de tu terreno pegado al piso que ya hay
      const ks = Object.keys(E.pisos).map(k => k.split(',').map(Number)); if (!ks.length) return null;
      const us = ks.map(x => x[0]), vs = ks.map(x => x[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs); let mejor = null, mc = 0;
      for (let d = 1; d <= 4; d++) for (const [a, b, p, q] of [[u1 + 1, v0, u1 + d, v1], [u0, v1 + 1, u1, v1 + d], [u0 - d, v0, u0 - 1, v1], [u0, v0 - d, u1, v0 - 1]]) {
        let n = 0, bien = true; for (let u = a; u <= p && bien; u++) for (let v = b; v <= q; v++) { if (!mia(u, v) || E.pisos[u + ',' + v] || (ocup[u + ',' + v] || {}).normal) { bien = false; break; } n++; }
        if (bien && n > mc && n * PRECIO_OBRA.piso <= S.monedas) { mc = n; mejor = [[a + .5, b + .5, 0], [p + .5, q + .5, 0]]; }
      }
      return mejor;
    },
    sinPaso() {   // la pared del medio, cuando a uno de los dos cuartos no hay por dónde entrar
      const con = new Set(); for (const [k, w] of Object.entries(E.paredes)) if (esPuerta(w.a)) for (const q of ladosPared(k)) con.add(cuartos.get(q.join()));
      const t = tramoLargo(Object.keys(E.paredes).filter(k => { const [p, q] = ladosPared(k).map(x => cuartos.get(x.join())); return p != null && q != null && p !== q && !(con.has(p) && con.has(q)) && !colgado(k); }));
      return t.length ? [t[0], t[t.length - 1]].map(k => [...centroPared(k), bajita(k) ? .3 : 1.2]) : null;
    },
    rincon() {   // dónde queda bien un baño: un rincón de 2 × 2 adentro; la pared que le falta
      let mejor = null, mp = -1e9;
      for (const k of interior) { const [u, v] = k.split(',').map(Number), cs = [[u, v], [u + 1, v], [u, v + 1], [u + 1, v + 1]]; if (cs.some(([a, b]) => cuartos.get(a + ',' + b) !== cuartos.get(k) || (ocup[a + ',' + b] || {}).normal)) continue;
        const borde = [`${u},${v},a`, `${u + 1},${v},a`, `${u},${v + 2},a`, `${u + 1},${v + 2},a`, `${u},${v},b`, `${u},${v + 1},b`, `${u + 2},${v},b`, `${u + 2},${v + 1},b`], no = borde.filter(w => !E.paredes[w]);
        const p = (8 - no.length) * 3 - borde.filter(w => esPuerta((E.paredes[w] || {}).a)).length * 20; if (no.length && no.every(sePuede) && p > mp) { mp = p; mejor = no; } }
      return mejor && puntas(tramoLargo(mejor));
    },
    mueble(mesa) {   // uno que se pueda levantar y que reciba el toque ahí mismo, sin nada delante (mesa: una mesa)
      const deEncima = k => !!MUEBLES[k.id].encima;   // lo que va sobre el mostrador, de último
      for (const k of [...E.cosas].reverse().sort((a, b) => deEncima(a) - deEncima(b))) {
        const d = MUEBLES[k.id]; if (tieneEncima(k) || d.piso || (mesa && !d.mesa)) continue;
        const q = tocable(k); if (q) return [q];
      }
      return null;
    },
    sillaSuelta() { const k = E.cosas.find(x => deMesa(x.id) && !asientos.includes(x)), q = k && tocable(k); return q ? [q] : null; },   // una silla que no mira a ninguna mesa
    cartel() {   // el cartel de un terreno que se puede comprar, el más cerca del medio: [x, y] en la pantalla
      const r = cv.getBoundingClientRect(), l = [...letreros].sort((a, b) => Math.hypot(a.x - ancho / 2, a.y - alto / 2) - Math.hypot(b.x - ancho / 2, b.y - alto / 2))[0]; return l ? [r.left + l.x * ESC, r.top + l.y * ESC] : null;
    },
    bano: () => banoAMano().partes,
    // Que se vea lo que se señala: si está tapado o fuera, el mapa se corre (y se aleja si no cabe)
    ver(pts) {
      if (!pts || !pts.length) return; const y0 = ($('obraArriba').getBoundingClientRect().bottom - $('cafe').getBoundingClientRect().top) / ESC + 40, y1 = alto - $('obraAbajo').offsetHeight - 110;   // lo de abajo del todo es de Majo y su globito
      let q = pts.map(p => aPantalla(...p)); const alcance = () => [Math.max(...q.map(p => p[0])) - Math.min(...q.map(p => p[0])), Math.max(...q.map(p => p[1])) - Math.min(...q.map(p => p[1]))], [w, h] = alcance(), z = Math.min(1, (ancho - 90) / (w || 1), (y1 - y0) / (h || 1));
      if (z < 1) { zoomEn(ancho / 2, (y0 + y1) / 2, cam.z * z); q = pts.map(p => aPantalla(...p)); }
      if (q.every(([x, y]) => x > 40 && x < ancho - 40 && y > y0 && y < y1)) return;
      cam.x += ancho / 2 - q.reduce((s, p) => s + p[0], 0) / q.length; cam.y += (y0 + y1) / 2 - q.reduce((s, p) => s + p[1], 0) / q.length; pedir();
    },
    correr(y) { cam.y += y; pedir(); },
    verTerrenos() { centrar(); zoomEn(ancho / 2, (alto - $('obraAbajo').offsetHeight) / 2, Math.min(cam.z, .62)); },
    noche: verNoche, yaNoche: () => (tonoMundo() || { noche: 0 }).noche > .6, miniatura,
  };
  return {
    fotoGesto: imgFoto,
    mesaDe,
    hora: () => ({ h: horaAhora(), ...(tonoMundo() || { tarde: 0, noche: 0 }) }), ruta, alLadoDe: n => porN[n] ? alLado(porN[n]) : null, oscuro, sentado: i => SENTADOS[i - 1].id, asiento: n => { const k = porN[n]; if (!k) return null; const [u, v] = centroSilla(k); return { u, v: v + .05, mira: FRENTE[k.g] }; }, abrirCat: cat => { entrar('muebles'); opcion.cat = cat; pintarPanel(); },   // v3.92 (js/pasos.js)
    pintar: () => { if (S && medirLienzo()) { al(); pintarArriba(); $('construirBtn').classList.toggle('nuevo', !S.obra.intro); } },
    camino: () => { al(); return camino; }, puerta: () => puertaC, sitioLibre, aPantalla,   // v3.88 (js/afuera.js)
    otra: () => { perro = null; suSilla.clear(); vistoSilla.clear(); vistoPie.clear(); olvidaPasos(); olvidaRonda(); olvidaCalle(); olvidaLimpieza(); },   // cambió de cafetería (js/visita.js): nadie se queda de la de antes
    clase: CLASE, centrar, cuanto, enMano: () => !!fant, construyendo: () => !!herr,
    // Para la cafetería viva (v3.68, js/vivo.js): el primer baño, las caras que se ven, una casilla libre adentro (cerca de una silla) y quién tiene a Nani cerca
    bano: () => { al(); return banos[0] || null; }, caras: () => { al(); return quienEsta(Date.now()).caras; },
    estorbo, enPantalla: (u, v, h) => { const r = cv.getBoundingClientRect(), [x, y] = aPantalla(u, v, h); return [r.left + x * ESC, r.top + y * ESC]; },   // v3.92 (js/limpieza.js)
    casillaVacia: () => {
      al(); const lejos = ([a, b]) => Math.min(9, ...asientos.map(s => Math.abs(s.u - a) + Math.abs(s.v - b)));
      const l = [...interior].map(k => k.split(',').map(Number)).filter(([a, b]) => { const o = ocup[a + ',' + b] || {}; return !o.normal && !o.piso && E.pisos[a + ',' + b] && !(majo && majo[0] === a && majo[1] === b) && !enBano(a, b) && !tapada(a + .5, b + .5, .1, a + b + 1); });
      const tapa = new Map(l.map(q => [q, estorbo(...q)])), menos = Math.min(...tapa.values()), ve = l.filter(q => tapa.get(q) <= menos + 1);   // v3.92: donde se vea: antes caía detrás de una mesa y no se veía
      return ve.sort((a, b) => lejos(a) - lejos(b))[Math.floor(Math.random() * Math.min(5, ve.length))] || null;
    },
    reposar: () => soltarHojas(Date.now(), true),
    naniCerca: (u, v) => !!perro && !durmiendo() && Math.hypot(perro.u + .5 - u, perro.v + .5 - v) < 2.6, entrar, salir, comprarTerreno, deshacer, pedir,
    colocar: que => { entrar('muebles'); opcion.cat = 'nani'; tomarMueble(CATS.find(x => x.id === 'nani').ids.find(id => MUEBLES[id].nani === que)); },   // la camita o el platito, desde su cuarto (js/mascota.js): construyendo, con el suyo en la mano
    deNani: que => { al(); return deNani(que); },
    propina: () => S && S.obra ? Math.min(ENCANTO_MAX, cuanto('encanto')) : 0,
    caja: () => { ponerCaja(); revisarSillas(); },   // el reloj de inicio.js las pone al día cada segundo (monedas y clientes)
    dibujosPedidos: () => Array.from(PEDIDAS, i => i.src),
    listo: () => [...PEDIDAS].every(i => i.complete && i.naturalWidth) && (!naniAqui || naniAqui.listo),   // ya llegaron todos los dibujos que pidió el canvas
    // Las imágenes 3D de los muebles que ya están puestos (la pantalla de carga las baja junto con lo demás)
    fotosPuestas: () => (S && S.obra ? S.obra.cosas : []).filter(k => MUEBLES[k.id] && MUEBLES[k.id].foto).flatMap(k => { const x = nombreFoto(k.id, k.e, k.g)[0]; return MUEBLES[k.id].nani === 'camita' ? [x, x.replace('camita_nani', 'camita_nani_frente')] : [x]; })
      .concat(Object.entries(S && S.obra ? S.obra.paredes : {}).map(([clave, w]) => VENTANAS[w.a] && fotoVentana(clave, w)).filter(Boolean).map(x => x.nombre)),
    prueba: { aPantalla, rehacer, vender, enJardin, hora: h => { horaFija = h; pedir(); }, luzVisible: () => luzVisible,
      luz: (u, v, h = 0) => { const [x, y] = P(u, v, h), d = cvLuz.getContext('2d').getImageData(Math.floor((x * cam.z + cam.x) / LUZ_PX), Math.floor((y * cam.z + cam.y) / LUZ_PX), 1, 1).data; return [d[0], d[1], d[2]]; }, porQueNoAbre: m => { al(); return porQueNoAbre(m); }, altoBase: n => { al(); return altoBase(porN[n]); }, acerca: n => acercaSilla(porN[n]), tieneEncima: n => tieneEncima(porN[n]), letreros: () => letreros.map(l => ({ x: l.x, y: l.y, h: l.h, k: l.k, f: l.f })), centroTerreno: (k, f) => { const [x, y] = P(k * PAR + PAR / 2, f * PAR + PAR / 2); return [x * cam.z + cam.x, y * cam.z + cam.y]; },
      popo: () => sitioCerca('popo' + S.mascota.popos[0]), perro: () => perro && { u: perro.u, v: perro.v }, mano: () => fant && { ...fant }, casillaEn: (u, v) => { const [px, py] = P(u + .5, v + .5); return [px * cam.z + cam.x, py * cam.z + cam.y]; }, perroEn: () => { if (!perro) return null; const [px, py] = P(perro.u + .5, perro.v + .5, .15); return [px * cam.z + cam.x, py * cam.z + cam.y]; }, aPantalla, enLaMano: () => abre, paredEn: (x, y) => { const g = golpe(x, y, ['pared']); return g && g.ref; }, herramienta: () => herr, cabe: (...x) => { al(); return cabe(...x); }, quienEsta: t => { al(); return quienEsta(t || Date.now()); }, gente: () => alfaGente(Date.now()), baja: clave => { al(); return cortada(clave); }, bajita: clave => { al(); return bajita(clave); }, atiende: () => (atiende() || {}).id || null },   // para las pruebas automáticas
  };
})();
// Nombres de antes (los usan otros archivos y las pruebas)
function dibujarCafe() { OBRA.pintar(); }
const enCafe = () => $('app').classList.contains('cafe');
// Telón propio (v3.36: el dibujo `telon` trae el toldo, las cosas colgando y la playa); encima, burbujas que suben
$('telon').innerHTML = Array.from({ length: 14 }, (_, k) => `<i class="burbuja" style="left:${(k * 37) % 100}%;--s:${1.4 + k % 4 * .8}cqw;--v:${3 + k % 5 * .7}s;--r:-${k * .53}s"></i>`).join('') + '<div id="telonN"></div>';
let cambiando = false, yaLlegaron = false;
const espera = ms => new Promise(r => setTimeout(r, ms));
// Casita: tablero → cafetería. Batidor: cafetería → tablero. El telón baja, se cambia la vista detrás y sube
function cambiarModo() {
  const aCafe = !enCafe();
  return conTelon(nombreCafe(), aCafe ? 'Bienvenidos a' : 'La cocina de', () => {
    $('panel').classList.remove('ver');
    if (!aCafe) { OBRA.salir(); OBRA.reposar(); }
    $('app').classList.toggle('cafe', aCafe);
    if (aCafe) { alVolverCafe(); dibujarCafe(); OBRA.centrar(); }
    // La primera vez que se ve el tablero, los clientes llegan saludando
    else if (!yaLlegaron) { yaLlegaron = true; S.pedidos.forEach((_, k) => llegada(k, 450 + k * 300)); dibujar(); }
    medirEventos();
  }, aCafe ? 'cafeVista' : 'zona');
}
// Baja el telón con un nombre en su letrero, hace el cambio detrás (`hacer`) y sube; `vista` = lo que se acomoda al subir
function conTelon(nombre, arriba, hacer, vista) {
  if (cambiando) return Promise.resolve();
  cambiando = true;
  const tel = $('telon'), lento = matchMedia('(prefers-reduced-motion:reduce)').matches;
  $('telonN').innerHTML = letreroCafe(nombre, arriba); tel.style.display = 'block'; SON.telonBaja();   // v3.80: con el nombre de la cafetería
  return tel.animate([{ transform: 'translateY(-102%)' }, { transform: 'translateY(0)' }],
    { duration: lento ? 1 : 280, easing: 'cubic-bezier(.35,0,.22,1)', fill: 'forwards' }).finished
    .then(hacer).then(() => {
      if (lento) return;
      // Aprovecha el telón para preparar solo las imágenes del destino, con espera acotada.
      const imgs = [...$(vista).querySelectorAll('img')].filter(i => i.getClientRects().length && i.getBoundingClientRect().left < innerWidth && i.getBoundingClientRect().right > 0);
      return Promise.race([espera(130), Promise.all([new Promise(fin => requestAnimationFrame(() => requestAnimationFrame(fin))),
        ...imgs.slice(0, 12).map(i => i.decode().catch(() => {}))])]);
    })
    .then(() => {
      SON.telonSube();
      // La vista nueva se acomoda un poquito (como si la cámara se acercara)
      if (!lento) $(vista).animate([{ scale: '1.016', opacity: .96 }, { scale: '1', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.3,1)' });
      return tel.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-102%)' }], { duration: lento ? 1 : 320, easing: 'cubic-bezier(.42,0,.22,1)', fill: 'forwards' }).finished;
    })
    .then(() => { tel.style.display = 'none'; cambiando = false; });
}
$('modoBtn').addEventListener('click', cambiarModo);
$('batidorBtn').addEventListener('click', cambiarModo);
$('tareasBtn').addEventListener('click', () => { SON.toc(); abrirMisiones(); });
$('construirBtn').addEventListener('click', () => { SON.toc(); OBRA.entrar(herrDeTarea(tareaActual())); });
$('deshacer').addEventListener('click', e => { if (e.target.closest('button')) deshacerVenta(); });
$('panel').addEventListener('click', e => { const b = e.target.closest('.hacer'); if (!b || b.dataset.estrella) return; if (b.dataset.cerrar) $('panel').classList.remove('ver'); else if (b.dataset.terreno) OBRA.comprarTerreno(b.dataset.terreno); else hacerTarea(); });
$('panel').addEventListener('click', e => {
  if ((e.target === $('panel') && Date.now() > noCerrarHasta) || e.target.closest('.cerrar')) $('panel').classList.remove('ver');
  const b = e.target.closest('.cuantos'); if (b) resaltar(b.dataset.id);
});
// v3.24: en iPhone a veces el click de la ✕ no llega (pasó en el pase): también cierra al soltar el dedo sobre ella, si el dedo
// bajó ahí mismo. El click que llega después se descarta, para que no toque lo que estaba debajo de la ventana.
// La ✕ de la sesión vuelve a Ajustes y la de la guía de cartas abre el álbum.
let dedoEnX = false;
$('panel').addEventListener('pointerdown', e => { dedoEnX = !!e.target.closest('.cerrar') && !e.target.closest('.sesionV,.ctGuia'); });
$('panel').addEventListener('pointerup', e => {
  if (!dedoEnX || !e.target.closest('.cerrar')) return;
  dedoEnX = false; $('panel').classList.remove('ver');
  const traga = ev => { ev.stopPropagation(); ev.preventDefault(); };
  addEventListener('click', traga, { capture: true, once: true }); setTimeout(() => removeEventListener('click', traga, true), 450);
});

$('clientes').addEventListener('click', e => {
  if (e.target.closest('.fichaB')) { SON.toc(); return abrirEvento(); }
  const sobre = e.target.closest('.postalB');
  if (sobre) {
    const id = sobre.dataset.visita, v = VISITAS_CARTAS[id];
    SON.toc(); return aviso(`${v.nombre} · ${v.reto}<br>${detalleVisita(id)}`, `<span class="muestraCarta">${sobreP()}<small>×${v.cartas}</small></span>` + Array.from({ length: v.min }, () => `<span class="muestraCarta">${pic('carta_estrella', '⭐')}</span>`).join(''));
  }
  const b = e.target.closest('.servir'); if (b) return servir(+b.dataset.k);
  const o = e.target.closest('.obj'); if (o) abrirCadena(o.dataset.c, +o.dataset.l, !o.classList.contains('ok'));
});
// Un único desplazamiento nativo con el dedo. Con el ratón, arrastre con inercia y rueda.
const cinta = $('filaClientes');
let esperaFila, inerciaFila, arrastreFila, finArrastre = 0;
cinta.addEventListener('scroll', () => {
  clearTimeout(esperaFila); esperaFila = setTimeout(marcarPedidos, 100);
}, { passive: true });
cinta.addEventListener('wheel', e => {
  if (enCafe() || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  e.preventDefault(); cancelAnimationFrame(inerciaFila);
  cinta.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 20 : 1) / ESC;
}, { passive: false });
cinta.addEventListener('pointerdown', e => {
  if (enCafe()) return;
  cancelAnimationFrame(inerciaFila);
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  arrastreFila = { id: e.pointerId, inicio: e.clientX, x: e.clientX, s: cinta.scrollLeft, t: e.timeStamp, v: 0 };
});
cinta.addEventListener('pointerleave', e => { if (!arrastreFila?.movio) arrastreFila = null; });
cinta.addEventListener('pointermove', e => {
  const a = arrastreFila;
  if (!a || a.id !== e.pointerId) return;
  const dx = (a.inicio - e.clientX) / ESC;
  if (!a.movio && Math.abs(dx) < 5) return;
  if (!a.movio) { a.movio = true; cinta.setPointerCapture(e.pointerId); }
  cinta.scrollLeft = a.s + dx;
  const dt = Math.max(8, e.timeStamp - a.t);
  a.v = .55 * a.v + .45 * (a.x - e.clientX) / (dt * ESC);
  a.x = e.clientX; a.t = e.timeStamp;
});
function soltarFila(e) {
  const a = arrastreFila;
  if (!a || a.id !== e.pointerId) return;
  arrastreFila = null;
  if (!a.movio) return;
  finArrastre = Date.now();
  if (e.type !== 'pointerup' || pocoMovimiento.matches || e.timeStamp - a.t > 90) return;
  let v = Math.max(-2, Math.min(2, a.v)), t = performance.now(), x = cinta.scrollLeft;
  function deslizar(ahora) {
    if (enCafe() || Math.abs(cinta.scrollLeft - x) > 1) return;
    const dt = Math.min(32, Math.max(0, ahora - t)); t = ahora;
    x += v * dt; v *= Math.exp(-dt / 155);
    cinta.scrollLeft = x;
    if (Math.abs(v) > .035 && x > 0 && x < cinta.scrollWidth - cinta.clientWidth) inerciaFila = requestAnimationFrame(deslizar);
  }
  inerciaFila = requestAnimationFrame(deslizar);
}
cinta.addEventListener('pointerup', soltarFila);
cinta.addEventListener('pointercancel', soltarFila);
cinta.addEventListener('lostpointercapture', soltarFila);
cinta.addEventListener('click', e => {
  if (!enCafe() && e.detail && Date.now() - finArrastre < 170) { e.stopPropagation(); e.preventDefault(); }
}, true);
$('info').addEventListener('click', e => {
  const casi = e.target.closest('[data-casi]'); if (casi) return tocaYaCasi(casi.dataset.casi);
  if (e.target.closest('#vender')) return vender();
  if (e.target.closest('#reventar')) return reventarPompa(S.sel);
  const v = e.target.closest('.ver'); if (v) abrirFicha(S.b[+v.dataset.i]);
});
