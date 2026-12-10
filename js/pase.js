// La Cafetería · pase de temporada.
// ---------- Pase de temporada: cada PASE_COSTO de experiencia abren un premio ----------
function paseActual() {
  const p = periodo(PASE_DIAS);
  if (!S.pase || S.pase.t !== p.id) S.pase = { t: p.id, pts: 0, cob: [] };
  return S.pase;
}
const escalonPase = () => Math.min(PASE.length, Math.floor(paseActual().pts / PASE_COSTO));
const porCobrarPase = () => { const P = paseActual(), e = escalonPase(); return Array.from({ length: e }, (_, k) => k + 1).filter(k => !P.cob.includes(k)); };
function sumarPase(x) {
  const antes = escalonPase(); paseActual().pts += x;
  if (escalonPase() > antes) { const b = $('tarjPase'); b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); }
}
function abrirPase() {
  const P = paseActual(), e = escalonPase(), p = periodo(PASE_DIAS), cob = porCobrarPase();
  const en = P.pts - e * PASE_COSTO, pct = e >= PASE.length ? 100 : Math.round(100 * en / PASE_COSTO);
  const filas = PASE.map((r, k) => {
    const n = k + 1, listo = n <= e, hecho = P.cob.includes(n);
    const regs = picsPremio(r).map(([h, q]) => `<span>${h}${q ? `<small>${q}</small>` : ''}</span>`).join('');
    const fin = hecho ? '<span class="hecho">✔</span>' : listo ? `<button class="cobrar" data-pase="${n}">¡Cobrar!</button>` : `<span class="candado">${icono('candado')}</span>`;
    const barra = n === e + 1 ? `<div class="barraR"><i style="width:${pct}%"></i><b>${en}/${PASE_COSTO}</b></div>` : '';
    return `<div class="paradaN${n === e + 1 ? ' prox' : ''}${hecho ? ' cobrado' : ''}${listo && !hecho ? ' listo' : ''}${n % 10 === 0 ? ' grande' : ''}" data-n="${n}"><span class="est">${estrellaSVG}<b>${n}</b></span><div class="regs">${barra}${regs}</div>${fin}</div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>Pase de temporada</h2>
    <div class="sub">Termina en ${tiempoCorto(p.fin - Date.now())} · cada ${PASE_COSTO} ${xpT()} de experiencia abren un premio</div>
    ${cob.length > 1 ? `<button class="ajuste" data-pasetodo="1">¡Cobrar todo! (${cob.length})</button>` : ''}
    <div class="camino pase">${filas}</div>
    <div class="nota">La experiencia se gana sirviendo pedidos y arreglando la cafetería. Al terminar la temporada empieza otra con premios nuevos.</div></div>`;
  $('panel').classList.add('ver');
  const ir = $('panel').querySelector('.paradaN.listo') || $('panel').querySelector('.paradaN.prox');
  if (ir) ir.scrollIntoView({ block: 'center' });
}
$('tarjPase').addEventListener('click', () => { SON.toc(); abrirPase(); });
function cobrarPase(ns, rect) {
  const P = paseActual(), r = {};
  ns.forEach(n => { if (P.cob.includes(n) || n > escalonPase()) return; P.cob.push(n); darPremio(PASE[n - 1]);
    Object.entries(PASE[n - 1]).forEach(([k, v]) => { if (typeof v === 'number') r[k] = (r[k] || 0) + v; else if (k === 'id') r.id = r.id ? r.id : v; else r[k] = v; }); });
  SON.monedas(); dibujar(); abrirPase(); if (rect) chispas(-1, rect);
  // v3.29: energía, monedas y diamantes vuelan a su contador; el aviso solo con lo demás (gotas, cofres, hora feliz)
  const resto = premioVuela(r, rect);
  if (resto) aviso(`¡Premio del pase! ${iconoT('ticket')}<br>${resto}${r.id ? '<br>Los cofres están en tu caja de regalos 🎁' : ''}`);
}
$('panel').addEventListener('click', e => {
  const a = e.target.closest('[data-pase]'); if (a) return cobrarPase([+a.dataset.pase], a.getBoundingClientRect());
  const t = e.target.closest('[data-pasetodo]'); if (t) return cobrarPase(porCobrarPase(), t.getBoundingClientRect());
  if (e.target.closest('[data-mseguir]')) { SON.toc(); return abrirMini(); }
  if (e.target.closest('[data-mcomprar]')) {
    if (S.diamantes < MINI_COMPRA.diamantes) { SON.error(); return mInfo(`Te faltan ${MINI_COMPRA.diamantes - S.diamantes} 💎`); }
    S.diamantes -= MINI_COMPRA.diamantes; S.gotas = (S.gotas || 0) + MINI_COMPRA.gotas; SON.monedas(); guardar(); dibujar(); dibujarMini();
    return mInfo(`+${MINI_COMPRA.gotas} ${iconoT('gota')} ¡A seguir uniendo!`);
  }
});
