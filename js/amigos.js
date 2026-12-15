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
  christian: [[65, 27, 10, 'quieto'], [38, -3, 7, 'mece luz']], mary: [[29, 3, 21, 'mece'], [61, 58, 13, 'rama']], heriberto: [[60, 68, 15, 'quieto'], [78, 36, 9, 'mece']],
  mayer: [[59, 45, 8, 'quieto'], [76, 31, 12, 'vapor']], odilio: [[46, 22, 42, 'mece'], [67, -8, 27, 'palma']], laura: [[27, 1, 25, 'mece'], [64, 55, 13, 'quieto']],
  fiorella: [[58, 42, 11, 'luz'], [29, 1, 14, 'luz']], yaneth: [[72, 30, 12, 'quieto'], [82, 53, 8, 'quieto']], gabriella: [[36, -2, 12, 'mece'], [62, 47, 15, 'quieto']],
  sasha: [[76, 38, 10, 'luz'], [57, 60, 18, 'quieto']], majo: [[2, 18, 34, 'brisa'], [59, 62, 9, 'quieto']] };
const cosasRincon = id => (RINCON[id] || []).map(([x, y, w, m], k) => `<button class="amCosa ${m}" data-amcosa style="left:${x}%;top:${y}%;width:${w}%" tabindex="-1">${pic(`rincon_${id}_${'ab'[k]}`, '')}${m === 'vapor' ? '<i></i><i></i>' : ''}</button>`).join('');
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
function abrirAmigos() {
  const A = amigosS(); if (!A.visto) { A.visto = 1; guardar(); }
  // v3.89 (dibujos del dueño, css/amigos.css): la calle al atardecer; las tarjetas en la pared y los regalos en el banco
  abrirLugar('amigos', 'amigosV', ['amigo_letrero', 'La gente<br>de la bahía'], `<div class="amLista">${gentePueblo().map((id, k) => { const n = nivelAmigo(id), hay = listosAmigo(id).length;
      return `<button class="amTarj${hay ? ' hay' : ''}" data-amigo="${id}" style="--k:${k};--c:${HISTORIA.colores[papel(id)]}"><span class="amCara">${fotoAmigo(id)}</span><span class="amDe"><b>${nombreH(id)}</b><span class="amSu">${corazonA(n)}<span class="barraR"><i style="width:${avanceAmigo(id).por}%"></i></span></span></span></button>`; }).join('')}</div>
    <div class="amMios">${DETALLES.map(d => `<span>${picDetalle(d)}<b>${A.r[d] || 0}</b></span>`).join('')}<button class="amLibro" data-ammom title="Momentos">${pic('amigo_libro', '📖')}<b>${momentosVistos().length}/${gentePueblo().length * 2}</b></button></div>`, CALLE_A);
  pintarAmigosBtn();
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
function visitarAmigo(id) {
  const G = AMISTAD.gente[id], f = archivoDe('rincon_' + id); visitado = id; diceA = saludoAmigo(id);
  $('panel').innerHTML = `<div class="caja grandeV amigoV" style="--c:${HISTORIA.colores[papel(id)]}"><button class="cerrar" title="Cerrar">✕</button><h2>${nombreH(id)}</h2>
    <div class="amEsc${f ? '' : ' sinR'}"><div class="amMundo">${f ? pic('rincon_' + id, '') + cosasRincon(id) : pic('hi_casita', '')}</div><i class="amSol"></i>
      <div class="amQuien">${fotoAmigo(id, true)}</div><div class="amGlobo"><span>${diceA}</span></div>
      <button class="amVolver" data-amvolver title="Todos">‹</button><button class="amLugar" data-ficha-amigo>${G.lugar} · ⓘ</button></div>
    <div class="amNivel"></div><div class="amRegalos"></div><p class="amPista"></p><div class="amCamino" aria-label="Premios de amistad"></div></div>`;
  $('panel').classList.add('ver'); pintarVisita();
  const c = $('panel').querySelector('.amCamino'), q = c.querySelector('.listo') || c.querySelector('.sig'); if (q) c.scrollTop = q.offsetTop - 6;
  animaP($('panel').querySelector('.amQuien'), [{ translate: '-40% 6%', opacity: 0 }, { translate: '2% -1%', opacity: 1, offset: .7 }, { translate: '0 0' }], 520);
  animaP($('panel').querySelector('.amGlobo'), [{ scale: '0' }, { scale: '0', offset: .45 }, { scale: '1.06', offset: .8 }, { scale: '1' }], 760);
}
function pintarVisita() {
  const v = $('panel').querySelector('.amigoV'), id = visitado; if (!v) return;
  const G = AMISTAD.gente[id], A = amigoDe(id), V = avanceAmigo(id), lleno = !V.pide, listos = listosAmigo(id);
  v.querySelector('.amPista').textContent = lleno ? '¡Ya son inseparables!' : A.fav ? `Favorito · ${AMISTAD.regalos[G.fav][0]} (+${AMISTAD.favorito} ♥)` : `Toca para regalar · +${AMISTAD.otro} ♥ o +${AMISTAD.favorito} ♥ si es su favorito`;
  parchar(v.querySelector('.amNivel'), [corazonA(V.n), `<div class="barraR"><i style="width:${V.por}%"></i><b>${lleno ? '¡Amistad completa!' : `${V.hay}/${V.pide}`}</b></div>`]);
  parchar(v.querySelector('.amRegalos'), DETALLES.map(d => { const n = amigosS().r[d] || 0, fav = A.fav && d === G.fav;
    return `<button class="amReg${n && !lleno ? '' : ' no'}${fav ? ' fav' : ''}" data-amreg="${d}" title="${AMISTAD.regalos[d][0]}">${picDetalle(d)}<b>${n}</b>${fav ? pic('amigo_favorito', '❤️') : ''}</button>`; }));
  parchar(v.querySelector('.amCamino'), AMISTAD.niveles.slice(1).map((_, k) => { const nv = k + 2, m = AMISTAD.momentos[nv], ya = A.cob.includes(nv), listo = listos.includes(nv);
    const que = m === undefined ? picsPremio(AMISTAD.premios[nv]).map(([h, n]) => `<span>${h}${n ? `<small>${n}</small>` : ''}</span>`).join('') : marcoFoto(pic(G.momentos[m].dib, ''), ya);
    return `<button class="amPaso${ya ? ' ya' : ''}${listo ? ' listo' : ''}${nv === V.n + 1 ? ' sig' : ''}${m === undefined ? '' : ' momento'}" data-ampaso="${nv}"><span class="amPunto">${pic('amigo_corazon', '❤️')}<b>${nv}</b></span><span class="amQue">${que}</span><span class="amEstado">${m !== undefined ? G.momentos[m].nombre : 'Nivel ' + nv}<b>${ya ? m === undefined ? '✓ Recogido' : 'Ver de nuevo' : listo ? m === undefined ? 'Recibir' : 'Ver historia' : faltaNani(id,nv) ? 'Con Nani' : `Faltan ${AMISTAD.niveles[nv-1]-A.pts} ♥`}</b></span></button>`; }));
}
function diceAmigo(t) {
  const g = $('panel').querySelector('.amGlobo'); if (!g) return; diceA = t; g.firstElementChild.textContent = t;
  animaP(g, [{ scale: '.7' }, { scale: '1.06', offset: .6 }, { scale: '1' }], 320);
}
// Darle un regalo: vuela a sus manos, salta de contento y la barra sube
function regalarAmigo(d, el) {
  const id = visitado, G = AMISTAD.gente[id], A = amigoDe(id), M = amigosS();
  if (nivelAmigo(id) >= AMISTAD.niveles.length) return diceAmigo('Ya no me debes nada. Quédate un ratito.');
  if (!(M.r[d] > 0)) { SON.error(); return diceAmigo('Los regalos salen de las misiones y los eventos.'); }
  const antes = avanceAmigo(id), fav = d === G.fav, r0 = el.querySelector('.pic').getBoundingClientRect(), q = $('panel').querySelector('.amQuien'), rq = q.getBoundingClientRect();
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
    if (sube) { SON.nivel(); const c = $('panel').querySelector('.amNivel .amCor'); animaP(c, [{ scale: '1' }, { scale: '1.7', offset: .4 }, { scale: '1' }], 620); chispas(-1, c.getBoundingClientRect());
      const camino = $('panel').querySelector('.amCamino'), p = camino.querySelector('.listo') || camino.querySelector('.sig');
      if (p) camino.scrollTo({ top: p.offsetTop - 6, behavior: pocoMovimiento.matches ? 'instant' : 'smooth' }); }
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
  chispas(-1, r); SON.cofre(); if (premioVuela(p, r)) avisoPremio(`¡De parte de ${nombreH(id)}!`, p, true);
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
  if (e.target.closest('[data-ficha-amigo]')) {
    const id = visitado, a = amigoDe(id), g = AMISTAD.gente[id], v = avanceAmigo(id);
    const favorito = a.fav ? 'Le encanta ' + AMISTAD.regalos[g.fav][0].toLowerCase() + '.' : g.pista;
    const el = $('panel').querySelector('.amEsc');
    el.insertAdjacentHTML('beforeend', `<div class="amFicha"><b>${nombreH(id)} · Nivel ${v.n}</b><span>${favorito}</span><span>${!v.pide ? 'Amistad completa' : a.dia === claveDia() ? 'Hoy ya sumaron amistad en la cafetería.' : 'Al servirle hoy sumas +' + AMISTAD.sirve + ' ♥.'}</span><button>Volver</button></div>`);
    el.querySelector('.amFicha button').onclick = () => el.querySelector('.amFicha').remove();
    return;
  }
  const t = e.target.closest('[data-amigo],[data-amvolver],[data-amreg],[data-ampaso],[data-amcosa],[data-ammom],[data-ammomento]'); if (!t) return;
  if (t.dataset.amigo) { SON.toc(); visitarAmigo(t.dataset.amigo); }
  else if ('amcosa' in t.dataset) { SON.boing(); animaP(t.firstElementChild, [{ rotate: '0deg' }, { rotate: '-9deg', offset: .25 }, { rotate: '7deg', offset: .5 }, { rotate: '-3deg', offset: .75 }, { rotate: '0deg' }], 700); }
  else if ('ammom' in t.dataset) { SON.toc(); abrirMomentos(); }
  else if (t.dataset.ammomento) { const [id, nv] = t.dataset.ammomento.split('|'); SON.toc(); visitado = id; if (amigoDe(id).cob.includes(+nv)) { deLibro = true; verMomento(id, +nv); } else visitarAmigo(id); }
  else if (t.dataset.amreg) regalarAmigo(t.dataset.amreg, t);
  else if (t.dataset.ampaso) pasoAmigo(+t.dataset.ampaso, t);
  else { SON.toc(); abrirAmigos(); }
});
