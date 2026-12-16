// Juega los números del juego: cuánta energía, monedas y diamantes salen al día y cuánto duran el pase, la semana y cada nivel (v3.66).
// Uso: node herramientas/simular.js        (la tabla)  ·  sale con error si algo se pasa de los límites de META (lo revisa p_economia)
// Es una cuenta de promedios de alguien que entra 4 veces al día y hace todo; no es una jugadora de verdad.
const fs = require('fs'), vm = require('vm'), path = require('path'), raiz = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const c = { console, screen: { width: 390, height: 844 }, document: { documentElement: { classList: { toggle() {} } } }, navigator: {}, localStorage: { getItem() {} }, location: { search: '' } };
c.window = c; vm.createContext(c);
const P = lee('js/partida.js'), a = P.indexOf('const azar = '), z = P.indexOf('\n}', P.indexOf("extra: 'antojo'")) + 2, C = lee('js/cava.js'), cava = C.slice(C.indexOf('const tamTesoro'), C.indexOf('const naniCava'));
vm.runInContext(lee('config.js') + `
  var S, OBRA = { propina: () => 35 }, quienLlega = () => 0, efectoEvento = () => 1; ${P.slice(a, z)}
  ${cava}
  // Lo que vale un premio en promedio: energía, diamantes y monedas (abre los cofres)
  function vale(p, v = 1, r = { e: 0, d: 0, m: 0 }) {
    r.e += (p.energia || 0) * v; r.d += (p.diamantes || 0) * v; r.m += (p.monedas || 0) * v;
    const x = ESPECIALES[p.id]; if (!x) return r;
    if (x.energia || x.diamantes || x.monedas) vale(x, v, r); if (x.trae) vale(x.trae, v, r);
    if (x.suelta) { const t = x.suelta.tabla.reduce((s, q) => s + q.p, 0); for (const q of x.suelta.tabla) vale(q, v * x.suelta.usos * q.p / t, r); }
    return r;
  }
  var suma = (l, dias) => { const r = { e: 0, d: 0, m: 0 }; for (const p of l) if (p) vale(p, 1 / dias, r); return r; };
  // v3.88: cuántos sobres hacen falta para completar una colección (la mitad de las veces), con la misma suerte del juego
  var colecta = () => { if (colecta.n) return colecta.n; const est = ALBUM.temporadas[0].temas.flatMap(x => [...x.est].map(Number)), tot = ALBUM.suerte.reduce((a, b) => a + b, 0), l = [];
    for (let v = 0; v < 400; v++) { const t = new Set(); let s = 0; while (t.size < est.length) { s++; for (let i = 0; i < ALBUM.porSobre; i++) { let r = Math.random() * tot, e = 0; while ((r -= ALBUM.suerte[e]) >= 0) e++;
      const uno = q => q[azar(0, q.length - 1)], ids = est.map((_, k) => k), f = ids.filter(k => !t.has(k)); let c = uno(ids.filter(k => est[k] === e + 1)); if (t.has(c) && Math.random() < ALBUM.ayuda && f.length) { const m = Math.min(...f.map(k => est[k])); c = uno(f.filter(k => est[k] === m)); } t.add(c); } } l.push(s); }
    return colecta.n = l.sort((a, b) => a - b)[200]; };
  function simular(nivel) {
    const gens = Object.entries(GEN_DESDE).filter(([, n]) => n <= nivel).map(([g]) => ({ t: 'gen', id: g + '_' + Math.min(nivel > 12 ? 7 : 5, GEN_UNE[g].niveles.length) }));
    S = { nivel, pedidos: [], regalos: [], inv: [], invEsp: 5, b: gens }; const fila = FILA_POR_NIVEL.filter(x => nivel >= x.desde).pop().n;
    for (let k = 0; k < fila; k++) S.pedidos.push(null); for (let k = 0; k < fila; k++) S.pedidos[k] = nuevoPedido();
    const N = 3000, o = { e: 0, d: 0, m: 0, xp: 0, g: 0, res: 0, it: 0, alto: 0 };
    for (let t = 0; t < N; t++) { const k = azar(0, fila - 1), p = S.pedidos[k]; o.e += costoPedido(p.items); o.d += p.diamantes; o.m += p.monedas; o.xp += p.xp; o.g += p.gotas; o.res += p.resenas || 0; o.it += p.items.length; o.alto = Math.max(o.alto, ...p.items.map(i => i.l)); S.pedidos[k] = null; S.pedidos[k] = nuevoPedido(); }
    for (const k of ['e', 'd', 'm', 'xp', 'g', 'res', 'it']) o[k] /= N;
    // Lo que llega al día sin contar los pedidos. Metas: salen 2 fijas y 3 de las otras 4
    const otras = Object.entries(METAS).filter(([k]) => !METAS_FIJAS.includes(k)), metas = METAS_FIJAS.map(k => vale(METAS[k].premio)).concat(otras.map(([, x]) => vale(x.premio, 3 / otras.length)));
    const regaloNani = MASCOTA.regalo.premios.map(x => vale(x.premio, 3 * x.p / 100)), mt = MASCOTA.racha.metas;
    const diasTemporada = HORAS_TEMPORADA / 24, ruta = RUTA_TEMPORADA.map(x => x.premio);
    const cofres = Math.floor(SEMANA_RETOS.flat().length * diasTemporada / 7 / COFRE_TEMPORADA.flores);
    const fuentes = { metas: metas.concat(vale(COFRE_METAS)), racha: [suma(RACHA, 7), suma(DIAS_TOTAL.map(x => x.premio), 30)], semana: [suma(ruta, diasTemporada)], cofreTemporada: [vale(COFRE_TEMPORADA.premio, cofres / diasTemporada)], nani: regaloNani.concat(vale(MASCOTA.racha.diaria), suma(Object.values(mt), 30)),
      cofreGratis: [vale({ id: 'cofre_sencillo' })], felices: [vale({ energia: FELIZ_ENERGIA * o.it * FELIZ_MINUTOS / 5 })],
      // v3.68: el baño (3 limpiezas al día, desde que la tarea lo pide, por el nivel 15) y los imprevistos (entra 4 veces al día: atiende 4)
      vivo: [...Object.values(SUCESOS.tipos).map(x => vale(x.premio, nivel >= SUCESOS.desde ? 1 : 0)), vale(BANO.premio, nivel >= 15 ? 3 : 0)],
      // v3.69: cada semana un evento de cada hueco (uno de cada molde), hechos completos. v3.88: los premios son el promedio de los que se turnan (las fechas especiales pagan igual y reemplazan a uno)
      eventos: nivel < EVENTO.desde ? [] : Object.keys(EVENTO.huecos).flatMap(h => { const l = EVENTO.lista.filter(e => e.hueco === h); return l.map(e => suma(EVENTO[e.molde].premios, 7 * l.length)); }) };
    // v3.88: las cartas. Los premios de una colección entera repartidos en sus días, y cuántos sobres llegan (retos, eventos, nivel y gran encargo)
    const T0 = ALBUM.temporadas[0]; fuentes.cartas = nivel < ALBUM.desde ? [] : [suma([T0.premio, ...T0.temas.map(x => x.premio)], T0.dias)];
    const gratis = { e: 0, d: 0, m: 0 }, detalle = {}; const junta = (n, l) => { const r = { e: 0, d: 0, m: 0 }; for (const x of l) for (const k in r) r[k] += x[k]; for (const k in r) gratis[k] += r[k]; detalle[n] = r; };
    for (const n in fuentes) junta(n, fuentes[n]);
    // v3.78: el gran encargo de cada nivel (uno por nivel, lo hace siempre) y un antojo al día (la comida se hace igual: cuesta energía y paga lo suyo)
    const enc = nivel >= ENCARGO.desde ? nuevoEncargo() : null, ant = nivel >= ANTOJO.desde ? nuevoAntojo('tefrio', 7) : null, cEnc = enc ? costoPedido(enc.items) : 0, cAnt = ant ? costoPedido(ant.items) : 0;
    // Pase y Tesoros dependen de cuántos pedidos salen, y los pedidos de la energía que dan: se repite hasta que cuadra
    let recarga = 4 * ENERGIA_MAX, ped = recarga / o.e, dNiv = 1, dPase, premiosPase, dTes, xpDia; const base = { ...gratis }, gotasTodo = MINI_FASES.reduce((s, f) => s + Math.pow(2, f.llave - 1), 0) / (1 + MINI_NIVEL2) - MINI_GOTAS_INICIO - MINI_FASES.reduce((s, f) => s + (f.premio.gotas || 0), 0);
    for (let v = 0; v < 25; v++) {
      Object.assign(gratis, base);
      xpDia = ped * o.xp + (enc ? enc.xp / dNiv : 0) + (ant ? ant.xp : 0); dNiv = CARITAS_POR_NIVEL(nivel) / xpDia; const extra = k => (enc ? enc[k] / dNiv : 0) + (ant ? ant[k] : 0);
      if (enc) junta('encargo', [{ e: 0, d: enc.diamantes / dNiv, m: enc.monedas / dNiv }]); if (ant) junta('antojo', [{ e: 0, d: ant.diamantes, m: ant.monedas }]);
      // Ruta de sellos: las gotas se usan hasta terminar el tablero. Estimamos un guante por pedido y la serie de la marea.
      const gotasDia = Math.min(ped * o.g + extra('gotas'), gotasTodo / MINI_DIAS) + MINI_GOTAS_INICIO / MINI_DIAS;
      const sellosDia = gotasDia + (nivel >= FESTIVAL.horno ? ped : 0) + MINI_FASES.at(-1).llave / MINI_DIAS;
      dPase = META_SELLOS.at(-1) / sellosDia;
      premiosPase = PASE.filter((_,i) => META_SELLOS[i] <= sellosDia * PASE_DIAS);
      junta('pase', [suma(premiosPase, PASE_DIAS)]);
      dTes = gotasTodo / (ped * o.g + extra('gotas')); const hechas = dTes <= MINI_DIAS ? 4 : 3;
      junta('tesoros', [suma([...MINI_FASES.slice(0, hechas).flatMap(f => [f.premio, ...f.extra.map(id => ({ id }))]), hechas === 4 && MINI_PERLA, ...[...Array(8)].map((_, k) => MINI_LIBRO('flotador', k + 1))], MINI_DIAS)]);
      junta('propinas', [vale({ id: PROPINA_ENERGIA }, ped * PROPINA_PROB / 3), vale({ diamantes: 1, monedas: o.m }, ped * PROPINA_PROB / 3)]);
      ped = (recarga + gratis.e - cEnc / dNiv - cAnt) / o.e;
    }
    const xEnc = k => (enc ? enc[k] / dNiv : 0) + (ant ? ant[k] : 0), todaE = recarga + gratis.e, dSem = Math.max(...SEMANA_RETOS.flat().map(([t, m]) => m * SEMANA_CRECE(t, nivel) / ({ servir: ped + (ant ? 1 : 0), monedas: ped * o.m + xEnc('monedas'), caritas: xpDia, resenas: ped * o.res || 1e9, generar: todaE, unir: todaE * .8 }[t] || 1e9)));
    // Lo que los eventos suben la caja y los pedidos, en promedio de los días que duran
    const sube = k => { const H = EVENTO.huecos; return nivel < EVENTO.desde ? 1 : 1 + Object.keys(H).reduce((s, h) => { const l = EVENTO.lista.filter(e => e.hueco === h); return s + l.reduce((t, e) => t + ((e.efecto[k] || 1) - 1), 0) / l.length * (H[h][1] - H[h][0]) / 7; }, 0); };
    // Cada visita especial disponible entrega su postal una vez por álbum. Se cuentan las
    // cartas individuales como fracciones de sobre, sin darle valor extra a la rareza garantizada.
    const abiertas = cadenasAbiertas(), visitas = Object.values(VISITAS_CARTAS).filter(v => v.items.every(it => abiertas.includes(it.c) && maxNivel(it.c) >= it.l));
    const postales = visitas.reduce((s,v) => s + v.cartas,0) / ALBUM.porSobre / T0.dias;
    const sob = l => l.reduce((s, p) => s + ((p || {}).sobre || (p?.carta ? 1 / ALBUM.porSobre : 0)), 0), sobres = postales + sob(premiosPase) / PASE_DIAS + sob(RUTA_TEMPORADA.map(x => x.premio)) * 24 / HORAS_TEMPORADA + ((nivel < EVENTO.desde ? 0 : Object.keys(EVENTO.huecos).reduce((s, h) => { const l = EVENTO.lista.filter(e => e.hueco === h); return s + l.reduce((t, e) => t + sob(EVENTO[e.molde].premios), 0) / l.length; }, 0))) / 7 + (ALBUM.porNivel + (enc ? enc.sobre || 0 : 0)) / dNiv;
    return { nivel, sobres, diasCartas: colecta() / sobres, gastoPedido: o.e, pedidos: ped, energiaBase: gratis.e - detalle.cofreTemporada.e, energiaCofre: detalle.cofreTemporada.e, energiaGratis: gratis.e, monedas: ped * o.m * sube('propina') + gratis.m + (CAJA_CAFE.base * 3 + CAJA_CAFE.porAsiento * 3 * 12) * sube('caja'), diamantes: ped * o.d + gratis.d, dPedidos: ped * o.d, diasPase: dPase, diasSemana: dSem, diasTesoros: dTes, diasNivel: dNiv, encargo: cEnc, masAlta: Math.max(o.alto, ...(enc ? enc.items.map(i => i.l) : [])), detalle };
  }
  // v3.70: la historia paga una sola vez en toda la partida (no entra en lo de cada día)
  const cuentos = HISTORIA.capitulos.flatMap(x => x.misiones.map(m => m.premio));
  // v3.88: cuántas palas pide cada playa de «Huellas en la arena» (cavando como se juega: donde huele, y después pegado a lo que ya asomó) y cuántas piezas lleva cada objeto de la casa
  const pegadas = (i, c, f) => [i % c ? i - 1 : -1, i % c < c - 1 ? i + 1 : -1, i - c, i + c].filter(j => j >= 0 && j < c * f);
  const palas = EVENTO.cava.playas.map((q, n) => { let s = 0; for (let v = 0; v < 400; v++) { const P = nuevaPlaya(n), de = i => P.t.find(t => casillasT(t, q.c).includes(i));
    while (!P.t.every(t => halladoT(P, t, q.c))) { const hu = huellaCava(P, q.c), cerca = P.h.filter(i => de(i) && !halladoT(P, de(i), q.c)).flatMap(i => pegadas(i, q.c, q.f)).filter(i => !P.h.includes(i)), i = hu >= 0 ? hu : cerca[azar(0, cerca.length - 1)]; P.h.push(i); s++; } } return +(s / 400).toFixed(1); });
  const piezas = EVENTO.arma.cosas.map(x => x.lleva.reduce((s, l) => s + 2 ** (l - 1), 0));
  globalThis.X = { gratisP: EVENTO.cava.palas, palas, piezas, simular, MUEBLES, historia: { ...suma(cuentos, 1), sobres: cuentos.reduce((s, p) => s + (p.sobre || 0), 0) } };`, c);
