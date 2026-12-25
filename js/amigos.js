// La Cafetería · La gente de la bahía (v3.88): la amistad con cada persona. Textos, regalos y números en AMISTAD (config.js).
// S.amigos = { r: { ramo: cuántos… }, p: { <id>: { pts, cob: [niveles cobrados], dia, fav: 1 = ya se sabe su favorito } }, visto } · se arma solo (no cambia el formato)
// Sube atendiendo a esa persona (una vez al día) y con regalos. Cada nivel da un premio o abre un momento, que después se puede ver las veces que quiera.
const DETALLES = Object.keys(AMISTAD.regalos);
function amigosS() { return S.amigos = S.amigos || { r: Object.fromEntries(DETALLES.map(d => [d, AMISTAD.principio])), p: {} }; }
const amigoDe = id => { const P = amigosS().p; return P[id] = P[id] || { pts: 0, cob: [], dia: '' }; };
const hayAmigos = () => S.nivel >= AMISTAD.desde;
// Todos menos quien lleva la cafetería (la cara del perfil). Majo va como «majo», igual que cuando llega de clienta
const gentePueblo = () => ELENCO.filter(id => id !== encargado()).map(id => id === 'jugadora' ? 'majo' : id).filter(id => AMISTAD.gente[id]);
const nivelAmigo = id => AMISTAD.niveles.filter(x => amigoDe(id).pts >= x).length;
const faltaNani = (id, nv) => !!AMISTAD.gente[id].momentos[AMISTAD.momentos[nv]]?.nani && !S.mascota;   // sale la perrita: espera a que llegue
const listosAmigo = id => { const n = nivelAmigo(id), cob = amigoDe(id).cob; return Array.from({ length: n - 1 }, (_, k) => k + 2).filter(nv => !cob.includes(nv) && !faltaNani(id, nv)); };
const picDetalle = d => pic('detalle_' + d, AMISTAD.regalos[d][1]);
// Los regalos de un premio: det es uno ('ramo') o varios (['ramo', 'coco'])
const detallesDe = r => [].concat(r.det || []).filter(d => AMISTAD.regalos[d]);
const varios = (n, desde = azar(0, DETALLES.length - 1)) => Array.from({ length: n }, (_, k) => DETALLES[(desde + k) % DETALLES.length]);
const fotoAmigo = (id, viva) => caraH(papel(id), viva);
const corazonA = (n, cls = '') => `<span class="amCor ${cls}">${pic('amigo_corazon', '❤️')}<b>${n}</b></span>`;

// Lo suelto de cada rincón: [x, y, ancho] en % del cuarto y cómo se mueve (mece = cuelga de arriba, rama = de su punta, luz, vapor, quieto)
const RINCON = {
  mayi: [[63, 61, 12, 'quieto', 'rincon_majo_b']],
  christian: [[65, 27, 10, 'quieto'], [38, -3, 7, 'mece luz']], mary: [[29, 3, 21, 'mece'], [61, 58, 13, 'rama']], heriberto: [[60, 68, 15, 'quieto'], [78, 36, 9, 'mece']],
  mayer: [[59, 45, 8, 'quieto'], [76, 31, 12, 'vapor']], odilio: [[46, 22, 42, 'mece'], [67, -8, 27, 'palma']], laura: [[27, 1, 25, 'mece'], [64, 55, 13, 'quieto']],
  fiorella: [[58, 42, 11, 'luz'], [29, 1, 14, 'luz']], yaneth: [[72, 30, 12, 'quieto'], [82, 53, 8, 'quieto']], gabriella: [[36, -2, 12, 'mece'], [62, 47, 15, 'quieto']],
  sasha: [[76, 38, 10, 'luz'], [57, 60, 18, 'quieto']], majo: [[2, 18, 34, 'brisa'], [59, 62, 9, 'quieto']] };
const cosasRincon = id => (RINCON[id] || []).map(([x, y, w, m, dibujo], k) => `<button class="amCosa ${m}" data-amcosa style="left:${x}%;top:${y}%;width:${w}%" tabindex="-1">${pic(dibujo || `rincon_${id}_${'ab'[k]}`, '')}${m === 'vapor' ? '<i></i><i></i>' : ''}</button>`).join('');
const marcoFoto = (dentro, abierto) => `<span class="amFoto">${abierto ? `${dentro}${pic('amigo_marco', '')}` : pic('amigo_cerrado', '🎞️')}</span>`;

