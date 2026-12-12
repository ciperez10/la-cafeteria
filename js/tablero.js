// La Cafetería · acciones en el tablero: unir, generar, vender, cofres.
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
// Lo que suelta un generador de nivel n, con su probabilidad (%). Solo sus comidas: desde v2.83 ningún generador suelta energía, cajas sorpresa ni monedas
const produce = id => { const g = GENERADORES[id]; return !!(g.cadena || g.produce); };
function tablaGenerador(id, n = 1) {
  const g = GENERADORES[id];
  if (!produce(id)) return [];
  const base = g.produce || (GEN_SUELTA[n] || GEN_SUELTA[1]).map((p, k) => ({ c: g.cadena, obj: [k + 1, k + 1], p }));
  return base.filter(x => x.p > 0);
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
    if (!o.listo) { o.listo = Date.now() + e.segundos * 1000; SON.toc(); aviso(`El cofre se está abriendo ${iconoT('reloj_arena')}`); return dibujar(); }
    if (Date.now() < o.listo) {
      // Se puede abrir ya pagando diamantes: 1 por cada minuto que falta (tocar dos veces)
      const costo = Math.max(1, Math.ceil((o.listo - Date.now()) / 60000));
      if (S.diamantes < costo) { SON.error(); return aviso(`Faltan ${etqCofre(o)} para abrirlo<br>(o ${costo} 💎 para abrirlo ya)`); }
      if (!(o.pagar > Date.now())) { o.pagar = Date.now() + 3000; SON.toc(); return aviso(`Faltan ${etqCofre(o)}<br>Toca otra vez para abrirlo ya por ${costo} 💎`); }
      S.diamantes -= costo; o.listo = Date.now();
    }
    delete o.pagar;
    const t = COFRE_TRAE[o.id], salen = [];
    S.b[i] = null; S.sel = -1;
    // Lo que no cabe en el tablero se guarda en la caja de regalos
    for (let k = 0; k < t.cant; k++) { const r = crear(sortear(t.tabla)), j = vecinaLibre(i); if (j >= 0) { S.b[j] = r; if (r0?.width) { enVuelo.add(j); salen.push(j); } } else S.regalos.push(r); }
    // Los cofres medianos y grandes traen también diamantes
    const dia = { cofre_2: 1, cofre_3: 3 }[o.id] || 0;
    if (dia) { S.diamantes += dia; recursoVuela('diamantes', dia, r0); }  // v3.29: vuelan (antes, el aviso «+3 💎»)
    contar('cofres'); SON.cofre(); dibujar(); chispas(i);
    // v3.22: lo que trae sale del cofre una cosa tras otra, en arco, y aterriza en su casilla (con un pop que sube)
    return salen.forEach((j, n) => vuela(picDe(S.b[j]), r0, celdaEl(j).getBoundingClientRect(), { dur: 460, arco: 56, grande: 1.35, retraso: 200 + n * 140 }).then(() => {
      enVuelo.delete(j); const c = celdaEl(j); if (!c) return;
      c.classList.remove('llega'); c.classList.add('aterriza'); SON.brota(n);
    }));
  }
  else if (o.id === 'caja_sorpresa') {
    S.b[i] = crear({ obj: [2, 4] });
    SON.sorpresa(); return dibujar(i);
  }
  else if (o.id === 'caja_elige') return abrirElige(i);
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
  else if (o.id === 'tijeras') return aviso('Arrástralas encima de un objeto<br>para partirlo en dos más chicos');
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
// Burbuja (v3.46, BURBUJA en config.js): a veces, al unir, sale una copia de lo que hiciste dentro de una burbuja (bloq: 'pompa',
// así nada la mueve, la sirve ni la vende, como lo envuelto). Se revienta con diamantes o se va sola a su hora (vencerPompas)
const precioPompa = o => Math.max(1, Math.round(o.l * BURBUJA.por));
function quizasPompa(a, R) {
  if (R.t !== 'obj' || R.l < BURBUJA.desde || S.nivel < BURBUJA.nivel || Math.random() >= BURBUJA.prob) return;
  const j = vecinaLibre(a); if (j < 0) return;
  S.b[j] = { t: 'obj', c: R.c, l: R.l, bloq: 'pompa', hasta: Date.now() + BURBUJA.segundos * 1000 };
  SON.burbuja(); dibujar(); salirVolando(a, j);
}
function reventarPompa(i) {
  const o = S.b[i]; if (!o || o.bloq !== 'pompa') return;
  const p = precioPompa(o);
  if (S.diamantes < p) { SON.error(); return aviso(`Te faltan diamantes<br>Necesitas ${p} 💎`); }
  S.diamantes -= p; delete o.bloq; delete o.hasta; S.sel = i;
  SON.burbuja(); guardar(); dibujar(i); chispas(i);
  celdaEl(i)?.querySelector('.pic')?.animate([{ scale: '.7' }, { scale: '1.18' }, { scale: '.95' }, { scale: '1' }], { duration: 420, easing: 'ease-out' });
}
// Las que pasaron su hora se van solas (el reloj de inicio.js); la que está elegida dice cuánto le queda
function vencerPompas() {
  let hubo = false;
  S.b.forEach((o, i) => {
    if (!o || o.bloq !== 'pompa' || Date.now() < o.hasta) return;
    const el = celdaEl(i); if (el) chispas(i);
    S.b[i] = null; hubo = true; if (S.sel === i) S.sel = -1;
  });
  if (hubo) { SON.burbuja(); guardar(); dibujar(); }
  const o = S.b[S.sel]; if (o && o.bloq === 'pompa') poner('pompaT', Math.max(0, Math.ceil((o.hasta - Date.now()) / 1000)));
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
  // Tijeras encima de un objeto (v3.28): lo parten en dos del nivel de abajo; el otro sale volando a la casilla libre más cercana
  // (siempre hay una: la que dejan las tijeras)
  if (A.t === 'esp' && A.id === 'tijeras' && !(B.t === 'esp' && B.id === A.id)) {
    if (B.t === 'obj' && !B.bloq && B.l > 1) {
      S.b[a] = { t: 'obj', c: B.c, l: B.l - 1 }; S.b[de] = null; S.sel = a;
      const j = vecinaLibre(a); S.b[j] = { t: 'obj', c: B.c, l: B.l - 1 };
      SON.une(B.l - 1); dibujar(a); chispas(a); return salirVolando(a, j);
    }
    SON.error(); dibujar(); sacudir(a);
    return aviso(B.t === 'gen' ? 'Las tijeras no sirven con generadores' : B.bloq ? 'Primero hay que liberarlo' : B.t === 'obj' ? 'Ya está en el nivel más bajo: no se puede partir' : 'Ponlas encima de un objeto');
  }
  const R = resultadoUnir(A, B);
  if (B.bloq) {
    // Unir encima de algo envuelto lo libera y abre las cajas de al lado
    if (B.bloq === 'envuelto' && R) {
      S.b[a] = R; S.b[de] = null; S.sel = a; abrirAlrededor(S.b, a);
      SON.une(R.l || 4); dibujar(a); chispas(a); unio(a); return guia('une');
    }
    SON.error(); dibujar(); sacudir(a);
    return aviso(B.bloq === 'caja' ? 'Esta casilla todavía está tapada de arena' : B.bloq === 'pompa' ? 'Está en una burbuja<br>Reviéntala con 💎 para usarlo' : 'Pon encima uno igual para sacarlo');
  }
  if (R) { S.b[a] = R; S.b[de] = null; S.sel = a; SON.une(R.l || 4); dibujar(a); chispas(a); unio(a); quizasPompa(a, R); return guia('une'); }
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
  $('deshacer').innerHTML = `<span>Vendido: +${pago} ${monedaT()}</span><button>${iconoT('deshacer')} Deshacer</button>`;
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