// Entre qué valores tiene que quedar cada cosa, desde el nivel 10 (antes todo va más rápido a propósito: es para engancharse)
// v3.72 (el dueño: «hay que ajustar las energías, diamantes y monedas más todavía»): antes 70 a 130 de energía, 12 a 30 diamantes y 1200 a 4200 monedas
// v3.78: menos pedidos al día porque cuestan más y el gran encargo se lleva su parte; Tesoros se tiene que poder terminar en sus 3 días y ningún nivel dura más de 5 y medio
// v3.81 (el dueño: «ajusta demasiado más la dificultad, dinero, monedas, diamantes, energías»): todo a la mitad; antes 50 a 95 de energía, 10 a 22 diamantes y 1200 a 2700 monedas
// El ritmo de cinco misiones al día deja siete cofres completos en las 417 horas.
// Diferencia diaria de los 50 premios gratuitos de Navidad respecto a la tabla anterior
// (35,015 - 4,356 de energía y 2,548 - 0,668 diamantes). El cofre repetible va aparte.
const extraNavidad = { e: 30.66, d: 1.88 };
const META = { energiaBase: [30, 55 + extraNavidad.e], energiaCofre: [0, 90/7], energiaGratis: [30, 55 + extraNavidad.e + 90/7], pedidos: [7, 28], diamantes: [7, 13 + extraNavidad.d], monedas: [900, 1500], diasPase: [6, 14], diasSemana: [3, 7], diasTesoros: [1.2, 2.9], diasNivel: [.4, 5.5], diasCartas: [9, 20] };
const filas = [3, 6, 10, 14, 17, 20, 25, 32, 40, 50].map(c.X.simular), mal = [];
const cols = ['nivel', 'gastoPedido', 'pedidos', 'energiaBase', 'energiaCofre', 'energiaGratis', 'monedas', 'diamantes', 'diasPase', 'diasSemana', 'diasTesoros', 'diasNivel', 'encargo', 'masAlta', 'sobres', 'diasCartas'];
console.log(cols.map(x => x.padStart(12)).join('')); for (const r of filas) { console.log(cols.map(k => (Number.isInteger(r[k]) ? r[k] : r[k].toFixed(1)).toString().padStart(12)).join(''));
  if (r.detalle.semana.e > 35.015 || r.detalle.semana.d > 2.548) mal.push('Los premios de temporada exceden el presupuesto aprobado');
  if (r.nivel >= 10) for (const k in META) if (r[k] < META[k][0] || r[k] > META[k][1]) mal.push(`nivel ${r.nivel}: ${k} = ${r[k].toFixed(1)} (entre ${META[k].join(' y ')})`); }
