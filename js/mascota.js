// La Cafetería · la perrita (v3.19): se cuida como un Tamagotchi (números en MASCOTA, config.js). No crece (por ahora).
// S.mascota = { nombre, nace, t, comida, higiene, feliz, popos: [cuándo], popoH, banio?, regalo, regaloT, racha: { n, k, hoy }, mimos,
//               tiene: [ids comprados], ropa, jugo: { juguete: cuándo }, cosas: { camita: [u, v], platito: [u, v] }, comioT }   (null hasta que se adopta)
// Las barras bajan solas con las horas (se calcula al mirar, con S.mascota.t; dormida bajan a la mitad). Come su comida (cadena 'perro'),
// mimos frotando con el dedo, popó que se limpia tocándola, baño frotando, regalo con la felicidad al tope, racha y su tienda.
// Su botón (#perroBtn) va en la cafetería; ella pasea por la cafetería, duerme en su camita y come en su platito (js/cafeteria.js).
function perritaNueva(nombre, comida = 70, feliz = 70, nace = Date.now()) {
  const t = Date.now();
  return { nombre, nace, t, comida: Math.round(comida), higiene: 90, feliz: Math.round(feliz), popos: [], popoH: 0, regalo: null, regaloT: 0,
    racha: { n: 0, k: '', hoy: null }, mimos: 0, tiene: [], ropa: '', jugo: {}, cosas: {}, comioT: 0 };
}
// Su Bolsa de croquetas va a la caja de regalos (al adoptarla y a las partidas que ya la tenían)
function darCroquetas(g) { g.regalos.push({ t: 'gen', id: 'croquetas_1' }); }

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