// Al atenderlo: el primer pedido del día suma (js/clientes.js)
function sirveAmigo(id, r) {
  if (!hayAmigos() || !AMISTAD.gente[id]) return;
  const A = amigoDe(id); if (A.dia === claveDia()) return;
  A.dia = claveDia(); sumaAmistad(id, AMISTAD.sirve);
  if (r) { const [x, y] = centro(r); chispasP(x, y, 4, 'corazon', '❤', 46); }
}
// Devuelve el nivel nuevo, si subió
function sumaAmistad(id, n) {
  const antes = nivelAmigo(id); amigoDe(id).pts += n; const ya = nivelAmigo(id);
  pintarAmigosBtn(); return ya > antes ? ya : 0;
}

// ---------- La ventana: todos ----------
let scrollAmigos = 0;
function abrirAmigos(volver = false) {
  const A = amigosS(); if (!A.visto) { A.visto = 1; guardar(); }
  const ids = gentePueblo().sort((a,b) => amigoDe(b).pts - amigoDe(a).pts);
  $('panel').innerHTML = `<div class="caja amCom amigosV">
    <div class="amPuerto">${pic('fondo_marina','')}<div class="amPlaca">La gente de la bahía</div><button class="cerrar" title="Cerrar">✕</button>
    <div class="amTotal">${pic('fe_amor_regalo','🎁')}<b></b></div>
    <button class="rbAcceso" data-recuerdos title="Recuerdos">${pic('icono_camara','')}<b>Recuerdos</b></button>
    <button class="amAlbum" data-ammom title="Momentos">${pic('amigo_libro', '📖')}<b>${momentosVistos().length}/${ids.length * 2}</b></button>
    <button class="amPuesto" data-amtienda title="Tienda de regalos">${pic('fest_ruleta_tienda','🎁')}</button></div>
    <div class="amLista">${ids.map(id => {
      const g = AMISTAD.gente[id], hay = listosAmigo(id).length;
      return `<button class="amTarj${hay ? ' hay' : ''}" data-amigo="${id}" style="--c:${HISTORIA.colores[papel(id)]}">
        <span class="amCara">${fotoAmigo(id)}</span>${corazonA(nivelAmigo(id))}
        <span class="amDe"><b>${nombreH(id)}</b><span>${g.bio}</span><strong>Prefiere ${picDetalle(g.fav)}</strong></span>
        <span class="amCasa">${pic('icono_bahia_obra','🏠')}</span></button>`; }).join('')}</div></div>`;
  $('panel').classList.add('ver');
  $('panel').querySelector('.amLista').scrollTop = volver ? scrollAmigos : 0;
  totalAmigos(); pintarAmigosBtn();
}
function totalAmigos() {
  const b = $('panel').querySelector('.amTotal b');
  if (b) b.textContent = DETALLES.reduce((s,d) => s + (amigosS().r[d] || 0), 0);
}

