// La Cafetería · la fila de clientes, la columna de regalos/libreta y medirEventos().
// ---------- La fila de clientes ----------
// Cuántos puestos tiene la fila en este nivel (FILA_POR_NIVEL)
const clientesEnFila = (nv = S.nivel) => FILA_POR_NIVEL.filter(x => nv >= x.desde).pop().n;
// Puesto → cliente que acaba de recibir su pedido y se está yendo (salta de alegría y baja)
const saliendo = {};
// v3.29 (Majo: «feos esos carteles de más 25»): al irse, el servido lo dice en su globito, como al llegar (antes salía el aviso
// «¡Gracias! +25»; las monedas, la experiencia y lo demás ya vuelan a su contador)
const agradece = {}, GRACIAS = ['¡Gracias!', '¡Qué rico!', '¡Delicioso!', '¡Riquísimo!', '¡Volveré!'];
// Quién llega: uno del elenco que no atienda (clientesPosibles) y que no esté ya en la fila; si se puede, tampoco el que se está yendo (v3.65:
// contaba igual que los que esperan y con 5 puestos casi siempre llegaba un repetido). Con más puestos que personas vuelve quien menos veces esté
function quienLlega() {
  const estan = S.pedidos.filter(Boolean).map(p => p.q), seVan = Object.values(saliendo), pueden = clientesPosibles();
  const veces = k => estan.filter(q => q === k).length * 10 + seVan.filter(q => q === k).length, menos = Math.min(...pueden.map(veces)), libres = pueden.filter(k => veces(k) === menos);
  return libres[azar(0, libres.length - 1)];
}
// Si en la fila espera alguien que ya no puede venir (se acaba de elegir su foto, o es de los pendientes) o que ya está más adelante (v3.65: una
// fila guardada cuando eran menos personas), otro cliente se queda con su pedido
function soltarEncargado() {
  const pueden = clientesPosibles(), ya = new Set();
  S.pedidos.forEach(p => { if (!p) return; if (!pueden.includes(p.q) || ya.has(p.q)) { p.q = -1; p.q = quienLlega(); } ya.add(p.q); });
}
// La fila tiene los puestos que tocan: los que sobran (partidas de antes tenían 8) se van y los nuevos llegan saludando
function ajustarFila(animar = false) {
  const n = clientesEnFila(), antes = S.pedidos.length;
  if (antes > n) S.pedidos = [...S.pedidos.filter(Boolean), ...S.pedidos.filter(p => !p)].slice(0, n);
  for (let k = S.pedidos.length; k < n; k++) { S.pedidos.push(nuevoPedido()); if (animar) llegada(k, 900 + (k - antes) * 400); }
}
function llenarPedidos() { ajustarFila(); S.pedidos.forEach((p, k) => { if (!p) S.pedidos[k] = nuevoPedido(); }); soltarEncargado(); }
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
  // v3.29: vuela a su contador (la energía, a la caja de regalos) y el cliente lo dice en su globito
  let propina = false;
  if (Math.random() < PROPINA_PROB) {
    const t = azar(1, 3); propina = true;
    if (t === 1) { S.monedas += p.monedas; recursoVuela('monedas', p.monedas, band); }
    else if (t === 2) { S.regalos.push({ t: 'esp', id: PROPINA_ENERGIA });
      setTimeout(() => { const g = $('regalos'), rg = g.getBoundingClientRect(); if (band && rg.width) vuela(picDe({ t: 'esp', id: PROPINA_ENERGIA }), band, rg, { tam: 34, arco: 60, dur: 620 })
        .then(() => g.animate([{ scale: '1' }, { scale: '1.2' }, { scale: '1' }], { duration: 240, easing: 'ease-out' })); }, 450); }
    else { S.diamantes += 1; recursoVuela('diamantes', 1, band); }
    setTimeout(SON.sorpresa, 500);
  }
  // Hora feliz: cada cosa del pedido da energía extra (vuela al contador de energía)
  const extraE = felizActiva() ? FELIZ_ENERGIA * p.items.length : 0;
  if (extraE) { S.energia += extraE;
    if (band) for (let n = 0; n < Math.min(4, p.items.length + 1); n++) vuela(pic('icono_energia', '⚡'), band, $('icoEnergia').getBoundingClientRect(), { tam: 24, grande: 1.4, chico: .8, arco: 30, dur: 560, retraso: 600 + n * 90 }).then(() => saltaPill($('icoEnergia'))); }
  // Cada pedido da sus gotas 💧 para el minijuego (1 a 3 según lo difícil, vuelan a su botón)
  const gotas = S.nivel >= MINI_DESDE ? (p.gotas || p.items.length) : 0;
  if (gotas) { miniActual(); S.gotas = (S.gotas || 0) + gotas;
    if (band) vuela(icono('gota'), band, $('tarjMini').getBoundingClientRect(), { tam: 24, grande: 1.4, chico: .8, arco: 30, dur: 600, retraso: 700 })
      .then(() => { const b = $('tarjMini'); b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); }); }
  // Reseñas 😊: vuelan al botón de la carita y llenan la ronda
  const res = S.nivel >= RESENA_DESDE ? p.resenas || 0 : 0;
  if (res) sumarResenas(res, band);
  S.pedidos[k] = null; saliendo[k] = p.q; agradece[k] = propina ? '¡Propina sorpresa!' : GRACIAS[azar(0, GRACIAS.length - 1)];
  SON.sirve();
  contar('servir'); sumarEvento('servir', p.gotas || 1, band); contar('monedas', p.monedas); sumarLogro('pedidos');
  sumarXP(p.xp);
  guia('sirve');
  // El que se fue deja el puesto libre un ratito y llega otra persona
  setTimeout(() => { if (!S.pedidos[k] && k < S.pedidos.length) { S.pedidos[k] = nuevoPedido(); llegada(k); } delete saliendo[k]; delete agradece[k]; dibujar(); }, 1800);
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
  // La misma persona nunca queda al lado de sí misma (v3.63: hay más puestos que personas): se adelanta el siguiente que sea otro o, si ya no
  // queda ninguno, se mete más adelante entre otros dos
  const quien = k => S.pedidos[k] ? S.pedidos[k].q : saliendo[k];
  for (let i = 1; i < orden.length; i++) {
    const q = quien(orden[i]); if (q == null || q !== quien(orden[i - 1])) continue;
    const j = orden.findIndex((k, n) => n > i && quien(k) !== q), h = orden.findLastIndex((k, n) => n < i && quien(k) !== q && (!n || quien(orden[n - 1]) !== q));
    if (j > 0) orden.splice(i, 0, ...orden.splice(j, 1)); else if (h >= 0) orden.splice(h, 0, ...orden.splice(i, 1));
  }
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