// ---------- Cuidados ----------
// La comida de perrito que hay en el tablero, por nivel (lo envuelto o en caja no)
function platosPerro() {
  const hay = new Map();
  S.b.forEach((o, i) => {
    if (!o || o.t !== 'obj' || o.bloq || o.atr || !MASCOTA.comida.includes(o.c)) return;
    const k = o.c + '_' + o.l; if (!hay.has(k)) hay.set(k, { c: o.c, l: o.l, n: 0, i }); hay.get(k).n++;
  });
  return [...hay.values()].sort((a, b) => b.l - a.l);
}
function gasta(e) {
  actualizarEnergia();
  if (S.energia < e) { SON.error(); aviso('Te falta energía ⚡<br>Se llena sola: 1 por minuto'); return false; }
  S.energia -= e; dibujarBarra(); return true;
}
const shh = () => { SON.toc(); aviso(`Shh… ${S.mascota.nombre} está durmiendo 💤<br>Despierta a las ${MASCOTA.noche[1]}:00`); };
// Comer no gasta energía (hacer su comida en el tablero ya gastó): abre la boca, mastica y se lame
function darDeComer(c, l, el) {
  horasPerro(); const m = S.mascota;
  if (durmiendo()) return shh();
  if (m.comida >= 99) { SON.toc(); return aviso(`${m.nombre} está llenita 🐶`); }
  const i = S.b.findIndex(o => o && o.t === 'obj' && !o.bloq && !o.atr && o.c === c && o.l === l);
  if (i < 0) return;
  const o = S.b[i]; S.b[i] = null; if (S.sel === i) S.sel = -1;
  const pant = $('panel').querySelector('.tamaPant');
  if (el && pant) vuela(picDe(o), el.getBoundingClientRect(), pant.getBoundingClientRect(), { tam: 40, grande: 1.2, chico: .5, dur: 420 });
  m.comida = Math.min(100, m.comida + MASCOTA.llena(l)); m.feliz = Math.min(100, m.feliz + MASCOTA.felizComer); m.comioT = Date.now();
  SON.une(); cuidado('comio'); revisarRegalo(); guardar(); dibujar();
  posar('boca', 450); refrescarPerro();
  clearTimeout(darDeComer.t1); clearTimeout(darDeComer.t2);
  darDeComer.t1 = setTimeout(() => { posar('come_anim', 2400); refrescarPerro(); }, 450);
  darDeComer.t2 = setTimeout(() => { posar('come', 1200); refrescarPerro(); }, 2850);
}
// Un mimo (frotar con el dedo): sube la felicidad; cada `mimo.energiaCada` mimos, 1 ⚡. Devuelve false si ya no se puede seguir
function mimo() {
  horasPerro(); const m = S.mascota, pant = $('panel').querySelector('.tamaPant');
  if (durmiendo()) { shh(); return false; }
  if (m.feliz >= 99) { SON.toc(); aviso(`¡${m.nombre} ya está feliz!<br>Vuelve más tarde`); return false; }
  if (m.mimos % MASCOTA.mimo.energiaCada === 0 && !gasta(1)) return false;
  m.mimos++; m.feliz = Math.min(100, m.feliz + MASCOTA.mimo.sube);
  SON.toc(); cuidado('mimo'); revisarRegalo(); guardar();
  posar('mimo_anim', 1600); if (pant) corazon(pant); refrescarPerro(); return true;
}
// Popó: tocarla la limpia (gratis)
function limpiarPopo(k) {
  horasPerro(); const m = S.mascota; if (!m.popos.length) return;
  m.popos.splice(Math.max(0, Math.min(k, m.popos.length - 1)), 1); m.higiene = Math.min(100, m.higiene + MASCOTA.limpiar);
  SON.toc(); cuidado(); guardar(); aviso('¡Limpiecito! ✨'); refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
}
// Bañarla: cuesta energía al empezar; después se frota con el dedo (salen burbujas) hasta dejarla limpia y brillante
function empezarBanio() {
  horasPerro(); const m = S.mascota;
  if (durmiendo()) return shh();
  if (m.banio == null) { if (!gasta(MASCOTA.banio.energia)) return; m.banio = 0; guardar(); }
  SON.toc(); aviso('¡Frótala con el dedo para bañarla! 🫧'); refrescarPerro();
}
function frotarBanio(d, x, y) {
  const m = S.mascota, pant = $('panel').querySelector('.tamaPant'); if (m.banio == null || !pant) return;
  m.banio += d;
  if (Math.random() < Math.min(1, d / 25)) burbujaPerro(pant, x, y);
  const b = pant.querySelector('.espuma'); if (b) b.style.opacity = Math.min(1, m.banio / MASCOTA.banio.frote).toFixed(2);
  if (m.banio < MASCOTA.banio.frote) return;
  delete m.banio; m.higiene = 100; m.feliz = Math.min(100, m.feliz + MASCOTA.banio.feliz);
  cuidado(); revisarRegalo(); guardar(); SON.nivel(); aviso(`¡${m.nombre} quedó limpiecita y brillante! ✨`);
  refrescarPerro(); pintarPerroBtn(); pant.classList.remove('brilla'); void pant.offsetWidth; pant.classList.add('brilla');
}
function burbujaPerro(pant, x, y) {
  const r = pant.getBoundingClientRect(), b = document.createElement('i'); b.className = 'burbujaP';
  b.innerHTML = pic('perro_burbuja', '🫧'); b.style.left = (x - r.left) + 'px'; b.style.top = (y - r.top) + 'px'; b.style.setProperty('--s', (.6 + Math.random() * .7).toFixed(2));
  pant.appendChild(b); setTimeout(() => b.remove(), 1100);
}
// Jugar con un juguete: sube la felicidad (cada juguete una vez por hora)
function jugar(id) {
  horasPerro(); const m = S.mascota, [nom, emo] = MASCOTA.tienda.juguetes[id];
  if (durmiendo()) return shh();
  const falta = Math.ceil(((m.jugo[id] || 0) + MASCOTA.juguete.horas * 3600e3 - Date.now()) / 60000);
  if (falta > 0) { SON.toc(); return aviso(`Ya jugó con ${nom.toLowerCase()}<br>Otra vez en ${textoDuracion(falta)}`); }
  m.jugo[id] = Date.now(); m.feliz = Math.min(100, m.feliz + MASCOTA.juguete.sube);
  SON.une(); cuidado(); revisarRegalo(); guardar();
  const pant = $('panel').querySelector('.tamaPant');
  if (pant) { const j = document.createElement('i'); j.className = 'jugueteP'; j.innerHTML = pic('perro_juguete_' + id, emo); pant.appendChild(j); setTimeout(() => j.remove(), 1600); }
  if (hayDibujo('perro_juega')) posar('juega', 1600);
  refrescarPerro('juega');
}

