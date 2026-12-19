// La Cafetería · la cafetería viva (v3.68): el baño que se limpia frotando, los imprevistos y las estrellas del letrero. Números en BANO, SUCESOS y ESTRELLAS (config.js).
// ---------- La cafetería viva ----------
// S.vivo (se arma solo): limpio = desde cuándo está limpio el baño; limpiezas, sucesos y estrellas = cuántas lleva; ayuda = hasta cuándo le ayudan a
// limpiar; suc = el imprevisto de ahora ({ t, u, v, n: toques, id: quién }); ult = cuál fue el anterior; sigue = desde cuándo puede salir otro
const LETRERO = [16, 23.45], CALLE = { u: 17.4, v: 26.7, entra: 22, dur: 2800 };
const vivo = () => S.vivo || (S.vivo = { limpio: 0, limpiezas: 0, ayuda: 0, sucesos: 0, estrellas: 0, suc: null, ult: '', sigue: Date.now() + 120e3 });
// '' = no tiene baño; 'limpio'; 'sucio'; 'cobrar' = lo limpió su ayudante y el premio espera
function estadoBano() {
  if (!OBRA.bano()) return '';
  const V = vivo(); if (!V.limpio) V.limpio = Date.now() - (BANO.horas - .15) * HORA;   // recién puesto: se ensucia a los 9 minutos, para que se aprenda
  return Date.now() - V.limpio < BANO.horas * HORA ? 'limpio' : V.ayuda > Date.now() ? 'cobrar' : 'sucio';
}
const proximaEstrella = () => S.nivel >= ESTRELLAS.desde && ESTRELLAS.niveles[vivo().estrellas] || null;
let estrellaLista = false;
// ¿Hay algo que atender en la cafetería? (el «!» de la casita)
const hayVivo = () => !!vivo().suc || /sucio|cobrar/.test(estadoBano()) || estrellaLista;
// Desde el reloj de inicio.js, cada segundo
function vidaCafe() {
  const V = vivo(), e = proximaEstrella(); estrellaLista = !!e && progresoTarea(e).lista;
  $('estrellasBtn').classList.toggle('lista', estrellaLista);
  if (!V.suc && Date.now() > V.sigue && S.nivel >= SUCESOS.desde && S.tuto < 0 && !OBRA.construyendo() && OBRA.cuanto('asientos') >= SUCESOS.asientos) nuevoSuceso();
  asomarSuceso();
}
const calleOcupada = () => mundoEvento().some(x => x[3] > 25);   // la guagua o la fiesta están donde llega la camioneta
function nuevoSuceso(t) {
  const V = vivo(), tipos = Object.keys(SUCESOS.tipos).filter(x => x !== V.ult && (x !== 'bolso' || S.pedidos.filter(Boolean).length >= 3) && (x !== 'camioneta' || !calleOcupada()));
  t = t || tipos[azar(0, tipos.length - 1)];
  const [u, v] = OBRA.casillaVacia() || []; if (u == null && (t === 'derrame' || t === 'bolso')) t = calleOcupada() ? 'foto' : 'camioneta';
  V.suc = { t, u, v, n: 0 }; V.ult = t; camion = null; guardar(); dibujarBarra(); OBRA.pedir();
}
function finSuceso(rect) {
  const V = vivo(), x = SUCESOS.tipos[V.suc.t];
  V.suc = null; V.sucesos++; V.sigue = Date.now() + (SUCESOS.horas[0] + Math.random() * (SUCESOS.horas[1] - SUCESOS.horas[0])) * HORA / efectoEvento('sucesos');
  darPremio(x.premio); premioVuela(x.premio, rect); if (x.resenas) sumarResenas(x.resenas, rect);
  vidaCafe(); guardar(); dibujar(); OBRA.pedir();
}
// ---------- Lo que se ve en el mundo ----------
let camion = null;   // { t0: cuándo entró (o salió), sale }
const frena = x => 1 - Math.pow(1 - x, 3);
function cosasVivas(ahora, construye) {
  const V = vivo(), r = [], s = V.suc;
  r.push({ pieza: 'letrero', color: 'e' + V.estrellas, u: LETRERO[0], v: LETRERO[1], mundo: 1, toca: 'letrero' });   // v3.80: desde el principio, con el nombre de la cafetería
  for (const [pieza, color, u, v, toca] of mundoEvento()) r.push({ pieza, color, u: u + (v > 25 && s && s.t === 'camioneta' ? 6.5 : 0), v, mundo: 1, toca: toca ? 'evento' : '' });   // v3.69 (si ya estaba la camioneta, le deja su sitio)
  const b = estadoBano() === 'sucio' && OBRA.bano(); if (b) r.push({ pieza: 'suceso', color: 'charco', u: b.libre[0] + .5, v: b.libre[1] + .5, k: -.9, toca: 'bano' });
  if (s && !construye && s.t === 'bolso') r.push({ pieza: 'suceso', color: 'bolso', u: s.u + .5, v: s.v + .5, toca: 'suceso' });
  r.push(...cosasSucias(ahora, construye));   // v3.92 (js/limpieza.js): el derrame, el piso mojado y lo que se barre
  if (s && s.t === 'camioneta' && !construye && !camion) camion = { t0: ahora };
  if (camion && !construye) {
    const x = pocoMovimiento.matches ? 1 : Math.min(1, (ahora - camion.t0) / CALLE.dur);
    if (camion.sale && x >= 1) camion = null;
    else r.push({ pieza: 'camioneta', color: 'menta', u: CALLE.u + (camion.sale ? x * x * CALLE.entra : (frena(x) - 1) * CALLE.entra), v: CALLE.v, mundo: 1, toca: camion.sale ? '' : 'suceso', mueve: x < 1 });
  }
  return r;
}
// Las burbujas: pasan por acomodarGlobos() con las de los pedidos, así nunca tapan una cara. h: arriba de qué va; cuello: si va debajo, desde dónde
function globosVivos(esta) {
  const V = vivo(), r = [], e = estadoBano(), b = OBRA.bano(), s = V.suc, hay = (ico, cls = '') => ({ html: `<span class="globo">${ico}<i class="excl">!</i></span>`, cls: 'avisa ' + cls });
  if (b && (e !== 'limpio' || esta.ocupado)) r.push({ k: 'bano', u: b.u, v: b.v, h: 1.25, cuello: .2, ...(e === 'limpio' ? { html: '<span class="globo"><b>Ocupado</b></span>', cls: 'ocupado' } : hay(e === 'cobrar' ? pic('icono_moneda', '🪙') : icono('esponja'))) });
  if (s && s.t === 'camioneta' && camion && !camion.sale && Date.now() - camion.t0 >= CALLE.dur) r.push({ k: 'suceso', u: CALLE.u, v: CALLE.v, h: 2.15, cuello: 0, ...hay(icono('entrega')) });
  if (s && s.t === 'bolso') r.push({ k: 'suceso', u: s.u + .5, v: s.v + .5, h: .7, cuello: -.2, ...hay(icono('bolso')) });
  const gd = s && s.t === 'derrame' && globoDerrame(s); if (gd) r.push(gd);
  if (s && s.t === 'foto' && !posando && !document.querySelector('.fotoCafe')) { const q = quienFoto(esta.caras); if (q) r.push({ k: 'suceso', quien: q.id, u: q.u, v: q.v, h: q.h, cuello: q.cuello, ...hay(icono('camara')) }); }
  const ev = mundoEvento().find(x => x[4]), M = ev && miEvento(); if (M && avisaEvento(M)) r.push({ k: 'evento', u: ev[2], v: ev[3], h: 2.2, cuello: 0, ...hay(pic('icono_tareas', '📋')) });
  if (estrellaLista) r.push({ k: 'estrella', u: LETRERO[0], v: LETRERO[1], h: 1, cuello: 0, ...hay(icono('estrella')) });
  r.push(...globosAfuera(), ...globosPasos(esta), ...globosCalle());   // v3.88; v3.92
  return r;
}
const quienFoto = caras => { const l = caras.filter(x => x.ve && x.id && x.id !== encargado()); return l.find(x => x.id === vivo().suc.id) || l.find(x => andando.get(x.id)?.visto[0] === 's' && SERVICIO3D[x.id]) || l[0]; };
// Se tocó algo (en el mundo o su burbuja). rect: dónde, en la pantalla
function tocaVivo(que, rect) {
  if (tocaAfuera(que, rect) || tocaPasos(que, rect) || tocaCalle(que)) return;   // v3.88; v3.92
  if (que === 'evento') { SON.toc(); return abrirEvento(); }
  if (que === 'letrero' || que === 'estrella') { SON.toc(); return S.nivel < ESTRELLAS.desde ? cambiarNombreCafe() : abrirEstrellas(); }
  if (que === 'bano') return estadoBano() === 'cobrar' ? cobrarBano(rect) : (SON.toc(), abrirBano());
  const s = vivo().suc; if (!s) return;
  if (s.t === 'derrame') return trapear(s, rect);
  if (s.t === 'camioneta') return recibirEntrega(rect);
  if (s.t === 'foto') return tomarFoto();
  SON.toc(); abrirBolso();
}
// La camioneta: la caja vuela a los regalos (o al batidor) con una comida de las que piden, y se va
function recibirEntrega(rect) {
  const [cosa] = cosasParaPedidos(1), dest = [$('regalos'), $('batidorBtn')].find(x => x.getBoundingClientRect().width);
  S.regalos.push(cosa); camion = { t0: Date.now(), sale: true }; SON.cofre(); chispas(-1, rect);
  vuela(picDe(cosa), rect, dest.getBoundingClientRect(), { dur: 760, arco: 90, tam: 64, cls: 'conLuz' }).then(() => { SON.sale(); animaP(dest, [{ scale: '1' }, { scale: '1.2' }, { scale: '1' }], 260); });
  avisoPremioComida(cosa); finSuceso(rect);
}
const avisoPremioComida = o => aviso('¡Entrega especial!', `<span style="--k:0">${picDe(o)}<small>${datos(o).nombre}</small></span>`);
// La mesa posa en el salón y la foto se revela con los retratos ilustrados.
let posando = null;
const posaParaFoto = id => posando && posando.ids.includes(idPaseo(id));
function tomarFoto() {
  if (posando || document.querySelector('.fotoCafe')) return;
  const q = quienFoto(OBRA.caras()), evento = vivo().suc;
  if (!q) return;
  const mesa = id => {
    const g = andando.get(id);
    return g && !g.ruta && g.visto.startsWith('s') ? OBRA.mesaDe(+g.visto.slice(1)) : null;
  };
  const n = mesa(q.id), ids = [idPaseo(q.id)];
  if (n != null) for (const a of OBRA.caras()) {
    const id = idPaseo(a.id);
    if (a.id && !ids.includes(id) && mesa(a.id) === n && ids.length < 4) ids.push(id);
  }
  if (S.mascota && OBRA.naniCerca(q.u, q.v)) ids.push('nani');
  const escena = escenaPara(ids);
  if (!escena) return;
  const toma = posando = { ids: escena.ids, t0: Date.now() };
  OBRA.pedir();
  setTimeout(() => {
    if (posando !== toma) return;
    posando = null;
    if (enCafe() && vivo().suc === evento && evento?.t === 'foto') revelarFoto(escena, evento);
    OBRA.pedir();
  }, pocoMovimiento.matches ? 80 : 540);
}
function revelarFoto(escena, evento) {
  const f = crearRecuerdo(escena);
  guardarRecuerdo(f);
  const d = document.createElement('div');
  d.className = 'fotoCafe'; d.innerHTML = `<i class="flash"></i><div class="polaroid">${postalBahia(f)}<em>Guardada en Recuerdos</em></div>`;
  document.body.appendChild(d); SON.foto();
  const p = d.querySelector('.polaroid'), fin = () => { if (!d.isConnected || d._fin) return; d._fin = 1; const r = p.getBoundingClientRect(); if (vivo().suc === evento) finSuceso(r); const a = animaP(p, [{ scale: '1', opacity: 1 }, { scale: '1.04', offset: .25 }, { scale: '.5', translate: '0 60%', opacity: 0 }], 380, { fill: 'forwards' }); (a ? a.finished : espera(0)).then(() => d.remove(), () => d.remove()); };
  animaP(d.querySelector('.flash'), [{ opacity: .95 }, { opacity: 0 }], 520, { fill: 'forwards' }); animaP(p, [{ translate: '0 40%', scale: '.5', rotate: '-14deg', opacity: 0 }, { translate: '0 -4%', scale: '1.05', rotate: '5deg', opacity: 1, offset: .6 }, { translate: '0 0', scale: '1', rotate: '3deg' }], 560, { delay: 260, fill: 'backwards' });
  setTimeout(() => d.addEventListener('click', fin), 320); setTimeout(fin, 3400);
}
// El bolso: una nota con lo que su dueño pidió; hay que mirar los pedidos y dárselo
function abrirBolso() {
  const s = vivo().suc, ps = S.pedidos.filter(Boolean), veces = it => ps.filter(p => p.items.some(i => i.c === it.c && i.l === it.l)).length;
  if (!s.id || !ps.some(p => CLIENTES[p.q].id === s.id)) { const p = ps[azar(0, ps.length - 1)]; s.id = CLIENTES[p.q].id; }
  const due = ps.find(p => CLIENTES[p.q].id === s.id), pista = due.items.find(i => veces(i) === 1) || due.items[0], otros = ps.filter(p => p !== due).slice(0, 2);
  const cartas = [due, ...otros].sort((a, b) => a.q - b.q).map(p => `<button class="bsCarta" data-bolso="${CLIENTES[p.q].id}"><span class="bsCara">${picViva(CLIENTES[p.q].id, CLIENTES[p.q].emo)}</span><b>${CLIENTES[p.q].nombre.split(' ')[0]}</b><span class="bsPide">${p.items.map(i => picDe({ t: 'obj', ...i })).join('')}</span></button>`).join('');
  $('panel').innerHTML = `<div class="caja grandeV bolsoV"><button class="cerrar" title="Cerrar">✕</button><h2>¿De quién es?</h2>
    <div class="bsNota"><span class="bsBolso">${pz('suelta_6')}</span><p>Adentro hay una nota:<br><b>«Pedí: ${datos({ t: 'obj', ...pista }).nombre.toLowerCase()}»</b></p></div>
    <div class="bsCartas">${cartas}</div><div class="nota">Mira lo que pidió cada quien</div></div>`;
  $('panel').classList.add('ver');
}
// ---------- El baño: limpiarlo frotando ----------
let mugre = null;   // { x (su lienzo), queda (cuadritos sucios), total, p (último punto del dedo) }
const pieBano = e => { const V = vivo(), min = Math.ceil((V.limpio + BANO.horas * HORA - Date.now()) / 60e3), dias = Math.ceil((V.ayuda - Date.now()) / (24 * HORA));
  return e === 'sucio' ? `<div class="barraR"><i style="width:0%"></i><b>0 %</b></div><p>Frota con el dedo hasta que brille</p>`
    : `<p><b>¡Limpiecito!</b> Se ensucia en ${min > 59 ? Math.round(min / 60) + ' h' : min + ' min'}</p>${dias > 0 ? `<p class="bnAyuda">${icono('escoba')} Tu ayudante lo limpia ${dias > 1 ? `${dias} días más` : 'hasta mañana'}</p>`
      : `<button class="bnAyudante" data-ayudante="1"><span>${icono('escoba')}Que lo limpien por mí<br><small>${BANO.ayuda.dias} días</small></span><b>${BANO.ayuda.diamantes}${pic('icono_diamante', '💎')}</b></button>`}`; };
