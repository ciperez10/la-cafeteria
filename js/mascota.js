// La Cafetería · la perrita (v3.19; ventana nueva y cocina en v3.21): se cuida como un Tamagotchi (números en MASCOTA, config.js). No crece (por ahora).
// S.mascota = { nombre, nace, t, comida, higiene, feliz, popos: [cuándo], popoH, banio?, regalo, regaloT, racha: { n, k, hoy }, mimos,
//               tiene: [ids comprados], ropa, jugo: { juguete: cuándo }, cosas: { camita: [u, v], platito: [u, v] }, comioT,
//               tab: su cocina (tablerito de 6×7, formato 9), vista: lo más rico que ya hizo }   (null hasta que se adopta)
// Las barras bajan solas con las horas (se calcula al mirar, con S.mascota.t; dormida bajan a la mitad). Su comida (cadena 'perro') se hace
// en su cocina (un tablerito aparte con su Bolsa de croquetas) y se arrastra hasta ella; cariño frotando con el dedo, popó que se limpia
// tocándola, baño frotando, regalo con la felicidad al tope, racha y su tienda (lo comprado aparece en su cuarto).
// Su botón (#perroBtn) va en la cafetería; ella pasea por la cafetería, duerme en su camita y come en su platito (js/cafeteria.js).
function perritaNueva(nombre, comida = 70, feliz = 70, nace = Date.now()) {
  const t = Date.now();
  return { nombre, nace, t, comida: Math.round(comida), higiene: 90, feliz: Math.round(feliz), popos: [], popoH: 0, regalo: null, regaloT: 0,
    racha: { n: 0, k: '', hoy: null }, mimos: 0, tiene: [], ropa: '', jugo: {}, cosas: {}, comioT: 0, tab: cocinaNueva(1, [{ l: 1 }, { l: 1 }, { l: 2 }]), vista: 2 };
}

// ---------- Sus dibujos 2D ----------
// Quietos: feliz, triste, sucia, boca (abre la boca: le llega la comida), come (lamiéndose), mimo (ojitos cerrados), durmiendo.
// Animados (WebP, solo en su ventana): come_anim (mastica) y mimo_anim (le pasan la mano por la cabeza). Con ropa: perro_ropa_<prenda>.
let posePerro = null;   // { id, hasta }: lo que está haciendo ahora mismo (comer, mimo, jugar)
const durmiendoEn = t => { const h = new Date(t).getHours(); return h >= MASCOTA.noche[0] || h < MASCOTA.noche[1]; };
const durmiendo = () => !!S.mascota && durmiendoEn(Date.now());
const hayDibujo = id => !!DIBUJOS[id];
function perroId(quieto) {
  const m = S.mascota;
  if (posePerro && Date.now() < posePerro.hasta) { const id = 'perro_' + posePerro.id; return quieto ? id.replace('_anim', '') : id; }
  if (!m) return 'perro_feliz';
  if (durmiendo()) return hayDibujo('perro_durmiendo') ? 'perro_durmiendo' : 'perro_mimo';
  if (m.higiene < MASCOTA.sucia) return 'perro_sucia';
  if (humorPerro() === 'triste') return 'perro_triste';
  return m.ropa && hayDibujo('perro_ropa_' + m.ropa) ? 'perro_ropa_' + m.ropa : 'perro_feliz';
}
const perroPic = (cls = '', quieto) => { const id = perroId(quieto); return pic(id, id === 'perro_triste' ? '🥺' : '🐶', cls); };
function posar(id, ms) {
  posePerro = { id, hasta: Date.now() + ms }; clearTimeout(posar.t);
  posar.t = setTimeout(() => { refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir(); }, ms + 30);
}

// ---------- El tiempo: las barras bajan, hace popó ----------
function horasPerro() {
  const m = S.mascota; if (!m) return;
  const ahora = Date.now(); let t = Math.max(m.t, ahora - 30 * 864e5);
  while (t < ahora) {
    const paso = Math.min(ahora - t, 600e3), h = paso / 3600e3, duerme = durmiendoEn(t), f = duerme ? .5 : 1, np = m.popos.length;
    m.comida = Math.max(0, m.comida - MASCOTA.baja.comida * h * f);
    m.higiene = Math.max(0, m.higiene - (MASCOTA.baja.higiene + np * MASCOTA.popoBaja.higiene) * h * f);
    m.feliz = Math.max(0, m.feliz - (MASCOTA.baja.feliz + np * MASCOTA.popoBaja.feliz + (m.higiene < MASCOTA.sucia ? MASCOTA.sucioBaja : 0)) * h * f);
    if (!duerme && (m.popoH += h) >= MASCOTA.popoCada) { m.popoH = 0; if (m.popos.length < MASCOTA.popoMax) m.popos.push(t + paso); }
    t += paso;
  }
  m.t = ahora;
}
const humorPerro = () => { const m = S.mascota; if (!m) return 'feliz';
  const x = Math.min(m.comida, m.feliz); return x < MASCOTA.triste ? 'triste' : x >= 60 ? 'feliz' : 'normal'; };
const necesitaPerro = () => { const m = S.mascota; return !m || humorPerro() === 'triste' || m.higiene < MASCOTA.sucia || m.popos.length > 0 || !!m.regalo; };