// Se renueva con el día local. El precio mostrado corresponde a la siguiente unidad.
function tiendaAmigos() {
  const a = amigosS(), dia = claveDia();
  if (a.tienda?.dia !== dia) a.tienda = { dia, usos: AMISTAD.tienda.map(() => 0) };
  return a.tienda;
}
function abrirTiendaAmigos() {
  const v = $('panel').querySelector('.amigosV');
  if (!v || v.querySelector('.amTienda')) return;
  v.insertAdjacentHTML('beforeend', `<div class="amVelo"><div class="amTienda"><div class="amRotulo">Tienda de regalos</div>
    <button data-amfin title="Cerrar tienda">✕</button><div class="amOfertas"></div><div class="amReloj"></div></div></div>`);
  const reloj = v.querySelector('.amReloj');
  const actualizar = () => {
    if (!reloj.isConnected) return;
    if (amigosS().tienda.dia !== claveDia()) pintarTiendaAmigos();
    const fin = new Date(); fin.setHours(24,0,0,0);
    const min = Math.ceil((fin - Date.now()) / 60000);
    reloj.textContent = `Se renueva en ${Math.floor(min/60)} h ${min%60} min`;
    setTimeout(actualizar, 1000);
  };
  pintarTiendaAmigos(); actualizar();
}
function pintarTiendaAmigos() {
  const t = tiendaAmigos();
  $('panel').querySelector('.amOfertas').innerHTML = AMISTAD.tienda.map(([d, precios], i) => {
    const quedan = precios.length - t.usos[i], p = precios[t.usos[i]];
    return `<button data-amcompra="${i}" data-dia="${t.dia}" title="${AMISTAD.regalos[d][0]}" ${quedan ? '' : 'disabled'}>
      ${picDetalle(d)}<span>${quedan === 1 ? 'Queda 1' : 'Quedan ' + quedan}</span>
      <b class="amVerde">${!quedan ? 'Agotado' : p ? pic(i === 1 ? 'icono_moneda' : 'icono_diamante','') + p : 'Gratis'}</b></button>`;
  }).join('');
}
function comprarAmigo(el) {
  const i = +el.dataset.amcompra, [d, precios] = AMISTAD.tienda[i], t = tiendaAmigos(), precio = precios[t.usos[i]];
  if (!el.isConnected || el.dataset.dia !== t.dia || precio == null) return pintarTiendaAmigos();
  const cuenta = i === 1 ? 'monedas' : 'diamantes';
  if (S[cuenta] < precio) { SON.error(); return aviso('Te faltan ' + cuenta + '.'); }
  const r = el.querySelector('.pic').getBoundingClientRect(), fin = $('panel').querySelector('.amTotal').getBoundingClientRect();
  S[cuenta] -= precio; t.usos[i]++; amigosS().r[d] = (amigosS().r[d] || 0) + 1;
  guardar(); dibujarBarra(); totalAmigos(); pintarTiendaAmigos(); SON.toc();
  vuela(picDetalle(d), r, fin, { dur: 560, arco: 48, grande: 1.1, chico: .6 });
}
const CALLE_A = '<i class="amFarol"></i><i class="amFarol dos"></i>';
// El librito: todos los momentos en sus marcos; los que ya abrió se ven otra vez
const momentosVistos = () => gentePueblo().flatMap(id => Object.keys(AMISTAD.momentos).filter(nv => amigoDe(id).cob.includes(+nv)).map(nv => [id, +nv]));
function abrirMomentos() {
  abrirLugar('amigos', 'momentosV', ['amigo_letrero', 'Momentos'], `<button class="amVolver" data-amvolver title="Todos">‹</button>
    <div class="amGaleria">${gentePueblo().flatMap(id => Object.entries(AMISTAD.momentos).map(([nv, m]) => { const M = AMISTAD.gente[id].momentos[m], ya = amigoDe(id).cob.includes(+nv);
      return `<button class="amMom${ya ? ' ya' : ''}" data-ammomento="${id}|${nv}" style="--c:${HISTORIA.colores[papel(id)]}">${marcoFoto(pic(M.dib, '') , ya)}<small>${nombreH(id)}</small></button>`; })).join('')}</div>`, CALLE_A);
}
// Cuánto lleva del nivel de ahora al que sigue: { n, hay, pide, por }
function avanceAmigo(id) {
  const N = AMISTAD.niveles, n = nivelAmigo(id), p = amigoDe(id).pts; if (n >= N.length) return { n, por: 100 };
  const hay = p - N[n - 1], pide = N[n] - N[n - 1]; return { n, hay, pide, por: Math.round(100 * hay / pide) };
}