function abrirBano() {
  const e = estadoBano(); if (!e) return; const sucio = e === 'sucio';
  $('panel').innerHTML = `<div class="caja grandeV banoV${sucio ? ' sucio' : ''}"><button class="cerrar" title="Cerrar">✕</button><h2>El baño</h2>
    <div class="bnEsc">${pic('bano_limpio', '🚽')}${sucio ? '<canvas width="450" height="500"></canvas>' : ''}<i class="bnBrillo"></i><span class="bnEsponja">${icono('esponja')}</span></div>
    <div class="bnPie">${pieBano(e)}</div></div>`;
  $('panel').classList.add('ver'); mugre = null; if (sucio) ensuciar();
}
// La suciedad es otro dibujo encima del baño limpio: el dedo la borra. Se lleva la cuenta en cuadritos (los que tenían mugre)
function ensuciar() {
  const cv = $('panel').querySelector('.bnEsc canvas'), x = cv.getContext('2d', { willReadFrequently: true }), im = new Image();
  im.onload = () => {
    if (!cv.isConnected) return; x.drawImage(im, 0, 0, 450, 500); const d = x.getImageData(0, 0, 450, 500).data, queda = new Set();
    for (let j = 5; j < 500; j += 10) for (let i = 5; i < 450; i += 10) if (d[(j * 450 + i) * 4 + 3] > 60) queda.add(i + ',' + j);
    x.globalCompositeOperation = 'destination-out'; mugre = { cv, x, queda, total: queda.size, p: null };
  };
  im.onerror = () => insiste(im); im.src = archivoDe('bano_sucio');
}
function frotarMugre(e) {
  const m = mugre; if (!m || !m.cv.isConnected) return;
  const r = m.cv.getBoundingClientRect(), p = [(e.clientX - r.left) / r.width * 450, (e.clientY - r.top) / r.height * 500], R = 40, de = m.p || p; m.p = p;
  const largo = Math.hypot(p[0] - de[0], p[1] - de[1]), pasos = Math.max(1, Math.ceil(largo / 10));
  for (let k = 1; k <= pasos; k++) {
    const x = de[0] + (p[0] - de[0]) * k / pasos, y = de[1] + (p[1] - de[1]) * k / pasos, g = m.x.createRadialGradient(x, y, R * .55, x, y, R);
    g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); m.x.fillStyle = g; m.x.fillRect(x - R, y - R, 2 * R, 2 * R);
    for (const q of m.queda) { const [a, b] = q.split(','); if (Math.hypot(a - x, b - y) < R * .85) m.queda.delete(q); }
  }
  const esc = m.cv.parentElement, es = esc.querySelector('.bnEsponja'); es.classList.add('ver'); es.style.left = p[0] / 4.5 + '%'; es.style.top = p[1] / 5 + '%';
  if (largo > 2 && Date.now() - (m.b || 0) > 70) { m.b = Date.now(); SON.burbuja(); burbujaPerro(esc, e.clientX, e.clientY); }
  const hecho = 1 - m.queda.size / m.total, b = esc.parentElement.querySelector('.barraR'), pct = Math.min(100, Math.round(hecho / .94 * 100));
  b.firstElementChild.style.width = pct + '%'; b.lastElementChild.textContent = pct + ' %';
  if (hecho >= .94) banoLimpio(esc);
}
function banoLimpio(esc) {
  const cv = mugre.cv, v = esc.closest('.banoV'); mugre = null; esc.querySelector('.bnEsponja').classList.remove('ver');
  const a = animaP(cv, [{ opacity: 1 }, { opacity: 0 }], 350, { fill: 'forwards' }); (a ? a.finished : espera(0)).then(() => cv.remove(), () => cv.remove());
  const r = esc.getBoundingClientRect(), [x, y] = centro(r); v.classList.remove('sucio'); v.classList.add('brilla'); SON.nivel(); chispasP(x, y, 14, 'brillo', '✨', r.width * .42);
  cobrarBano(new DOMRect(x - 24, y - 24, 48, 48)); const pie = v.querySelector('.bnPie'); pie.innerHTML = pieBano('limpio'); animaP(pie, [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], 320);
}
function cobrarBano(rect) {
  const V = vivo(), b = OBRA.bano(); if (b && estadoBano() === 'sucio') mojar(b.libre[0] + .5, b.libre[1] + .5); V.limpio = Date.now(); V.limpiezas++; darPremio(BANO.premio); premioVuela(BANO.premio, rect); SON.monedas(); sumarResenas(BANO.resenas, rect);
  vidaCafe(); guardar(); dibujar(); OBRA.pedir();
}
// ---------- Estrellas de la cafetería ----------
// Las mismas cinco en la barra y en la jardinera. El nivel azul del retrato y las reseñas van aparte.
const formaPrestigio = 'M0 -46 Q5 -46 16 -21 L42 -17 Q51 -15 44 -7 L25 11 29 37 Q30 46 21 42 L0 31 -21 42 Q-30 46 -29 37 L-25 11 -44 -7 Q-51 -15 -42 -17 L-16 -21 Q-5 -46 0 -46Z';
function pintarPrestigio() {
  const b = $('estrellasBtn'), n = vivo().estrellas;
  b.hidden = S.nivel < ESTRELLAS.desde;
  if (b.hidden || b.dataset.n === String(n)) return;
  b.dataset.n = n;
  b.setAttribute('aria-label', `Estrellas de la cafetería, ${n} de ${ESTRELLAS.niveles.length}`);
  b.innerHTML = `<span aria-hidden="true">${ESTRELLAS.niveles.map((_, k) => `<svg viewBox="-55 -55 110 110">
    ${k ? '' : '<defs><linearGradient id="gemaCafe" x2=".2" y2="1"><stop stop-color="#ffe3fc"/><stop offset=".35" stop-color="#ff7eea"/><stop offset=".58" stop-color="#f132ca"/><stop offset="1" stop-color="#a50b94"/></linearGradient></defs>'}
    <path d="${formaPrestigio}" stroke="#743214" stroke-width="13" transform="translate(0 3)"/>
    <path d="${formaPrestigio}" stroke="#ffda76" stroke-width="9" stroke-linejoin="round" fill="${k < n ? 'url(#gemaCafe)' : '#88482c'}"/>
    ${k < n ? '<path fill="#fff" opacity=".7" d="M-34 -10 -12 -14 0 -34 -6 -9 -26 -4Z"/>' : ''}</svg>`).join('')}</span>`;
}
$('estrellasBtn').addEventListener('click', () => { if (!VISITA && S.nivel >= ESTRELLAS.desde) tocaVivo('estrella'); });
const bonoCaja = () => (1 + ESTRELLAS.caja * vivo().estrellas) * efectoEvento('caja');
// v3.89 (dibujos del dueño, css/lugares.css): el frente de la cafetería de noche; cada estrella es un bombillo en su hueco y lo que falta va en la pizarra
function abrirEstrellas() {
  const V = vivo(), e = proximaEstrella(), p = e && progresoTarea(e), pct = Math.round(ESTRELLAS.caja * 100);
  return abrirLugar('estrellas', 'estrellasV', null, `<button class="esNombre" data-estrella="nombre"><span>${sinHtml(nombreCafe())}</span>${icono('lapiz')}</button>
    <div class="esFila">${ESTRELLAS.niveles.map((_, k) => `<span class="${k < V.estrellas ? 'si' : ''}${k === V.estrellas ? ' sigue' : ''}" style="--k:${k}">${pz(k < V.estrellas ? 'resena_4' : 'resena_5')}</span>`).join('')}</div>
    <div class="elPiz"><p>${V.estrellas ? `Tu caja guarda <b>${V.estrellas * pct} % más</b>` : `Cada estrella: tu caja guarda <b>${pct} % más</b>`}</p>
    ${e ? `<div class="lleva">${p.partes.map(([n, hay, falta]) => `<div class="${hay >= falta ? 'ok' : ''}"><i class="caja">${hay >= falta ? icono('tarea_lista') : ''}</i><span>${n}</span><b>${hay}/${falta}</b></div>`).join('')}</div>
      ${p.lista ? `<button class="hacer" data-estrella="1">¡Quiero mi estrella! ${e.diamantes}${pic('icono_diamante', '💎')}</button>` : `<div class="esPremio">Premio: <b>${e.diamantes}</b>${pic('icono_diamante', '💎')}</div>`}`
      : `<div class="elTodas">¡Cinco estrellas!<br><small>La mejor cafetería de la playa</small></div>`}</div>`, '<i class="elLuz"></i><i class="elLuz dos"></i>');
}
function ganarEstrella(b) {
  const V = vivo(), e = proximaEstrella(); if (!e || !progresoTarea(e).lista) return;
  const r = b.getBoundingClientRect(), q = $('panel').querySelector('.esFila .sigue'); V.estrellas++; estrellaLista = false; $('estrellasBtn').classList.remove('lista'); S.diamantes += e.diamantes; recursoVuela('diamantes', e.diamantes, r);
  SON.nivel(); vuela(icono('estrella'), r, q.getBoundingClientRect(), { dur: 620, arco: 60, cls: 'conLuz' }).then(() => { if (!q.isConnected) return; SON.une(6); chispas(-1, q.getBoundingClientRect()); vidaCafe(); const v = abrirEstrellas(), s = [...v.querySelectorAll('.esFila .si')].pop();   // se enrosca en su hueco y se enciende
    animaP(s, [{ rotate: '-200deg', scale: '.6' }, { rotate: '0deg', scale: '1.35', offset: .7 }, { scale: '1' }], 760); v.querySelectorAll('.elLuz').forEach(l => animaP(l, [{ scale: '1' }, { scale: '1.9', offset: .4 }, { scale: '1' }], 900, { delay: 420 })); });
  guardar(); dibujar(); OBRA.pedir();
}
// ---------- Toques de estas ventanas ----------
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-bolso]'), a = e.target.closest('[data-ayudante]'), s = e.target.closest('[data-estrella]');
  if (s && s.dataset.estrella === 'nombre') { SON.toc(); return cambiarNombreCafe(); }
  if (s) { if (!s.disabled) { s.disabled = true; ganarEstrella(s); } return; }
  if (c && vivo().suc) {
    if (c.dataset.bolso !== vivo().suc.id) { SON.error(); c.classList.add('no'); c.disabled = true; c.querySelector('b').textContent = 'No es mío'; animaP(c, [0, -6, 6, -4, 0].map(x => ({ translate: x + 'px 0' })), 280); return; }
    const r = c.getBoundingClientRect(); SON.nivel(); c.querySelector('b').textContent = '¡Gracias!'; c.classList.add('si'); chispas(-1, r); setTimeout(() => { $('panel').classList.remove('ver'); finSuceso(r); }, 800); delete vivo().suc.id; c.disabled = true;
  }
  if (a) {   // pide un segundo toque antes de gastar diamantes
    if (S.diamantes < BANO.ayuda.diamantes) { SON.error(); return aviso(`Te faltan ${BANO.ayuda.diamantes - S.diamantes} 💎`); }
    if (!a.classList.contains('seguro')) { SON.toc(); a.classList.add('seguro'); a.querySelector('small').textContent = '¡Toca otra vez!'; return; }
    S.diamantes -= BANO.ayuda.diamantes; vivo().ayuda = Date.now() + BANO.ayuda.dias * 24 * HORA; SON.une(5); guardar(); dibujar(); $('panel').querySelector('.bnPie').innerHTML = pieBano('limpio');
  }
});
$('panel').addEventListener('pointerdown', e => { if (mugre && e.target.closest('.banoV') && !e.target.closest('.cerrar')) { e.preventDefault(); mugre.p = null; mugre.dedo = e.pointerId; frotarMugre(e); } });   // también si empieza en la orilla
addEventListener('pointermove', e => { if (mugre && mugre.dedo === e.pointerId) frotarMugre(e); });
['pointerup', 'pointercancel'].forEach(t => addEventListener(t, e => { if (mugre && mugre.dedo === e.pointerId) { mugre.dedo = null; mugre.p = null; mugre.cv.parentElement.querySelector('.bnEsponja').classList.remove('ver'); } }));