// ---------- Racha de cuidados: el día cuenta si comió, quedó limpia (sin popó y sin estar sucia) y tuvo mimos ----------
const rachaPerro = () => { const r = S.mascota.racha; return r.k === claveDia() || r.k === claveAyer() ? r.n : 0; };
function hoyPerro() { const r = S.mascota.racha, k = claveDia(); if (!r.hoy || r.hoy.k !== k) r.hoy = { k, comio: 0, limpia: 0, mimo: 0 }; return r.hoy; }
function cuidado(que) {
  const m = S.mascota, hoy = hoyPerro(), r = m.racha;
  if (que) hoy[que] = 1;
  if (!m.popos.length && m.higiene >= MASCOTA.sucia) hoy.limpia = 1;
  if (r.k === hoy.k || !(hoy.comio && hoy.limpia && hoy.mimo)) return;
  r.n = r.k === claveAyer() ? r.n + 1 : 1; r.k = hoy.k;
  const meta = MASCOTA.racha.metas[r.n], p = { ...MASCOTA.racha.diaria };
  if (meta) for (const [k, v] of Object.entries(meta)) p[k] = (p[k] || 0) + v;
  darPremio(p); dibujarBarra();
  avisoLuego(`¡${r.n} día${r.n > 1 ? 's' : ''} seguido${r.n > 1 ? 's' : ''} cuidando a ${m.nombre}! ${iconoT('llamita')}<br>${textoPremio(p)}`, () => SON.cofre());
}

// ---------- El regalo: con la felicidad al tope deja uno en la cafetería (cada `regalo.horas` como mucho) ----------
function revisarRegalo() {
  const m = S.mascota;
  if (m.regalo || m.feliz < 99 || humorPerro() === 'triste' || Date.now() - m.regaloT < MASCOTA.regalo.horas * 3600e3) return;
  const ps = MASCOTA.regalo.premios; let r = Math.random() * ps.reduce((s, x) => s + x.p, 0);
  m.regalo = (ps.find(x => (r -= x.p) < 0) || ps[0]).premio; m.regaloT = Date.now();
  avisoLuego(`¡${m.nombre} te dejó un regalo en la cafetería! 🎁`, () => SON.cofre()); OBRA.pedir && OBRA.pedir();
}
function abrirRegaloPerro() {
  const m = S.mascota; if (!m || !m.regalo) return;
  const p = m.regalo; m.regalo = null; darPremio(p); guardar(); dibujarBarra(); SON.cofre();
  aviso(`¡Regalo de ${m.nombre}! 🎁<br>${textoPremio(p)}`); refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
}


// ---------- La cocina de la perrita (v3.21): un tablerito aparte, como Tesoros de la marea, para hacer su comida ----------
// S.mascota.tab: 6×7 casillas; { gen: nivel } es su Bolsa de croquetas (cada toque gasta 1 ⚡) y { l } una comida de la cadena 'perro'.
// Se unen 2 iguales para subir de nivel; lo hecho sale en la pestaña Comida de su ventana y se arrastra hasta ella para que coma.
const PC = 6, PF = 7, PGEN = 3 * PC + 2;
function cocinaNueva(genL = 1, cosas = []) {
  const b = Array(PC * PF).fill(null); b[PGEN] = { gen: Math.max(1, Math.min(GEN_UNE.croquetas.niveles.length, genL)) };
  for (const o of cosas) { const i = b.findIndex(x => !x); if (i >= 0) b[i] = o; }
  return b;
}
const nivelesPerro = () => CADENAS.perro.niveles.length;
const picComida = l => pic('perro_' + l, CADENAS.perro.niveles[l - 1][1]);
const nombreComida = l => CADENAS.perro.niveles[l - 1][0];
// Lo que hay hecho en la cocina, de lo más rico a lo más sencillo: [{ l, n }]
function platosPerro() {
  const n = {};
  for (const o of S.mascota.tab) if (o && o.l) n[o.l] = (n[o.l] || 0) + 1;
  return Object.keys(n).map(Number).sort((a, b) => b - a).map(l => ({ l, n: n[l] }));
}

