// La Cafetería · pase de temporada.
// ---------- Pase de temporada: cada tanta experiencia (costoPase()) abre un premio ----------
// El costo se fija al empezar la temporada (S.pase.costo, PASE_COSTO en config.js) y trae el primer premio ya ganado, para arrancar con ventaja
const costoPase = (P = paseActual()) => P.costo || PASE_ANTES;
function paseActual() {
  const p = periodo(PASE_DIAS);
  if (!S.pase || S.pase.t !== p.id) {
    const antes = S.pase; const costo = PASE_COSTO(S.nivel); S.pase = { t: p.id, pts: costo, cob: [], costo };
    if (antes) pagarOlvidados(PASE.filter((_, k) => k < Math.floor(antes.pts / costoPase(antes)) && !antes.cob.includes(k + 1)), '¡Terminó el pase!', icono('ticket'));
  }
  return S.pase;
}
const escalonPase = () => Math.min(PASE.length, Math.floor(paseActual().pts / costoPase()));
const porCobrarPase = () => { const P = paseActual(), e = escalonPase(); return Array.from({ length: e }, (_, k) => k + 1).filter(k => !P.cob.includes(k)); };
function sumarPase(x) {
  const antes = escalonPase(); paseActual().pts += x;
  if (escalonPase() > antes) { const b = $('tarjPase'); b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); }
}
// v3.54 (pedido del dueño, con una captura de referencia): dos columnas, Gratis a la izquierda y VIP a la derecha, con el número
// de cada escalón en el medio sobre un camino que se llena hasta donde vas. Arriba, el dibujo del pase de borde a borde con el
// reloj y las dos etiquetas; abajo, cuánto falta para el próximo. La lista se desliza y se mide para que la ventana quepa (encajarPase)
function abrirPase() {
  const P = paseActual(), e = escalonPase(), p = periodo(PASE_DIAS), cob = porCobrarPase();
  const c = costoPase(), en = P.pts - e * c, pct = e >= PASE.length ? 100 : Math.round(100 * en / c);
  const regsDe = r => { const l = picsPremio(r); return `<div class="pRegs${l.length > 2 ? ' muchos' : ''}">${l.map(([h, q]) => `<span>${h}${q ? `<small>${q}</small>` : ''}</span>`).join('')}</div>`; };
  const filas = PASE.map((r, k) => {
    const n = k + 1, listo = n <= e, hecho = P.cob.includes(n);
    const gratis = hecho ? `<div class="pCarta gratis hecho">${regsDe(r)}<span class="pVisto">✔</span></div>`
      : listo ? `<button class="pCarta gratis listo" data-pase="${n}">${regsDe(r)}<b class="pCobrar">¡Cobrar!</b></button>`
      : `<div class="pCarta gratis">${regsDe(r)}</div>`;
    const vip = `<button class="pCarta vip" data-pasevip="${n}">${regsDe(PASE_VIP[k])}<span class="pCandado">${icono('candado')}</span></button>`;
    return `<div class="pFila${listo ? ' alc' : ''}${n === e + 1 ? ' prox' : ''}${n % 10 === 0 ? ' grande' : ''}" data-n="${n}">${gratis}<span class="pNum">${estrellaSVG}<b>${n}</b></span>${vip}</div>`;
  }).join('');
  const arte = archivoDe('arte_pase');
  const prox = e >= PASE.length ? '¡Completaste el pase!' : `<span class="barraR"><i style="width:${pct}%"></i><b>${en}/${c}</b></span><span class="pNum chico">${estrellaSVG}<b>${e + 1}</b></span>`;
  $('panel').innerHTML = `<div class="caja paseV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('pase', 'Pase de temporada')}
    <div class="paseCab">${arte ? `<img src="${arte}" alt="">` : ''}<span class="paseReloj">${icono('cronometro')}${tiempoCorto(p.fin - Date.now())}</span>
      <span class="paseEtq gratis">Gratis</span><span class="paseEtq vip">VIP<button data-pasevip="0">Desbloquear</button></span></div>
    ${cob.length > 1 ? `<button class="ajuste" data-pasetodo="1">¡Cobrar todo! (${cob.length})</button>` : ''}
    <div class="paseLista">${filas}</div>
    <div class="paseProx">${xpIco()}${prox}</div>
    <div class="nota">Cada ${c} ${xpT()} de experiencia abre un premio</div></div>`;
  $('panel').classList.add('ver');
  encajarPase();
  requestAnimationFrame(encajarPase);   // otra vez cuando el cartel ya tomó su medida (encajarTitulo)
}
// La lista del pase mide lo que deja libre la ventana (nunca menos de 3 filas): así la ventana cabe sin deslizar
function encajarPase() {
  const p = $('panel'), L = p.querySelector('.paseLista'); if (!L) return;
  L.style.maxHeight = '';
  const sobra = p.scrollHeight - p.clientHeight;
  if (sobra > 0) L.style.maxHeight = Math.max(200, L.offsetHeight - sobra - 4) + 'px';
  const ir = L.querySelector('.pCarta.listo') || L.querySelector('.pFila.prox'), f = ir && ir.closest('.pFila');
  if (f) L.scrollTop = f.offsetTop - L.clientHeight / 2 + f.offsetHeight / 2;
}
// v3.54: lo que traerá cada pase de paga (idea de la referencia del dueño: un montón de tesoros arriba y dos opciones, la grande
// marcada como la mejor; textos y diseño propios, con los dibujos del juego). Todavía no se compra: los botones dicen «Pronto»
function abrirPaseVip() {
  const cosa = (h, t, cls = '') => `<span class="vipCosa ${cls}">${h}<b>${t}</b></span>`;
  const ticket = icono('ticket'), rayo = pic('icono_energia', '⚡'), diam = pic('icono_diamante', '💎');
  const op = (cls, nom, cosas, marca) => `<div class="vipOp ${cls}"><b class="vipCinta">${nom}</b>${marca ? `<span class="vipMarca"><i>${marca}</i></span>` : ''}
    <small class="vipLema">Abre premios especiales</small><span class="vipMas">+</span>
    <div class="vipCosas">${cosas.join('')}</div><button class="vipPronto" data-vippronto="1">Pronto</button></div>`;
  const vuela = [['icono_diamante', '💎', 'a'], ['icono_energia', '⚡', 'b'], ['icono_moneda', '🪙', 'c'], ['icono_diamante', '💎', 'd'], ['icono_moneda', '🪙', 'e']]
    .map(([id, em, k]) => `<span class="vipVuela ${k}">${pic(id, em)}</span>`).join('');
  $('panel').innerHTML = `<div class="caja paseV vipV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('pase', 'Pase VIP')}
    <div class="vipTesoro"><span class="vipRayos"></span><span class="vipCofre">${pic('cofre_girasol', '🧰')}</span>
      <span class="vipLado i">${sobreP()}</span><span class="vipLado d">${ticket}</span>${vuela}</div>
    <div class="vipOps">${op('vip', 'VIP', [cosa(ticket, 'Columna VIP', 'ancha'), cosa(rayo, '×150', 'ancha')])}
      ${op('super', 'Súper VIP', [cosa(ticket, 'Columna VIP'), cosa(rayo, '×300'), cosa(diam, '×50'), cosa(xpIco() + '<i class="vipSube">▲</i>', '+50 %'), cosa(pic('cofre_lazo', '🎁'), 'Cofres sin fin', 'ancha')], '¡El mejor!')}</div>
    <button class="vipVolver" data-pasevolver="1">‹ Volver al pase</button></div>`;
  $('panel').classList.add('ver');
}
$('tarjPase').addEventListener('click', () => { SON.toc(); abrirPase(); });
function cobrarPase(ns, rect) {
  const P = paseActual(), r = {};
  ns.forEach(n => { if (P.cob.includes(n) || n > escalonPase()) return; P.cob.push(n); darPremio(PASE[n - 1]);
    Object.entries(PASE[n - 1]).forEach(([k, v]) => { if (typeof v === 'number') r[k] = (r[k] || 0) + v; else if (k === 'id') r.id = r.id ? r.id : v; else r[k] = v; }); });
  SON.monedas(); dibujar(); abrirPase(); if (rect) chispas(-1, rect);
  // v3.29: energía, monedas y diamantes vuelan a su contador; el aviso solo con lo demás (gotas, cofres, hora feliz)
  const resto = premioVuela(r, rect);
  if (resto) avisoPremio('¡Premio del pase!', r, rect, r.id ? 'Está en tu caja de regalos' : '');
}
$('panel').addEventListener('click', e => {
  const a = e.target.closest('[data-pase]'); if (a) return cobrarPase([+a.dataset.pase], a.getBoundingClientRect());
  if (e.target.closest('[data-pasevip]')) { SON.toc(); return abrirPaseVip(); }
  if (e.target.closest('[data-pasevolver]')) { SON.toc(); return abrirPase(); }
  if (e.target.closest('[data-vippronto]')) { SON.toc(); return aviso(`¡Muy pronto! ${iconoT('ticket')}<br>Los pases de paga llegan con la tienda nueva`); }
  const t = e.target.closest('[data-pasetodo]'); if (t) return cobrarPase(porCobrarPase(), t.getBoundingClientRect());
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