// ---------- La visita: una persona en su rincón ----------
let visitado = '', diceA = '', deLibro = false;   // deLibro: el momento se abrió desde el librito y vuelve ahí
function saludoAmigo(id) {
  const G = AMISTAD.gente[id], A = amigoDe(id), n = nivelAmigo(id);
  return !A.fav && n < AMISTAD.niveles.length && Math.random() < .6 ? G.pista : G.dice[n < 4 ? 0 : n < 8 ? 1 : 2];
}
let elegidoAmigo = '';
function visitarAmigo(id) {
  const f = archivoDe('rincon_' + id); visitado = id; diceA = saludoAmigo(id); elegidoAmigo = '';
  $('panel').innerHTML = `<div class="caja amCom amigoV" style="--c:${HISTORIA.colores[papel(id)]}">
    <div class="amEsc"><div class="amMundo">${f ? pic('rincon_' + id, '') + cosasRincon(id) : pic('hi_casita', '')}</div><i class="amSol"></i>
      <div class="amQuien">${fotoAmigo(id, true)}</div><div class="amGlobo"><span>${diceA}</span></div>
      <div class="amNivel"></div><button class="amVolver" data-amvolver title="Volver a la bahía">‹</button><button class="amLugar" data-ficha-amigo title="Información">i</button></div>
    <div class="amEstante"><div class="amRegalos"></div><button data-amdar class="amVerde" disabled>Regalar</button><div class="amPista"></div></div>
    <div class="amCamino" aria-label="Premios de amistad"></div></div>`;
  $('panel').classList.add('ver'); pintarVisita();
  const c = $('panel').querySelector('.amCamino'), q = c.querySelector('.listo') || c.querySelector('.sig') || c.lastElementChild;
  c.scrollTop = q.offsetTop - 6;
  animaP($('panel').querySelector('.amQuien'), [{ translate: '-40% 6%', opacity: 0 }, { translate: '2% -1%', opacity: 1, offset: .7 }, { translate: '0 0' }], 520);
  animaP($('panel').querySelector('.amGlobo'), [{ scale: '0' }, { scale: '0', offset: .45 }, { scale: '1.06', offset: .8 }, { scale: '1' }], 760);
}
function premiosAmigo(id, nv) {
  const m = AMISTAD.momentos[nv];
  if (m !== undefined) return marcoFoto(pic(AMISTAD.gente[id].momentos[m].dib, ''), true);
  return picsPremio(AMISTAD.premios[nv]).map(([h, n]) => `<span>${h}${n ? `<small>${n}</small>` : ''}</span>`).join('');
}
function pintarVisita() {
  const v = $('panel').querySelector('.amigoV'), id = visitado; if (!v) return;
  const G = AMISTAD.gente[id], A = amigoDe(id), V = avanceAmigo(id), lleno = !V.pide, listos = listosAmigo(id);
  const d = elegidoAmigo, dar = v.querySelector('[data-amdar]');
  dar.disabled = lleno || !amigosS().r[d];
  v.querySelector('.amPista').textContent = lleno ? '¡Ya son inseparables!' : d ? AMISTAD.regalos[d][0] + (dar.disabled ? ' · Consigue más en la tienda' : '') : 'Elige un regalo para ' + nombreH(id);
  dar.innerHTML = (d && !lleno ? `<b>♥ +${d === G.fav ? AMISTAD.favorito : AMISTAD.otro}</b>` : '') + 'Regalar';
  parchar(v.querySelector('.amNivel'), [corazonA(V.n), `<div class="barraR"><i style="width:${V.por}%"></i><b>${lleno ? '¡Inseparables!' : `${V.hay}/${V.pide}`}</b></div>`, `<strong>${nombreH(id)}</strong>`]);
  parchar(v.querySelector('.amRegalos'), DETALLES.map(d => { const n = amigosS().r[d] || 0, fav = d === G.fav;
    return `<button class="amReg${n && !lleno ? '' : ' no'}${fav ? ' fav' : ''}" data-amreg="${d}" aria-pressed="${elegidoAmigo === d}" title="${AMISTAD.regalos[d][0]}">${picDetalle(d)}<b>${n}</b>${fav ? pic('amigo_favorito', '❤️') : ''}</button>`; }));
  parchar(v.querySelector('.amCamino'), AMISTAD.niveles.slice(1).map((_, k) => { const nv = k + 2, m = AMISTAD.momentos[nv], ya = A.cob.includes(nv), listo = listos.includes(nv);
    const estado = ya ? m === undefined ? 'Recogido' : 'Ver de nuevo' : listo ? m === undefined ? 'Recoger' : 'Ver historia' : faltaNani(id,nv) && nv <= V.n ? 'Con Nani' : `Faltan ${AMISTAD.niveles[nv-1]-A.pts} ♥`;
    return `<button class="amPaso${ya ? ' ya' : ''}${listo ? ' listo' : ''}${nv === V.n + 1 ? ' sig' : ''}${m === undefined ? '' : ' momento'}" data-ampaso="${nv}" aria-label="Nivel ${nv} · ${estado}">
      ${corazonA(nv)}<span class="amQue">${premiosAmigo(id,nv)}${m === undefined ? '' : `<b>${G.momentos[m].nombre}</b>`}</span><span class="amEstado">${estado}</span></button>`; }));
}
function celebraAmigo(id, nv) {
  const v = $('panel').querySelector('.amigoV');
  v.insertAdjacentHTML('beforeend', `<div class="amVelo"><div class="amFiesta">
    <div class="amRotulo"><span class="amCara">${fotoAmigo(id)}</span>¡Crece su amistad!</div>
    ${corazonA(nv)}<strong>${AMISTAD.momentos[nv] !== undefined ? '¡Una historia nueva!' : 'Premio desbloqueado'}</strong>
    <div class="amQue">${premiosAmigo(id,nv)}</div><button class="amVerde" data-amfin>¡Genial!</button></div></div>`);
  const r = v.querySelector('.amFiesta .amCor').getBoundingClientRect();
  chispas(-1, r); chispasP(...centro(r), 12, 'corazon', '❤', 120); SON.nivel();
}
function diceAmigo(t) {
  const g = $('panel').querySelector('.amGlobo'); if (!g) return; diceA = t; g.firstElementChild.textContent = t;
  animaP(g, [{ scale: '.7' }, { scale: '1.06', offset: .6 }, { scale: '1' }], 320);
}
// Darle un regalo: vuela a sus manos, salta de contento y la barra sube
function regalarAmigo(d, el) {
  const id = visitado, G = AMISTAD.gente[id], A = amigoDe(id), M = amigosS();
  if (nivelAmigo(id) >= AMISTAD.niveles.length) return diceAmigo('Ya no me debes nada. Quédate un ratito.');
  if (!(M.r[d] > 0)) return;
  const antes = avanceAmigo(id), fav = d === G.fav, r0 = el.querySelector('.pic').getBoundingClientRect(), q = $('panel').querySelector('.amQuien'), rq = q.getBoundingClientRect();
  const v = q.closest('.amigoV'); v.querySelector('.amEstante').inert = true; v.querySelector('.amCamino').inert = true;
  M.r[d]--; if (fav) A.fav = 1; const sube = sumaAmistad(id, fav ? AMISTAD.favorito : AMISTAD.otro); guardar(); SON.toc();
  const r1 = { left: rq.left + rq.width * .3, top: rq.top + rq.height * .62, width: rq.width * .4, height: rq.width * .4 };
  poner2(el, M.r[d]);
  vuela(picDetalle(d), r0, r1, { dur: 560, arco: 70, grande: 1.5, chico: 1 }).then(() => {
    if (visitado !== id || !q.isConnected) return;
    const [x, y] = centro(rq); chispasP(x, y, fav ? 14 : 6, 'corazon', '❤', fav ? 110 : 70); SON.mimo(fav ? 5 : 1);
    animaP(q, fav ? [{ translate: '0 0' }, { translate: '0 -9%', rotate: '-2deg', offset: .25 }, { translate: '0 0', scale: '1.04 .97', offset: .5 }, { translate: '0 -5%', rotate: '2deg', offset: .72 }, { translate: '0 0' }] : [{ scale: '1' }, { scale: '1.04 .97', offset: .4 }, { scale: '1' }], fav ? 760 : 360);
    diceAmigo(fav ? G.gracias : '¡Gracias! Qué detalle.'); pintarVisita();
    const sonrisa = id + '_agradece';
    if (DIBUJOS[sonrisa] && !pocoMovimiento.matches) {
      q.querySelector('.amGracias')?.remove();
      q.insertAdjacentHTML('beforeend',pic(sonrisa,'','amGracias'));
      const cara = q.lastElementChild;
      setTimeout(() => cara.remove(), 1450);
    }
    const puntos = fav ? AMISTAD.favorito : AMISTAD.otro, cor = $('panel').querySelector('.amNivel .amCor');
    vuela(corazonA('+'+puntos), r1, cor.getBoundingClientRect(), { dur:640, arco:36, tam:44, grande:1.25, chico:.82 });
    const nuevo = avanceAmigo(id);
    animaP($('panel').querySelector('.amNivel .barraR i'), [{width:antes.por+'%'}, ...(sube ? [{width:'100%',offset:.52},{width:'0%',offset:.53}] : []), {width:nuevo.por+'%'}],760);
    const habilitar = () => { v.querySelector('.amEstante').inert = false; v.querySelector('.amCamino').inert = false; };
    if (sube) {
      setTimeout(() => { if (!v.isConnected) return; habilitar(); celebraAmigo(id, sube); }, pocoMovimiento.matches ? 0 : 780);
      const c = $('panel').querySelector('.amNivel .amCor'); animaP(c, [{ scale: '1' }, { scale: '1.7', offset: .4 }, { scale: '1' }], 620); chispas(-1, c.getBoundingClientRect());
      const camino = $('panel').querySelector('.amCamino'), p = camino.querySelector('.listo') || camino.querySelector('.sig');
      if (p) camino.scrollTo({ top: p.offsetTop - 6, behavior: pocoMovimiento.matches ? 'instant' : 'smooth' }); }
    else habilitar();
  });
}
const poner2 = (el, n) => { const b = el.querySelector('b'); if (b) b.textContent = n; };
// Tocar un paso del camino: cobrar el premio, ver el momento (o verlo otra vez) o decir qué falta
function pasoAmigo(nv, el) {
  const id = visitado, A = amigoDe(id), m = AMISTAD.momentos[nv], ya = A.cob.includes(nv);
  if (m !== undefined && (ya || listosAmigo(id).includes(nv))) { SON.toc(); return verMomento(id, nv); }
  if (ya) return;
  if (!listosAmigo(id).includes(nv)) { SON.error(); return diceAmigo(nivelAmigo(id) >= nv ? 'Este momento llega más adelante, con la historia.' : m !== undefined ? `«${AMISTAD.gente[id].momentos[m].nombre}». Te lo cuento en el nivel ${nv}.` : `Eso te lo doy en el nivel ${nv}.`); }
  const p = AMISTAD.premios[nv], r = el.getBoundingClientRect(); A.cob.push(nv); darPremio(p);
  chispas(-1, r); SON.cofre();
  const v = $('panel').querySelector('.amigoV');
  v.insertAdjacentHTML('beforeend', `<div class="amVelo amRecibe"><div class="amRotulo">¡Premio de ${nombreH(id)}!</div><div class="amQue">${premiosAmigo(id,nv)}</div></div>`);
  const avisoA = v.lastElementChild;
  setTimeout(() => { if (avisoA.isConnected) { premioVuela(p, avisoA.lastElementChild.getBoundingClientRect()); avisoA.remove(); } }, 1050);
  guardar(); dibujar(); pintarVisita(); pintarAmigosBtn();
}
function verMomento(id, nv) {
  const M = AMISTAD.gente[id].momentos[AMISTAD.momentos[nv]], ya = amigoDe(id).cob.includes(nv);
  contarCuento(M.escena, archivoDe(M.dib) ? M.dib : 'hi_casita', () => `<div class="cuFin"><h3>${M.nombre}</h3>${ya ? '' : `<div class="cuPremios">${premiosH(AMISTAD.momento)}</div>`}
    <div class="cuBotones"><button class="cuBoton" data-cu="amigo" data-nv="${nv}">${ya ? 'Volver' : 'Guardar este momento'}</button></div></div>`);
}
// Al cerrar el momento: la primera vez paga y se queda en su marquito
function cierraMomento(nv) {
  const id = visitado, A = amigoDe(id), nuevo = !A.cob.includes(nv);
  if (nuevo) { A.cob.push(nv); darPremio(AMISTAD.momento); guardar(); for (const t in RECURSO) enCamino[t] += AMISTAD.momento[t] || 0; }
  cerrarCuento(() => { if (!nuevo && deLibro) { deLibro = false; return abrirMomentos(); } deLibro = false; visitarAmigo(id); pintarAmigosBtn(); if (!nuevo) return;
    for (const t in RECURSO) enCamino[t] -= AMISTAD.momento[t] || 0; premioVuela(AMISTAD.momento, $('panel').querySelector(`[data-ampaso="${nv}"]`).getBoundingClientRect()); });
}

