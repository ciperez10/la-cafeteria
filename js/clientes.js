// La Cafetería · la fila de clientes, la columna de regalos/libreta y medirEventos().
// ---------- La fila de clientes ----------
// Cuántos puestos tiene la fila en este nivel (FILA_POR_NIVEL)
const clientesEnFila = (nv = S.nivel) => FILA_POR_NIVEL.filter(x => nv >= x.desde).pop().n;
// Puesto → cliente que acaba de recibir su pedido y se está yendo (salta de alegría y baja)
const saliendo = {}, saleExtra = {};
// v3.29 (Majo: «feos esos carteles de más 25»): al irse, el servido lo dice en su globito, como al llegar (antes salía el aviso
// «¡Gracias! +25»; las monedas, la experiencia y lo demás ya vuelan a su contador)
const despedidas = { majo: '¡Me encanta!', christian: '¡Qué bien!', odilio: '¡Una maravilla!', heriberto: 'Muy bueno.', mary: '¡Exquisito!', mayer: 'Qué delicia', fiorella: '¡De foto!', laura: '¡Mil gracias!', cano: '¡Qué sabroso!', erito: '¡Tremendo!', jose: '¡Te pasaste!' };
const agradece = {}, GRACIAS = ['¡Gracias!', '¡Qué rico!', '¡Delicioso!', '¡Riquísimo!', '¡Volveré!'];
// Quién llega: uno del elenco que no atienda (clientesPosibles) y que no esté ya en la fila; si se puede, tampoco el que se está yendo (v3.65:
// contaba igual que los que esperan y con 5 puestos casi siempre llegaba un repetido). Con más puestos que personas vuelve quien menos veces esté
function quienLlega() {
  const estan = S.pedidos.concat(S.invitaciones || []).filter(Boolean).map(p => p.q), seVan = Object.values(saliendo), puede = clientesPosibles(), dueno = quienHora(), otros = puede.filter(k => CLIENTES[k].id !== dueno), pueden = otros.length > S.pedidos.length ? otros : puede;   // v3.88: quien está afuera con lo de la hora (js/afuera.js) no llega a la fila
  const veces = k => estan.filter(q => q === k).length * 10 + seVan.filter(q => q === k).length, menos = Math.min(...pueden.map(veces)), libres = pueden.filter(k => veces(k) === menos);
  return libres[azar(0, libres.length - 1)];
}
// Si en la fila espera alguien que ya no puede venir (se acaba de elegir su foto, o es de los pendientes) o que ya está más adelante (v3.65: una
// fila guardada cuando eran menos personas), otro cliente se queda con su pedido
function soltarEncargado() {
  const pueden = clientesPosibles(), ya = new Set();
  S.pedidos.forEach(p => { if (!p) return; if (!pueden.includes(p.q) || ya.has(p.q)) { p.q = -1; p.q = quienLlega(); } ya.add(p.q); });
  // Al cambiar de avatar, la visita de quien ahora atiende queda disponible para otra ocasión.
  if (S.invitaciones) S.invitaciones = S.invitaciones.filter(p => {
    if (pueden.includes(p.q) && !ya.has(p.q)) return true;
    if (p.visita) return false;
    p.q = quienLlega(); return true;
  });
}
// La fila tiene los puestos que tocan: los que sobran (partidas de antes tenían 8) se van y los nuevos llegan saludando
function ajustarFila(animar = false) {
  const n = clientesEnFila() + S.pedidos.filter(p => p && p.extra).length + extrasVan.size, antes = S.pedidos.length;   // los de más (v3.78) tienen su propio puesto
  if (antes > n) S.pedidos = [...S.pedidos.filter(Boolean), ...S.pedidos.filter(p => !p)].slice(0, n);
  for (let k = S.pedidos.length; k < n; k++) { S.pedidos.push(nuevoPedido()); if (animar) llegada(k, 900 + (k - antes) * 400); }
  ponEncargo();
}
// ---------- Los clientes de más (v3.78): el gran encargo y el antojo (ENCARGO y ANTOJO en config.js) ----------
// Van siempre al final de S.pedidos, en un puesto que se quita cuando se van. extrasVan: los que ya se sirvieron y se están despidiendo
const extrasVan = new Set();
function llegaExtra(p, animar, frase) { S.pedidos.push(p); if (animar) llegada(S.pedidos.length - 1, 700, frase); }
// Cada visita usa un puesto adicional. No se cambia un pedido que ya se está preparando.
function llegaVisita() {
  if (!albumAbierto() || S.tuto >= 0 || S.pedidos.some(p => p?.visita) || S.invitaciones?.some(p => p.visita)) return;
  const t = temporadaDe(); if (!t.hay) return;
  const abiertas = cadenasAbiertas(), posibles = clientesPosibles();
  for (const [id, v] of Object.entries(VISITAS_CARTAS)) {
    const q = CLIENTES.findIndex(c => c.id === id);
    if (S.album.visitados?.[id] === t.clave || !posibles.includes(q) || quienHora() === id ||
        S.pedidos.concat(S.invitaciones || []).some(p => p?.q === q) || Object.values(saliendo).includes(q)) continue;
    if (!v.items.every(it => abiertas.includes(it.c) && maxNivel(it.c) >= it.l &&
        !S.pedidos.some(p => p?.items.some(x => x.c === it.c && x.l === it.l)))) continue;
    const items = v.items.map(it => ({ ...it }));
    const pedido = { q, items, visita: id, extra: 'postal', tipo: 'reto', especial: true,
      monedas: Math.round(monedasDe(items) * efectoEvento('propina')), xp: items.reduce((s, i) => s + i.l, 0),
      gotas: GOTAS_PEDIDO(costoPedido(items)), diamantes: items.reduce((s, i) => s + DIAMANTES_COMIDA(i.l), 0) };
    (S.invitaciones ||= []).unshift(pedido);
    return;
  }
}
// Un gran encargo por nivel. Si el anterior sigue esperando, el nuevo llega al terminarlo.
function ponEncargo() {
  if (S.nivel < ENCARGO.desde || S.encargo >= S.nivel || S.invitaciones?.some(p => p.extra === 'encargo') || S.pedidos.some(p => p && p.extra === 'encargo')) return;
  const p = nuevoEncargo(); if (p) { S.encargo = S.nivel; (S.invitaciones ||= []).push(p); }
}
// Hasta tocar Comenzar, las invitaciones guardan su cliente y su encargo fuera de la fila.
function pintarInvitacion() {
  const p = S.tuto < 0 && S.invitaciones?.[0], cl = p && CLIENTES[p.q];
  const b = $('invitaCafe');
  b.hidden = !cl;
  if (!cl) return;
  const foto = p.visita ? 'visita_' + p.visita : cl.id, n = S.invitaciones.length;
  if (b.dataset.foto === foto + n) return;
  b.dataset.foto = foto + n;
  b.setAttribute('aria-label', 'Pedido especial de ' + cl.nombre + (n > 1 ? ' y otro encargo' : ''));
  b.innerHTML = `<span>${pic(foto, cl.emo, p.visita ? 'doble' : '')}</span><b>${n > 1 ? n : '!'}</b>`;
}
function invitaEnMapa(id) {
  const p = S.tuto < 0 && S.invitaciones?.find(x => CLIENTES[x.q].id === id);
  if (!p) return false;
  abrirInvitacion(p); return true;
}
const escenaPedido = p => p.visita ? 'postal_' + p.visita : 'rincon_' + (CLIENTES[p.q].rincon || CLIENTES[p.q].id);
function abrirInvitacion(p) {
  const cl = CLIENTES[p.q], v = VISITAS_CARTAS[p.visita], otro = S.invitaciones.find(x => x !== p);
  const titulo = v ? v.nombre : 'Gran encargo', foto = escenaPedido(p);
  const comida = new Intl.ListFormat('es').format(p.items.map(it => datos({ t: 'obj', ...it }).nombre));
  const panel = $('panel');
  panel.innerHTML = `<div class="caja invitada" role="dialog" aria-label="Pedido especial de ${cl.nombre}">
    <button class="cerrar" aria-label="Cerrar">✕</button>
    <div class="fotoPedido">${pic(foto, cl.emo)}${v ? '' : pic(cl.id, cl.emo, 'anfitrion')}</div>
    <strong>${titulo}</strong>
    <h3>${cl.nombre} te espera</h3><p>${comida}</p>
    <div class="detalleP">${sobreP()}${v ? detalleVisita(p.visita) : (p.sobre === 1 ? '1 sobre' : p.sobre + ' sobres') + ' · Sin límite de tiempo'}</div>
    <button class="aceptarP">Comenzar</button>
    ${otro ? `<button class="otroP">Ver el pedido de ${CLIENTES[otro.q].nombre} ›</button>` : ''}
  </div>`;
  panel.classList.add('ver'); SON.toc();
  if (otro) panel.querySelector('.otroP').onclick = () => abrirInvitacion(otro);
  panel.querySelector('.aceptarP').onclick = e => {
    if (e.currentTarget.disabled) return;
    e.currentTarget.disabled = true;
    if (p.visita) revisarCartas();
    const i = S.invitaciones.indexOf(p);
    if (i < 0) { panel.classList.remove('ver'); dibujar(); return; }
    S.invitaciones.splice(i, 1);
    if (v) (S.album.visitados ||= {})[p.visita] = temporadaDe().clave;
    // Guardar ya el pedido por si se cierra el juego a mitad del diálogo.
    llegaExtra(p, false); guardar(); pintarInvitacion();
    const frases = v ? v.charla : [MOTIVO_ENCARGO[cl.id], '¿Qué te preparo?', `${comida}. ¡Me harías el día!`, 'Cuenta conmigo. Te aviso en cuanto esté listo.'];
    const texto = [cl.id + ': ' + frases[0], encargado() + ': ' + frases[1], '[' + foto + ']', cl.id + ': ' + frases[2], encargado() + ': ' + frases[3]].join('\n');
    contarCuento(texto, foto, () => '<div class="cuFin"><div class="cuBotones"><button class="cuBoton" data-cu="pedido">Ver pedido</button></div></div>');
    cuento.pedido = p;
  };
}
$('invitaCafe').onclick = () => abrirInvitacion(S.invitaciones[0]);
function verPedidoEspecial(p) {
  if (enCafe()) { OBRA.salir(); $('app').classList.remove('cafe'); yaLlegaron = true; medirEventos(); }
  const k = S.pedidos.indexOf(p);
  p.visto = 1;
  llegada(k, 680, p.visita ? VISITAS_CARTAS[p.visita].nombre : '¡Algo grande!');
  return cerrarCuento(() => {
    centrarBandeja($('clientes').children[S.pedidos.indexOf(p)]);
  });
}
// Los premios ya están en la partida al servir. El resumen espera su turno si sube de nivel.
const finalesPedido = [];
const cierreVisita = {
  mayer: ['¡Hasta le dibujaste hojitas a la flor!', '¿Te gustó la merienda?', '¡Sí! Le saqué una foto antes de probarla.'],
  odilio: ['Ahora sí me vuelve la voz.', '¿Y la canción que me ibas a estrenar?', '¡Escucha! Esta serenata va para toda la bahía.'],
  fiorella: ['¡Mira la foto! Hasta se ve el vapor del moka.', '¿Me dejas una copia para la cafetería?', 'Claro. Y ahora sí, ¡a probar el pastel!']
};
const cierreEncargo = {
  majo:'Mis amigas quieren volver mañana.', christian:'¡Hasta los del turno de tarde probaron un poco!',
  mary:'Cuando destapé la bandeja, todos aplaudieron.', mayer:'El club se quedó a leer un capítulo más.',
  odilio:'¡Ya podemos ensayar el último coro!', heriberto:'Me guardaron un sitio en la mesa para compartirlo.',
  laura:'En la playa no quedó ni una miguita.', fiorella:'La foto quedó preciosa con esa luz.',
  yaneth:'Mis invitados me pidieron tu dirección.', gabriella:'¡Llegamos justo a la puesta de sol!', sasha:'¡Fue la sorpresa del cumpleaños!',
  cano:'¡Hasta soltaron las fichas para probarlo!', erito:'Nos lo comimos todo antes del descanso.', jose:'¡La comida se acabó antes de que se pusiera el sol!',
  mayi:'¡Qué rico! A Christian le encantó.'
};
function mostrarFinalPedido() {
  if (!finalesPedido.length || arr || cambiando || document.hidden || !nadaAbierto()) return;
  const p = finalesPedido.shift(), cl = CLIENTES[p.q], v = VISITAS_CARTAS[p.visita], foto = escenaPedido(p);
  const frase = v ? cierreVisita[p.visita] : [cierreEncargo[cl.id], '¡Me alegra que les gustara!', 'Te guardé un recuerdo para el álbum.'];
  const premios = picsPremio({ monedas:p.monedas, diamantes:p.diamantes, sobre:v ? 1 : p.sobre });
  const panel = $('panel');
  panel.innerHTML = `<div class="caja invitada cumplido" role="dialog" aria-label="Pedido completado">
    <button class="cerrar" aria-label="Cerrar">✕</button>
    <div class="fotoPedido">${pic(foto, cl.emo)}${v ? '' : pic(cl.id, cl.emo, 'anfitrion')}</div>
    <strong>¡Pedido completado!</strong>
    <h3>${v ? v.nombre : 'Gran encargo'} · ${cl.nombre}</h3>
    <p>${v ? 'Tu sobre trae ' + detalleVisita(p.visita) : p.sobre === 1 ? 'Tu sobre ya está en el álbum.' : 'Tus sobres ya están en el álbum.'}</p>
    <div class="finPremios">${premios.map(([h,n])=>`<span>${h}<b>${n}</b></span>`).join('')}</div>
    <button class="aceptarP">Recoger</button>
  </div>`;
  panel.classList.add('ver'); SON.cofre();
  const r = panel.querySelector('.fotoPedido').getBoundingClientRect();
  chispasP(...centro(r), 12, '', '✨', 105);
  panel.querySelector('.aceptarP').onclick = e => {
    e.currentTarget.disabled = true;
    const texto = [cl.id + ': ' + frase[0], encargado() + ': ' + frase[1], '[' + foto + ']', cl.id + ': ' + frase[2]].join('\n');
    contarCuento(texto, foto, () => '<div class="cuFin"><div class="cuBotones"><button class="cuBoton" data-cu="dejar">Continuar</button></div></div>');
    cuento.pedido = p;
  };
}

