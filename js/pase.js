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
const marcaSellos = () => escalonPase() === PASE.length ? '✓' : paseActual().pts % costoPase() + '/' + costoPase();
const accesoSellos = () => `<button class="paAcceso" data-sellos title="Sellos de la bahía">${pic('icono_bahia_sellos','🎟️')}<b>${marcaSellos()}</b></button>`;
function sumarSellos(n) {
  if (S.nivel < MINI_DESDE || escalonPase() === PASE.length) return;
  const antes = escalonPase(), P = paseActual();
  P.pts = Math.min(PASE.length * costoPase(), P.pts + n);
  const b = $('panel').querySelector('.paAcceso b');
  if (b) { b.textContent = marcaSellos(); animaP(b, [{scale:'1.3'},{scale:'1'}],360); }
  if (escalonPase() > antes) { const a = $('tarjPase'); a.classList.remove('sube'); void a.offsetWidth; a.classList.add('sube'); }
  pintarSellos();
}
function pintarSellos() {
  const b = $('tarjPase'), p = periodo(PASE_DIAS);
  b.hidden = S.nivel < MINI_DESDE;
  if (b.hidden) return;
  const cobrar = porCobrarPase().length > 0, fin = escalonPase() === PASE.length;
  tarjetaBahia(b, 'sellos', marcaSellos(), fin ? 1 : paseActual().pts % costoPase() / costoPase());
  const tiempo = tiempoCorto(p.fin - Date.now());
  poner('tarjPaseT', tiempo); poner('tarjPaseN', cobrar ? '!' : ''); b.classList.toggle('alerta', cobrar);
  const v = $('panel').querySelector('.e-pase');
  if (v && $('panel').classList.contains('ver')) {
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
  return `<div class="paModos" hidden>${fila('marea','icono_bahia_mini',MINI_DESDE,'Tesoros de la marea','+'+SELLOS.gota+' por gota al sacar piezas.')}
    ${fila('horno','fest_guante',FESTIVAL.horno,'Horno de Majo','+'+SELLOS.guante+' por guante al hornear.')}
    ${fila('bolsa','fest_bolsa',FESTIVAL.isla,'Mochila del faro','Une los hallazgos del viaje.')}</div>`;
}
function premiosRuta(r) {
  const l = picsPremio(r);
  return `<div class="pRegs n${l.length}">${l.map(([h,q])=>`<span>${h}${q ? `<small>${q}</small>` : ''}</span>`).join('')}</div>`;
}
function filaRuta({n,titulo,pts,meta,hecho,regalo,accion,vip,ver,prox}) {
  const listo = hecho || pts >= meta, valor = Math.min(meta,Math.max(0,pts));
  const marca = `<div class="pNum"><b>${titulo}</b><span><i style="width:${100*valor/meta}%"></i><strong>${hecho && valor<meta?'Recogido':valor+'/'+meta}</strong></span></div>`;
  const gratis = hecho ? `<div class="pCarta gratis hecho">${regalo}${pic('icono_tarea_lista','✓','pVisto')}</div>`
    : listo ? `<button class="pCarta gratis listo" ${accion} aria-label="Recoger premio del tramo ${n}">${regalo}<b class="pCobrar">Recoger</b></button>`
    : `<div class="pCarta gratis">${regalo}</div>`;
  return `<div class="pFila${listo?' alc':''}${prox?' prox':''}" data-n="${n}">${marca}${gratis}
    <button class="pCarta vip" ${ver} aria-label="Ver VIP del tramo ${n}">${vip}${pic('icono_candado','','pCandado')}</button></div>`;
}
function abrirPase() {
  if (S.nivel < MINI_DESDE) return;
  const P = paseActual(), e = escalonPase(), p = periodo(PASE_DIAS), cob = porCobrarPase(), c = costoPase();
  const filas = PASE.map((r, k) => filaRuta({
    n:k+1, titulo:'Tramo '+(k+1), pts:P.pts-k*c, meta:c, hecho:P.cob.includes(k+1), prox:k===e,
    regalo:premiosRuta(r), accion:`data-pase="${k+1}"`, vip:premiosRuta(PASE_VIP[k]), ver:`data-pasevip="${k+1}"`
  })).join('');
  const frase = e === PASE.length ? '¡Completaste la ruta!' : '¡Descubre piezas y gana sellos!';
  const v = abrirLugar('pase','paseV',null,`<div class="paBocadillo">${frase}</div>
    <span class="paseReloj">${icono('cronometro')}<b id="paTiempo">${tiempoCorto(p.fin-Date.now())}</b></span>
    <div class="paEtq"><b>${pic('icono_bahia_pase'+FEST.traje(),'🎟️')} Sellos</b><b>Gratis</b><b>VIP</b></div>
    <div class="paseLista">${filas}</div>${dondeSellos()}
    <div class="paseProx"><button data-juegos>Jugar</button>
      <button class="paTodo" data-pasetodo ${cob.length ? '' : 'disabled'}>${cob.length ? (cob.length===1 ? 'Recoger' : 'Recoger todo')+' ('+cob.length+')' : e===PASE.length ? '¡Completado!' : '¡Al día!'}</button>
      <button data-pasevip="0">${pz('pase_8')}Ver VIP</button></div>`,
    `${cintaSellos()}${personaE('majo')}${pz('pase_9','paTesoro')}<i class="paDestello"></i>`);
  v.dataset.turno = p.id;
  const L = v.querySelector('.paseLista'), f = L.querySelector('.pCarta.listo')?.parentElement || L.querySelector('.prox') || L.lastElementChild;
  L.scrollTop = (f.previousElementSibling || f).offsetTop - 8;
}
// El VIP es solo una vista previa. No cobra ni entrega premios.
function abrirPaseVip() {
  const cosa = (h, t, cls = '') => `<span class="vipCosa ${cls}">${h}<b>${t}</b></span>`;
  const ticket = pz('pase_8', 'vipT'), rayo = pic('icono_energia', '⚡'), diam = pic('icono_diamante', '💎');
  const op = (cls, nom, cosas, marca) => `<div class="vipOp ${cls}"><b class="vipNom">${nom}</b>${marca ? `<span class="vipMarca"><i>${marca}</i></span>` : ''}
    <div class="vipCosas">${cosas.join('')}</div><button class="vipPronto" data-vippronto="1">Pronto</button></div>`;
  const vuela = [['icono_diamante', '💎', 'a'], ['icono_energia', '⚡', 'b'], ['icono_moneda', '🪙', 'c'], ['icono_diamante', '💎', 'd']]
    .map(([id, em, k]) => `<span class="vipVuela ${k}">${pic(id, em)}</span>`).join('');
  abrirLugar('vip', 'paseV vipV', ['pase_1', 'Sellos VIP'], `<div class="vipOps">${op('vip', 'VIP', [cosa(ticket, 'Columna VIP', 'ancha'), cosa(rayo, '×150', 'ancha')])}
      ${op('super', 'Súper VIP', [cosa(ticket, 'Columna VIP', 'ancha'), cosa(rayo, '×300'), cosa(diam, '×50'), cosa(xpIco() + '<i class="vipSube">▲</i>', '+50 %'), cosa(pic('cofre_lazo', '🎁'), 'Cofres<br>sin fin')], '¡El mejor!')}</div>
    <button class="vipVolver" data-pasevolver="1">‹ Volver a los sellos</button>`,
    `<i class="vipLuz"></i><i class="vipLuz d"></i><span class="vipRayos"></span>${vuela}<span class="vipVuela i">${sobreP()}</span><span class="vipVuela t">${pz('pase_8')}</span><span class="vipCofre">${pz('pase_9')}</span>`);
}
$('tarjPase').addEventListener('click', () => { SON.toc(); abrirPase(); });
function cobrarPase(ns, rect) {
  const P = paseActual(), r = {};
  ns.forEach(n => { if (P.cob.includes(n) || n > escalonPase()) return; P.cob.push(n); darPremio(PASE[n - 1]);
    Object.entries(PASE[n - 1]).forEach(([k, v]) => { if (typeof v === 'number') r[k] = (r[k] || 0) + v; else if (k === 'id') r.id = r.id ? r.id : v; else r[k] = v; }); });
  SON.monedas(); dibujar(); abrirPase(); celebraE($('panel').querySelector('.escV')); if (rect) chispas(-1, rect);
  // v3.29: energía, monedas y diamantes vuelan a su contador; el aviso solo con lo demás (gotas, cofres, hora feliz)
  const resto = premioVuela(r, rect);
  if (resto) avisoPremio('¡Premio de la ruta!', r, rect, r.id ? 'Está en tu caja de regalos' : '');
}
$('panel').addEventListener('click', e => {
  if (e.target.closest('[data-sellos]')) { SON.toc(); return abrirPase(); }
  const v = e.target.closest('.e-pase');
  if (v && !v.classList.contains('recargaV') && +v.dataset.turno !== periodo(PASE_DIAS).id && !e.target.closest('.cerrar')) return abrirPase();
  const guia = e.target.closest('[data-juegos]');
  if (guia) {
    SON.toc();
    const jugar = v.classList.toggle('jugar');
    v.querySelector('.paModos').hidden = !jugar;
    v.querySelector('.paBocadillo').textContent = jugar ? `+${SELLOS.nuevo} por descubrir un nivel nuevo al unir.` : escalonPase()===PASE.length ? '¡Completaste la ruta!' : '¡Descubre piezas y gana sellos!';
    guia.textContent = jugar ? 'Premios' : 'Jugar';
    return;
  }
  const juego = e.target.closest('[data-jugar]');
  if (juego) { SON.toc(); return juego.dataset.jugar === 'marea' ? abrirMini() : FEST.abrir(juego.dataset.jugar); }
  const a = e.target.closest('[data-pase]'); if (a) return cobrarPase([+a.dataset.pase], a.getBoundingClientRect());
  if (e.target.closest('[data-pasevip]')) { SON.toc(); return abrirPaseVip(); }
  if (e.target.closest('[data-pasevolver]')) { SON.toc(); return abrirPase(); }
  if (e.target.closest('[data-vippronto]')) { SON.toc(); return aviso(`¡Muy pronto! ${iconoT('ticket')}<br>Los premios VIP aún no están a la venta`); }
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