// ---------- Su botón, al lado de las tareas (solo en la cafetería) ----------
function pintarAmigosBtn() {
  const b = $('amigosBtn'), ok = hayAmigos(); b.hidden = !ok; if (!ok) return;
  if (!b.dataset.listo) { b.dataset.listo = 1; b.querySelector('.ico').innerHTML = pic('amigos_boton', '💛'); }
  b.classList.toggle('alerta', !amigosS().visto || gentePueblo().some(id => listosAmigo(id).length));
}
$('amigosBtn').addEventListener('click', () => { SON.toc(); abrirAmigos(); });
$('panel').addEventListener('click', e => {
  if (e.target.closest('[data-amfin]')) { e.target.closest('.amVelo').remove(); return; }
  if (e.target.closest('[data-amtienda]')) return abrirTiendaAmigos();
  const compra = e.target.closest('[data-amcompra]');
  if (compra) return comprarAmigo(compra);
  if (e.target.closest('[data-amdar]')) {
    const el = $('panel').querySelector('.amReg[aria-pressed=true]');
    if (el && !el.closest('[inert]')) regalarAmigo(elegidoAmigo, el);
    return;
  }
  const lista = e.target.closest('.amigosV')?.querySelector('.amLista');
  if (lista) scrollAmigos = lista.scrollTop;
  if (e.target.closest('[data-recuerdos]')) return abrirRecuerdos();
  if (e.target.closest('[data-ficha-amigo]')) {
    const id = visitado, a = amigoDe(id), g = AMISTAD.gente[id], v = avanceAmigo(id);
    const favorito = 'Su favorito es ' + AMISTAD.regalos[g.fav][0].toLowerCase() + '. Suma ' + AMISTAD.favorito + ' ♥.';
    const el = $('panel').querySelector('.amEsc');
    el.insertAdjacentHTML('beforeend', `<div class="amFicha"><b>${nombreH(id)} · ${g.lugar}</b><span>${favorito}</span><span>${!v.pide ? 'Amistad completa' : a.dia === claveDia() ? 'Hoy ya sumaron amistad en la cafetería.' : 'Al servirle hoy sumas +' + AMISTAD.sirve + ' ♥.'}</span><button>Volver</button></div>`);
    el.querySelector('.amFicha button').onclick = () => el.querySelector('.amFicha').remove();
    return;
  }
  const t = e.target.closest('[data-amigo],[data-amvolver],[data-amreg],[data-ampaso],[data-amcosa],[data-ammom],[data-ammomento]'); if (!t) return;
  if (t.dataset.amigo) { SON.toc(); visitarAmigo(t.dataset.amigo); }
  else if ('amcosa' in t.dataset) { SON.boing(); animaP(t.firstElementChild, [{ rotate: '0deg' }, { rotate: '-9deg', offset: .25 }, { rotate: '7deg', offset: .5 }, { rotate: '-3deg', offset: .75 }, { rotate: '0deg' }], 700); }
  else if ('ammom' in t.dataset) { SON.toc(); abrirMomentos(); }
  else if (t.dataset.ammomento) { const [id, nv] = t.dataset.ammomento.split('|'); SON.toc(); visitado = id; if (amigoDe(id).cob.includes(+nv)) { deLibro = true; verMomento(id, +nv); } else visitarAmigo(id); }
  else if (t.dataset.amreg) { SON.toc(); elegidoAmigo = t.dataset.amreg; pintarVisita(); }
  else if (t.dataset.ampaso) pasoAmigo(+t.dataset.ampaso, t);
  else { SON.toc(); abrirAmigos(true); }
});

