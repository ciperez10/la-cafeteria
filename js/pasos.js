// La Cafetería · los clientes que caminan (v3.92): entran por la acera, cruzan la puerta, se sientan, van al baño y se van. También quien va a ver el mueble nuevo y lo que hace falta («¿Y el baño?»).
// Quién tiene que estar y dónde lo dice quienEsta() (js/cafeteria.js); aquí solo se lleva a cada persona hasta allá. Nada de esto da premios ni se guarda. Números en AFUERA.gente y QUEJAS (config.js).
// ---------- Cada quien, dónde se ve ----------
// andando: id → { clave: adónde va ('s12' la silla 12, 'p12,19' de pie, 'bano', 'mira'), visto: dónde se ve ya quieto ('' = caminando), i (su dibujo sentado), pie (su dibujo de pie), u, v,
//   ruta, largo, t0 (0 = espera su hoja de caminar), cuando (no antes de esa hora), sale, desde (cuándo llegó), dice, diceT, prisa (m/s);
//   en 3D (js/gente3d.js): mira (hacia dónde da su silla), sento y sube: cuándo empezó a sentarse y a levantarse (0 = no) }
const andando = new Map(), CRUZA = 350;   // CRUZA: lo que tarda en cambiar de caminando a sentado, ms
const marcha = { t: 0, obra: null, vuelve: false, campana: 0 };
const alVolverCafe = () => { marcha.vuelve = true; };   // se abrió el telón de la cafetería (cambiarModo)
const largoDe = ruta => ruta.reduce((s, q, i) => i ? s + Math.hypot(q[0] - ruta[i - 1][0], q[1] - ruta[i - 1][1]) : 0, 0);
function enRuta(ruta, r) {   // a r metros del principio: { u, v, du, dv }
  for (let i = 1; i < ruta.length; i++) {
    const [a, b] = ruta[i - 1], [e, f] = ruta[i], l = Math.hypot(e - a, f - b);
    if (r <= l && l) return { u: a + (e - a) * r / l, v: b + (f - b) * r / l, du: e - a, dv: f - b };
    r -= l;
  }
  return null;
}
// De dónde viene: de donde ya se le ve (paseando, o en su puesto de coco o de guitarra) o de un lado de la acera
function deDonde(id) {
  if (pasajeroBahia?.id === id && !pasajeroBahia.llego) {
    pasajeroBahia.llego = true;
    return [[pasajeroBahia.u, 25.16], [pasajeroBahia.u, ACERA]];
  }
  const k = paseo.findIndex(p => p.id === id), p = paseo[k]; if (p) paseo.splice(k, 1);
  if (p && p.x) return p.x.v > 25 ? [[p.x.u, p.x.v], [p.x.u, ACERA]] : [[p.x.u, p.x.v]];
  if (horaYa && !horaYa.solo && quienHora() === id) return [[horaYa.u + horaYa.lado[0], horaYa.v + horaYa.lado[1]]];
  return [orilla2()];
}
const orilla2 = () => { const cs = OBRA.camino(), pu = cs.length ? cs[0][0] + .5 : 12.5; return [Math.max(-1.5, Math.min(33.5, pu + (Math.random() < .5 ? 1 : -1) * AFUERA.gente.llega)), ACERA]; };
function echarAndar(g, desde, hasta, ahora, espera = 0, mira = null) {   // false = no hay por dónde (pared, muebles): aparece o se desvanece como antes
  const r = OBRA.ruta(desde[desde.length - 1], hasta); if (!r) return false;
  const silla = g.mira && g.visto[0] === 's' ? g.mira : null; if (silla) r[0] = pies3D(r[0], silla); if (mira) r[r.length - 1] = pies3D(r[r.length - 1], mira);   // en 3D: sale de donde pisa al levantarse y llega a donde se va a sentar
  const sube = silla ? ahora + espera : 0; if (sube) espera += de3D(g.id).sienta.de.para[2];
  const ruta = [...desde.slice(0, -1), ...r], largo = largoDe(ruta); if (largo < .05) return false;
  Object.assign(g, { ruta, largo, t0: 0, cuando: ahora + espera, pidio: ahora + espera, quieto: !!g.visto, sento: 0, sube }); return true;
}
const aqui = (g, ahora) => { if (!g.ruta || !g.t0) return [g.u, g.v]; const x = enRuta(g.ruta, Math.max(0, ahora - g.t0 - (g.quieto ? CRUZA : 0) - (g.sale ? g.adios : 0)) / 1000 * g.prisa); return x ? [x.u, x.v] : [g.u, g.v]; };
const gente = (id, g) => Object.assign(g, { id, prisa: en3D(id) ? AFUERA.gente.entra3D : AFUERA.gente.entra });
const llegar = (g, d, ahora) => Object.assign(g, { mira: null }, d, { visto: d.clave, plato: null, ruta: null, sale: false, desde: ahora, anduvo: false, sento: 0, sube: 0 });
// Devuelve lo mismo que quienEsta(), pero solo con quien ya llegó a su sitio, más mueve (hay alguien caminando), firma (para la luz de la noche) e ids (todos los que están o van)
function caminan(m, esta, ahora, ag, lista, hayGente) {
  const quiere = new Map(), suelto = !!(ag && !m.construye);
  for (const [n, i] of esta.sillas) if (i) { const x = OBRA.asiento(n), id = OBRA.sentado(i); quiere.set(id, { clave: 's' + n, i, u: x.u, v: x.v, mira: en3D(id) ? x.mira : null }); }
  for (const [s, u, v] of esta.pie) quiere.set(s.id, { clave: 'p' + u + ',' + v, pie: [s, u, v], u: u + .5, v: v + .5 });
  const b = esta.ocupado && OBRA.bano(); if (b) quiere.set(esta.ocupado, { clave: 'bano', u: b.libre[0] + .5, v: b.libre[1] + .5 });
  if (estreno && (ahora > estreno.vence || (estreno.hasta && ahora > estreno.hasta))) estreno = null;
  if (estreno && suelto) quiere.set(estreno.id, { clave: 'mira', u: estreno.u, v: estreno.v });
  const salto = ahora - marcha.t, vuelve = marcha.vuelve, otra = marcha.obra !== S.obra, golpe = m.quieto || !suelto || !!$('carga') || otra || (!vuelve && (salto > 4000 || salto < 0));
  // Al volver del tablero entran los que llegaron mientras tanto y salen los que ya comieron, de dos en dos; la primera vez llega solo el último de la fila
  let entran = vuelve ? andando.size && !otra ? 2 : 1 : 99, salen = vuelve ? 2 : 99, turno = 0; marcha.vuelve = false; marcha.t = ahora; marcha.obra = S.obra;
  if (vuelve && !m.quieto && suelto && otra) { andando.clear(); const l = [...quiere.keys()], u = l.pop(); if (u) for (const id of l) andando.set(id, llegar(gente(id, {}), quiere.get(id), 0)); }
  const quietos = golpe && !vuelve;
  for (const [id, d] of quiere) {
    let g = andando.get(id);
    if (g && g.clave === d.clave && !g.sale) { if (quietos && (g.ruta || g.visto !== d.clave)) llegar(g, d, 0); else Object.assign(g, { u: d.u, v: d.v, i: d.i, pie: d.pie, mira: d.mira }); continue; }
    if (!g) andando.set(id, g = gente(id, { visto: '', u: d.u, v: d.v, nuevo: true }));
    const nuevo = g.nuevo, camina = !quietos && !m.quieto && (!vuelve || (nuevo && entran-- > 0)); g.nuevo = false;
    const desde = !camina ? null : nuevo ? deDonde(id) : [aqui(g, ahora)], era = g.visto; Object.assign(g, { clave: d.clave, sale: false });
    if (!camina || !echarAndar(g, desde, [d.u, d.v], ahora, vuelve ? 700 + 1500 * turno++ : 0, d.mira)) llegar(g, d, quietos ? 0 : ahora);
    else { g.a = d; if (!era) g.quieto = false; }
  }
  if (quietos) for (const [id, g] of andando) if (g.sale) andando.delete(id);   // construyendo nadie sigue de camino a la calle
  const juntos = new Map();
  if (!quietos && !m.quieto) for (const [id, g] of andando) {
    if (quiere.has(id) || g.sale || g.ruta || !g.visto.startsWith('s') || quienHora() === id) continue;
    const mesa = OBRA.mesaDe(+g.visto.slice(1)); if (!mesa) continue;
    if (!juntos.has(mesa)) juntos.set(mesa, { fin: orilla2(), grupo: [] });
    juntos.get(mesa).grupo.push(g);
  }
  for (const [id, g] of andando) if (!quiere.has(id) && !g.sale) {
    const puesto = horaYa && quienHora() === id ? [horaYa.u + horaYa.lado[0], horaYa.v + horaYa.lado[1]] : null;
    const grupo = juntos.get(OBRA.mesaDe(+g.visto.slice(1))), orden = grupo?.grupo.indexOf(g) ?? -1;
    const par = orden >= 0 && grupo.grupo.length > 1;
    const demora = par ? 450 + orden * 510 : vuelve ? 900 + 1300 * turno++ : 0;
    const va = !quietos && !m.quieto && (par || salen-- > 0) && echarAndar(g, [aqui(g, ahora)], puesto || (par ? grupo.fin : orilla2()), ahora, demora);
    if (!va) { andando.delete(id); continue; }
    g.sale = true; g.clave = 'sale'; g.adios = par ? 1800 : 0;
    if (par) { g.diceT = 0; m.foto(de3D(id).gestos.f); m.foto(hojaPaso(id)); }
    if (!g.visto) g.quieto = false;
    else if (par ? orden === 0 : Math.random() < .7) {
      g.dice = par ? '¡Nos vemos!' : AFUERA.gente.despide[azar(0, AFUERA.gente.despide.length - 1)];
      g.diceDe = par ? g.cuando : ahora;
      g.diceT = g.cuando + (par ? 1850 : 2600);
    }
  }
  // Compensan la distancia desde cada silla. En la puerta dejan un paso entre personas.
  for (const { grupo } of juntos.values()) if (grupo.length > 1) {
    const llegarA = Math.max(...grupo.map(g => g.sale ? g.cuando + g.largo * 1000 / g.prisa : 0));
    grupo.forEach((g, i) => { if (g.sale) g.adios += Math.min(3500, llegarA - g.cuando - g.largo * 1000 / g.prisa + i * 580); });
  }
  // Los que caminan
  let mueve = false; const firma = [], sillas = new Map([...esta.sillas.keys()].map(n => [n, 0])), pie = [], ids = new Set(andando.keys());
  for (const [id, g] of andando) {
    if (g.ruta) {
      mueve = true; if (g.mira && !g.t0 || !g.sale && g.a?.mira) m.foto(de3D(id).sienta.f);   // que esté lista para sentarse o levantarse
      if (!g.t0 && ahora >= g.cuando) { if (m.foto(hojaPaso(id))) { g.t0 = ahora; g.visto = ''; } else if (ahora - g.pidio > 5000) { if (g.sale) { andando.delete(id); continue; } llegar(g, g.a, ahora); } }
      if (g.t0) {
        const tiempo = ahora - g.t0 - (g.quieto ? CRUZA : 0), adios = g.sale ? g.adios : 0;
        const s = Math.max(0, tiempo - adios) / 1000 * g.prisa;
        const x = adios && tiempo < adios ? { ...enRuta(g.ruta, 0), quieta: true, gesto: 'saluda', desde: g.t0, hacia: g.u < 14 ? 1 : -1 } : enRuta(g.ruta, s);
        if (!x) { if (g.sale) { andando.delete(id); ids.delete(id); continue; } const u = g.ult; llegar(g, g.a, ahora); g.ult = u; g.anduvo = true; if (g.mira) g.sento = ahora; }
        else { g.ult = x; ponPaso(m, lista, hayGente, firma, id, g, x, s, ag * Math.min(1, (ahora - g.t0) / CRUZA * (g.sube ? 2 : 1), g.sale ? (g.largo - s) / .6 : 1), ahora); }
      }
    }
    if (!g.visto) continue;
    const x3 = moviendo3D(id, g, ahora); if (x3 && x3[1] < .99) { mueve = true; firma.push(id + x3[0] + Math.floor(x3[1] * 24)); }
    if (g.visto[0] === 's' && sillas.has(+g.visto.slice(1))) sillas.set(+g.visto.slice(1), g.i); else if (g.visto[0] === 'p') pie.push(g.pie);
    if (g.visto === 'mira') {
      if (estreno && !estreno.hasta) { estreno.hasta = ahora + 3800; SON.globito(); }
      mueve = true; ponPaso(m, lista, hayGente, firma, id, g, { u: g.u, v: g.v, du: 0, dv: 1, quieta: true, gesto: 'habla', desde: g.desde }, 0, ag, ahora);
    } else if (g.anduvo && g.ult) {   // recién llegó: el que caminaba se va mientras aparece sentado
      const a = (ahora - g.desde) / CRUZA; if (a >= 1) g.anduvo = false; else { mueve = true; ponPaso(m, lista, hayGente, firma, id, g, { ...g.ult, ...(g.mira ? {} : { u: g.u, v: g.v }) }, g.largo, ag * Math.max(0, 1 - a * (g.sento ? 2 : 1)), ahora); }
    }
  }
  const listo = id => { const g = andando.get(id), d = quiere.get(id); return g && d && g.visto === d.clave && /^[sp]/.test(g.visto); };
  return { ...esta, sillas, pie, globos: esta.globos.filter(x => listo(x.id)), caras: esta.caras.filter(x => listo(x.id) || x.id === encargado()), ocupado: !!(b && andando.get(esta.ocupado).visto === 'bano'), mueve, firma: firma.join(), ids };
}
function ponPaso(m, lista, hayGente, firma, id, g, x, s, al, ahora) {
  const dentro = m.adentro(x.u, x.v), [px, py] = m.P(x.u, x.v), alto = ALTO_PASO; g.x = x;
  if (dentro) { hayGente.push([x.u, x.v, al]); firma.push(id + Math.round(x.u * 6) + ',' + Math.round(x.v * 6) + (al < 1 ? ahora : '')); }
  if (dentro && g.dentro === false && !g.sale && ahora - marcha.campana > 5000) { marcha.campana = ahora; SON.puerta(); if (!enRonda()) gesto3D('saluda', 300); }   // la campanita de la puerta
  g.dentro = dentro;
  lista.push({ k: x.u + x.v + .012, o: 2, dentro, mundo: dentro ? 0 : 1, f: () => { m.c.save(); m.c.globalAlpha *= Math.max(0, al); dibujaPaso(m, id, x, s, alto, x.quieta ? Math.abs(Math.sin(ahora / 190)) * 2.2 : 0); m.c.restore(); },
    g: al > .5 && { tipo: 'vivo', ref: 'anda:' + id, pol: [[px - 15, py - alto], [px + 15, py - alto], [px + 15, py + 4], [px - 15, py + 4]] } });
}
// ---------- Alguien va a ver lo nuevo ----------
let estreno = null;   // { id, n, u, v, dice, hasta, vence }
function verNuevo(id, sitio) {   // se terminó de construir: id = el mueble nuevo; sitio = una casilla libre a su lado
  if (pocoMovimiento.matches || !sitio) return;
  const fila = new Set(S.pedidos.filter(Boolean).map(p => (CLIENTES[p.q] || {}).id)), enc = encargado(), deAqui = [...andando].filter(([q, g]) => g.visto && !fila.has(q)).map(x => x[0]);
  const afuera = ELENCO.map(idPaseo).filter(q => q !== idPaseo(enc) && !fila.has(q) && !andando.has(q)), l = deAqui.length ? deAqui : afuera.length ? afuera : [...fila].filter(q => andando.has(q)); if (!l.length) return;
  const i = novedades.indexOf(id); if (i >= 0) novedades.splice(i, 1);   // ya lo comenta esta persona
  estreno = { id: l[azar(0, l.length - 1)], u: sitio[0] + .5, v: sitio[1] + .5, dice: DICE_NUEVO[azar(0, DICE_NUEVO.length - 1)](formasMueble(id)), hasta: 0, vence: Date.now() + 30e3 };
}
// ---------- Lo que hace falta ----------
// Una persona a la vez, un ratico, y descansa: si no hay baño, si está sucio o si está oscuro donde se sentó. Tocarla lleva a arreglarlo. No quita nada: es una pista
let queja = null, proximaQueja = 0; const quejaban = { bano: false, luz: false };
function olvidaPasos() { pasajeroBahia = null; andando.clear(); estreno = queja = null; quejaban.bano = quejaban.luz = false; }   // cambió de cafetería (js/visita.js): nadie se queda de la de antes
function pensarQueja(esta, ahora) {
  if (VISITA) return;   // de visita nadie se queja
  if (queja && (ahora > queja.hasta || !(andando.get(queja.id) || {}).visto)) queja = null;
  if (!proximaQueja || proximaQueja > ahora + 9e6) proximaQueja = ahora + 7000;
  if (queja || ahora < proximaQueja || $('carga') || S.tuto >= 0 || S.nivel < QUEJAS.desde) return;
  proximaQueja = ahora + QUEJAS.cada * 1000 * (.8 + Math.random() * .5);
  const oscuras = [], gente = [...andando].filter(([, g]) => /^[sp]/.test(g.visto)), prefiere = (l, f) => { const q = l.filter(f); return q.length ? q : l; },
    sinPedido = l => prefiere(prefiere(l, ([, g]) => { const [x, y] = OBRA.aPantalla(g.u, g.v, 1.5); return x > 80 && x < $('app').offsetWidth - 80 && y > 130 && y < $('app').offsetHeight - 130; }), ([id]) => !esta.globos.some(x => x.id === id));   // mejor alguien que se ve entero y sin pedido encima
  for (const x of gente) if (x[1].visto[0] === 's' && OBRA.oscuro(+x[1].visto.slice(1))) oscuras.push(x);
  const hay = !!OBRA.bano(), op = [];
  if (hay && quejaban.bano) { quejaban.bano = false; op.push(['ya', gente, QUEJAS.yaBano]); }
  else if (quejaban.luz && !oscuras.length) { quejaban.luz = false; op.push(['ya', gente, QUEJAS.yaLuz]); }
  else {
    if (!hay && S.nivel >= QUEJAS.bano && OBRA.cuanto('asientos') >= QUEJAS.asientos) op.push(['bano', gente, QUEJAS.sinBano]);
    if (hay && estadoBano() === 'sucio') op.push(['sucio', gente, QUEJAS.sucio]);
    if (oscuras.length) op.push(['luz', oscuras, QUEJAS.sinLuz]);
  }
  const [que, l, frases] = op[azar(0, op.length - 1)] || []; if (!que || !l.length) return;
  const q = sinPedido(l), [id] = q[azar(0, q.length - 1)]; queja = { que, id, texto: frases[azar(0, frases.length - 1)], hasta: ahora + QUEJAS.dura * 1000 }; if (que in quejaban) quejaban[que] = true;
}
let proximaCharla = 0, ultimaCharla = -1;
function sobremesa(pareja, ahora) {
  const nombres = pareja.map(g => g.id);
  for (const [id, con, frase, respuesta, plato] of [
    ['mayer', CHICAS_MESA, '¿Merendamos juntas?', '¡Me encanta ese pastel!', 'tarta'],
    ['heriberto', ['mary', 'christian', 'cano'], '¿Compartimos un coco?', '¡Bien frío!', 'coco'],
    ['erito', ['christian'], '¡Llegué, primo!', '¡Te guardé sitio!'],
    ['mayi', ['christian'], '¡Por fin juntos, sobrino!', '¡Te extrañé, tía!'],
    ['laura', nombres, '¡Qué buen libro!', '¿Me lo prestas?']
  ]) {
    const i = nombres.indexOf(id);
    if (i < 0 || !con.includes(nombres[1-i])) continue;
    if (plato) pareja.forEach((g,j) => {
      g.plato = { mesa: OBRA.mesaDe(+g.visto.slice(1)), desde: ahora, pausa: 1450 + j * 520,
        invita: i === j ? plato : null };
    });
    if (i) pareja.reverse();
    return [frase, respuesta];
  }
}
function conversarMesa(ahora) {
  if (!proximaCharla) proximaCharla = ahora + 3400;
  if (ahora < proximaCharla || ronda || queja || VISITA || S.tuto >= 0 || pocoMovimiento.matches || !nadaAbierto() || $('carga')) return;
  proximaCharla = ahora + 3000;
  if (proximaRonda && proximaRonda < ahora + 5100) return;
  const mesas = new Map(), parejas = [];
  for (const g of andando.values()) {
    if (g.visto?.[0] !== 's' || g.sale || g.ruta || g.diceT > ahora) continue;
    const n = OBRA.mesaDe(+g.visto.slice(1));
    if (n == null) continue;
    if (mesas.has(n)) parejas.push([mesas.get(n), g]);
    else mesas.set(n, g);
  }
  if (!parejas.length) return;
  const pareja = parejas[azar(0, parejas.length - 1)];
  ultimaCharla = (ultimaCharla + azar(1, CHARLAS_MESA.length - 1)) % CHARLAS_MESA.length;
  const frases = sobremesa(pareja, ahora) || CHARLAS_MESA[ultimaCharla];
  pareja.forEach((g, i) => {
    const diceDe = ahora + 2400 * i;
    Object.assign(g, { dice: frases[i], diceDe, diceT: diceDe + 2250 });
  });
  proximaCharla = ahora + azar(21, 34) * 1000;
}
function globosPasos(esta) {
  const ahora = Date.now(), r = [], pon = (k, g, h, html, cls = '') => r.push({ k, u: g.u, v: g.v, h, cuello: h > 1.6 ? 1.2 : 1, html: `<span class="globo">${html}</span>`, cls: 'diceA ' + cls });
  conversarMesa(ahora);
  for (const [id, g] of andando) if (g.dice && ahora < g.diceT && !(ahora < g.diceDe) && (g.x || g.visto)) pon('anda:' + id, g.visto ? g : g.x, g.visto[0] === 's' ? 1.5 : 1.82, `<b>${sinHtml(g.dice)}</b>`);
  if (estreno && estreno.hasta) pon('mira', estreno, 1.82, `<b>${sinHtml(estreno.dice)}</b>`);
  pensarQueja(esta, ahora);
  if (queja) { const g = andando.get(queja.id), x = OBRA.asiento(+g.visto.slice(1)) || g; pon('queja', x, g.visto[0] === 's' ? 1.5 : 1.82, `<b>${queja.texto}</b>`, queja.que === 'ya' ? '' : 'queja'); }
  return r;
}
function tocaPasos(que, rect) {   // true = era de aquí
  if (que === 'mira') { SON.toc(); return true; }
  if (que === 'yo') { tocaYo(rect); return true; }
  if (que === 'queja') {
    if (!queja) return true; const q = queja.que; queja = null; proximaQueja = Date.now() + QUEJAS.descansa * 60e3; SON.toc();
    if (q === 'ya') { const [x, y] = centro(rect); chispasP(x, y, 5, 'corazon', '❤️', 40); SON.mimo(4); } else if (q === 'sucio') abrirBano(); else OBRA.abrirCat(q === 'bano' ? 'bano' : 'luces');
    return true;
  }
  if (!que.startsWith('anda:')) return false;
  const g = andando.get(que.slice(5)); SON.toc(); if (g) { const l = AFUERA.gente.saludos; g.dice = l[azar(0, l.length - 1)].replace('{majo}', nombreH('majo')); g.diceT = Date.now() + 2200; }
  return true;
}
