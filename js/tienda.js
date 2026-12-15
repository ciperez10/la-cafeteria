// La Cafetería · tienda.
// ---------- Tienda ----------
function precioTienda(i) {
  if (!S.compras || S.compras.dia !== new Date().toDateString()) S.compras = { dia: new Date().toDateString() };
  const a = TIENDA[i]; if (!a.escalera) return a;
  const p = a.escalera[Math.min(S.compras[i] || 0, a.escalera.length - 1)];
  return a.monedas ? { ...a, monedas: p } : { ...a, diamantes: p };
}
const yaHoy = (a, i) => a.porDia && (S.compras[i] || 0) >= a.porDia;
const precioDe = a => a.gratis ? ['Gratis', ''] : a.monedas ? [a.monedas, pic('icono_moneda', '🪙')] : [a.diamantes, pic('icono_diamante', '💎')];
// Ofertas del día (OFERTAS en config.js): se arman la primera vez que se abre la tienda en el día y se guardan en S.compras,
// que se vacía al cambiar el día. Salen de las cadenas que dan los generadores que tienes (tablero e inventario)
function ofertasDeHoy() {
  precioTienda(0);   // deja S.compras en el día de hoy
  if (S.compras.ofertas) return S.compras.ofertas;
  const tope = {};   // por cadena, el nivel más alto que dan tus generadores
  for (const o of [...S.b, ...(S.inv || [])]) if (o && o.t === 'gen' && GENERADORES[o.id] && GENERADORES[o.id].produce)
    for (const x of GENERADORES[o.id].produce) tope[x.c] = Math.max(tope[x.c] || 0, x.obj[1]);
  const cad = Object.keys(tope).filter(c => CADENAS[c] && !MASCOTA.comida.includes(c) && tope[c] < CADENAS[c].niveles.length).sort(() => Math.random() - .5), lista = [];
  for (let k = 0; k < OFERTAS.cant && cad.length; k++) {
    const rara = k === OFERTAS.cant - 1;
    // Si de esa cadena ya salió todo, sigue con la próxima (v3.61: antes una repetida dejaba el lugar vacío y salían 5)
    for (let j = 0; j < cad.length; j++) {
      const c = cad[(k + j) % cad.length];
      const ls = (rara ? [OFERTAS.rara] : [1, 2, 3]).map(n => Math.min(CADENAS[c].niveles.length, tope[c] + n)).filter(l => !lista.some(x => x.c === c && x.l === l));
      if (ls.length) { lista.push({ c, l: ls[Math.floor(Math.random() * ls.length)], quedan: rara ? 1 : OFERTAS.quedan, rara: rara ? 1 : 0 }); break; }
    }
  }
  return S.compras.ofertas = lista;
}
let ofertasVistas = null;   // las que muestra la ventana: si cambió el día, no se compra otra cosa sin verla (v3.61)
const precioOferta = x => Math.max(1, Math.round(PRECIO_YA(x.l) * .8));
function comprarOferta(k) {
  const l = ofertasDeHoy(), x = l[k]; if (!x || l !== ofertasVistas) return abrirTienda();   // cambió el día con la tienda abierta
  const p = precioOferta(x);
  if (!x.quedan) { SON.error(); return aviso('Esa oferta se acabó<br>Mañana hay nuevas'); }
  if (S.diamantes < p) { SON.error(); return aviso('Te faltan diamantes<br>Sirve pedidos de nivel alto 💎'); }
  S.diamantes -= p; x.quedan--; S.regalos.push({ t: 'obj', c: x.c, l: x.l });
  aviso('¡Comprado!<br>Está en tu caja de regalos 🎁'); SON.une(); guardar(); dibujar(); abrirTienda(); graciasTienda(k);
}
// v3.37 (el dueño: «la tienda no puede ser tan larga»): tres pestañas (Ofertas, Ayudas, Cofres) para que quepa sin bajar.
// Las tres van en la ventana y solo se ve la elegida, así comprar algo y volver a abrir deja la misma pestaña
let pestT = '', paginaT = 0;   // paginaT: los huecos son 6; si una pestaña trae más, el botón «Más» enseña los que siguen (v3.89)
const grupoTienda = a => a.energia || !/^(cofre_|caja_elige)/.test(a.id) || /^cofre_adivino/.test(a.id) ? 'ayudas' : 'cofres';
// Solo partidas nuevas. Se canjea el cofre diario con la misma compra y el mismo límite.
const packInicial = () => S.paq.inicio && S.nivel < PAQUETES.desde;
function entrarTienda() {
  if (!packInicial() || S.tarea < 1 || S.tuto >= 0) return abrirTienda();
  guia('tienda');
  const i = TIENDA.findIndex(a => a.gratis && a.id === 'cofre_sencillo');
  if (i < 0 || yaHoy(precioTienda(i), i)) return abrirTienda();
  cartelBahia({ titulo: '¡Bienvenida a la bahía!', sello: 'Pack de inicio · Gratis', fondo: 'fest_taller' + FEST.traje(), quien: 'fiorella',
    objeto: picDe({t:'esp', id:TIENDA[i].id}), texto: '¡Te guardé tu primer cofre! En la tienda toca <b>Gratis</b>. Te espera uno cada día.',
    accion: 'Ver cofre gratis' }, () => {
      paginaT = 0;
      abrirTienda('cofres');
    });
}
function abrirTienda(t) {
  if (typeof t === 'string') { if (t !== pestT) paginaT = 0; pestT = t; }
  const arts = { ayudas: [], cofres: [] };
  TIENDA.forEach((_, i) => {
    const a = precioTienda(i), [n, ico] = yaHoy(a, i) ? ['Mañana', ''] : precioDe(a), alcanza = !yaHoy(a, i) && (a.gratis || (a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes));
    const dibujo = a.energia ? pic('icono_energia', '⚡') : picDe({ t: 'esp', id: a.id });
    const nombre = a.gratis && alcanza && packInicial() ? 'Tu cofre' : a.energia ? `+${a.energia} de energía` : ESPECIALES[a.id].nombre;
    arts[grupoTienda(a)].push(`<div class="art${a.gratis && alcanza && packInicial() ? ' primerCofre' : ''}">${dibujo}<small>${nombre}</small><button class="compra${alcanza ? '' : ' no'}" data-i="${i}">${n} ${ico}</button></div>`);
  });
  const ofs = ofertasVistas = ofertasDeHoy(), fin = new Date(); fin.setHours(24, 0, 0, 0);
  const falta = Math.max(0, fin - Date.now()), hh = Math.floor(falta / 3600e3), mm = Math.floor(falta / 60000) % 60;
  const ofertas = ofs.map((x, k) => { const o = { t: 'obj', c: x.c, l: x.l }, p = precioOferta(x), alcanza = x.quedan > 0 && S.diamantes >= p;
    return `<div class="art${x.rara ? ' rara' : ''}">${x.rara ? '<i class="etqRara">' + pz('tienda_3') + '<b>¡Rara!</b></i>' : ''}${picDe(o)}<small>${datos(o).nombre}</small>` +
      `${x.quedan ? `<span class="quedan">${pz('tienda_2')}<b>×${x.quedan}</b></span>` : pz('tienda_4', 'persiana')}<button class="compra${alcanza ? '' : ' no'}" data-o="${k}">${x.quedan ? `${p} ${pic('icono_diamante', '💎')}` : 'Mañana'}</button></div>`; }).join('');
  // v3.50: el paquete de oferta, como anuncio arriba de las ofertas (lo abre en su ventana)
  const PQ = paqueteAhora(), anuncio = PQ && !PQ.comprado ? `<button class="pqAnuncio" data-verpq>${artePaq(PQ.p)}<b>${PQ.p.nombre}</b><small>-${rebajaPaq(PQ.p)}%<br>${tiempoCorto(PQ.fin - Date.now())}</small></button>` : '';
  const pests = [...(ofs.length || anuncio ? [['ofertas', 'Ofertas']] : []), ['ayudas', 'Ayudas'], ['cofres', 'Cofres']];
  if (!pests.some(x => x[0] === pestT)) pestT = pests[0][0];
  const pag = l => { const n = Math.ceil(l.length / 6); if (paginaT >= n) paginaT = 0; return `<div class="tiendaG">${l.slice(paginaT * 6, paginaT * 6 + 6).join('')}</div>${n > 1 ? `<button class="tiMas" data-mas>${paginaT ? '‹ Volver' : 'Ver más ›'}</button>` : ''}`; };
  const hojas = { ofertas: `<div class="tiendaG">${ofertas}</div>${anuncio}<div class="secT">Se renuevan en ${hh} h ${mm} min</div>`,
    ayudas: `${pag(arts.ayudas)}<div class="nota">La energía sube de precio con cada compra del día</div>`,
    cofres: `${pag(arts.cofres)}<div class="nota">El cofre sencillo es gratis una vez al día</div>` };
  // v3.89: el colmadito de Fiorella (dibujos del dueño, css/lugares.css): cada cosa en su hueco, la etiqueta dice cuántas quedan y la persianita tapa lo agotado
  abrirLugar('tienda', 'tiendaC', ['tienda_1', 'Tienda'], `<div class="tiSaldo"><span>${S.monedas} ${monedaT()}</span><span>${S.diamantes} ${pic('icono_diamante', '💎', 'enTexto')}</span></div>
    <div class="tabs">${pests.map(([id, n]) => `<button data-tt="${id}"${id === pestT ? ' class="on"' : ''}>${pz(id === pestT ? 'tienda_5' : 'tienda_6')}<b>${n}</b></button>`).join('')}</div>
    ${pests.map(([id]) => `<div class="hojaT"${id === pestT ? '' : ' hidden'}>${hojas[id]}</div>`).join('')}`, personaE('fiorella'));
}
// Fiorella da las gracias y, si era la última, baja la persianita de ese hueco
function graciasTienda(k) {
  const v = $('panel').querySelector('.tiendaC'); celebraE(v, 1600); const x = k >= 0 && v && v.querySelectorAll('.hojaT:not([hidden]) .art')[k]?.querySelector('.persiana');
  if (x) animaP(x, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], 420, { easing: 'cubic-bezier(.5,0,.8,.5)' });
}
$('panel').addEventListener('click', e => { if (e.target.closest('[data-mas]')) { SON.toc(); paginaT = paginaT ? 0 : 1; return abrirTienda(); } const t = e.target.closest('[data-tt]'); if (!t) return; SON.toc(); abrirTienda(t.dataset.tt); });
function comprar(i, r) {
  const a = precioTienda(i), tiene = a.gratis || (a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes);
  if (yaHoy(a, i)) { SON.error(); return aviso('Ya lo tomaste hoy<br>Vuelve mañana'); }
  if (!tiene) { SON.error(); return aviso(a.monedas ? 'Te faltan monedas<br>Las ganas sirviendo pedidos' : 'Te faltan diamantes<br>Sirve pedidos de nivel alto 💎'); }
  if (a.monedas) S.monedas -= a.monedas; else if (a.diamantes) S.diamantes -= a.diamantes;
  if (a.gratis && a.id === 'cofre_sencillo') delete S.paq.inicio;
  if (a.escalera || a.porDia) S.compras[i] = (S.compras[i] || 0) + 1;
  if (a.energia) { S.energia += a.energia; recursoVuela('energia', a.energia, r); }  // v3.29: vuela desde el botón (antes, el aviso «+25 ⚡»)
  else { S.regalos.push({ t: 'esp', id: a.id }); aviso(a.gratis ? '¡Cofre gratis!<br>Está en tus regalos de Unir' : '¡Comprado!<br>Está en tu caja de regalos 🎁'); }
  SON.une(); if (a.gratis) guardar(); dibujar();
  if ($('panel').querySelector('.sinE')) $('panel').classList.remove('ver'); else { abrirTienda(); graciasTienda(); }
}
$('tienda').addEventListener('click', entrarTienda);
$('masEnergia').addEventListener('click', () => abrirTienda('ayudas'));