// Lo que va hecho de un encargo (0 a 1): cada pieza suelta de sus cadenas cuenta por lo que costó
function avanceEncargo(p) {
  let va = 0, todo = 0;
  p.items.forEach(({ c, l }) => { const v = Math.pow(2, l - 1); todo += v; va += Math.min(v, S.b.reduce((s, o) => libre(o) && o.t === 'obj' && o.c === c && o.l <= l ? s + Math.pow(2, o.l - 1) : s, 0)); });
  return va / todo;
}
// La barrita de su bandeja: se pinta aparte (como los relojes) para no volver a dibujar al cliente con cada unión
function pintarAvance() {
  document.querySelectorAll('#clientes [data-avance]').forEach(el => { const p = S.pedidos[+el.dataset.avance]; if (!p) return;
    const a = avanceEncargo(p), t = Math.min(asignar(p).every(i => i >= 0) ? 100 : 99, Math.floor(a * 100)) + ' %';
    el.querySelector('i i').style.transform = `scaleX(${a.toFixed(3)})`; const b = el.querySelector('b'); if (b.textContent !== t) b.textContent = t; });
}
// Al llegar uno nuevo, la primera vez que se mira el tablero la fila se desliza hasta él y se dice qué pide (el reloj de inicio.js)
function centrarBandeja(el) {
  if (!el) return;
  const fila = $('filaClientes'), r = el.getBoundingClientRect(), f = fila.getBoundingClientRect();
  fila.scrollBy({ left: (r.left + r.width / 2 - f.left - f.width / 2) / ESC, behavior: pocoMovimiento.matches ? 'instant' : 'smooth' });
}
function presentaEncargo() {
  const k = S.pedidos.findIndex(p => p && (p.extra === 'encargo' || p.visita) && !p.visto);
  if (k < 0 || enCafe() || S.tuto >= 0 || document.hidden || arr || Date.now() < avisoHasta || Date.now() - ultimoToque < 1200 || !nadaAbierto()) return;
  const p = S.pedidos[k], el = $('clientes').children[k], fila = $('filaClientes'); if (!el) return;
  p.visto = 1; guardar(); centrarBandeja(el);
  senal = { k, celdas: new Set(), hasta: Date.now() + 3200 }; dibujar(); setTimeout(dibujar, 3300); SON.sorpresa();
  const t0 = ultimoToque; setTimeout(() => { if (ultimoToque === t0) fila.scrollTo({ left: 0, behavior: 'smooth' }); }, 4200);   // si no tocó nada, la fila vuelve a su sitio
  aviso(p.visita ? VISITAS_CARTAS[p.visita].nombre + '<br>' + detalleVisita(p.visita) : '¡Un gran encargo!<br>No tiene reloj: hazlo poco a poco', p.items.map((i, n) => `<span style="--k:${n}">${picDe({ t: 'obj', ...i })}<small>${datos({ t: 'obj', ...i }).nombre}</small></span>`).join(''));
}
// Se unió hasta la última comida de una cadena y nadie la pedía: entra alguien que la quiere
function quizasAntojo(o) {
  if (S.nivel < ANTOJO.desde || o.t !== 'obj' || o.l < maxNivel(o.c) || Date.now() < (S.antojo || 0) || !cadenasAbiertas().includes(o.c)) return;
  const es = i => i.c === o.c && i.l === o.l;
  if (S.pedidos.some(p => p && (p.extra === 'antojo' || p.items.some(es))) || pideEvento().some(es)) return;
  S.antojo = Date.now() + ANTOJO.horas * HORA; llegaExtra(nuevoAntojo(o.c, o.l), true, '¡Yo lo quiero!'); SON.sorpresa(); dibujar();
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
  S.xp += x; contar('caritas', x);
  let subio = 0;
  while (S.xp >= xpNecesaria()) { S.xp -= xpNecesaria(); S.nivel++; subio++; }
  if (subio) { S.premios += subio; ajustarFila(true); setTimeout(function ve() { enCuento() ? setTimeout(ve, 600) : mostrarPremio(); }, Object.keys(saliendo).length ? 1710 : 900); }   // v3.88: la ventana del nivel espera a que termine el cuento
}
function servir(k) {
  const p = S.pedidos[k]; if (!p) return;
  const idx = asignar(p); if (idx.some(i => i < 0)) return;
  const band = $('clientes').children[k]?.querySelector('.bandeja')?.getBoundingClientRect();
  const entrega = 380 + (idx.length - 1) * 60;
  if (band) idx.forEach((i, n) => {
    const sitio = { width: band.width, height: band.height, top: band.top, left: band.left + (n - (idx.length - 1) / 2) * 36 * ESC };
    vuela(picDe(S.b[i]), celdaEl(i).getBoundingClientRect(), sitio, { tam: 44, grande: 1.3, chico: 1, dur: 380, retraso: n * 60 });
  });
  idx.forEach(i => { S.b[i] = null; if (S.sel === i) S.sel = -1; });
  if (band) { const dest = $('icoMoneda').getBoundingClientRect();
    // El contador sube a medida que llega cada moneda
    let quedan = p.monedas; enCamino.monedas += p.monedas;
    for (let n = 0; n < 6; n++) {
      const parte = n < 5 ? Math.floor(p.monedas / 6) : quedan; quedan -= parte;
      vuela(pic('icono_moneda', '🪙'), band, dest, { tam: 24, grande: 1.4, chico: .8, arco: 19 + n * 6, lado: (n % 2 ? 1 : -1) * (16 + n * 7), dur: 520, retraso: entrega + 115 + n * 65 })
        .then(() => { enCamino.monedas -= parte; $('monedas').textContent = S.monedas - enCamino.monedas; saltaPill($('icoMoneda')); });
    }
    xpVuela(band, entrega + 190);
    if (p.diamantes) { const dd = $('icoDiamante').getBoundingClientRect();
      for (let n = 0; n < Math.min(5, p.diamantes); n++) vuela(pic('icono_diamante', '💎'), band, dd, { tam: 24, grande: 1.4, chico: .8, arco: 30, dur: 560, retraso: entrega + 210 + n * 85 }).then(() => saltaPill($('icoDiamante'))); } }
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
  const gotas = EVENTOS_EXTRA.marea && S.nivel >= MINI_DESDE ? (p.gotas || p.items.length) : 0;
  if (gotas) { miniActual(); S.gotas = (S.gotas || 0) + gotas;
    if (band) vuela(icono('gota'), band, destinoTarjeta($('tarjMini')), { tam: 24, grande: 1.4, chico: .8, arco: 30, dur: 600, retraso: 700 })
      .then(() => { const b = $('tarjMini'); b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); }); }
  // Reseñas 😊: vuelan al botón de la carita y llenan la ronda
  const res = S.nivel >= RESENA_DESDE ? p.resenas || 0 : 0;
  if (res) sumarResenas(res, band);
  if (p.visita) {
    (S.album.postales ||= []).push(p.visita);
    const destino = $('albumBtn').getBoundingClientRect();
    if (band && destino.width) vuela(sobreP(), band, destino, { tam: 36, arco: 55, dur: 680, retraso: entrega + 300 });
  }
  if (p.sobre) S.album.sobres += p.sobre;
  if (p.visita || p.extra === 'encargo') setTimeout(() => {
    finalesPedido.push(p);
    mostrarFinalPedido();
  }, 1800);
  FEST.servir(p, band, entrega);
  S.pedidos[k] = null; saliendo[k] = p.visita ? CLIENTES.findIndex(c => c.id === p.visita) : p.q; saleExtra[k] = p.extra; if (p.extra) extrasVan.add(k); agradece[k] = p.extra === 'encargo' ? '¡Quedó perfecto!' : propina ? '¡Propina sorpresa!' : despedidas[p.visita || CLIENTES[p.q].id] || GRACIAS[azar(0, GRACIAS.length - 1)];
  SON.sirve();
  contar('servir'); sirveAmigo(CLIENTES[p.q].id, band); sumarPuntos('cl'); sumarEvento('servir', cantidadEvento(p), $('clientes').children[k]?.querySelector('.fichaB')?.getBoundingClientRect() || band); contar('monedas', p.monedas); sumarLogro('pedidos');
  sumarXP(p.xp);
  if (p.visita || p.extra === 'encargo') guardar();
  guia('sirve');
  // El que se fue deja el puesto libre un ratito y llega otra persona; el puesto de uno de más se va con él (cuando nadie más se esté despidiendo)
  setTimeout(() => {
    if (!p.extra && !S.pedidos[k] && k < S.pedidos.length) { S.pedidos[k] = nuevoPedido(); llegada(k); } delete saliendo[k]; delete saleExtra[k]; delete agradece[k];
    if (extrasVan.size && !Object.keys(saliendo).length) { S.pedidos = S.pedidos.filter((x, i) => x || !extrasVan.has(i)); extrasVan.clear(); }
    ponEncargo();
    if (!p.extra) llegaVisita();
    dibujar();
  }, 1800);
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
  // Dejar la bandeja completa a la vista aunque haya varias tarjetas de eventos.
  const fila = $('filaClientes'), primero = kids[orden[0]];
  if (primero && nota[orden[0]] === 0 && (cambio || primero.classList.contains('reacciona') && !primero.dataset.enfocado)) {
    primero.dataset.enfocado = '1';
    const x = Math.max(0, primero.offsetLeft + primero.offsetWidth + 14 - fila.clientWidth);
    if (Math.abs(fila.scrollLeft - x) > 3) fila.scrollTo({ left: x, behavior: pocoMovimiento.matches ? 'instant' : 'smooth' });
  }
  if (!cambio || !antesX || antesX.length !== kids.length) return;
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
  const idx = asignar(p); centrarBandeja(el);
  senal = { k, celdas: new Set(idx.filter(i => i >= 0)), hasta: Date.now() + 3200 };
  dibujar(); setTimeout(dibujar, 3300);
  const nombre = (CLIENTES[p.q] || {}).nombre || 'Tu cliente';
  if (idx.every(i => i >= 0)) aviso(`¡El pedido de ${nombre} está listo!<br>Toca «¡Servir!»`);
  else aviso(`${nombre} te espera: le faltan ${idx.filter(i => i < 0).length} de ${idx.length}`);
}

