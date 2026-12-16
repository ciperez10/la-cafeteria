// Sellos de la bahía. La ruta comparte el ciclo del festival y conserva los puntos y cobros de cada partida.
const costoPase = (P = paseActual()) => P.costo || PASE_ANTES;
function paseActual() {
  const p = periodo(PASE_DIAS);
  if (!S.pase || S.pase.t !== p.id) {
    const antes = S.pase; const costo = PASE_COSTO(S.nivel); S.pase = { t: p.id, pts: costo, cob: [], costo };
    if (antes) pagarOlvidados(PASE.filter((_, k) => k < Math.floor(antes.pts / costoPase(antes)) && !antes.cob.includes(k + 1)), '¡Terminó la ruta de sellos!', icono('ticket'));
  }
  return S.pase;
}
const escalonPase = () => Math.min(PASE.length, Math.floor(paseActual().pts / costoPase()));
const porCobrarPase = () => { const P = paseActual(), e = escalonPase(); return Array.from({ length: e }, (_, k) => k + 1).filter(k => !P.cob.includes(k)); };
// Las partidas guardan el tramo y su fracción en la escala original, incluso al cambiar la dificultad.
const metaTramo = (e = escalonPase()) => (META_SELLOS[e] || 0) - (META_SELLOS[e-1] || 0);
const avanceTramo = () => Math.floor((paseActual().pts / costoPase() - escalonPase()) * metaTramo() + 1e-7);
const sellosGanados = () => (META_SELLOS[escalonPase()-1] || 0) + avanceTramo();
const marcaSellos = () => escalonPase() === PASE.length ? '✓' : avanceTramo() + '/' + metaTramo();
const accesoSellos = () => !EVENTOS_EXTRA.sellos ? '' : `<button class="paAcceso" data-sellos title="Sellos de la bahía">${pic('icono_bahia_sellos','🎟️')}<b>${marcaSellos()}</b></button>`;
function sumarSellos(n) {
  if (!EVENTOS_EXTRA.sellos || S.nivel < MINI_DESDE || escalonPase() === PASE.length) return;
  const antes = escalonPase(), P = paseActual();
  const total = sellosGanados() + n, siguiente = META_SELLOS.findIndex(meta => meta > total);
  P.pts = costoPase() * (siguiente < 0 ? PASE.length : siguiente + (total - META_SELLOS[siguiente-1]) / metaTramo(siguiente));
  const b = $('panel').querySelector('.paAcceso b');
  if (b) { b.textContent = marcaSellos(); animaP(b, [{scale:'1.3'},{scale:'1'}],360); }
  if (escalonPase() > antes) { const a = $('tarjPase'); a.classList.remove('sube'); void a.offsetWidth; a.classList.add('sube'); }
  pintarSellos();
}
function pintarSellos() {
  const b = $('tarjPase'), p = periodo(PASE_DIAS);
  pintarTemporada();
  b.hidden = !EVENTOS_EXTRA.sellos || S.nivel < MINI_DESDE;
  if (b.hidden) return;
  const cobrar = porCobrarPase().length > 0, fin = escalonPase() === PASE.length;
  tarjetaBahia(b, 'sellos', marcaSellos(), fin ? 1 : avanceTramo() / metaTramo());
  const tiempo = tiempoCorto(p.fin - Date.now());
  poner('tarjPaseT', tiempo); poner('tarjPaseN', cobrar ? '!' : ''); b.classList.toggle('alerta', cobrar);
  const v = $('panel').querySelector('.e-pase');
  if (v && !v.classList.contains('temporadaV') && $('panel').classList.contains('ver')) {
    if (+v.dataset.turno !== p.id) return v.classList.contains('recargaV') ? FEST.abrir('recarga') : abrirPase();
    poner('paTiempo', tiempo);
  }
}
// La banda, Majo y el pie quedan fuera de la zona que se desplaza.
function cintaSellos(titulo = 'Sellos de la bahía') {
  return `<svg class="paCinta" viewBox="0 0 390 104" role="img" aria-label="${titulo}">
    <defs>
      <linearGradient id="paRosa" x2="0" y2="1"><stop stop-color="#ff9eae"/><stop offset=".24" stop-color="#ff607f"/><stop offset=".65" stop-color="#f92d67"/><stop offset="1" stop-color="#bb124e"/></linearGradient>
      <linearGradient id="paOro" x2="0" y2="1"><stop stop-color="#fff8bc"/><stop offset=".5" stop-color="#ffd55a"/><stop offset="1" stop-color="#ff982c"/></linearGradient>
      <path id="paCurva" d="M38 66 Q195 21 352 66"/>
      <g id="paPliegue" stroke="url(#paOro)" stroke-linejoin="round" stroke-width="3"><path fill="url(#paRosa)" d="M66 40L3 55 21 72 10 96 79 81Z"/><path fill="#aa1646" d="M79 81L36 79 53 44Z"/></g>
    </defs>
    <use href="#paPliegue"/><use href="#paPliegue" transform="translate(390) scale(-1 1)"/>
    <path fill="url(#paRosa)" stroke="url(#paOro)" stroke-width="5" d="M35 29Q195 -19 355 29Q366 32 363 43L356 74Q355 82 345 79Q195 38 45 79Q35 82 34 74L27 43Q24 32 35 29Z"/>
    <path d="M45 32Q185 -8 330 27" stroke="#fff9cf" fill="none" stroke-width="2" stroke-linecap="round"/>
    <text fill="#fff8d7" stroke="#a61940" paint-order="stroke" stroke-linejoin="round" font-weight="700" font-size="30" stroke-width="5" text-anchor="middle"><textPath href="#paCurva" startOffset="50%">${titulo}</textPath></text>
  </svg>`;
}
function dondeSellos() {
  const fila = (id, ico, nv, titulo, frase) => `<button data-jugar="${id}" ${S.nivel < nv ? 'disabled' : ''}>${pic(ico,'🎟️')}<span><b>${titulo}</b>${frase}</span><strong>${S.nivel < nv ? 'Nv. '+nv : 'Ir ›'}</strong></button>`;
  return `<div class="paModos" hidden>${fila('marea','icono_bahia_mini',MINI_DESDE,'Tesoros de la marea','Cada gota usada da un sello.')}
    ${fila('horno','fest_guante',FESTIVAL.horno,'Horno de Majo','Cada guante usado da un sello.')}
    ${fila('bolsa','fest_bolsa',FESTIVAL.isla,'Mochila del faro','Descubre niveles al unir.')}</div>`;
}
// Los dos lados se dibujan con los mismos datos que usa la comparación del candado.
function premiosRuta(r) {
  const [h, q] = r.guante ? [pic('fest_guante',''), '×'+r.guante] : r.viaje ? [pic('fest_rayo','⚡'), '+'+r.viaje] : picsPremio(r)[0];
  const usos = ESPECIALES[r.id]?.suelta?.usos;
  const nota = r.comida ? 'Nv. '+r.comida.l : r.carta ? r.carta+'★+' : usos ? usos+' usos' : '';
  return `<div class="pRegs n1"><span>${h}${nota ? `<small class="paDato">${nota}</small>` : q ? `<small>${q}</small>` : ''}</span></div>`;
}
function filaRuta({n,titulo,pts,meta,hecho,regalo,accion,vip,ver,prox}) {
  const listo = hecho || pts >= meta, valor = Math.min(meta,Math.max(0,pts));
  const marca = `<div class="pNum"><b>${titulo}</b><span><i style="width:${100*valor/meta}%"></i><strong>${hecho && valor<meta?'Recogido':valor+'/'+meta}</strong></span></div>`;
  const gratis = hecho ? `<div class="pCarta gratis hecho">${regalo}${pic('icono_tarea_lista','✓','pVisto')}</div>`
    : listo ? `<button class="pCarta gratis listo" ${accion} aria-label="Recoger premio del tramo ${n}">${regalo}<b class="pCobrar">Recoger</b></button>`
    : `<div class="pCarta gratis">${regalo}</div>`;
  return `<div class="pFila${listo?' alc':''}${prox?' prox':''}" data-n="${n}">${marca}${gratis}
    <button class="pCarta vip" ${ver} aria-label="Ver VIP del tramo ${n}">${vip}${listo ? '<b class="pCobrar">Ver VIP</b>' : ''}${pic('icono_candado','','pCandado')}</button></div>`;
}
function mostrarMuestraVIP(v, boton) {
  if (v.querySelector('.paMuestra')) return;
  if (boton.classList.contains('tpExtra')) {
    v.insertAdjacentHTML('beforeend', `<div class="paMuestra"><section role="dialog" aria-label="Cofre VIP de muestra">
      ${pic('temporada_abierto','')}<b>Cofre extra VIP</b>
      <p>Después del nivel 50, los puntos de las misiones llenarían este cofre otra vez.</p>
      <p>Vista previa · VIP aún no disponible</p>
      <button data-cerrarvip>Entendido</button></section></div>`);
    v.querySelector('[data-cerrarvip]').focus({preventScroll:true});
    return;
  }
  const viaje = v.classList.contains('recargaV'), temporada = v.classList.contains('temporadaV');
  const fila = boton.closest('.pFila,.tpFila') || v.querySelector('.pFila:has(.listo),.tpFila:has(.listo)') ||
    v.querySelector('.pFila.prox,.tpFila.sigue') || v.querySelector('.pFila:last-child,.tpFila:last-of-type');
  const n = +fila.dataset.n, k = n-1;
  const horno = v.classList.contains('guantesV');
  const base = horno ? RUTA_HORNO[k] : viaje ? RAYOS_RUTA : temporada ? RUTA_TEMPORADA[k] : { premio: PASE[k], vip: PASE_VIP[k] };
  const rotulo = r => r.guante ? (r.guante===1 ? 'Guante' : 'Guantes') : r.viaje ? (r.viaje===1 ? 'Rayo de viaje' : 'Rayos de viaje') :
    r.comida ? datos({t:'obj', ...r.comida}).nombre : r.id ? ESPECIALES[r.id].nombre :
    r.carta ? 'Una carta' : r.sobre ? (r.sobre===1 ? 'Sobre de cartas' : 'Sobres de cartas') : r.energia ? 'Energía' : 'Diamantes';
  const beneficio = horno ? 'Premio extra al usar '+base.meta+' guantes' : temporada ? 'Un premio adicional por nivel' : Array.isArray(base.vip) ? base.vip.length+' artículos en un solo premio' : base.vip.comida ? 'Alimento dos niveles más alto' : base.vip.carta ? 'Carta de 3 estrellas o más' :
    base.vip.id ? 'Un cofre con más usos' : base.vip.diamantes ? 'Cuatro veces más diamantes' :
    viaje ? 'El triple de rayos de viaje' : 'El triple de energía';
  const ficha = (r,t) => `<div><strong>${t}</strong>${Array.isArray(r) ? dibujoTemporada(r) : premiosRuta(r)}<span>${Array.isArray(r)?'Lote especial':rotulo(r)}</span></div>`;
  v.insertAdjacentHTML('beforeend', `<div class="paMuestra"><section role="dialog" aria-label="Vista previa VIP">
    ${pz('pase_8')}<b>${horno ? 'Manos al horno' : 'Premio del nivel '+n}</b>
    <div class="paCompara">${ficha(base.premio,'Gratis')}${ficha(base.vip,'VIP')}</div>
    <strong>${beneficio}</strong><p>El VIP aún no está a la venta. Puedes seguir por la ruta gratis.</p>
    <button data-cerrarvip>Entendido</button></section></div>`);
  v.querySelector('[data-cerrarvip]').focus({preventScroll:true});
}
function abrirPase() {
  if (!EVENTOS_EXTRA.sellos || S.nivel < MINI_DESDE) return;
  const P = paseActual(), e = escalonPase(), p = periodo(PASE_DIAS), cob = porCobrarPase(), ganados = sellosGanados();
  const filas = PASE.map((r, k) => filaRuta({
    n:k+1, titulo:k ? 'Reúne '+META_SELLOS[k]+' sellos' : 'Bienvenida', pts:k ? ganados : e, meta:k ? META_SELLOS[k] : 1, hecho:P.cob.includes(k+1), prox:k===e,
    regalo:premiosRuta(r), accion:`data-pase="${k+1}"`, vip:premiosRuta(PASE_VIP[k]), ver:`data-pasevip="${k+1}"`
  })).join('');
  const frase = e === PASE.length ? '¡Completaste la ruta!' : '¡Usa guantes o gotas y descubre piezas!';
  const v = abrirLugar('pase','paseV',null,`<div class="paBocadillo">${frase}</div>
    <span class="paseReloj">${icono('cronometro')}<b id="paTiempo">${tiempoCorto(p.fin-Date.now())}</b></span>
    <div class="paEtq"><b>${pic('icono_bahia_sellos','🎟️')} Sellos</b><b>Gratis</b><b>VIP</b></div>
    <div class="paseLista">${filas}</div>${dondeSellos()}
    <div class="paseProx"><button data-juegos>Jugar</button>
      <button class="paTodo" data-pasetodo ${cob.length ? '' : 'disabled'}>${cob.length ? (cob.length===1 ? 'Recoger' : 'Recoger todo')+' ('+cob.length+')' : e===PASE.length ? '¡Completado!' : '¡Al día!'}</button>
      <button data-pasevip="0">${pz('pase_8')}Ver VIP</button></div>`,
    `${cintaSellos()}${personaE('majo')}${pz('pase_9','paTesoro')}<i class="paDestello"></i>`);
  v.dataset.turno = p.id;
  const L = v.querySelector('.paseLista'), f = L.querySelector('.pCarta.listo')?.parentElement || L.querySelector('.prox') || L.lastElementChild;
  L.scrollTop = (f.previousElementSibling || f).offsetTop - 8;
}
$('tarjPase').addEventListener('click', () => { SON.toc(); abrirPase(); });
function cobrarPase(ns, rect) {
  const P = paseActual(), premios = [];
  for (const n of ns) {
    if (!PASE[n-1] || P.cob.includes(n) || n > escalonPase()) continue;
    P.cob.push(n); darPremio(PASE[n-1]); premios.push(PASE[n-1]);
  }
  if (!premios.length) return;
  guardar(); SON.monedas(); dibujar(); abrirPase(); celebraE($('panel').querySelector('.escV')); if (rect) chispas(-1, rect);
  if (premios.length === 1) {
    const r = premios[0];
    if (premioVuela(r, rect)) avisoPremio('¡Premio de la ruta!', r, rect, r.id || r.comida ? 'Está en tu caja de regalos' : '');
    return;
  }
  const suma = {};
  for (const r of premios) for (const k in RECURSO) if (r[k]) suma[k] = (suma[k] || 0) + r[k];
  premioVuela(suma, rect);
  const caja = premios.filter(r => r.id || r.comida).length, cartas = premios.filter(r => r.carta).length;
  aviso(['¡Recogiste ' + premios.length + ' premios!', caja && caja + ' en la caja de regalos', cartas && cartas + ' en el álbum'].filter(Boolean).join('<br>'));
}
$('panel').addEventListener('click', e => {
  if (e.target.closest('[data-sellos]')) { SON.toc(); return abrirPase(); }
  const v = e.target.closest('.e-pase');
  if (e.target.closest('[data-cerrarvip]')) { e.target.closest('.paMuestra').remove(); return; }
  if (v?.classList.contains('temporadaV')) return tocarTemporada(e,v);
  if (v && !v.classList.contains('recargaV') && +v.dataset.turno !== periodo(PASE_DIAS).id && !e.target.closest('.cerrar')) return abrirPase();
  const guia = e.target.closest('[data-juegos]');
  if (guia) {
    SON.toc();
    const jugar = v.classList.toggle('jugar');
    v.querySelector('.paModos').hidden = !jugar;
    v.querySelector('.paBocadillo').textContent = jugar ? '¡Un sello extra por cada nivel nuevo al unir!' : escalonPase()===PASE.length ? '¡Completaste la ruta!' : '¡Usa guantes o gotas y descubre piezas!';
    guia.textContent = jugar ? 'Premios' : 'Jugar';
    return;
  }
  const juego = e.target.closest('[data-jugar]');
  if (juego) { SON.toc(); return juego.dataset.jugar === 'marea' ? abrirMini() : FEST.abrir(juego.dataset.jugar); }
  const a = e.target.closest('[data-pase]'); if (a) return cobrarPase([+a.dataset.pase], a.getBoundingClientRect());
  const vip = e.target.closest('[data-pasevip]');
  if (vip) { SON.toc(); return mostrarMuestraVIP(v,vip); }
  const t = e.target.closest('[data-pasetodo]'); if (t && !t.disabled) return cobrarPase(porCobrarPase(), t.getBoundingClientRect());
  if (e.target.closest('[data-mseguir]')) { SON.toc(); const vuelan = premiosFase(); abrirMini(); return vuelan(); }
  const mc = e.target.closest('[data-mcomprar]');
  if (mc) {
    // v3.57: está al lado del botón grande, así que pide un segundo toque (nunca gasta diamantes sin querer)
    const listo = mc.classList.contains('pide'); clearTimeout(mc._t); mc._t = setTimeout(() => mc.classList.remove('pide'), 3500); mc.classList.add('pide');
    if (!listo) { SON.toc(); return mInfo(`¿${MINI_COMPRA.gotas} ${iconoT('gota')} por ${MINI_COMPRA.diamantes} ${pic('icono_diamante', '💎', 'enTexto')}? Toca otra vez`); }
    if (S.diamantes < MINI_COMPRA.diamantes) { SON.error(); return mInfo(`Te faltan ${MINI_COMPRA.diamantes - S.diamantes} 💎`); }
    S.diamantes -= MINI_COMPRA.diamantes; S.gotas = (S.gotas || 0) + MINI_COMPRA.gotas; SON.monedas(); guardar(); dibujar(); dibujarMini();
    clearTimeout(mc._t); mc.classList.remove('pide');   // vuelve al número enseguida, con un saltito (v3.58: el precio se quedaba pegado)
    animaP(mc.querySelector('span'), [{ transform: 'scale(.6)' }, { transform: 'scale(1.35)', offset: .45 }, { transform: 'scale(1)' }], 480);
    return mInfo(`+${MINI_COMPRA.gotas} ${iconoT('gota')} ¡A seguir uniendo!`);
  }
});