// Desde la cafetería (v2.80): al tocar la burbuja de un cliente, la fila se desliza hasta él y se ilumina;
// en el tablero laten las comidas de su pedido que ya tienes
// Va en el estado (senal) y dibujar() pone las clases: así no se pierde si la fila o el tablero se vuelven a dibujar mientras brilla
let senal = null;
const senalado = k => !!senal && Date.now() < senal.hasta && senal.k === k;
const senalaCelda = i => !!senal && Date.now() < senal.hasta && senal.celdas.has(i);
function senalarPedido(k) {
  const el = $('clientes').children[k], p = S.pedidos[k]; if (!el || !p) return;
  const fila = $('clientes'), idx = asignar(p);
  fila.scrollTo({ left: Math.max(0, el.offsetLeft - fila.offsetLeft - (fila.clientWidth - el.offsetWidth) / 2), behavior: 'smooth' });
  senal = { k, celdas: new Set(idx.filter(i => i >= 0)), hasta: Date.now() + 3200 };
  dibujar(); setTimeout(dibujar, 3300);
  const nombre = (CLIENTES[p.q] || {}).nombre || 'Tu cliente';
  if (idx.every(i => i >= 0)) aviso(`¡El pedido de ${nombre} está listo!<br>Toca «¡Servir!»`);
  else aviso(`${nombre} te espera: le faltan ${idx.filter(i => i < 0).length} de ${idx.length}`);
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
// Los clientes empiezan justo donde terminan las tarjetas de eventos (medidas de verdad): nunca quedan tapados
function medirEventos() { const ev = $('eventos'); if (!enCafe() && ev.offsetWidth) $('filaClientes').style.setProperty('--anchoEv', ev.offsetLeft + ev.offsetWidth + 6 + 'px'); }
function dibujarColIzq() {
  const lib = $('libretaBtn');
  lib.hidden = !estadoTarea() && !misionEspera();
  if (!lib.innerHTML) lib.innerHTML = pic('icono_tareas', '📋') + '<i class="alertaR">!</i>';
  $('filaClientes').classList.toggle('conIzq', !lib.hidden || !$('regalos').hidden);
  medirEventos();
}
// La libreta abre las tareas ahí mismo; «Hacer» es lo que lleva a la cafetería (hacerTarea)
$('libretaBtn').addEventListener('click', () => { SON.toc(); abrirMisiones(); });