// ---------- Cuidados ----------
function gasta(e) {
  actualizarEnergia();
  if (S.energia < e) { SON.error(); aviso('Te falta energía ⚡<br>Se llena sola: 1 por minuto'); return false; }
  S.energia -= e; dibujarBarra(); return true;
}
const shh = () => { SON.toc(); aviso(`Shh… ${S.mascota.nombre} está durmiendo 💤<br>Despierta a las ${MASCOTA.noche[1]}:00`); };
const cuartoP = () => $('panel').querySelector('.perroV .cuarto');
// Comer: la comida se arrastra hasta ella (con la boca abierta) y al soltarla mastica y se lame. No gasta energía (hacerla ya gastó)
function darDeComer(l) {
  horasPerro(); const m = S.mascota;
  if (durmiendo()) return shh();
  if (m.comida >= 99) { SON.toc(); posePerro = null; refrescarPerro(); return aviso(`${m.nombre} está llenita 🐶`); }
  const i = m.tab.findIndex(o => o && o.l === l); if (i < 0) return;
  m.tab[i] = null;
  m.comida = Math.min(100, m.comida + MASCOTA.llena(l)); m.feliz = Math.min(100, m.feliz + MASCOTA.felizComer); m.comioT = Date.now();
  SON.une(); cuidado('comio'); revisarRegalo(); guardar();
  clearTimeout(darDeComer.t);
  posar('come_anim', 2400); refrescarPerro();
  darDeComer.t = setTimeout(() => { posar('come', 1200); refrescarPerro(); }, 2400);
}
// Un mimo (frotar con el dedo): sube la felicidad; cada `mimo.energiaCada` mimos, 1 ⚡. Devuelve false si ya no se puede seguir
function mimo() {
  horasPerro(); const m = S.mascota, cu = cuartoP();
  if (durmiendo()) { shh(); return false; }
  if (m.feliz >= 99) { SON.toc(); aviso(`¡${m.nombre} ya está feliz!<br>Vuelve más tarde`); return false; }
  if (m.mimos % MASCOTA.mimo.energiaCada === 0 && !gasta(1)) return false;
  m.mimos++; m.feliz = Math.min(100, m.feliz + MASCOTA.mimo.sube);
  SON.toc(); cuidado('mimo'); revisarRegalo(); guardar();
  posar('mimo_anim', 1600); if (cu) corazon(cu); refrescarPerro(); return true;
}
// Popó: tocarla la limpia (gratis); pasa una escobita
function limpiarPopo(k) {
  horasPerro(); const m = S.mascota; if (!m.popos.length) return;
  k = Math.max(0, Math.min(k, m.popos.length - 1));
  const cu = cuartoP(), el = cu && cu.querySelector('.popoP.p' + k);
  if (el) { const r = el.getBoundingClientRect(), rc = cu.getBoundingClientRect(), e = document.createElement('i'); e.className = 'escobaP';
    e.innerHTML = pic('icono_escoba', '🧹'); e.style.left = (r.left - rc.left) + 'px'; e.style.top = (r.top - rc.top - r.height * .4) + 'px'; cu.appendChild(e); setTimeout(() => e.remove(), 700); }
  m.popos.splice(k, 1); m.higiene = Math.min(100, m.higiene + MASCOTA.limpiar);
  SON.toc(); cuidado(); guardar(); aviso('¡Limpiecito! ✨'); refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
}
// Bañarla: cuesta energía al empezar; sale su bañerita con burbujas y se frota con el dedo hasta dejarla limpia y brillante
function empezarBanio() {
  horasPerro(); const m = S.mascota;
  if (durmiendo()) return shh();
  if (m.banio == null) {
    if (m.higiene >= 99) { SON.toc(); return aviso(`${m.nombre} ya está limpiecita ✨`); }
    if (!gasta(MASCOTA.banio.energia)) return; m.banio = 0; guardar();
  }
  SON.toc(); aviso('¡Frótala con el dedo para bañarla! 🫧'); refrescarPerro();
}
function frotarBanio(d, x, y) {
  const m = S.mascota, cu = cuartoP(); if (m.banio == null || !cu) return;
  m.banio += d;
  if (Math.random() < Math.min(1, d / 25)) burbujaPerro(cu, x, y);
  const b = cu.querySelector('.espuma'); if (b) b.style.opacity = Math.min(1, .25 + m.banio / MASCOTA.banio.frote).toFixed(2);
  if (m.banio < MASCOTA.banio.frote) return;
  delete m.banio; m.higiene = 100; m.feliz = Math.min(100, m.feliz + MASCOTA.banio.feliz);
  cuidado(); revisarRegalo(); guardar(); SON.nivel(); aviso(`¡${m.nombre} quedó limpiecita y brillante! ✨`);
  refrescarPerro(); pintarPerroBtn(); cu.classList.remove('brilla'); void cu.offsetWidth; cu.classList.add('brilla');
}
function burbujaPerro(cu, x, y) {
  const r = cu.getBoundingClientRect(), b = document.createElement('i'); b.className = 'burbujaP';
  b.innerHTML = pic('perro_burbuja', '🫧'); b.style.left = (x - r.left) + 'px'; b.style.top = (y - r.top) + 'px'; b.style.setProperty('--s', (.6 + Math.random() * .7).toFixed(2));
  cu.appendChild(b); setTimeout(() => b.remove(), 1100);
}
// Jugar con un juguete (se toca en su cuarto): sube la felicidad (cada juguete una vez por hora)
function jugar(id) {
  horasPerro(); const m = S.mascota, [nom] = MASCOTA.tienda.juguetes[id];
  if (durmiendo()) return shh();
  const falta = Math.ceil(((m.jugo[id] || 0) + MASCOTA.juguete.horas * 3600e3 - Date.now()) / 60000);
  if (falta > 0) { SON.toc(); return aviso(`Ya jugó con ${nom.toLowerCase()}<br>Otra vez en ${textoDuracion(falta)}`); }
  m.jugo[id] = Date.now(); m.feliz = Math.min(100, m.feliz + MASCOTA.juguete.sube);
  SON.une(); cuidado(); revisarRegalo(); guardar();
  const el = cuartoP()?.querySelector(`[data-juega="${id}"]`); if (el) { el.classList.remove('salta'); void el.offsetWidth; el.classList.add('salta'); }
  if (hayDibujo('perro_juega')) posar('juega', 1600);
  refrescarPerro('juega');
}