// ---------- La ventana del Tamagotchi ----------
// El dibujo del Tamagotchi (`tamagotchi`): si está, el huevito es ese dibujo y la pantallita va encima de la suya
const TAMA = () => hayDibujo('tamagotchi') ? `<img class="tamaImg" src="${archivoDe('tamagotchi')}" alt="">` : '';
function abrirPerro() {
  if (!S.mascota) return abrirAdopcion();
  horasPerro(); guardar();
  $('panel').innerHTML = `<div class="caja perroV"><button class="cerrar" title="Cerrar">✕</button>
    <h2 class="perroNom"><span></span><button class="editar" title="Cambiar el nombre">${icono('lapiz')}</button></h2>
    <div class="tama${TAMA() ? ' dibujado' : ''}">${TAMA()}<div class="tamaPant" title="Frótala para darle mimos"><div class="perroFig"></div><i class="espuma"></i><span class="popos"></span><span class="zzz">z<b>z</b><b>z</b></span></div><div class="tamaBotones"><i></i><i></i><i></i></div></div>
    <p class="pista"></p>
    <div class="acciones"></div>
    <div class="barrasP">
      <div class="barraP comida"><span class="ico">${pic('icono_comida_perro', '🍖')}</span><b>Comida</b><span class="tubo"><i></i></span><small></small></div>
      <div class="barraP higiene"><span class="ico">${pic('icono_higiene', '🫧')}</span><b>Higiene</b><span class="tubo"><i></i></span><small></small></div>
      <div class="barraP feliz"><span class="ico">${pic('icono_carino', '💗')}</span><b>Felicidad</b><span class="tubo"><i></i></span><small></small></div>
    </div>
    <h3>Dale de comer <small>· gratis</small></h3>
    <div class="platos"></div>
    <h3>Racha de cuidados <small class="rachaN"></small></h3>
    <div class="rachaP"></div>
    <div class="pronto">${[['ropa', 'perro_tienda_ropa', '👕', 'Ropa'], ['juguetes', 'perro_tienda_juguetes', '🧸', 'Juguetes'], ['cosas', 'perro_tienda_cosas', '🛏️', 'Sus cosas']]
      .map(([k, id, emo, nom]) => `<button data-tienda="${k}">${pic(id, emo)}<b>${nom}</b></button>`).join('')}</div></div>`;
  $('panel').classList.add('ver'); refrescarPerro();
}
// Cambia solo lo que cambió (sin parpadeos): dibujo, popó, botones, barras, comida y racha
function refrescarPerro(anim) {
  const v = $('panel').querySelector('.perroV'); if (!v || !v.querySelector('.barrasP')) return;
  const m = S.mascota, humor = humorPerro(), duerme = durmiendo(), en = pic('icono_energia', '⚡', 'enTexto'), id = perroId();
  const nom = v.querySelector('.perroNom span'); if (nom) nom.textContent = m.nombre;
  const fig = v.querySelector('.perroFig'), html = perroPic();
  if (fig._h !== html) { fig.innerHTML = html; fig._h = html; }
  fig.className = 'perroFig ' + humor + (id === 'perro_durmiendo' ? ' duerme' : '') + (id === 'perro_mimo_anim' ? ' ancha' : '');
  if (anim) { void fig.offsetWidth; fig.classList.add(anim); }
  const pant = v.querySelector('.tamaPant'); pant.classList.toggle('banio', m.banio != null); pant.classList.toggle('duerme', duerme);
  v.querySelector('.espuma').style.opacity = m.banio != null ? Math.min(1, m.banio / MASCOTA.banio.frote).toFixed(2) : 0;
  const ahora = Date.now();
  parchar(v.querySelector('.popos'), m.popos.map((t, k) => `<button class="popoP p${k}" data-popo="${k}" title="Limpiar">${pic('perro_popo', '💩')}${ahora - t > MASCOTA.moscas * 3600e3 ? '<i class="mosca">🪰</i>' : ''}</button>`));
  v.querySelector('.pista').innerHTML = duerme ? `Está durmiendo 💤 Despierta a las ${MASCOTA.noche[1]}:00`
    : m.banio != null ? 'Frótala con el dedo para bañarla 🫧'
    : `Frótala con el dedo para darle mimos · 1 ${en} cada ${MASCOTA.mimo.energiaCada} mimos`;
  const acc = [];
  if (m.regalo) acc.push(`<button class="accP regaloB" data-regalo="1">${pic('perro_regalo', '🎁')}<b>¡Te dejó un regalo!</b></button>`);
  if (m.banio == null && m.higiene < MASCOTA.sucia) acc.push(`<button class="accP banioB" data-banio="1">${pic('perro_banera', '🛁')}<b>Bañar</b><small>${MASCOTA.banio.energia} ${en}</small></button>`);
  if (m.popos.length) acc.push(`<span class="accP nota">Toca la popó para limpiarla</span>`);
  for (const j of m.tiene.filter(j => MASCOTA.tienda.juguetes[j])) acc.push(`<button class="accP jugB" data-juega="${j}" title="Jugar">${pic('perro_juguete_' + j, MASCOTA.tienda.juguetes[j][1])}</button>`);
  parchar(v.querySelector('.acciones'), acc);
  const barra = (cl, x, bajo) => { const b = v.querySelector('.barraP.' + cl); b.querySelector('i').style.width = Math.round(x) + '%'; b.querySelector('small').textContent = Math.round(x) + '%'; b.classList.toggle('bajo', x < bajo); };
  barra('comida', m.comida, MASCOTA.triste); barra('higiene', m.higiene, MASCOTA.sucia); barra('feliz', m.feliz, MASCOTA.triste);
  const ps = platosPerro();
  parchar(v.querySelector('.platos'), ps.length ? ps.map(p => `<button class="plato" data-c="${p.c}" data-l="${p.l}">${pic(p.c + '_' + p.l, CADENAS[p.c].niveles[p.l - 1][1])}<b>+${MASCOTA.llena(p.l)}</b>${p.n > 1 ? `<i>×${p.n}</i>` : ''}</button>`)
    : [`<p class="vacio">No hay comida de perrito en el tablero. Toca la Bolsa de croquetas y une sus croquetas: lo más rico la llena más.</p>`]);
  const hoy = hoyPerro(), n = rachaPerro(), sig = Object.keys(MASCOTA.racha.metas).map(Number).find(d => d > n);
  v.querySelector('.rachaN').innerHTML = `· ${iconoT('llamita')} ${n} día${n === 1 ? '' : 's'}`;
  parchar(v.querySelector('.rachaP'), [...[['comio', '🍖', 'Comió'], ['limpia', '🫧', 'Limpia'], ['mimo', '💗', 'Mimos']]
    .map(([k, e, t]) => `<span class="pasoR${hoy[k] ? ' ya' : ''}">${e}<b>${t}</b><i>${hoy[k] ? '✓' : ''}</i></span>`),
    sig ? `<span class="meta">Día ${sig}: ${picsPremio(MASCOTA.racha.metas[sig]).map(([h, c]) => h + `<b>${c}</b>`).join('')}</span>` : '']);
}
function corazon(pant) {
  const h = document.createElement('i'); h.className = 'corazonP'; h.textContent = '❤'; h.style.left = (30 + Math.random() * 40) + '%';
  pant.appendChild(h); setTimeout(() => h.remove(), 900);
}
function abrirAdopcion() {
  $('panel').innerHTML = `<div class="caja perroV adopta"><button class="cerrar" title="Cerrar">✕</button><h2>¡Llegó una perrita!</h2>
    <div class="tama${TAMA() ? ' dibujado' : ''}">${TAMA()}<div class="tamaPant"><div class="perroFig feliz">${pic('perro_feliz', '🐶')}</div></div><div class="tamaBotones"><i></i><i></i><i></i></div></div>
    <p>Se quiere quedar en tu cafetería. Dale de comer, báñala y hazle mimos para que esté feliz.<br>¿Cómo se va a llamar?</p>
    <input id="nombrePerro" maxlength="16" placeholder="Su nombre" autocomplete="off">
    <button class="adoptar">Adoptar</button></div>`;
  $('panel').classList.add('ver');
}
function adoptar() {
  const n = ($('nombrePerro')?.value || '').trim();
  if (!n) { SON.error(); $('nombrePerro')?.focus(); return aviso('Ponle un nombre'); }
  S.mascota = perritaNueva(n); darCroquetas(S);
  guardar(); dibujar(); SON.nivel(); abrirPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
  avisoLuego('Te llegó su Bolsa de croquetas 🎁<br>Está en tu caja de regalos');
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

// ---------- Su tienda (con monedas): ropa, juguetes y sus cosas (camita y platito, que se ponen en la cafetería) ----------
let tabTienda = 'ropa';
function abrirTiendaPerro(tab = tabTienda) {
  tabTienda = tab;
  $('panel').innerHTML = `<div class="caja perroV tiendaP"><button class="cerrar" title="Cerrar">✕</button>
    <button class="volverP" title="Volver">‹</button><h2>Tienda de ${S.mascota.nombre}</h2>
    <div class="tabs tabsP">${[['ropa', 'Ropa'], ['juguetes', 'Juguetes'], ['cosas', 'Sus cosas']].map(([k, t]) => `<button data-tab="${k}">${t}</button>`).join('')}</div>
    <div class="articulos"></div><p class="pista corta"></p></div>`;
  $('panel').classList.add('ver'); refrescarTiendaPerro();
}
const dibujoArticulo = (tab, id) => tab === 'ropa' ? 'perro_ropa_' + id : tab === 'juguetes' ? 'perro_juguete_' + id : 'perro_' + id;
function refrescarTiendaPerro() {
  const v = $('panel').querySelector('.tiendaP'); if (!v) return;
  const m = S.mascota, tab = tabTienda;
  v.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  parchar(v.querySelector('.articulos'), Object.entries(MASCOTA.tienda[tab]).map(([id, [nom, emo, precio]]) => {
    const tiene = m.tiene.includes(id);
    const btn = !tiene ? `<button class="compraP" data-compra="${id}">${precio} ${monedaT()}</button>`
      : tab === 'ropa' ? `<button class="usaP${m.ropa === id ? ' on' : ''}" data-ropa="${id}">${m.ropa === id ? 'Quitársela' : 'Ponérsela'}</button>`
      : tab === 'cosas' ? `<button class="usaP" data-pon="${id}">${m.cosas[id] ? 'Moverla' : 'Ponerla'}</button>`
      : `<span class="tieneP">¡Es suyo! ✓</span>`;
    return `<div class="artP${tiene ? ' suyo' : ''}">${pic(dibujoArticulo(tab, id), emo)}<b>${nom}</b>${btn}</div>`;
  }));
  v.querySelector('.pista').textContent = tab === 'ropa' ? 'La ropa se ve en ella cuando está contenta.'
    : tab === 'juguetes' ? 'Sus juguetes salen en su Tamagotchi: tócalos para jugar (cada uno, una vez por hora).'
    : 'Su camita y su platito van en tu cafetería: de noche duerme en su camita y, después de comer, va a su platito.';
}
function comprarPerro(id) {
  const m = S.mascota, [nom, , precio] = MASCOTA.tienda[tabTienda][id];
  if (m.tiene.includes(id)) return;
  if (S.monedas < precio) { SON.error(); return aviso(`Te faltan ${precio - S.monedas} 🪙`); }
  S.monedas -= precio; m.tiene.push(id); if (tabTienda === 'ropa') m.ropa = id;
  guardar(); dibujarBarra(); SON.monedas(); aviso(`¡${nom} para ${m.nombre}! 🐾`);
  if (tabTienda === 'cosas') return colocarCosa(id);
  refrescarTiendaPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
}
// La camita o el platito: se cierra la ventana y el próximo toque en la cafetería dice dónde va
function colocarCosa(id) {
  $('panel').classList.remove('ver');
  OBRA.colocar && OBRA.colocar(id);
  avisoLuego(`Toca en tu cafetería dónde va ${id === 'camita' ? 'su camita' : 'su platito'}`);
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
  if (!$('panel').querySelector('.perroV')) return;
  const q = s => e.target.closest(s);
  let x;
  if (q('.adoptar')) return adoptar();
  if (q('.perroNom .editar')) return cambiarNombrePerro();
  if (q('.perroNom .listoNom')) return guardarNombrePerro();
  if (q('.volverP')) { SON.toc(); return abrirPerro(); }
  if ((x = q('[data-tienda]'))) { SON.toc(); return abrirTiendaPerro(x.dataset.tienda); }
  if ((x = q('[data-tab]'))) { SON.toc(); tabTienda = x.dataset.tab; return refrescarTiendaPerro(); }
  if ((x = q('[data-compra]'))) return comprarPerro(x.dataset.compra);
  if ((x = q('[data-ropa]'))) { SON.toc(); const m = S.mascota; m.ropa = m.ropa === x.dataset.ropa ? '' : x.dataset.ropa; guardar(); refrescarTiendaPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir(); return; }
  if ((x = q('[data-pon]'))) { SON.toc(); return colocarCosa(x.dataset.pon); }
  if ((x = q('[data-popo]'))) return limpiarPopo(+x.dataset.popo);
  if (q('[data-regalo]')) return abrirRegaloPerro();
  if (q('[data-banio]')) return empezarBanio();
  if ((x = q('[data-juega]'))) return jugar(x.dataset.juega);
  if ((x = q('.plato'))) return darDeComer(x.dataset.c, +x.dataset.l, x);
});
// Frotar la pantalla: mimos (o, bañándola, burbujas). Un toque sin frotar también es un mimo
let frote = null;
$('panel').addEventListener('pointerdown', e => {
  const p = e.target.closest('.perroV:not(.adopta) .tamaPant');
  if (!p || e.target.closest('[data-popo]')) return;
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
  if (S.mascota.banio != null) { const p = $('panel').querySelector('.tamaPant'); if (p) burbujaPerro(p, e.clientX, e.clientY); return; }
  mimo();
};
$('panel').addEventListener('pointerup', sueltaFrote);
$('panel').addEventListener('pointercancel', sueltaFrote);
$('panel').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nombrePerro') { if ($('panel').querySelector('.adopta')) adoptar(); else guardarNombrePerro(); } });