if (process.argv.includes('--detalle')) for (const r of filas.filter(x => [10, 17, 32].includes(x.nivel))) { console.log('\nnivel', r.nivel, '· diamantes de pedidos', r.dPedidos.toFixed(1)); for (const [k, v] of Object.entries(r.detalle)) console.log('  ', k.padEnd(12), '⚡', v.e.toFixed(1).padStart(6), ' 💎', v.d.toFixed(1).padStart(5), ' monedas', v.m.toFixed(0).padStart(5)); }
const M = Object.values(c.X.MUEBLES); console.log('\nUno de cada mueble:', M.reduce((s, m) => s + m.precio, 0), 'monedas (hasta v3.65 eran', M.reduce((s, m) => s + m.antes, 0) + ')');
console.log('Nivel 17 a 50:', Math.round([...Array(33)].map((_, k) => c.X.simular(17 + k).diasNivel).reduce((s, x) => s + x, 0)), 'días');
const H = c.X.historia; console.log(`La historia entera (una sola vez): ${H.d} diamantes, ${H.m} monedas, ${H.e} de energía y ${H.sobres} sobres`);
console.log(`Huellas en la arena: ${c.X.palas.join(' + ')} palas (${c.X.palas.reduce((a, b) => a + b, 0).toFixed(0)} en total, empieza con ${c.X.gratisP}) · Los recuerdos de la casa: ${c.X.piezas.join(', ')} piezas`);
if (H.d > 40 || H.m > 2500 || H.e > 0) mal.push('la historia paga de más');
if (mal.length) { console.error('\nFUERA DE RANGO\n' + mal.join('\n')); process.exit(1); }