// ---------- Su ventana (v3.21): su cuarto con ella en el centro, las tres barras arriba y abajo Comida, Higiene y Tienda ----------
let pestanaP = 'comida', tabTienda = 'ropa';
// Lo suyo en el cuarto: camita, platito, juguetes (se tocan para jugar), su ropa en el perchero (se toca para ponérsela) y el regalo
const SITIO_JUG = [[66, 25], [80, 23], [36, 28], [54, 29]];   // en el fondo del piso (detrás de ella)
function abrirPerro() {
  if (!S.mascota) return abrirAdopcion();
  horasPerro(); guardar();
  $('panel').innerHTML = `<div class="caja perroV hud"><button class="cerrar" title="Cerrar">✕</button>
    <h2 class="perroNom"><span></span><button class="editar" title="Cambiar el nombre">${icono('lapiz')}</button></h2>
    <div class="barrasP">
      <div class="barraP comida"><span class="ico">${pic('icono_comida_perro', '🍖')}</span><b>Hambre</b><span class="tubo"><i></i></span></div>
      <div class="barraP higiene"><span class="ico">${pic('icono_higiene', '🫧')}</span><b>Higiene</b><span class="tubo"><i></i></span></div>
      <div class="barraP feliz"><span class="ico">${pic('icono_carino', '💗')}</span><b>Felicidad</b><span class="tubo"><i></i></span></div>
    </div>
    <div class="cuarto" title="Frótala para darle cariño"><i class="pared"><i class="ventanaC"></i></i><i class="piso"></i><i class="alfombra"></i>
      <span class="cosasC"></span><span class="tinaC">${pic('perro_banera', '🛁')}</span>
      <div class="perroFig"></div><i class="espuma"></i><span class="burbujasC"><i></i><i></i><i></i><i></i><i></i></span>
      <span class="popos"></span><span class="zzz">z<b>z</b><b>z</b></span>
      <button class="rachaC" data-racha="1" title="Racha de cuidados"></button></div>
    <p class="pista"></p>
    <div class="tabsH">${[['comida', 'icono_comida_perro', '🍖', 'Comida'], ['higiene', 'perro_banera', '🛁', 'Higiene'], ['tienda', 'perro_tienda', '🏪', 'Tienda']]
      .map(([k, id, emo, t]) => `<button data-hud="${k}">${pic(id, emo)}<b>${t}</b></button>`).join('')}</div>
    <div class="hudCuerpo"></div></div>`;
  $('panel').classList.add('ver'); refrescarPerro();
}
// Cambia solo lo que cambió (sin parpadeos)
function refrescarPerro(anim) {
  const v = $('panel').querySelector('.perroV.hud'); if (!v) return;
  const m = S.mascota, humor = humorPerro(), duerme = durmiendo(), id = perroId(), ahora = Date.now();
  const nom = v.querySelector('.perroNom span'); if (nom) nom.textContent = m.nombre;
  const fig = v.querySelector('.perroFig'), html = perroPic();
  if (fig._h !== html) { fig.innerHTML = html; fig._h = html; }
  fig.className = 'perroFig ' + humor + (id === 'perro_durmiendo' ? ' duerme' : '') + (id === 'perro_mimo_anim' ? ' ancha' : '');
  if (anim) { void fig.offsetWidth; fig.classList.add(anim); }
  const cu = v.querySelector('.cuarto'); cu.classList.toggle('banio', m.banio != null); cu.classList.toggle('duerme', duerme);
  v.querySelector('.espuma').style.opacity = m.banio != null ? Math.min(1, .25 + m.banio / MASCOTA.banio.frote).toFixed(2) : 0;
  // Lo suyo en el cuarto
  const cosas = [];
  if (m.tiene.includes('camita')) cosas.push(`<button class="cosaC camita" data-pon="camita" title="Ponerla en la cafetería">${pic('perro_camita', '🛏️')}${m.cosas.camita ? '' : '<i class="cuenta">!</i>'}</button>`);
  if (m.tiene.includes('platito')) cosas.push(`<button class="cosaC platito" data-pon="platito" title="Ponerlo en la cafetería">${pic('perro_platito', '🥣')}${m.cosas.platito ? '' : '<i class="cuenta">!</i>'}</button>`);
  m.tiene.filter(j => MASCOTA.tienda.juguetes[j]).forEach((j, k) => { const [x, y] = SITIO_JUG[k % SITIO_JUG.length];
    cosas.push(`<button class="cosaC jug" data-juega="${j}" title="Jugar" style="left:${x}%;bottom:${y}%">${pic('perro_juguete_' + j, MASCOTA.tienda.juguetes[j][1])}</button>`); });
  const ropa = m.tiene.filter(r => MASCOTA.tienda.ropa[r]);
  if (ropa.length) cosas.push(`<span class="percheroC">${ropa.map(r => `<button class="ropaC${m.ropa === r ? ' on' : ''}" data-ropa="${r}" title="${m.ropa === r ? 'Quitársela' : 'Ponérsela'}">${pic('perro_ropa_' + r, MASCOTA.tienda.ropa[r][1])}</button>`).join('')}</span>`);
  if (m.regalo) cosas.push(`<button class="regaloC" data-regalo="1" title="¡Te dejó un regalo!">${pic('perro_regalo', '🎁')}</button>`);
  parchar(v.querySelector('.cosasC'), cosas);
  parchar(v.querySelector('.popos'), m.popos.map((t, k) => `<button class="popoP p${k}" data-popo="${k}" title="Limpiar">${pic('perro_popo', '💩')}${ahora - t > MASCOTA.moscas * 3600e3 ? '<i class="mosca">🪰</i>' : ''}</button>`));
  v.querySelector('.rachaC').innerHTML = `${iconoT('llamita')}<b>${rachaPerro()}</b>`;
  const en = pic('icono_energia', '⚡', 'enTexto');
  v.querySelector('.pista').innerHTML = duerme ? `Está durmiendo 💤 Despierta a las ${MASCOTA.noche[1]}:00`
    : m.banio != null ? 'Frótala con el dedo para bañarla 🫧'
    : `Frótala con el dedo para darle cariño · 1 ${en} cada ${MASCOTA.mimo.energiaCada} mimos`;
  const barra = (cl, x, bajo) => { const b = v.querySelector('.barraP.' + cl); b.querySelector('i').style.width = Math.round(x) + '%'; b.title = Math.round(x) + '%'; b.classList.toggle('bajo', x < bajo); };
  barra('comida', m.comida, MASCOTA.triste); barra('higiene', m.higiene, MASCOTA.sucia); barra('feliz', m.feliz, MASCOTA.triste);
  v.querySelectorAll('[data-hud]').forEach(b => b.classList.toggle('on', b.dataset.hud === pestanaP));
  v.querySelector('[data-hud="higiene"]').classList.toggle('alerta', m.popos.length > 0 || m.higiene < MASCOTA.sucia);
  const cuerpo = v.querySelector('.hudCuerpo'); cuerpo.dataset.p = pestanaP;
  parchar(cuerpo, pestanaP === 'comida' ? cuerpoComida() : pestanaP === 'higiene' ? cuerpoHigiene() : cuerpoTienda());
}
function cuerpoComida() {
  const ps = platosPerro();
  return [`<div class="platos">${ps.length ? ps.map(p => `<button class="plato" data-l="${p.l}" title="${nombreComida(p.l)}">${picComida(p.l)}<b>+${MASCOTA.llena(p.l)}</b>${p.n > 1 ? `<i>×${p.n}</i>` : ''}</button>`).join('')
      : `<p class="vacio">No tiene comida hecha. Entra a su cocina y une sus croquetas: lo más rico la llena más.</p>`}</div>`,
    `<p class="pista corta">${ps.length ? 'Arrastra la comida hasta ella para dársela' : ''}</p>`,
    `<button class="hacerC" data-cocina="1">${pic('croquetas_' + S.mascota.tab[PGEN].gen, '🛍️')}<b>Hacer comida</b></button>`];
}
function cuerpoHigiene() {
  const m = S.mascota, en = pic('icono_energia', '⚡', 'enTexto');
  return [`<div class="accionesH">
    <button class="accP banioB${m.banio != null ? ' on' : ''}" data-banio="1">${pic('perro_banera', '🛁')}<b>${m.banio != null ? 'Bañándola…' : 'Bañar'}</b>${m.banio != null ? '' : `<small>${MASCOTA.banio.energia} ${en}</small>`}</button>
    <button class="accP limpiaB" data-limpia="1"${m.popos.length ? '' : ' disabled'}>${pic('icono_escoba', '🧹')}<b>Limpiar popó</b>${m.popos.length ? `<i class="cuenta">${m.popos.length}</i>` : ''}</button></div>`,
    `<p class="pista corta">${m.banio != null ? 'Frótala con el dedo hasta que quede brillante ✨' : m.popos.length ? 'También puedes tocar la popó para limpiarla' : m.higiene < MASCOTA.sucia ? `¡${m.nombre} necesita un baño!` : 'Está limpiecita ✨'}</p>`];
}
function cuerpoTienda() {
  const m = S.mascota, tab = tabTienda, quedan = Object.entries(MASCOTA.tienda[tab]).filter(([id]) => !m.tiene.includes(id));
  return [`<div class="tabs tabsP">${[['ropa', 'Ropa'], ['juguetes', 'Juguetes'], ['cosas', 'Sus cosas']].map(([k, t]) => `<button data-tab="${k}" class="${k === tab ? 'on' : ''}">${t}</button>`).join('')}</div>`,
    `<div class="articulos">${quedan.length ? quedan.map(([id, [nom, emo, precio]]) => `<div class="artP">${pic(dibujoArticulo(tab, id), emo)}<b>${nom}</b><button class="compraP" data-compra="${id}">${precio} ${monedaT()}</button></div>`).join('')
      : `<p class="vacio">¡Ya tiene ${tab === 'ropa' ? 'toda su ropa' : tab === 'juguetes' ? 'todos sus juguetes' : 'todas sus cosas'}! Lo suyo está en su cuarto.</p>`}</div>`,
    `<p class="pista corta">${tab === 'ropa' ? 'Su ropa va en el perchero de su cuarto: tócala para ponérsela.' : tab === 'juguetes' ? 'Sus juguetes van en su cuarto: tócalos para jugar.' : 'Su camita y su platito van en su cuarto; tócalos ahí para ponerlos también en tu cafetería.'}</p>`];
}
function corazon(cu) {
  const h = document.createElement('i'); h.className = 'corazonP'; h.textContent = '❤'; h.style.left = (35 + Math.random() * 30) + '%';
  cu.appendChild(h); setTimeout(() => h.remove(), 900);
}
function verRacha() {
  const hoy = hoyPerro(), n = rachaPerro(), sig = Object.keys(MASCOTA.racha.metas).map(Number).find(d => d > n);
  const pasos = [['comio', 'Comió'], ['limpia', 'Limpia'], ['mimo', 'Cariño']].map(([k, t]) => `${hoy[k] ? '✅' : '⬜'} ${t}`).join(' · ');
  SON.toc(); aviso(`${iconoT('llamita')} Racha de cuidados: ${n} día${n === 1 ? '' : 's'}<br>Hoy: ${pasos}${sig ? `<br>Día ${sig}: ${textoPremio(MASCOTA.racha.metas[sig])}` : ''}`);
}
const TAMA = () => hayDibujo('tamagotchi') ? `<img class="tamaImg" src="${archivoDe('tamagotchi')}" alt="">` : '';
function abrirAdopcion() {
  $('panel').innerHTML = `<div class="caja perroV adopta"><button class="cerrar" title="Cerrar">✕</button><h2>¡Llegó una perrita!</h2>
    <div class="tama${TAMA() ? ' dibujado' : ''}">${TAMA()}<div class="tamaPant"><div class="perroFig feliz">${pic('perro_feliz', '🐶')}</div></div><div class="tamaBotones"><i></i><i></i><i></i></div></div>
    <p>Se quiere quedar en tu cafetería. Hazle su comida, báñala y dale cariño para que esté feliz.<br>¿Cómo se va a llamar?</p>
    <input id="nombrePerro" maxlength="16" placeholder="Su nombre" autocomplete="off">
    <button class="adoptar">Adoptar</button></div>`;
  $('panel').classList.add('ver');
}
function adoptar() {
  const n = ($('nombrePerro')?.value || '').trim();
  if (!n) { SON.error(); $('nombrePerro')?.focus(); return aviso('Ponle un nombre'); }
  S.mascota = perritaNueva(n);
  guardar(); dibujar(); SON.nivel(); pestanaP = 'comida'; abrirPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
}
function cambiarNombrePerro() {
  const h = $('panel').querySelector('.perroNom'); if (!h || h.querySelector('input')) return;
  h.innerHTML = `<input id="nombrePerro" maxlength="16" value=""><button class="listoNom" title="Listo">✓</button>`;
  const i = $('nombrePerro'); i.value = S.mascota.nombre; i.focus(); i.select();
}
function guardarNombrePerro() {
  const n = ($('nombrePerro')?.value || '').trim(); if (n) S.mascota.nombre = n;
  guardar(); const h = $('panel').querySelector('.perroNom');
  h.innerHTML = `<span></span><button class="editar" title="Cambiar el nombre">${icono('lapiz')}</button>`; refrescarPerro();
}