// Recuerdos de la bahía. Cada hoja tiene cuatro ilustraciones. Mantener las claves al añadir fotos.
const tomasBahia = Object.entries({
  pareja: ['majo christian','majo nani','christian mary nani','majo christian mary heriberto nani'],
  amigas: ['gabriella sasha yaneth','fiorella laura','sasha nani','gabriella yaneth'],
  muelle: ['mayer odilio','jose majo','christian erito cano','mary heriberto christian'],
  sol: ['majo','christian nani','heriberto mary','christian majo'],
  cafecito: ['christian','heriberto','mary','nani'],
  isla: ['gabriella','sasha','yaneth','fiorella'],
  puerto: ['cano','erito','jose','mayer'],
  guitarra: ['laura','odilio','majo mayer odilio','fiorella laura nani'],
  vacaciones: ['mayi','mayi christian','mayi nani','mayi majo']
}).flatMap(([hoja, grupo]) => grupo.map((g, i) => ({ clave: hoja + i, hoja, i, ids: g.split(' ') })));
function escenaPara(ids) {
  // La cámara espontánea incluye solo gente presente y da preferencia al grupo más completo.
  const opciones = tomasBahia.filter(t => t.ids.includes(ids[0]) && t.ids.every(id => ids.includes(id)));
  const n = Math.max(...opciones.map(t => t.ids.length));
  const mejores = opciones.filter(t => t.ids.length === n);
  return mejores.find(t => !S.albumBahia.some(f => f.clave === t.clave)) ||
    mejores.find(t => t.clave !== S.albumBahia[0]?.clave) || mejores[0];
}
function crearRecuerdo(t) {
  return { clave: t.clave, fecha: Date.now(), cafe: nombreCafe(), mascota: t.ids.includes('nani') ? S.mascota?.nombre || 'Nani' : '' };
}
function guardarRecuerdo(f) {
  S.albumBahia.unshift(f);
  guardar();
}
function laminaBahia(t) {
  return `<div class="rbFoto" style="--xFoto:${t.i % 2 ? -50 : 0}%;--yFoto:${t.i > 1 ? -50 : 0}%">${pic('postal_' + t.hoja, '', 'rbLamina')}</div>`;
}
function nombresBahia(t, mascota) {
  return sinHtml(t.ids.map(id => id === 'nani' ? mascota || 'Nani' : CLIENTES.find(c => c.id === id)?.nombre || 'Majo').join(' · '));
}
function postalBahia(f) {
  const t = tomasBahia.find(t => t.clave === f.clave);
  if (!t) return '<b>Foto no disponible</b>';
  const fecha = new Date(f.fecha).toLocaleDateString('es-DO', { day: 'numeric', month: 'short', year: 'numeric' });
  return `${laminaBahia(t)}<b>${nombresBahia(t, f.mascota)}</b><small>${fecha} · ${sinHtml(f.cafe)}</small>`;
}
function abrirRecuerdos() {
  const panel = $('panel');
  const escenas = tomasBahia.filter(t => S.mascota || !t.ids.includes('nani'));
  let pagina = 0, pose = 0;
  const marco = (titulo, contenido) => {
    panel.innerHTML = `<div class="caja amCom rbLibro"><header>${pic('fondo_marina','')}<button class="amVolver" data-rb="volver" aria-label="Volver">‹</button>
      <strong>${titulo}</strong><button class="cerrar" title="Cerrar">✕</button></header>${contenido}</div>`;
    panel.querySelector('.rbLibro').onclick = toca;
  };
  const boton = (accion, texto) => `<button data-rb="${accion}">${texto}</button>`;
  const galeria = () => {
    const lista = S.albumBahia.slice(pagina * 8, pagina * 8 + 8);
    marco('Recuerdos', `<div class="rbHojas">${lista.length ? lista.map((f,i) => boton('ver-' + (pagina * 8 + i), postalBahia(f))).join('') :
      `<div class="rbVacio">${pic('amigo_libro','')}<b>Tu primera foto</b><p>Elige una escena o toca la cámara cuando aparezca en una mesa.</p></div>`}</div>
      <footer>${pagina ? boton('antes','‹') : ''}${boton('nueva',pic('icono_camara','') + 'Hacer foto')}${(pagina+1)*8 < S.albumBahia.length ? boton('mas','›') : ''}</footer>`);
  };
  const ver = n => {
    pagina = Math.floor(n / 8);
    marco('Recuerdos', `<div class="rbCopias"><article>${postalBahia(S.albumBahia[n])}</article></div>
      <footer>${n ? boton('ver-' + (n-1),'‹') : ''}${boton('lista','Ver álbum')}${n+1 < S.albumBahia.length ? boton('ver-' + (n+1),'›') : ''}</footer>`);
  };
  function preparar() {
    marco('¡Sonrían!', `<div class="rbEstudio"><article></article><span class="rbIndicacion">Elige una escena</span><div class="rbElige"></div></div><footer>${boton('pose','Otra foto')}${boton('foto',pic('icono_camara','')+'Guardar')}</footer>`);
    panel.querySelector('.rbElige').innerHTML = escenas.map((t, i) => `<button data-rb="escena" data-i="${i}" data-clave="${t.clave}" aria-label="${nombresBahia(t, 'Nani')}">${laminaBahia(t)}</button>`).join('');
    enfocar();
  }
  function enfocar() {
    panel.querySelector('.rbEstudio article').innerHTML = postalBahia(crearRecuerdo(escenas[pose]));
    const lista = panel.querySelector('.rbElige');
    for (const b of lista.children) b.setAttribute('aria-pressed', +b.dataset.i === pose);
    lista.children[pose].scrollIntoView({ block: 'nearest' });
  }
  function toca(e) {
    const b = e.target.closest('[data-rb]'); if (!b || b.disabled) return;
    const a = b.dataset.rb;
    if (a === 'volver') return panel.querySelector('.rbHojas') ? abrirAmigos(true) : galeria();
    if (a === 'nueva') return preparar();
    if (a === 'escena') { pose = +b.dataset.i; return enfocar(); }
    if (a === 'pose') { pose = (pose + 1) % escenas.length; return enfocar(); }
    if (a === 'foto') { guardarRecuerdo(crearRecuerdo(escenas[pose])); SON.foto(); return ver(0); }
    if (a.startsWith('ver-')) return ver(Number(a.slice(4)));
    if (a === 'antes') pagina--;
    if (a === 'mas') pagina++;
    galeria();
  }
  galeria();
}