// Temporada de la bahía. Los encargos del quiosco y los de Majo tienen los mismos recibos.
$('temporadaBtn').addEventListener('click', () => { SON.toc(); abrirTemporada(); });
function navidadBahia(W) {
  const inicio = new Date(W.fin - HORAS_TEMPORADA*36e5);
  return inicio.getMonth() === 11 || FEST.traje(W);
}
function pintarTemporada() {
  const b = $('temporadaBtn');
  b.hidden = S.nivel < SEMANA_DESDE;
  if (b.hidden) return;
  const W = semanaActual(), tiempo = tiempoCorto(W.fin-Date.now()), listos = retosListos()+cofresSemana(W);
  tarjetaBahia(b, navidadBahia(W) ? 'trineo' : 'pase', '');
  poner('temporadaBtnT', tiempo); poner('temporadaBtnN', listos ? '!' : '');
  b.classList.toggle('alerta', listos > 0);
  const v = $('panel').querySelector('.temporadaV');
  if (!v || !$('panel').classList.contains('ver')) return;
  if (+v.dataset.turno !== W.fin || v.dataset.fechaTemporada !== W.hoy) return abrirTemporada();
  poner('tpReloj', tiempo);
  poner('tpDia', tiempoCorto(Math.min(periodo(1).fin,W.fin)-Date.now()));
}
const fichaTemporada = (frio, copo=false) => frio ?
  `<span class="pic tpCristal${copo?' tpCopo':''}" aria-hidden="true"></span>` :
  pic(copo?'temporada_flor':'icono_estrella',copo?'🌺':'⭐');