// ---------- Su tienda (con monedas, pestaña Tienda): lo comprado se va de la tienda y aparece en su cuarto ----------
const dibujoArticulo = (tab, id) => tab === 'ropa' ? 'perro_ropa_' + id : tab === 'juguetes' ? 'perro_juguete_' + id : 'perro_' + id;
function comprarPerro(id) {
  const m = S.mascota, [nom, , precio] = MASCOTA.tienda[tabTienda][id];
  if (m.tiene.includes(id)) return;
  if (S.monedas < precio) { SON.error(); return aviso(`Te faltan ${precio - S.monedas} ${monedaT()}`); }
  S.monedas -= precio; m.tiene.push(id); if (tabTienda === 'ropa') m.ropa = id;
  guardar(); dibujarBarra(); SON.monedas(); refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
  aviso(`¡${nom} para ${m.nombre}! 🐾<br>Ya está en su cuarto`);
  const el = cuartoP()?.querySelector(`[data-juega="${id}"],[data-ropa="${id}"],[data-pon="${id}"]`); if (el) { el.classList.add('nuevo'); setTimeout(() => el.classList.remove('nuevo'), 900); }
}
// La camita o el platito en la cafetería: se cierra la ventana y el próximo toque en la cafetería dice dónde va
function colocarCosa(id) {
  $('panel').classList.remove('ver');
  OBRA.colocar && OBRA.colocar(id);
  avisoLuego(`Toca en tu cafetería dónde va ${id === 'camita' ? 'su camita' : 'su platito'}`);
}

