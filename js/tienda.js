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
const precioOferta = x => Math.max(1, Math.round(1.6 ** (x.l - 1) * (x.rara ? 2 : 1)));
function comprarOferta(k) {
  const l = ofertasDeHoy(), x = l[k]; if (!x || l !== ofertasVistas) return abrirTienda();   // cambió el día con la tienda abierta
  const p = precioOferta(x);
  if (!x.quedan) { SON.error(); return aviso('Esa oferta se acabó<br>Mañana hay nuevas'); }
  if (S.diamantes < p) { SON.error(); return aviso('Te faltan diamantes<br>Sirve pedidos de nivel alto 💎'); }
  S.diamantes -= p; x.quedan--; S.regalos.push({ t: 'obj', c: x.c, l: x.l });
  aviso('¡Comprado!<br>Está en tu caja de regalos 🎁'); SON.une(); guardar(); dibujar(); abrirTienda();
}
// v3.37 (el dueño: «la tienda no puede ser tan larga»): tres pestañas (Ofertas, Ayudas, Cofres) para que quepa sin bajar.
// Las tres van en la ventana y solo se ve la elegida, así comprar algo y volver a abrir deja la misma pestaña
let pestT = '';
const grupoTienda = a => a.energia || !/^(cofre_|caja_elige)/.test(a.id) || /^cofre_adivino/.test(a.id) ? 'ayudas' : 'cofres';
function abrirTienda(t) {
  if (typeof t === 'string') pestT = t;
  const arts = { ayudas: '', cofres: '' };
  TIENDA.forEach((_, i) => {
    const a = precioTienda(i), [n, ico] = yaHoy(a, i) ? ['Mañana', ''] : precioDe(a), alcanza = !yaHoy(a, i) && (a.gratis || (a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes));
    const dibujo = a.energia ? pic('icono_energia', '⚡') : picDe({ t: 'esp', id: a.id });
    const nombre = a.energia ? `+${a.energia} de energía` : ESPECIALES[a.id].nombre;
    arts[grupoTienda(a)] += `<div class="art">${dibujo}<small>${nombre}</small><button class="compra${alcanza ? '' : ' no'}" data-i="${i}">${n} ${ico}</button></div>`;
  });
  const ofs = ofertasVistas = ofertasDeHoy(), fin = new Date(); fin.setHours(24, 0, 0, 0);
  const falta = Math.max(0, fin - Date.now()), hh = Math.floor(falta / 3600e3), mm = Math.floor(falta / 60000) % 60;
  const ofertas = ofs.map((x, k) => { const o = { t: 'obj', c: x.c, l: x.l }, p = precioOferta(x), alcanza = x.quedan > 0 && S.diamantes >= p;
    return `<div class="art${x.rara ? ' rara' : ''}">${x.rara ? '<i class="etqRara">¡Rara!</i>' : ''}${picDe(o)}<small>${datos(o).nombre}</small>` +
      `<span class="quedan">${x.quedan ? `Quedan ${x.quedan}` : 'Agotada'}</span><button class="compra${alcanza ? '' : ' no'}" data-o="${k}">${x.quedan ? `${p} ${pic('icono_diamante', '💎')}` : 'Mañana'}</button></div>`; }).join('');
  // v3.50: el paquete de oferta, como anuncio arriba de las ofertas (lo abre en su ventana)
  const PQ = paqueteAhora(), anuncio = PQ && !PQ.comprado ? `<button class="pqAnuncio" data-verpq>${artePaq(PQ.p)}<b>${PQ.p.nombre}</b><small>-${rebajaPaq(PQ.p)}% · ${tiempoCorto(PQ.fin - Date.now())}</small></button>` : '';
  const pests = [...(ofs.length || anuncio ? [['ofertas', 'Ofertas']] : []), ['ayudas', 'Ayudas'], ['cofres', 'Cofres']];
  if (!pests.some(x => x[0] === pestT)) pestT = pests[0][0];
  const hojas = { ofertas: `${anuncio}<div class="secT">Se renuevan en ${hh} h ${mm} min</div><div class="tiendaG">${ofertas}</div>`,
    ayudas: `<div class="tiendaG">${arts.ayudas}</div><div class="nota">La energía sube de precio con cada compra del día</div>`,
    cofres: `<div class="tiendaG">${arts.cofres}</div><div class="nota">El cofre sencillo es gratis una vez al día</div>` };
  $('panel').innerHTML = `<div class="caja tiendaC"><button class="cerrar" title="Cerrar">✕</button>${tituloV('tienda', 'Tienda')}${arteV('tienda')}
    <div class="sub">Tienes ${S.monedas} ${monedaT()} y ${S.diamantes} ${pic('icono_diamante', '💎', 'enTexto')}</div>
    <div class="tabs">${pests.map(([id, n]) => `<button data-tt="${id}"${id === pestT ? ' class="on"' : ''}>${n}</button>`).join('')}</div>
    ${pests.map(([id]) => `<div class="hojaT"${id === pestT ? '' : ' hidden'}>${hojas[id]}</div>`).join('')}</div>`;
  $('panel').classList.add('ver');
}
$('panel').addEventListener('click', e => { const t = e.target.closest('[data-tt]'); if (!t) return; SON.toc(); abrirTienda(t.dataset.tt); });
function comprar(i, r) {
  const a = precioTienda(i), tiene = a.gratis || (a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes);
  if (yaHoy(a, i)) { SON.error(); return aviso('Ya lo tomaste hoy<br>Vuelve mañana'); }
  if (!tiene) { SON.error(); return aviso(a.monedas ? 'Te faltan monedas<br>Las ganas sirviendo pedidos' : 'Te faltan diamantes<br>Sirve pedidos de nivel alto 💎'); }
  if (a.monedas) S.monedas -= a.monedas; else if (a.diamantes) S.diamantes -= a.diamantes;
  if (a.escalera || a.porDia) S.compras[i] = (S.compras[i] || 0) + 1;
  if (a.energia) { S.energia += a.energia; recursoVuela('energia', a.energia, r); }  // v3.29: vuela desde el botón (antes, el aviso «+25 ⚡»)
  else { S.regalos.push({ t: 'esp', id: a.id }); aviso('¡Comprado!<br>Está en tu caja de regalos 🎁'); }
  SON.une(); dibujar();
  if ($('panel').querySelector('.sinE')) $('panel').classList.remove('ver'); else abrirTienda();
}
$('tienda').addEventListener('click', abrirTienda);
$('masEnergia').addEventListener('click', () => abrirTienda('ayudas'));