// Columna a la izquierda de los eventos (arriba): los regalos con una flecha hacia abajo (solo si hay)
// y la libreta de tareas (solo si ya alcanza para hacer una). Si están las dos, una encima de la otra
const flechaAbajo = '<svg class="flechaR" viewBox="0 0 40 40"><path d="M20 38 6 22h9V3h10v19h9z" fill="#fff" stroke="#1d5f66" stroke-width="3" stroke-linejoin="round"/></svg>';
// Prefiere terminar una bandeja. Si ninguna queda lista, ayuda al primero de la fila.
// Solo cambia lo que se muestra. El resto de la caja conserva su orden.
function regaloParaPedido() {
  if (!S.regalos.some(o => libre(o) && o.t === 'obj')) return null;
  let primero = null;
  for (const p of S.pedidos) {
    if (!p) continue;
    const puestos = asignar(p), faltan = p.items.filter((it, i) => puestos[i] < 0);
    for (const it of faltan) {
      const obj = S.regalos.find(o => libre(o) && o.t === 'obj' && o.c === it.c && o.l === it.l);
      if (!obj) continue;
      const pedido = { obj, nombre: CLIENTES[p.q]?.nombre || 'tu cliente' };
      if (faltan.length === 1) return pedido;
      primero ||= pedido;
      break;
    }
  }
  return primero;
}
function dibujarRegalos() {
  const g = $('regalos'), nr = S.regalos.length;
  const pedido = esperaRegalos.pedido = regaloParaPedido(), obj = pedido?.obj || S.regalos[0];
  const k = nr ? `${datos(obj).id}|${nr}|${pedido?.nombre || ''}` : 'vacia';
  g.hidden = !nr;
  if (g.dataset.k !== k) {
    g.dataset.k = k;
    g.innerHTML = nr ? picDe(obj) + `<span class="cuenta">${nr}</span>` + flechaAbajo : '';
    if (nr) g.setAttribute('aria-label', etiquetaRegalos());
  }
  dibujarColIzq();
  if (pedido || !nr || !$('pistaRegalos').hidden) pistaRegalos(Date.now(), true);
}
// Los clientes empiezan justo donde terminan las tarjetas de eventos (medidas de verdad): nunca quedan tapados
// Los botones son los mismos en ambas vistas. Al cambiar de modo vuelven a la fila
// antes de medir el espacio que hay que reservar para las bandejas.
// Con la fila desplazada, las fichas van hasta el borde visible de las tarjetas.
function destinoTarjeta(b) {
  const r = b.getBoundingClientRect();
  if (enCafe() || !r.width) return r;
  const fila = $('filaClientes').getBoundingClientRect();
  const x = Math.max(fila.left, Math.min(fila.right, r.left + r.width / 2));
  return { left: x - r.width / 2, top: r.top, width: r.width, height: r.height };
}
function situarJuegos() {
  const mini = $('tarjMini'), ev = $('tarjEvento'), fila = $('eventos'), izq = $('retosFila');
  const juego = enCafe();
  if (ev.parentNode !== (juego ? izq : fila)) (juego ? izq : fila).insertBefore(ev, juego ? null : $('tarjPase'));
  if (mini.parentNode !== (enCafe() ? izq : fila)) {
    if (enCafe()) izq.insertBefore(mini, $('ftrio'));
    else fila.insertBefore(mini, ev);
  }
}
// Al entrar se ve el primer cliente y, a su izquierda, las últimas tarjetas completas.
let alEntrarFila = true;
function medirEventos() {
  situarJuegos();
  if (enCafe()) { alEntrarFila = true; return; }
  if (!alEntrarFila || S.tuto >= 0) return;
  if ($('guia').classList.contains('ver')) { alEntrarFila = false; return; }
  const fila = $('filaClientes'), ev = $('eventos');
  if (!ev.offsetWidth || !$('clientes').children.length) return;
  const visibles = [...ev.children].filter(b => b.offsetWidth);
  const inicio = visibles.find(b => ev.offsetLeft + ev.offsetWidth - b.offsetLeft + 178 <= fila.clientWidth);
  fila.scrollLeft = inicio ? Math.max(0, inicio.offsetLeft - 8) : 0;
  alEntrarFila = false;
}
function dibujarColIzq() {
  const lib = $('libretaBtn');
  lib.hidden = S.tuto >= 0;
  if (!lib.innerHTML) lib.innerHTML = pic('icono_bahia_tareas', '📋') + '<i class="alertaR">!</i>';
  lib.lastElementChild.hidden = !estadoTarea() && !misionEspera();
  $('filaClientes').classList.toggle('conIzq', !lib.hidden || !$('regalos').hidden);
  medirEventos();
}
// La libreta abre las tareas ahí mismo; «Hacer» es lo que lleva a la cafetería (hacerTarea)
$('libretaBtn').addEventListener('click', () => { SON.toc(); abrirMisiones(); });