// ---------- La cocina: su tablerito ----------
function abrirCocina() {
  const m = S.mascota, top = Math.max(1, ...m.tab.filter(o => o && o.l).map(o => o.l), m.vista || 1);
  m.vista = top;
  $('panel').innerHTML = `<div class="caja mini cocinaP"><button class="cerrar" title="Cerrar">✕</button><h2>Cocina de ${m.nombre}</h2>
    <div class="mCadena" id="pCadena">${Array.from({ length: nivelesPerro() }, (_, k) => `<span class="${k + 1 <= top ? '' : 'no'}">${picComida(k + 1)}</span>`).join('')}</div>
    <div class="mObj">${pic('perro_feliz', '🐶')}<div><b>Une 2 iguales</b>Lo más rico la llena más. Después, en su ventana, arrástralo hasta ${m.nombre} para que coma.</div></div>
    <div id="pTab"></div>
    <div class="mAbajo"><button class="volverC" data-volverc="1" title="Volver con ${m.nombre}">‹ ${m.nombre}</button><span class="mGotas">${iconoT('energia')} <b id="pEnergia"></b></span>
      <span class="mInfo" id="pInfo">Toca la bolsa: cada toque gasta 1 ${iconoT('energia')}</span></div></div>`;
  $('panel').classList.add('ver'); dibujarCocina();
}
function celdaCocina(o, i) {
  if (!o) return `<div class="mc" data-i="${i}"></div>`;
  if (o.gen) return `<div class="mc gen" data-i="${i}">${pic('croquetas_' + o.gen, '🛍️')}<b>1⚡</b></div>`;
  return `<div class="mc${o.l === nivelesPerro() ? ' casi' : ''}" data-i="${i}">${picComida(o.l)}</div>`;
}
function dibujarCocina() {
  const t = $('pTab'); if (!t) return;
  const m = S.mascota; actualizarEnergia();
  parchar(t, m.tab.map(celdaCocina));
  $('pEnergia').textContent = S.energia;
  [...$('pCadena').children].forEach((el, k) => el.className = k + 1 <= (m.vista || 1) ? '' : 'no');
}
const pcEl = i => $('pTab')?.children[i];
function pMarca(i, cls) { const c = pcEl(i); if (!c) return; c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls); }
function pInfo(t) { const el = $('pInfo'); if (el) el.innerHTML = t; }
function libreCercaCocina(desde) {
  const r0 = Math.floor(desde / PC), c0 = desde % PC; let mejor = -1, dist = 1e9;
  S.mascota.tab.forEach((o, i) => { if (o) return; const d = Math.hypot(Math.floor(i / PC) - r0, i % PC - c0) + Math.random() * .3; if (d < dist) { dist = d; mejor = i; } });
  return mejor;
}
// La bolsa da croquetas (con más nivel, a veces algo más rico: `cuantos` de GEN_UNE.croquetas)
function pGenerar() {
  const m = S.mascota, lugar = libreCercaCocina(PGEN);
  if (lugar < 0) { SON.error(); pMarca(PGEN, 'sacude'); return pInfo('¡No hay espacio! Une cosas iguales o dale de comer'); }
  if (!gasta(1)) { pMarca(PGEN, 'sacude'); return pInfo(`¡Sin energía! ${iconoT('energia')} Se llena sola: 1 por minuto`); }
  const k = GEN_UNE.croquetas.cuantos[m.tab[PGEN].gen - 1] || 1, l = 1 + Math.floor(Math.random() * Math.random() * k);
  m.tab[lugar] = { l }; m.vista = Math.max(m.vista || 1, l);
  SON.sale(); dibujarCocina(); pMarca(lugar, 'pop'); pMarca(PGEN, 'aprieta'); pInfo(`${nombreComida(l)} (${l} de ${nivelesPerro()})`); guardar();
}
function pSoltar(a, b) {
  const t = S.mascota.tab, A = t[a], B = t[b];
  if (a === b || !A || A.gen) return dibujarCocina();
  if (B && B.gen) { SON.error(); pMarca(b, 'sacude'); return dibujarCocina(); }
  if (B && B.l === A.l && A.l < nivelesPerro()) {
    const l = A.l + 1, nuevo = l > (S.mascota.vista || 1);
    t[a] = null; t[b] = { l }; S.mascota.vista = Math.max(S.mascota.vista || 1, l);
    SON.une(Math.min(l, 9)); dibujarCocina(); pMarca(b, 'pop');
    pInfo(`${nuevo ? '¡Nuevo! ' : ''}${nombreComida(l)} (${l} de ${nivelesPerro()})${l === nivelesPerro() ? ' ¡Lo más rico! 🎂' : ''}`);
  } else if (!B) { t[b] = A; t[a] = null; dibujarCocina(); }
  else { t[b] = A; t[a] = B; dibujarCocina(); }
  guardar();
}

