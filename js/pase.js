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
const accesoSellos = () => `<button class="paAcceso" data-sellos title="Sellos de la bahía">${pic('icono_bahia_sellos','🎟️')}<b>${marcaSellos()}</b></button>`;
function sumarSellos(n) {
  if (S.nivel < MINI_DESDE || escalonPase() === PASE.length) return;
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
  b.hidden = S.nivel < MINI_DESDE;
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
  const [h, q] = r.viaje ? [pic('fest_rayo','⚡'), '+'+r.viaje] : picsPremio(r)[0];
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
  const viaje = v.classList.contains('recargaV'), temporada = v.classList.contains('temporadaV');
  const fila = boton.closest('.pFila,.tpFila') || v.querySelector('.pFila:has(.listo),.tpFila:has(.listo)') ||
    v.querySelector('.pFila.prox,.tpFila.sigue') || v.querySelector('.pFila:last-child,.tpFila:last-child');
  const n = +fila.dataset.n, k = n-1;
  const base = viaje ? RAYOS_RUTA : temporada ? SEMANA_PREMIOS[k] : { premio: PASE[k], vip: PASE_VIP[k] };
  const rotulo = r => r.viaje ? (r.viaje===1 ? 'Rayo de viaje' : 'Rayos de viaje') :
    r.comida ? datos({t:'obj', ...r.comida}).nombre : r.id ? ESPECIALES[r.id].nombre :
    r.carta ? 'Una carta' : r.energia ? 'Energía' : 'Diamantes';
  const beneficio = base.vip.comida ? 'Alimento dos niveles más alto' : base.vip.carta ? 'Carta de 3 estrellas o más' :
    base.vip.id ? 'Un cofre con más usos' : base.vip.diamantes ? 'Cuatro veces más diamantes' :
    viaje ? 'El triple de rayos de viaje' : 'El triple de energía';
  const ficha = (r,t) => `<div><strong>${t}</strong>${premiosRuta(r)}<span>${rotulo(r)}</span></div>`;
  v.insertAdjacentHTML('beforeend', `<div class="paMuestra"><section role="dialog" aria-label="Vista previa VIP">
    ${pz('pase_8')}<b>Premio del nivel ${n}</b>
    <div class="paCompara">${ficha(base.premio,'Gratis')}${ficha(base.vip,'VIP')}</div>
    <strong>${beneficio}</strong><p>El VIP aún no está a la venta. Puedes seguir por la ruta gratis.</p>
    <button data-cerrarvip>Entendido</button></section></div>`);
  v.querySelector('[data-cerrarvip]').focus({preventScroll:true});
}
function abrirPase() {
  if (S.nivel < MINI_DESDE) return;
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

// Temporada de la bahía. Las dos vistas usan la misma semana y el mismo registro de premios.
$('temporadaBtn').addEventListener('click', () => { SON.toc(); abrirTemporada(); });
function pintarTemporada() {
  const b = $('temporadaBtn');
  b.hidden = S.nivel < SEMANA_DESDE;
  if (b.hidden) return;
  const p = periodo(7), tiempo = tiempoCorto(p.fin - Date.now()), listos = retosListos() + cofresSemana(semanaActual());
  tarjetaBahia(b, 'pase' + FEST.traje(p), '');
  poner('temporadaBtnT', tiempo); poner('temporadaBtnN', listos ? '!' : '');
  b.classList.toggle('alerta', listos > 0);
  const v = $('panel').querySelector('.temporadaV');
  if (!v || !$('panel').classList.contains('ver')) return;
  if (+v.dataset.turno !== p.id || +v.dataset.diaActual !== diaSemana()) return abrirTemporada();
  poner('tpReloj', tiempo);
  poner('tpDia', tiempoCorto(periodo(1).fin - Date.now()));
}
function barraFlores(W) {
  const n = floresSemana(W), meta = COFRE_TEMPORADA.flores, listos = cofresSemana(W);
  return `<button class="tpFlores${listos?' llena':''}" data-cofresem aria-expanded="false" aria-label="Cofre de la bahía. ${n} flores. Ver premios">
    ${pic('temporada_flor','🌺')}<span><i style="width:${Math.min(100,100*n/meta)}%"></i><b>${Math.min(n,meta)}/${meta}</b></span>
    ${pic('temporada_cofre','🎁')}<em>${listos || 'i'}</em></button>`;
}
function verCofreSemana(v,W,abierto=false) {
  const previo = v.querySelector('.tpDetalle'), boton = v.querySelector('[data-cofresem]');
  if (previo) { previo.remove(); boton.setAttribute('aria-expanded','false'); return; }
  const {flores,puntos,premio} = COFRE_TEMPORADA, falta = flores - floresSemana(W);
  const titulo = abierto ? '¡Cofre abierto!' : 'Cofre de la bahía';
  const nota = abierto ? 'La caja sorpresa está en tus regalos.' : falta <= 0 ? `Cada ${flores} flores puedes abrir otro.` :
    falta===1 ? '¡Solo te falta una flor!' : 'Te faltan '+falta+' flores. Solo las dan las misiones.';
  const cosa = (icono,n,t) => `<div><b>×${n}</b>${icono}<span>${t}</span></div>`;
  boton.setAttribute('aria-expanded','true');
  v.querySelector('.tpPie').insertAdjacentHTML('afterbegin',`<section class="tpDetalle" role="dialog" aria-label="${titulo}">
    ${pic(abierto?'temporada_abierto':'temporada_cofre','🎁','tpTesoro')}<strong>${titulo}</strong>
    <button data-cerrarcofre aria-label="Cerrar detalle del cofre">×</button>
    <div class="tpContenido">${cosa(pic('bahia_estrella','⭐'),puntos,'Puntos')}${cosa(pic('icono_energia','⚡'),premio.energia,'Energía')}${cosa(pic('temporada_caja','🎁'),1,'Sorpresa')}</div>
    <p>${nota}</p>${!abierto && falta<=0?'<button data-abrircofre>Abrir cofre</button>':abierto?'<button data-cerrarcofre>¡Genial!</button>':''}</section>`);
  animaP(v.querySelector('.tpDetalle'),[{scale:'.9',opacity:.25},{scale:'1.03',offset:.7},{scale:'1',opacity:1}],230);
}
function abrirTemporada(d, conservar = false) {
  if (S.nivel < SEMANA_DESDE) return;
  const W = semanaActual(), p = periodo(7), hoy = diaSemana(), frio = FEST.traje(p);
  const pendiente = dia => SEMANA_RETOS[dia].some((_,k) => !retoHecho(W,dia,k) && retoCumplido(W,dia,k));
  const primero = SEMANA_RETOS.findIndex((_,i) => i <= hoy && pendiente(i));
  if (d == null) d = primero < 0 ? hoy : primero;
  const prox = SEMANA_PREMIOS.findIndex(r => r.pts > W.pts);
  const fin = SEMANA_PREMIOS[prox < 0 ? SEMANA_PREMIOS.length - 1 : prox].pts;
  const filas = SEMANA_PREMIOS.map(({pts,premio,vip},k) => {
    const hecho = W.cob.includes(k), listo = W.pts >= pts && !hecho;
    return `<div data-n="${k+1}" class="tpFila${prox===k?' sigue':''}${W.pts>=pts?' alcanza':''}">
      <button class="tpGratis${listo?' listo':''}" data-tpremio="${k}" ${hecho?'disabled':''} aria-label="Premio gratis de ${pts} puntos">
        ${premiosRuta(premio)}${hecho ? pic('icono_tarea_lista','✓','tpHecho') : listo ? '<b>Recoger</b>' : ''}</button>
      <span class="tpMarca"><b>${k+1}</b><small>${pts} pts</small></span>
      <button class="tpVIP" data-tvip aria-label="Ver premio VIP ${k+1}">${premiosRuta(vip)}${pic('icono_candado','','tpCandado')}</button>
    </div>`;
  }).join('');
  const dias = SEMANA_RETOS.map((_,i) => `<button data-tdia="${i}" ${i>hoy?'disabled':''} aria-label="Día ${i+1}" aria-pressed="${i===d}">${i+1}${i<=hoy && pendiente(i)?'<i></i>':''}</button>`).join('');
  const retos = SEMANA_RETOS[d].map((_,k) => {
    const [tipo,meta,pts] = retoDe(W,d,k), valor = Math.min(meta,W.c[tipo]||0);
    const hecho = retoHecho(W,d,k), listo = !hecho && valor >= meta;
    return `<button class="tpFicha${listo?' listo':''}" data-treto="${k}" ${!listo?'disabled':''}>
      ${picReto(tipo)}<span>${SEMANA_TXT[tipo](meta)}</span>
      <strong><i style="width:${valor/meta*100}%"></i><em>${valor}/${meta}</em></strong>
      ${hecho ? '<b>✓ Listo</b>' : listo ? '<b>Recoger</b>' : `<small>${pic('bahia_estrella','⭐')}${pts} ${pic('temporada_flor','🌺')}1</small>`}
    </button>`;
  }).join('');
  const old = $('panel').querySelector('.temporadaV'), y = old?.querySelector('.paseLista').scrollTop, x = old?.querySelector('.tpRetos').scrollLeft;
  const titulo = frio ? 'Navidad en la bahía' : 'Temporada de sol';
  const v = abrirLugar('pase','paseV temporadaV'+(frio?' invierno':''), null,
    `<div class="paNoche" style="background-image:url('${archivoDe('fest_taller'+frio)}')"></div>${cintaSellos(titulo)}
    <span class="paseReloj">${icono('cronometro')}<b id="tpReloj"></b></span>
    <div class="tpEtiquetas"><b>Gratis</b>${pic('icono_bahia_pase'+frio,'🎟️')}<button data-tvip>Ver pase VIP</button></div>
    <div class="tpAvance">${pic('bahia_estrella','⭐')}<i style="width:${Math.min(100,100*W.pts/fin)}%"></i><b>${prox<0?'¡Temporada completa!':W.pts+' / '+fin+' puntos'}</b></div>
    <div class="paseLista">${filas}</div>
    <div class="tpPie"><div class="tpDias"><b>Día</b>${dias}</div>
    <div class="tpTiempo">${hoy===6?'Fin de temporada':'Nuevas misiones en'} <b id="tpDia"></b></div>
    ${barraFlores(W)}<div class="tpRetos">${retos}</div></div>`);
  v.dataset.turno = p.id; v.dataset.diaActual = hoy; v.dataset.dia = d;
  pintarTemporada();
  const l = v.querySelector('.paseLista'), meta = l.querySelector('.listo')?.parentElement || l.querySelector('.sigue') || l.lastElementChild;
  l.scrollTop = conservar ? y : meta.offsetTop - 10;
  if (conservar) v.querySelector('.tpRetos').scrollLeft = x;
  return v;
}
function tocarTemporada(e,v) {
  const b = e.target.closest('button');
  if (!b || b.disabled || b.classList.contains('cerrar')) return;
  if (+v.dataset.turno !== periodo(7).id || +v.dataset.diaActual !== diaSemana()) return abrirTemporada();
  if (b.hasAttribute('data-tvip')) { v.querySelector('.tpDetalle')?.remove(); v.querySelector('[data-cofresem]').setAttribute('aria-expanded','false'); return mostrarMuestraVIP(v,b); }
  if (b.hasAttribute('data-tdia')) { SON.toc(); return abrirTemporada(+b.dataset.tdia); }
  const W = semanaActual(), d = +v.dataset.dia, r = b.getBoundingClientRect();
  if (b.matches('[data-cofresem],[data-cerrarcofre]')) { SON.toc(); return verCofreSemana(v,W); }
  if (b.hasAttribute('data-abrircofre')) {
    if (!b.isConnected || !tomarCofreSemana(W)) return;
    SON.nivel(); dibujar();
    const nuevo = abrirTemporada(d,true);
    verCofreSemana(nuevo,W,true); celebraE(nuevo); chispas(-1,r);
    const iconos = nuevo.querySelectorAll('.tpContenido .pic');
    recursoVuela('energia',COFRE_TEMPORADA.premio.energia,iconos[1].getBoundingClientRect());
    vuela(pic('bahia_estrella','⭐'),iconos[0].getBoundingClientRect(),nuevo.querySelector('.tpAvance').getBoundingClientRect(),{dur:520,arco:50,tam:34});
    return;
  }
  let premio;
  if (b.hasAttribute('data-treto')) {
    const k = +b.dataset.treto;
    if (!tomarReto(W,d,k)) return;
    vuela(pic('temporada_flor','🌺'),r,v.querySelector('.tpFlores>.pic').getBoundingClientRect(),{dur:450,arco:32,tam:26});
    vuela(pic('bahia_estrella','⭐'),r,v.querySelector('.tpAvance').getBoundingClientRect(),{dur:480,arco:50,tam:30});
  } else if (b.hasAttribute('data-tpremio')) {
    const k = +b.dataset.tpremio;
    if (W.pts < SEMANA_PREMIOS[k].pts) return aviso('Te faltan '+(SEMANA_PREMIOS[k].pts-W.pts)+' puntos');
    if (!tomarPremioSemana(W,k)) return;
    premio = SEMANA_PREMIOS[k].premio;
  } else return;
  guardar(); SON.monedas(); chispas(-1,r); dibujar(); abrirTemporada(d,true);
  if (premio && premioVuela(premio,r)) avisoPremio('¡Premio de temporada!',premio,true);
}