function barraFlores(W) {
  const n = floresSemana(W), meta = COFRE_TEMPORADA.flores, listos = cofresSemana(W);
  return `<button class="tpFlores${listos?' llena':''}" data-cofresem aria-expanded="false" aria-label="Cofre de la bahía. ${n} ${navidadBahia(W)?'copos':'flores'}. Ver premios">
    ${fichaTemporada(navidadBahia(W),true)}<span><i style="width:${Math.min(100,100*n/meta)}%"></i><b>${Math.min(n,meta)}/${meta}</b></span>
    ${pic('temporada_cofre','🎁')}<em>${listos || 'i'}</em></button>`;
}

function verCofreSemana(v,W,abierto=false) {
  const previo = v.querySelector('.tpDetalle'), boton = v.querySelector('[data-cofresem]');
  if (previo) { previo.remove(); boton.setAttribute('aria-expanded','false'); return; }
  const {puntos,premio} = COFRE_TEMPORADA, listo = cofresSemana(W)>0;
  const cosa = (id,n,t) => `<div aria-label="${n} ${t}" role="img"><b>×${n}</b>${id?pic(id,''):fichaTemporada(navidadBahia(W))}</div>`;
  boton.setAttribute('aria-expanded','true');
  v.querySelector('.tpPie').insertAdjacentHTML('afterbegin',`<section class="tpDetalle" role="dialog" aria-label="${abierto?'Premios recogidos':'Contenido del cofre'}">
    <div class="tpContenido">${cosa('',puntos,'puntos')}${cosa('icono_energia',premio.energia,'de energía')}${cosa(premio.id,1,'caja sorpresa')}</div>
    ${abierto?'<button data-cerrarcofre>Listo</button>':listo?'<button data-abrircofre>Abrir cofre</button>':''}</section>`);
  animaP(v.querySelector('.tpDetalle'),[{scale:'.9',opacity:.25},{scale:'1.03',offset:.7},{scale:'1',opacity:1}],230);
}
// Un artículo grande o un grupo de dos o tres, sin repetir la descripción de cada artículo.
function dibujoTemporada(r) {
  const lote = [].concat(r);
  return `<span class="tpLote n${lote.length}">${lote.map(p => {
    const [img,num] = picsPremio(p)[0];
    return img+(num && num!=='+1' ? `<b>×${num.slice(1)}</b>` : '');
  }).join('')}</span>`;
}
function abrirTemporada(conservar = false, puntosAntes) {
  if (S.nivel < SEMANA_DESDE) return;
  const W = semanaActual(), hoy = diaSemana(), frio = navidadBahia(W);
  const sello = `<span class="tpSello">${fichaTemporada(frio)}</span>`;
  const prox = RUTA_TEMPORADA.findIndex(r => r.pts > W.pts);
  const kMeta = prox < 0 ? RUTA_TEMPORADA.length-1 : prox;
  const anterior = RUTA_TEMPORADA[kMeta-1]?.pts || 0, fin = RUTA_TEMPORADA[kMeta].pts - anterior;
  const avance = Math.min(W.pts - anterior,fin);
  const filas = RUTA_TEMPORADA.map(({pts,premio,vip},k) => {
    const hecho = W.cob.includes(k), listo = W.pts >= pts && !hecho;
    return `<div data-n="${k+1}" class="tpFila${prox===k?' sigue':''}${W.pts>=pts?' alcanza':''}">
      <button class="tpGratis${listo?' listo':''}${hecho?' cobrado':''}" data-tpremio="${k}" aria-label="${hecho?'Recogido':listo?'Recoger':'Gratis'} · Nivel ${k+1} · ${textoPremio(premio)}">
        ${dibujoTemporada(premio)}${hecho ? '<i class="tpHecho"></i>' : ''}</button>
      <span class="tpMarca"><b>${k+1}</b></span>
      <button class="tpVIP" data-tvip aria-label="Ver VIP del nivel ${k+1}"><i class="tpHalo"></i>${dibujoTemporada(vip)}${pic('icono_candado','','tpCandado')}</button>
    </div>`;
  }).join('');
  // Primero lo que se puede cobrar, luego la escalera de pedidos y los demás retos por cercanía.
  const misiones = SEMANA_RETOS.slice(0,hoy+1).flatMap((dia,d) => dia.map((_,k) => {
    const [tipo,meta,pts] = retoDe(W,d,k), valor = Math.min(meta,W.c[tipo]||0);
    const hecho = retoHecho(W,d,k), listo = !hecho && valor >= meta;
    const orden = hecho ? 4 : listo ? 0 : tipo==='servir' ? 1 : tipo==='dias' ? 3 : 2;
    return {d,k,hecho,listo,tipo,meta,pts,valor,orden};
  }));
  misiones.sort((a,b) => a.orden-b.orden || (a.orden===1 ? a.meta-b.meta : b.valor/b.meta-a.valor/a.meta));
  const retos = misiones.map(({d,k,hecho,listo,tipo,meta,pts,valor}) => {
    return `<button class="tpFicha${listo?' listo':''}" data-treto="${10*d+k}" ${!listo?'disabled':''}>
      ${pic(frio?'temporada_majo':'majo','Majo')}<span>${SEMANA_TXT[tipo](meta)}</span>
      <strong><i style="width:${valor/meta*100}%"></i><em>${valor}/${meta}</em></strong>
      ${hecho ? pic('icono_tarea_lista','✓','tpListo') : `<small><span class="tpPuntos">${sello}<span class="tpValor">${pts}</span></span>${fichaTemporada(frio,true)}</small>`}
    </button>`;
  }).join('');
  const old = $('panel').querySelector('.temporadaV'), y = old?.querySelector('.paseLista').scrollTop, x = old?.querySelector('.tpRetos').scrollLeft;
  const titulo = frio ? 'Navidad en la bahía' : 'Temporada del sol';
  const v = abrirLugar('pase','paseV temporadaV'+(frio?' invierno':''), null,
    `<div class="paNoche" style="background-image:url('${archivoDe(frio?'temporada_navidad':'fest_taller')}')" aria-hidden="true"><span class="tpBrisa"></span>${frio?'<i class="tpLucero"></i><i class="tpLucero"></i><i class="tpLucero"></i>':''}</div>${frio?'<div class="tpCorona">'+titulo+'</div>':cintaSellos(titulo)}
    <span class="paseReloj">${icono('cronometro')}<b id="tpReloj"></b></span>
    <div class="tpEtiquetas"><b><span>Gratis</span></b><button data-tvip aria-label="Pase VIP. Desbloquear aún no disponible"><span>Pase VIP</span><small>Desbloquear</small></button></div>
    <div class="tpAvance" role="status">${sello}<i style="width:${100*avance/fin}%"></i><b>${avance}/${fin}</b><span class="tpMarca" aria-label="Nivel ${kMeta+1}"><b>${kMeta+1}</b></span></div>
    <div class="paseLista">${filas}
    <button class="tpExtra" data-tvip><strong>Cofre extra VIP<small>Vista previa</small></strong>${pic('temporada_abierto','🎁')}${pic('icono_candado','','tpCandado')}</button></div>
    <div class="tpPie"><div class="tpTiempo">${periodo(1).fin<W.fin?'Nuevas misiones en':'Termina en'} <b id="tpDia"></b></div>
    ${barraFlores(W)}<div class="tpRetos">${retos}</div></div>`);
  v.dataset.turno = W.fin; v.dataset.fechaTemporada = W.hoy;
  pintarTemporada();
  const l = v.querySelector('.paseLista'), meta = l.querySelector('.listo')?.parentElement || l.querySelector('.sigue') || l.lastElementChild;
  l.scrollTop = conservar ? y : meta.offsetTop + meta.offsetHeight - l.clientHeight + 10;
  if (conservar) v.querySelector('.tpRetos').scrollLeft = x;
  if (puntosAntes < W.pts) {
    const nuevas = [...l.querySelectorAll('.alcanza')].filter(f => RUTA_TEMPORADA[f.dataset.n-1].pts > puntosAntes);
    nuevas.forEach((f,i) => {
      f.style.setProperty('--demoraTramo', i * 460 + 'ms');
      f.classList.add('tpNueva');
    });
    const ultima = nuevas.at(-1);
    if (ultima) l.scrollTop = Math.max(ultima.offsetTop + ultima.offsetHeight - l.clientHeight + 6, Math.min(l.scrollTop, ultima.offsetTop));
  }
  return v;
}
// Consultar un cofre o una caja no crea objetos ni decide el contenido de la caja.
function detalleTemporada(v, premio, texto) {
  const id = premio?.id, caja = ESPECIALES[id], t = caja?.suelta;
  const opciones = t ? t.tabla.map(x => {
    const o = {t:'esp',id:x.id};
    return `<span title="${datos(o).nombre}">${picDe(o)}<strong>${x.p.toFixed(1).replace('.',',')}%</strong></span>`;
  }).join('') : '';
  const eleccion = id === 'caja_elige';
  const cuerpo = t ? `<p>Objetos que contiene · ${t.usos}</p><b>Puede dar</b><div class="tpOpciones">${opciones}</div>` :
    eleccion ? '<p>Elige uno de tres objetos al abrir la caja en Unir. Las opciones dependen de tus pedidos.</p>' : '';
  v.insertAdjacentHTML('beforeend',`<div class="paMuestra tpConsulta"><section role="dialog" aria-label="Detalle del premio">
    <div class="tpCorona">${caja?.nombre || 'Premio de temporada'}</div>
    ${dibujoTemporada(premio)}${cuerpo}<p>${texto}</p><button data-cerrarvip>OK</button></section></div>`);
  v.querySelector('[data-cerrarvip]').focus({preventScroll:true});
}
function tocarTemporada(e,v) {
  const b = e.target.closest('button');
  if (v.querySelector('.paMuestra')) return;
  const W = semanaActual();
  if (+v.dataset.turno !== W.fin || v.dataset.fechaTemporada !== W.hoy) return abrirTemporada();
  if (v.querySelector('.tpDetalle') && !e.target.closest('[data-abrircofre]')) {
    verCofreSemana(v,W);
    if (!b?.hasAttribute('data-tvip')) return;
  }
  if (!b || b.disabled || b.classList.contains('cerrar')) return;
  v.querySelector('.tpAviso')?.remove();
  if (b.hasAttribute('data-tvip')) {
    const n = +b.closest('.tpFila')?.dataset.n;
    if (!n) return mostrarMuestraVIP(v,b);
    const fila = RUTA_TEMPORADA[n-1], txt = (W.pts<fila.pts ? 'Alcanza el nivel '+n+'. ' : '')+'El pase VIP aún no está disponible.';
    if (fila.vip.id) return detalleTemporada(v,fila.vip,txt);
    const globo = document.createElement('div');
    globo.className='tpAviso'; globo.textContent=txt; globo.setAttribute('role','status');
    const l=v.querySelector('.paseLista');
    globo.style.top=(l.offsetTop + b.parentElement.offsetTop - l.scrollTop + 5)+'px';
    v.append(globo);
    const quitar=()=>{globo.remove();l.removeEventListener('scroll',quitar);};
    l.addEventListener('scroll',quitar);
    setTimeout(quitar,3100);
    return;
  }
  const r = b.getBoundingClientRect();
  const antes = W.pts;
  if (b.hasAttribute('data-cofresem')) { SON.toc(); return verCofreSemana(v,W); }
  if (b.hasAttribute('data-abrircofre')) {
    if (!b.isConnected || !tomarCofreSemana(W)) return;
    SON.nivel(); dibujar();
    const nuevo = abrirTemporada(true,antes);
    verCofreSemana(nuevo,W,true); celebraE(nuevo); chispas(-1,r);
    const iconos = nuevo.querySelectorAll('.tpContenido .pic');
    recursoVuela('energia',COFRE_TEMPORADA.premio.energia,iconos[1].getBoundingClientRect());
    vuela(fichaTemporada(navidadBahia(W)),iconos[0].getBoundingClientRect(),nuevo.querySelector('.tpAvance').getBoundingClientRect(),{dur:520,arco:50,tam:34});
    return;
  }
  let premio;
  if (b.hasAttribute('data-treto')) {
    const clave = +b.dataset.treto, d = Math.floor(clave/10), k = clave%10;
    if (!tomarReto(W,d,k)) return;
    vuela(fichaTemporada(navidadBahia(W),true),r,v.querySelector('.tpFlores>.pic').getBoundingClientRect(),{dur:450,arco:32,tam:26});
    vuela(fichaTemporada(navidadBahia(W)),r,v.querySelector('.tpAvance').getBoundingClientRect(),{dur:480,arco:50,tam:30});
  } else if (b.hasAttribute('data-tpremio')) {
    const k = +b.dataset.tpremio;
    const fila = RUTA_TEMPORADA[k];
    if (W.cob.includes(k)) return detalleTemporada(v,fila.premio,'Ya recogiste este premio.');
    if (W.pts < fila.pts) return detalleTemporada(v,fila.premio,'Alcanza el nivel '+(k+1)+' para recogerlo.');
    if (!tomarPremioSemana(W,k)) return;
    premio = RUTA_TEMPORADA[k].premio;
  } else return;
  guardar(); SON.monedas(); chispas(-1,r); dibujar();
  if (!premio) return abrirTemporada(true,antes);
  b.classList.remove('listo'); b.classList.add('cobrado');
  b.setAttribute('aria-label',b.getAttribute('aria-label').replace('Recoger','Recogido'));
  b.insertAdjacentHTML('beforeend','<i class="tpHecho"></i>');
  animaP(b.lastElementChild,[{scale:'.3',opacity:0},{scale:'1.19'},{scale:'.94'},{scale:'1'}],380);
  if (premioVuela(premio,r)) aviso(premio.sobre?'¡Sobre en el álbum!':'¡En tu caja de regalos!');
}