// El botón del Tamagotchi en la cafetería: la perrita en su pantallita; «!» si necesita algo (🎁 si dejó un regalo)
function pintarPerroBtn() {
  const b = $('perroBtn'); if (!b) return;
  horasPerro();
  const m = S.mascota, alerta = necesitaPerro();
  const html = `${TAMA()}<span class="tamaPant">${perroPic('', true)}</span><span class="tamaBotones"><i></i><i></i><i></i></span><b class="nom">${m ? m.nombre : '¡Nueva!'}</b>${alerta ? `<i class="cuenta">${m && m.regalo ? '🎁' : '!'}</i>` : ''}`;
  if (b._h !== html) { b.innerHTML = html; b._h = html; }
  b.classList.toggle('alerta', alerta); b.classList.toggle('dibujado', !!TAMA());
}

$('perroBtn').addEventListener('click', () => { SON.toc(); abrirPerro(); });
$('panel').addEventListener('click', e => {
  if (!$('panel').querySelector('.perroV, .cocinaP')) return;
  const q = s => e.target.closest(s);
  let x;
  if (q('.adoptar')) return adoptar();
  if (q('.perroNom .editar')) return cambiarNombrePerro();
  if (q('.perroNom .listoNom')) return guardarNombrePerro();
  if (q('[data-volverc]')) { SON.toc(); return abrirPerro(); }
  if (q('[data-cocina]')) { SON.toc(); return abrirCocina(); }
  if (!q('.perroV')) return;
  if ((x = q('[data-hud]'))) { SON.toc(); pestanaP = x.dataset.hud; return refrescarPerro(); }
  if ((x = q('[data-tab]'))) { SON.toc(); tabTienda = x.dataset.tab; return refrescarPerro(); }
  if ((x = q('[data-compra]'))) return comprarPerro(x.dataset.compra);
  if ((x = q('[data-ropa]'))) { SON.toc(); const m = S.mascota; m.ropa = m.ropa === x.dataset.ropa ? '' : x.dataset.ropa; guardar(); refrescarPerro('juega'); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
    return aviso(m.ropa ? `¡${MASCOTA.tienda.ropa[m.ropa][0]} puesto! 🐾` : 'Sin ropa'); }
  if ((x = q('[data-pon]'))) { SON.toc(); return colocarCosa(x.dataset.pon); }
  if ((x = q('[data-popo]'))) return limpiarPopo(+x.dataset.popo);
  if (q('[data-limpia]')) return limpiarPopo(0);
  if (q('[data-regalo]')) return abrirRegaloPerro();
  if (q('[data-racha]')) return verRacha();
  if (q('[data-banio]')) return empezarBanio();
  if ((x = q('[data-juega]'))) return jugar(x.dataset.juega);
});
// Frotar en su cuarto (sobre ella o cerca): mimos (o, bañándola, burbujas). Un toque sin frotar también es un mimo
let frote = null;
$('panel').addEventListener('pointerdown', e => {
  const p = e.target.closest('.perroV.hud .cuarto');
  if (!p || e.target.closest('button')) return;
  frote = { x: e.clientX, y: e.clientY, d: 0, total: 0, n: 0, para: false, id: e.pointerId };
  try { p.setPointerCapture(e.pointerId); } catch (_) { /* sin captura igual funciona */ }
});
$('panel').addEventListener('pointermove', e => {
  if (!frote || e.pointerId !== frote.id || !S.mascota) return;
  const d = Math.hypot(e.clientX - frote.x, e.clientY - frote.y); frote.x = e.clientX; frote.y = e.clientY; frote.total += d;
  if (S.mascota.banio != null) return frotarBanio(d, e.clientX, e.clientY);
  frote.d += d;
  while (!frote.para && frote.d >= MASCOTA.mimo.frote) { frote.d -= MASCOTA.mimo.frote; frote.n++; if (!mimo()) frote.para = true; }
});
const sueltaFrote = e => {
  if (!frote || e.pointerId !== frote.id) return;
  const f = frote; frote = null;
  if (e.type !== 'pointerup' || f.n || f.total > 12 || !S.mascota) return;
  if (S.mascota.banio != null) { const c = cuartoP(); if (c) burbujaPerro(c, e.clientX, e.clientY); return; }
  mimo();
};
$('panel').addEventListener('pointerup', sueltaFrote);
$('panel').addEventListener('pointercancel', sueltaFrote);
// Arrastrar la comida hasta ella: al pasar por encima abre la boca; al soltarla ahí, come
let pComer = null;
const sobrePerro = (x, y) => { const f = $('panel').querySelector('.perroV.hud .perroFig'); if (!f) return false;
  const r = f.getBoundingClientRect(), m = r.width * .15; return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m; };
$('panel').addEventListener('pointerdown', e => {
  const c = e.target.closest('.perroV.hud .plato'); if (!c) return;
  e.preventDefault(); pComer = { l: +c.dataset.l, x0: e.clientX, y0: e.clientY, movio: false, boca: false, tam: c.offsetWidth };
});
// Arrastrar en la cocina (el dedo lleva una copia; al soltar se une, se mueve o se cambia de lugar)
let pArr = null;
$('panel').addEventListener('pointerdown', e => {
  const c = e.target.closest('#pTab .mc'); if (!c) return;
  const i = +c.dataset.i, o = S.mascota.tab[i]; if (!o) return;
  if (o.gen) return pGenerar();
  e.preventDefault(); pArr = { i, x0: e.clientX, y0: e.clientY, movio: false, tam: c.getBoundingClientRect().width };
  pInfo(`${nombreComida(o.l)} (${o.l} de ${nivelesPerro()})`);
});
function fantasmaP(a, html) {
  const f = a.f = document.createElement('div'); f.className = 'mFantasma';
  f.style.width = f.style.height = a.tam + 'px'; f.style.fontSize = a.tam * .7 + 'px'; f.innerHTML = html; document.body.appendChild(f);
}
addEventListener('pointermove', e => {
  const a = pArr || pComer; if (!a) return;
  if (!a.movio && Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 6) return;
  if (!a.movio) { a.movio = true; if (pArr) { fantasmaP(a, picComida(S.mascota.tab[a.i].l)); pcEl(a.i)?.classList.add('lleva'); } else fantasmaP(a, picComida(a.l)); }
  a.f.style.left = e.clientX + 'px'; a.f.style.top = e.clientY + 'px';
  if (pComer) {
    const encima = sobrePerro(e.clientX, e.clientY) && !durmiendo();
    if (encima !== pComer.boca) { pComer.boca = encima; posePerro = encima ? { id: 'boca', hasta: Date.now() + 60e3 } : null; refrescarPerro(); }
  }
});
addEventListener('pointerup', e => {
  if (pArr) {
    const a = pArr; pArr = null; if (!a.movio) return;
    a.f.remove(); const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('#pTab .mc');
    return c ? pSoltar(a.i, +c.dataset.i) : dibujarCocina();
  }
  if (pComer) {
    const a = pComer; pComer = null;
    if (!a.movio) { SON.toc(); return aviso(`Arrastra la comida hasta ${S.mascota.nombre} 🐶`); }
    a.f.remove();
    if (sobrePerro(e.clientX, e.clientY)) return darDeComer(a.l);
    posePerro = null; refrescarPerro();
  }
});
addEventListener('pointercancel', () => {
  if (pArr) { pArr.f && pArr.f.remove(); pArr = null; dibujarCocina(); }
  if (pComer) { pComer.f && pComer.f.remove(); pComer = null; posePerro = null; refrescarPerro(); }
});
$('panel').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nombrePerro') { if ($('panel').querySelector('.adopta')) adoptar(); else guardarNombrePerro(); } });
