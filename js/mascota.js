// La Cafetería · la perrita (v3.19; ventana nueva y cocina en v3.21; más vida en v3.26): se cuida como un Tamagotchi (números en MASCOTA, config.js). No crece (por ahora).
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
// La perrita que se ve ahora: en su cuarto o, en la cocina, su retrato
const figPerro = () => $('panel').querySelector('.perroV.hud .perroFig, .cocinaP .retratoP');
// ---------- Que todo empiece y termine suave (v3.26, pedido del dueño: «que se vea fluido y bien siempre») ----------
const quietaP = matchMedia('(prefers-reduced-motion: reduce)');
// Un movimiento de un momento hecho con el.animate(): no lo corta parchar() (que le quita las clases de un momento) ni el reloj de cada segundo
function animaP(el, cuadros, ms, extra = {}) { if (el && el.animate && !quietaP.matches) return el.animate(cuadros, { duration: ms, easing: 'ease-out', ...extra }); }
// Cambia su dibujo sin parpadeo: el nuevo entra encima, transparente, y cuando su imagen ya está lista (Safari tarda un cuadro en
// prepararla y se veía en blanco) aparece mientras el de antes se apaga. Si cambia otra vez antes, manda el último; si vuelve a uno
// que todavía se está apagando (la comida pasa rápido por encima de ella), ese mismo vuelve a prenderse
function cambiaDibujo(el, html) {
  if (el._h === html) return; el._h = html;
  const n = el._n = (el._n || 0) + 1;
  let nuevo = [...el.children].find(c => c._h === html);
  const vuelve = !!nuevo;   // ya estaba (y su imagen, lista): vuelve enseguida
  if (!nuevo) {
    const t = document.createElement('template'); t.innerHTML = html; nuevo = t.content.firstElementChild; nuevo._h = html;
    if (!el.children.length || !nuevo.animate || quietaP.matches) return el.replaceChildren(nuevo);
    nuevo.style.opacity = 0; el.appendChild(nuevo);
  }
  nuevo.style.zIndex = n;   // encima de los demás
  // Si otro venía apareciendo, se queda como está (no sigue subiendo) mientras el nuevo se prepara
  [...el.children].forEach(v => { const a = v !== nuevo && v._sube; if (a && a.playState === 'running') { const o = getComputedStyle(v).opacity; a.cancel(); v.style.opacity = o; } });
  const entra = () => {
    if (el._n !== n || !nuevo.isConnected) return;
    const de = getComputedStyle(nuevo).opacity; nuevo.getAnimations().forEach(a => a.id === 'dibujo' && a.cancel()); nuevo.style.opacity = '';
    nuevo._sube = nuevo.animate([{ opacity: de }, { opacity: 1 }], { duration: 120, easing: 'ease-out', id: 'dibujo' });
    // Los demás se apagan desde como están ahora (al que venía entrando se le corta la entrada: si no, se asomaba un instante)
    [...el.children].forEach(v => { if (v === nuevo) return;
      const o = +getComputedStyle(v).opacity; v.getAnimations().forEach(a => a.id === 'dibujo' && a.cancel());
      v.animate([{ opacity: o }, { opacity: 0 }], { duration: 80, delay: o > .99 ? 40 : 0, easing: 'ease-in', fill: 'both', id: 'dibujo' }).onfinish = () => v.remove(); });
  };
  const img = nuevo.querySelector('img');
  if (vuelve) entra(); else Promise.race([img && img.decode ? img.decode().catch(() => {}) : null, new Promise(r => setTimeout(r, 250))]).then(entra);
}
// Si lo de abajo de su ventana cambia de alto (otra pestaña, algo que se compró), la ventana crece o se achica despacito: antes
// saltaba (en el iPad, al abrir la Tienda, su cuarto subía de golpe 120 px)
function suaveAlto(el, h0) {
  const h1 = el.offsetHeight; if (!h0 || h0 === h1 || !el.animate || quietaP.matches) return;
  el.style.overflow = 'hidden';
  const a = el._alto = el.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 240, easing: 'cubic-bezier(.3,.7,.4,1)' });
  a.onfinish = a.oncancel = () => { if (el._alto === a) { el._alto = null; el.style.overflow = ''; } };
}
// Dónde tiene la boca (sus dibujos tienen todos el mismo marco): ahí llega la comida y salen las migas
function bocaDe(f) { const r = f.getBoundingClientRect(), [a, b] = f.classList.contains('retratoP') ? [.53, .66] : [.52, .46]; return [r.left + r.width * a, r.top + r.height * b]; }
// Partículas de un momento (migas, gotas, brillitos, corazones): salen de (x, y) hacia los lados y se borran solas
function chispasP(x, y, n, cls, txt = '', lejos = 40) {
  for (let k = 0; k < n; k++) {
    const e = document.createElement('i'), a = Math.random() * Math.PI * 2, d = lejos * (.6 + Math.random() * .7);
    e.className = 'chispaP ' + cls; e.textContent = txt; e.style.left = x + 'px'; e.style.top = y + 'px';
    e.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px'); e.style.setProperty('--dy', (Math.sin(a) * d * .8 - 12).toFixed(1) + 'px');
    e.style.animationDelay = (Math.random() * .1).toFixed(2) + 's'; document.body.appendChild(e); setTimeout(() => e.remove(), 1100);
  }
}
// Al tope (llenita o feliz): ladra contenta y le salen corazones
function feliz100(txt) {
  const f = figPerro(); if (!f) return;
  const r = f.getBoundingClientRect(); SON.guau(); chispasP(r.left + r.width / 2, r.top + r.height * .3, 9, 'corazon', '❤', 60); aviso(txt + ' 💗');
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
// Lo que más necesita ahora: sale en una burbujita sobre su cabeza y tocarla lleva ahí. [qué, dibujo, emoji] o null
function pideAhora() {
  const m = S.mascota; if (!m || durmiendo() || m.banio != null) return null;
  if (m.comida < MASCOTA.pide) return ['comida', 'icono_comida_perro', '🍖'];
  if (m.popos.length) return ['higiene', 'perro_popo', '💩'];
  if (m.higiene < MASCOTA.sucia) return ['higiene', 'perro_banera', '🛁'];
  if (m.feliz < MASCOTA.pide) return ['carino', 'icono_carino', '💗'];
  return null;
}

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
  // En su cuarto el regalo se abre (crece y se apaga, con brillitos) en vez de desaparecer de golpe
  const g = $('panel').classList.contains('ver') && cuartoP()?.querySelector('.regaloC');
  if (g) { const r = g.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, va = document.createElement('i'); va.className = 'chispaP regaloVa';
    va.style.cssText = `left:${cx}px;top:${cy}px;width:${r.width}px;height:${r.height}px`; va.innerHTML = g.querySelector('.pic').outerHTML;
    document.body.appendChild(va); setTimeout(() => va.remove(), 600); chispasP(cx, cy, 10, 'brillo', '✨', 50); }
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
// Comer: la comida se arrastra hasta ella (con la boca abierta) y al soltarla mastica (salen migas) y se lame. No gasta energía (hacerla ya gastó).
// i: la casilla de su cocina de donde sale (si no, la primera de ese nivel). Devuelve true si comió
function darDeComer(l, i = -1) {
  horasPerro(); const m = S.mascota;
  if (durmiendo()) { shh(); return false; }
  if (m.comida >= 99) { SON.toc(); posePerro = null; refrescarPerro(); aviso(`${m.nombre} está llenita 🐶`); return false; }
  if (!(m.tab[i] && m.tab[i].l === l)) i = m.tab.findIndex(o => o && o.l === l);
  if (i < 0) return false;
  m.tab[i] = null;
  m.comida = Math.min(100, m.comida + MASCOTA.llena(l)); m.feliz = Math.min(100, m.feliz + MASCOTA.felizComer); m.comioT = Date.now();
  SON.nam(); cuidado('comio'); revisarRegalo(); guardar();
  const f = figPerro(); if (f) { const [x, y] = bocaDe(f); chispasP(x, y, 8, 'miga', '', 34); }
  clearTimeout(darDeComer.t);
  posar('come_anim', 2400); refrescarPerro(); dibujarCocina();
  darDeComer.t = setTimeout(() => { posar('come', 1200); refrescarPerro(); if (S.mascota.comida >= 99) feliz100(`¡${S.mascota.nombre} quedó llenita!`); }, 2400);
  return true;
}
// Un mimo (frotar con el dedo): sube la felicidad; cada `mimo.energiaCada` mimos, 1 ⚡. k: cuántos van seguidos (el sonidito sube de tono).
// Devuelve false si ya no se puede seguir
function mimo(k = 0) {
  horasPerro(); const m = S.mascota, cu = cuartoP();
  if (durmiendo()) { shh(); return false; }
  if (m.feliz >= 99) { SON.toc(); aviso(`¡${m.nombre} ya está feliz!<br>Vuelve más tarde`); return false; }
  if (m.mimos % MASCOTA.mimo.energiaCada === 0 && !gasta(1)) return false;
  m.mimos++; m.feliz = Math.min(100, m.feliz + MASCOTA.mimo.sube);
  SON.mimo(k); cuidado('mimo'); revisarRegalo(); guardar();
  posar('mimo_anim', 1600); if (cu) corazon(cu); refrescarPerro();
  if (m.feliz >= 99) feliz100(`¡${m.nombre} está feliz!`);
  return true;
}
// Popó: tocarla la limpia (gratis); pasa una escobita. Cada una se reconoce por cuándo salió (y cuántas salieron en ese mismo momento);
// sitiosPopo: en qué sitio de su cuarto se ve cada una (en el orden de S.mascota.popos)
const clavesPopo = () => { const n = {}; return S.mascota.popos.map(t => t + '_' + (n[t] = (n[t] || 0) + 1)); };
const sitiosPopo = [];
function limpiarPopo(k) {
  horasPerro(); const m = S.mascota; if (!m.popos.length) return;
  k = Math.max(0, Math.min(k, m.popos.length - 1));
  const cu = cuartoP(), el = cu && cu.querySelector(`.popoP[data-popo="${clavesPopo()[k]}"]`);
  if (el) { const r = el.getBoundingClientRect(), rc = cu.getBoundingClientRect(), e = document.createElement('i'); e.className = 'escobaP';
    e.innerHTML = pic('icono_escoba', '🧹'); e.style.left = (r.left - rc.left) + 'px'; e.style.top = (r.top - rc.top - r.height * .4) + 'px'; cu.appendChild(e); setTimeout(() => e.remove(), 700);
    // La popó se achica y se va con brillitos (es una copia: la de verdad ya se quitó)
    const va = document.createElement('i'), cx = r.left + r.width / 2, cy = r.top + r.height / 2; va.className = 'chispaP popoVa';
    va.style.cssText = `left:${cx}px;top:${cy}px;width:${r.width}px;height:${r.height}px`; va.innerHTML = el.querySelector('.pic').outerHTML;
    document.body.appendChild(va); setTimeout(() => va.remove(), 600); chispasP(cx, cy, 6, 'brillo', '✦', 28); }
  m.popos.splice(k, 1); sitiosPopo.splice(k, 1); m.higiene = Math.min(100, m.higiene + MASCOTA.limpiar);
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
  // La higiene sube de a poco mientras frota (llega a 100 justo al terminar)
  m.higiene = Math.min(100, m.higiene + (100 - m.higiene) * Math.min(1, d / Math.max(1, MASCOTA.banio.frote - m.banio))); m.banio += d;
  if (Math.random() < Math.min(1, d / 25)) { burbujaPerro(cu, x, y); if (Date.now() - (frotarBanio.son || 0) > 120) { frotarBanio.son = Date.now(); SON.burbuja(); } }
  const b = cu.querySelector('.espuma'); if (b) b.style.opacity = Math.min(1, .25 + m.banio / MASCOTA.banio.frote).toFixed(2);
  pintarBarras(cu.closest('.perroV'));
  if (m.banio < MASCOTA.banio.frote) return;
  delete m.banio; m.higiene = 100; m.feliz = Math.min(100, m.feliz + MASCOTA.banio.feliz);
  cuidado(); revisarRegalo(); guardar();
  // Se sacude el agua (gotitas) y después queda brillante
  SON.sacude(); refrescarPerro('sacudeP'); pintarPerroBtn();
  const f = figPerro(); if (f) { const r = f.getBoundingClientRect(); chispasP(r.left + r.width / 2, r.top + r.height * .45, 14, 'gota', '', 70); }
  setTimeout(() => {
    const c = cuartoP(); if (!c) return;
    SON.nivel(); aviso(`¡${S.mascota.nombre} quedó limpiecita y brillante! ✨`);
    c.classList.remove('brilla'); void c.offsetWidth; c.classList.add('brilla');
    const g = figPerro(); if (g) { const r = g.getBoundingClientRect(); chispasP(r.left + r.width / 2, r.top + r.height * .4, 7, 'brillo', '✨', 70); }
  }, 700);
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
  SON.boing(); cuidado(); revisarRegalo(); guardar();
  if (hayDibujo('perro_juega')) posar('juega', 1600);
  refrescarPerro('juega');
  // El juguete salta (con el.animate: antes era una clase y el mismo refrescarPerro se la quitaba enseguida, así que no se veía)
  const cu = cuartoP(), el = cu?.querySelector(`[data-juega="${id}"]`);
  if (el) animaP(el, [{ transform: 'none' }, { transform: 'translateY(-55%) rotate(-18deg)', offset: .3 }, { transform: 'translateY(0) rotate(10deg)', offset: .6 },
    { transform: 'translateY(-15%) rotate(0deg)', offset: .8 }, { transform: 'none' }], 900);
  if (cu) corazon(cu);
}

// ---------- Su ventana (v3.21): su cuarto con ella en el centro, las tres barras arriba y abajo Comida, Higiene y Tienda ----------
let pestanaP = 'comida', tabTienda = 'ropa', saludoT = 0;
// Lo suyo en el cuarto: camita, platito, juguetes (se tocan para jugar), su ropa en el perchero (se toca para ponérsela) y el regalo
const SITIO_JUG = [[66, 25], [80, 23], [36, 28], [54, 29]];   // en el fondo del piso (detrás de ella)
function abrirPerro() {
  if (!S.mascota) return abrirAdopcion();
  horasPerro(); guardar(); const ya = $('panel').classList.contains('ver');
  $('panel').innerHTML = `<div class="caja perroV hud"><button class="cerrar" title="Cerrar">✕</button>
    <h2 class="perroNom"><span></span><button class="editar" title="Cambiar el nombre">${icono('lapiz')}</button></h2>
    <div class="barrasP">
      <div class="barraP comida"><span class="ico">${pic('icono_comida_perro', '🍖')}</span><b>Hambre</b><span class="tubo"><i></i></span></div>
      <div class="barraP higiene"><span class="ico">${pic('icono_higiene', '🫧')}</span><b>Higiene</b><span class="tubo"><i></i></span></div>
      <div class="barraP feliz"><span class="ico">${pic('icono_carino', '💗')}</span><b>Felicidad</b><span class="tubo"><i></i></span></div>
    </div>
    <div class="cuarto" title="Frótala para darle cariño"><i class="pared"><i class="ventanaC"></i><i class="cuadroC">${pic('jugadora', '👩')}${pic('christian', '🧔')}</i></i><i class="piso"></i><i class="alfombra"></i>
      <span class="cosasC"></span><span class="tinaC">${pic('perro_banera', '🛁')}<i class="patoC">${pic('flotador_1', '🦆')}</i></span>
      <div class="perroFig"></div><i class="espuma"></i><span class="burbujasC"><i></i><i></i><i></i><i></i><i></i></span>
      <span class="popos"></span><span class="zzz">z<b>z</b><b>z</b></span>
      <button class="globoP" data-pide="" title="Lo que necesita"><span></span></button>
      <button class="rachaC" data-racha="1" title="Racha de cuidados"></button></div>
    <p class="pista"></p>
    <div class="tabsH">${[['comida', 'icono_comida_perro', '🍖', 'Comida'], ['higiene', 'perro_banera', '🛁', 'Higiene'], ['tienda', 'perro_tienda', '🏪', 'Tienda']]
      .map(([k, id, emo, t]) => `<button data-hud="${k}">${pic(id, emo)}<b>${t}</b></button>`).join('')}</div>
    <div class="hudCuerpo"></div></div>`;
  $('panel').classList.add('ver'); cambiaVentanaP(ya);
  $('panel').querySelector('.perroFig').addEventListener('animationend', finAnimP);
  // Al llegar te saluda con un ladridito y un saltito (como mucho cada 3 minutos): los dos juntos, cuando la ventana ya casi se asentó
  const saluda = !durmiendo() && S.mascota.banio == null && Date.now() - saludoT > 180e3;
  if (saluda) { saludoT = Date.now(); setTimeout(() => { SON.guau(2); if ($('panel').classList.contains('ver') && cuartoP()) refrescarPerro('juega'); }, 250); }
  pistasComer = 0; refrescarPerro(); pistaLuego();
}
// Termina lo de un momento (saltito, sacudirse): se le quita la clase y sigue respirando desde donde quedó (en reposo)
function finAnimP(e) { const f = e.currentTarget; if (e.target !== f || !f._anim) return; const a = f._anim; f._anim = null; f.classList.remove(a); }
// Al pasar de su cuarto a su cocina (o al revés) la ventana nueva aparece suave; el rebote de las ventanas es solo al abrirlas
function cambiaVentanaP(ya) { if (ya) animaP($('panel').querySelector('.caja'), [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], 200); }
// Cambia solo lo que cambió (sin parpadeos)
function refrescarPerro(anim) {
  pintarRetrato();
  const v = $('panel').querySelector('.perroV.hud'); if (!v) return;
  const m = S.mascota, humor = humorPerro(), duerme = durmiendo(), id = perroId(), ahora = Date.now();
  const nom = v.querySelector('.perroNom span'); if (nom) nom.textContent = m.nombre;
  const fig = v.querySelector('.perroFig'); cambiaDibujo(fig, perroPic());
  const clase = 'perroFig ' + humor + (id === 'perro_durmiendo' ? ' duerme' : '') + (id === 'perro_mimo_anim' ? ' ancha' : '') + (pComer && pComer.movio && !pComer.boca ? ' atenta' : '');
  // Lo de un momento (saltito, sacudirse) se queda hasta que termina (fig._anim; lo quita finAnimP): el reloj de cada segundo también
  // pasa por aquí y antes lo cortaba a la mitad, de golpe
  if (anim) { fig.className = clase; void fig.offsetWidth; fig._anim = anim; }
  fig.className = clase + (fig._anim ? ' ' + fig._anim : '');
  const cu = v.querySelector('.cuarto'), hora = new Date().getHours(); cu.classList.toggle('banio', m.banio != null); cu.classList.toggle('duerme', duerme);
  // La ventana sigue la hora de verdad: de día, al atardecer y de noche (con luna y estrellas; el cuarto se oscurece un poco)
  cu.classList.toggle('tarde', !duerme && hora >= 17 && hora < 19); cu.classList.toggle('noche', duerme || hora >= 19 || hora < 6);
  // Su burbujita: lo que más necesita
  const pide = pideAhora(), g = v.querySelector('.globoP');
  if (pide && g._k !== pide[0] + pide[1]) {
    const s = g.querySelector('span'), ya = g._k && g.classList.contains('ver');   // si ya se veía, lo nuevo entra con un pop
    g._k = pide[0] + pide[1]; g.dataset.pide = pide[0]; s.innerHTML = pic(pide[1], pide[2]);
    if (ya) animaP(s, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .6 }, { transform: 'none' }], 320);
  }
  g.classList.toggle('ver', !!pide);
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
  // Cada popó se queda en su sitio: al limpiar una, las otras ya no se corren de lugar (limpiarPopo quita el suyo de sitiosPopo)
  const claves = clavesPopo(); sitiosPopo.length = Math.min(sitiosPopo.length, m.popos.length);
  while (sitiosPopo.length < m.popos.length) sitiosPopo.push([0, 1, 2].find(x => !sitiosPopo.includes(x)) ?? sitiosPopo.length);
  parchar(v.querySelector('.popos'), m.popos.map((t, k) => `<button class="popoP p${sitiosPopo[k]}" data-popo="${claves[k]}" title="Limpiar">${pic('perro_popo', '💩')}${ahora - t > MASCOTA.moscas * 3600e3 ? '<i class="mosca">🪰</i>' : ''}</button>`));
  const rc = v.querySelector('.rachaC'), n = rachaPerro();   // solo se cambia si cambió (y entonces salta)
  if (rc._n !== n) { if (rc._n != null) { rc.classList.remove('sube'); void rc.offsetWidth; rc.classList.add('sube'); } rc._n = n; rc.innerHTML = `${iconoT('llamita')}<b>${n}</b>`; }
  const en = pic('icono_energia', '⚡', 'enTexto');
  v.querySelector('.pista').innerHTML = duerme ? `Está durmiendo 💤 Despierta a las ${MASCOTA.noche[1]}:00`
    : m.banio != null ? 'Frótala con el dedo para bañarla 🫧'
    : `Frótala con el dedo para darle cariño · 1 ${en} cada ${MASCOTA.mimo.energiaCada} mimos`;
  pintarBarras(v);
  v.querySelectorAll('[data-hud]').forEach(b => b.classList.toggle('on', b.dataset.hud === pestanaP));
  v.querySelector('[data-hud="higiene"]').classList.toggle('alerta', m.popos.length > 0 || m.higiene < MASCOTA.sucia);
  v.querySelector('[data-hud="comida"]').classList.toggle('alerta', !duerme && m.comida < MASCOTA.pide);
  // Lo de abajo: al cambiar de pestaña lo nuevo entra suave y la ventana cambia de alto despacito (suaveAlto). Si no cambió nada
  // (el reloj de cada segundo) no se mide ni se toca lo que se esté moviendo
  const cuerpo = v.querySelector('.hudCuerpo'), hs = pestanaP === 'comida' ? cuerpoComida() : pestanaP === 'higiene' ? cuerpoHigiene() : cuerpoTienda();
  const clave = pestanaP === 'tienda' ? 'tienda_' + tabTienda : pestanaP, cambia = hs.map(sinReloj).join('') !== (cuerpo._h || []).join('');
  const h0 = cambia ? cuerpo.offsetHeight : 0; if (cambia && cuerpo._alto) cuerpo._alto.cancel();
  cuerpo.dataset.p = pestanaP; parchar(cuerpo, hs);
  if (cuerpo._clave && cuerpo._clave !== clave) [...cuerpo.children].forEach((c, k) =>
    animaP(c, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 200, { delay: k * 40, fill: 'backwards' }));
  cuerpo._clave = clave; if (cambia) suaveAlto(cuerpo, h0);
}
// Las tres barras (al subir, brillan y sale «+N»)
function pintarBarras(v) {
  if (!v) return; const m = S.mascota;
  const barra = (cl, x, bajo) => { const b = v.querySelector('.barraP.' + cl); if (!b) return;
    b.querySelector('i').style.width = Math.round(x) + '%'; b.title = Math.round(x) + '%';
    // Al salir de «bajo» la barra deja de latir: vuelve a su tamaño despacito (antes se encogía de golpe)
    if (b.classList.contains('bajo') && x >= bajo) { const t = b.querySelector('.tubo'), de = getComputedStyle(t).transform; b.classList.remove('bajo');
      if (de && de !== 'none') animaP(t, [{ transform: de }, { transform: 'none' }], 200); }
    b.classList.toggle('bajo', x < bajo); subeBarra(b, x); };
  barra('comida', m.comida, MASCOTA.triste); barra('higiene', m.higiene, MASCOTA.sucia); barra('feliz', m.feliz, MASCOTA.triste);
}
// Si sube muchas veces seguidas (frotando) se juntan: un «+N» cada 0,4 s como mucho
function subeBarra(b, x) {
  const d = b._v == null ? 0 : x - b._v; b._v = x;
  if (d <= 0) return;
  b._suma = (b._suma || 0) + d; clearTimeout(b._t);
  const sale = () => {
    const n = Math.round(b._suma); if (n < 1) return;
    b._suma -= n; b._cuando = Date.now();
    const f = document.createElement('i'); f.className = 'masP'; f.textContent = '+' + n; b.appendChild(f); setTimeout(() => f.remove(), 1100);
    b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube');
  };
  const espera = 400 - (Date.now() - (b._cuando || 0));
  if (espera <= 0) sale(); else b._t = setTimeout(sale, espera);
}
// Tocar su burbujita: lleva a lo que necesita (y lo hace brillar); si es cariño, una manita enseña a frotarla
function verPide(k) {
  SON.toc();
  if (k === 'carino') {
    const cu = cuartoP(); if (cu && !cu.querySelector('.manoP')) { const e = document.createElement('i'); e.className = 'manoP'; e.innerHTML = icono('mano'); cu.appendChild(e); setTimeout(() => e.remove(), 2700); }
    return aviso('Frótala con el dedo para darle cariño 💗');
  }
  pestanaP = k; refrescarPerro();
  const el = $('panel').querySelector(k === 'comida' ? (platosPerro().length ? '.plato' : '.hacerC') : S.mascota.popos.length ? '.limpiaB' : '.banioB');
  if (el) { el.getAnimations().forEach(a => a.id === 'llama' && a.cancel());   // brilla 3 veces (antes el reloj le quitaba la clase a la mitad)
    animaP(el, [{ transform: 'none', filter: 'none' }, { transform: 'scale(1.1)', filter: 'drop-shadow(0 0 8px #ffd84a) brightness(1.08)' }, { transform: 'none', filter: 'none' }], 500, { iterations: 3, easing: 'ease-in-out', id: 'llama' }); }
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
  h.style.setProperty('--dx', (Math.random() * 40 - 20).toFixed(0) + 'px'); h.style.fontSize = (16 + Math.random() * 12).toFixed(0) + 'px';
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
  const el = cuartoP()?.querySelector(`[data-juega="${id}"],[data-ropa="${id}"],[data-pon="${id}"]`);
  if (el) { animaP(el, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: .6 }, { transform: 'none' }], 450);   // aparece con un pop
    const r = el.getBoundingClientRect(); chispasP(r.left + r.width / 2, r.top + r.height / 2, 8, 'brillo', '✨', 42); }
}
// La camita o el platito en la cafetería: se cierra la ventana y el próximo toque en la cafetería dice dónde va
function colocarCosa(id) {
  $('panel').classList.remove('ver');
  OBRA.colocar && OBRA.colocar(id);
  avisoLuego(`Toca en tu cafetería dónde va ${id === 'camita' ? 'su camita' : 'su platito'}`);
}

// ---------- La cocina: su tablerito ----------
function abrirCocina() {
  const m = S.mascota, top = Math.max(1, ...m.tab.filter(o => o && o.l).map(o => o.l), m.vista || 1), ya = $('panel').classList.contains('ver');
  m.vista = top;
  $('panel').innerHTML = `<div class="caja mini cocinaP"><button class="cerrar" title="Cerrar">✕</button><h2>Cocina de ${m.nombre}</h2>
    <div class="mCadena" id="pCadena">${Array.from({ length: nivelesPerro() }, (_, k) => `<span class="${k + 1 <= top ? '' : 'no'}">${picComida(k + 1)}</span>`).join('')}</div>
    <div class="mObj"><span class="retratoP" title="Arrastra la comida hasta ${m.nombre}"></span><div><b>Une 2 iguales</b>Lo más rico la llena más. Arrastra la comida hasta ${m.nombre} para que coma.<span class="hambreC" title="Hambre"><i></i></span></div></div>
    <div id="pTab"></div>
    <div class="mAbajo"><button class="volverC" data-volverc="1" title="Volver con ${m.nombre}">‹ ${m.nombre}</button><span class="mGotas">${iconoT('energia')} <b id="pEnergia"></b></span>
      <span class="mInfo" id="pInfo">Toca la bolsa: cada toque gasta 1 ${iconoT('energia')}</span></div></div>`;
  $('panel').classList.add('ver'); cambiaVentanaP(ya); dibujarCocina(); pistaLuego();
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
  pintarRetrato();
}
// Su retrato en la cocina (se le da de comer ahí mismo: abre la boca al acercarle la comida) y su barrita de hambre
function pintarRetrato() {
  const r = $('panel').querySelector('.cocinaP .retratoP'); if (!r || !S.mascota) return;
  cambiaDibujo(r, perroPic());
  const t = $('panel').querySelector('.cocinaP .hambreC i'); if (t) t.style.width = Math.round(S.mascota.comida) + '%';
}
const pcEl = i => $('pTab')?.children[i];
function pMarca(i, cls) { const c = pcEl(i); if (!c) return; c.classList.remove(cls); void c.offsetWidth; c.classList.add(cls); }
function pInfo(t) { const el = $('pInfo'); if (el) el.innerHTML = t; }
function libreCercaCocina(desde) {
  const r0 = Math.floor(desde / PC), c0 = desde % PC; let mejor = -1, dist = 1e9;
  S.mascota.tab.forEach((o, i) => { if (o) return; const d = Math.hypot(Math.floor(i / PC) - r0, i % PC - c0) + Math.random() * .3; if (d < dist) { dist = d; mejor = i; } });
  return mejor;
}
// Lo que sale de la bolsa vuela de la bolsa a su casilla
function vuelaDeBolsa(i) {
  const a = pcEl(PGEN), z = pcEl(i), p = z && z.querySelector('.pic');
  if (!a || !p || !p.animate) return pMarca(i, 'pop');
  const ra = a.getBoundingClientRect(), rz = z.getBoundingClientRect();
  p.animate([{ transform: `translate(${(ra.left - rz.left).toFixed(1)}px,${(ra.top - rz.top).toFixed(1)}px) scale(.35)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.25,1.35,.5,1)' });
}
// La bolsa da croquetas (con más nivel, a veces algo más rico: `cuantos` de GEN_UNE.croquetas)
function pGenerar() {
  const m = S.mascota, lugar = libreCercaCocina(PGEN);
  if (lugar < 0) { SON.error(); pMarca(PGEN, 'sacude'); return pInfo('¡No hay espacio! Une cosas iguales o dale de comer'); }
  if (!gasta(1)) { pMarca(PGEN, 'sacude'); return pInfo(`¡Sin energía! ${iconoT('energia')} Se llena sola: 1 por minuto`); }
  const k = GEN_UNE.croquetas.cuantos[m.tab[PGEN].gen - 1] || 1, l = 1 + Math.floor(Math.random() * Math.random() * k);
  m.tab[lugar] = { l }; m.vista = Math.max(m.vista || 1, l);
  SON.sale(); dibujarCocina(); vuelaDeBolsa(lugar); pMarca(PGEN, 'aprieta'); pInfo(`${nombreComida(l)} (${l} de ${nivelesPerro()})`); guardar();
}
// Soltar lo que se arrastra (de la casilla a a la b): une, mueve o cambia de lugar. g: dónde iba la copia del dedo (lo movido
// sale de ahí hasta su casilla, sin saltar). Devuelve false si ahí no se puede (la copia vuelve sola a su casilla)
function pSoltar(a, b, g) {
  const t = S.mascota.tab, A = t[a], B = t[b];
  if (a === b || !A || A.gen) return false;
  if (B && B.gen) { SON.error(); pMarca(b, 'sacude'); return false; }
  if (B && B.l === A.l && A.l < nivelesPerro()) {
    const l = A.l + 1, nuevo = l > (S.mascota.vista || 1);
    t[a] = null; t[b] = { l }; S.mascota.vista = Math.max(S.mascota.vista || 1, l);
    SON.une(Math.min(l, 9)); dibujarCocina(); pMarca(b, 'pop');
    const rb = pcEl(b)?.getBoundingClientRect(); if (rb) chispasP(rb.left + rb.width / 2, rb.top + rb.height / 2, nuevo ? 10 : 5, 'brillo', '✦', nuevo ? 46 : 30);
    // Lo nuevo salta y brilla en la cadena de arriba (el brillo se apaga solo; antes quedaba prendido hasta el próximo cambio)
    const s = nuevo && $('pCadena')?.children[l - 1];
    if (s) animaP(s, [{ transform: 'none', boxShadow: '0 0 0 #ffd84a00' }, { transform: 'scale(1.4)', boxShadow: '0 0 12px #ffd84a', offset: .4 }, { transform: 'none', boxShadow: '0 0 0 #ffd84a00' }], 900);
    pInfo(`${nuevo ? '¡Nuevo! ' : ''}${nombreComida(l)} (${l} de ${nivelesPerro()})${l === nivelesPerro() ? ' ¡Lo más rico! 🎂' : ''}`);
  } else {
    const rb = B && pcEl(b)?.querySelector('.pic')?.getBoundingClientRect();
    t[b] = A; t[a] = B || null; dibujarCocina(); aterrizaP(b, g);
    if (rb) aterrizaP(a, rb);   // lo que estaba ahí se va a la casilla de donde salió el otro
  }
  guardar(); return true;
}
// Lo que se soltó llega a su casilla desde donde estaba (r: la copia del dedo o la casilla de antes), con un rebotito
function aterrizaP(i, r) {
  const p = pcEl(i)?.querySelector('.pic'); if (!p || !r) return;
  const q = p.getBoundingClientRect(); if (!q.width) return;
  const dx = (r.left + r.width / 2 - q.left - q.width / 2).toFixed(1), dy = (r.top + r.height / 2 - q.top - q.height / 2).toFixed(1);
  animaP(p, [{ transform: `translate(${dx}px,${dy}px) scale(${(r.width / q.width).toFixed(2)})` }, { transform: 'none' }], 200, { easing: 'cubic-bezier(.3,1.35,.5,1)' });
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
  if ((x = q('[data-pide]'))) return verPide(x.dataset.pide);
  if ((x = q('[data-hud]'))) { SON.toc(); pestanaP = x.dataset.hud; return refrescarPerro(); }
  if ((x = q('[data-tab]'))) { SON.toc(); tabTienda = x.dataset.tab; return refrescarPerro(); }
  if ((x = q('[data-compra]'))) return comprarPerro(x.dataset.compra);
  if ((x = q('[data-ropa]'))) { SON.toc(); const m = S.mascota; m.ropa = m.ropa === x.dataset.ropa ? '' : x.dataset.ropa; guardar(); refrescarPerro('juega'); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
    return aviso(m.ropa ? `¡${MASCOTA.tienda.ropa[m.ropa][0]} puesto! 🐾` : 'Sin ropa'); }
  if ((x = q('[data-pon]'))) { SON.toc(); return colocarCosa(x.dataset.pon); }
  if ((x = q('[data-popo]'))) return limpiarPopo(Math.max(0, clavesPopo().indexOf(x.dataset.popo)));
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
  while (!frote.para && frote.d >= MASCOTA.mimo.frote) { frote.d -= MASCOTA.mimo.frote; frote.n++; if (!mimo(frote.n) || S.mascota.feliz >= 99) frote.para = true; }
});
const sueltaFrote = e => {
  if (!frote || e.pointerId !== frote.id) return;
  const f = frote; frote = null;
  if (S.mascota && S.mascota.banio != null && f.total) guardar();   // lo que avanzó el baño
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
// En la cocina: su retrato
const sobreRetrato = (x, y) => { const f = $('panel').querySelector('.cocinaP .retratoP'); if (!f) return false;
  const r = f.getBoundingClientRect(), m = 16; return x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m; };
// La comida soltada sobre ella vuela a su boca y se achica hasta desaparecer (como si se la tragara), desde donde estaba sin saltar
function vuelaABoca(el, f) {
  if (!el) return; if (!f || !el.animate || quietaP.matches) return el.remove();
  const [x, y] = bocaDe(f), r = el.getBoundingClientRect(), dx = (x - r.left - r.width / 2).toFixed(1), dy = (y - r.top - r.height / 2).toFixed(1), de = getComputedStyle(el).transform;
  el.classList.remove('cerca');
  el.animate([{ transform: de, opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px), calc(-60% + ${dy}px)) scale(.15)`, opacity: 0 }], { duration: 230, easing: 'ease-in', fill: 'forwards' }).onfinish = () => el.remove();
}
// La comida que no se dio vuelve a su sitio (su casilla o su plato) y se posa ahí, en vez de desaparecer de golpe; al llegar, fin()
function vuelveFantasma(el, hacia, fin) {
  const listo = () => { if (el) el.remove(); if (fin) fin(); };
  const p = hacia && (hacia.querySelector('.pic') || hacia), q = p && p.getBoundingClientRect();
  if (!el || !el.animate || quietaP.matches || !q || !q.width) return listo();
  // Sale de como se ve ahora (grande, sobre el dedo) y queda en el centro de su sitio, de su mismo tamaño
  const de = getComputedStyle(el).transform, x = (q.left + q.width / 2 - parseFloat(el.style.left)).toFixed(1), y = (q.top + q.height / 2 - parseFloat(el.style.top)).toFixed(1);
  el.classList.remove('cerca');
  el.animate([{ transform: de, filter: getComputedStyle(el).filter }, { transform: `translate(-50%,-50%) translate(${x}px,${y}px) scale(${(q.width / el.offsetWidth).toFixed(3)})`, filter: getComputedStyle(p).filter }],
    { duration: 210, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).onfinish = listo;
}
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
  f.className += ' comidaF'; f.style.width = f.style.height = a.tam + 'px'; f.style.fontSize = a.tam * .7 + 'px'; f.innerHTML = html; document.body.appendChild(f);
  animaP(f, [{ transform: 'translate(-50%,-60%) scale(.85)' }, { transform: 'translate(-50%,-60%) scale(1.2)' }], 140, { easing: 'cubic-bezier(.3,1.5,.5,1)' });   // se levanta
}
// Ya no se arrastra: su casilla vuelve a verse llena (si no la están arrastrando otra vez)
function sueltaCasilla(i) { if (pArr && pArr.movio && pArr.i === i) return; pcEl(i)?.classList.remove('lleva'); }
addEventListener('pointermove', e => {
  const a = pArr || pComer; if (!a) return;
  if (!a.movio && Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 6) return;
  if (!a.movio) { a.movio = true; if (pArr) { fantasmaP(a, picComida(S.mascota.tab[a.i].l)); pcEl(a.i)?.classList.add('lleva'); } else { fantasmaP(a, picComida(a.l)); refrescarPerro(); } }
  a.f.style.left = e.clientX + 'px'; a.f.style.top = e.clientY + 'px';
  // Encima de ella (en su cuarto, o su retrato en la cocina) abre la boca; llenita o dormida, no
  const encima = (pComer ? sobrePerro(e.clientX, e.clientY) : sobreRetrato(e.clientX, e.clientY)) && !durmiendo() && S.mascota.comida < 99;
  if (encima !== !!a.boca) { a.boca = encima; a.f.classList.toggle('cerca', encima); posePerro = encima ? { id: 'boca', hasta: Date.now() + 60e3 } : null;
    $('panel').querySelector('.retratoP')?.classList.toggle('abre', encima); refrescarPerro(); }
});
addEventListener('pointerup', e => {
  if (pArr) {
    const a = pArr; pArr = null; if (!a.movio) return;
    // Soltada sobre su retrato: se la come ahí mismo
    if (a.boca || sobreRetrato(e.clientX, e.clientY)) {
      $('panel').querySelector('.retratoP')?.classList.remove('abre');
      const o = S.mascota.tab[a.i]; if (o && o.l && darDeComer(o.l, a.i)) return vuelaABoca(a.f, figPerro());
      posePerro = null; pintarRetrato(); return vuelveFantasma(a.f, pcEl(a.i), () => sueltaCasilla(a.i));   // no la quiso: vuelve a su casilla
    }
    const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('#pTab .mc');
    if (c && pSoltar(a.i, +c.dataset.i, a.f.getBoundingClientRect())) return a.f.remove();
    return vuelveFantasma(a.f, pcEl(a.i), () => sueltaCasilla(a.i));
  }
  if (pComer) {
    const a = pComer; pComer = null;
    if (!a.movio) { SON.toc(); return aviso(`Arrastra la comida hasta ${S.mascota.nombre} 🐶`); }
    if (sobrePerro(e.clientX, e.clientY) && darDeComer(a.l)) return vuelaABoca(a.f, figPerro());
    posePerro = null; refrescarPerro(); vuelveFantasma(a.f, platoP(a.l));   // vuelve a su plato
  }
});
const platoP = l => $('panel').querySelector(`.perroV.hud .plato[data-l="${l}"]`);
addEventListener('pointercancel', () => {
  if (pArr) { const a = pArr; pArr = null; if (a.boca) posePerro = null; $('panel').querySelector('.retratoP')?.classList.remove('abre'); pintarRetrato(); vuelveFantasma(a.f, pcEl(a.i), () => sueltaCasilla(a.i)); }
  if (pComer) { const a = pComer; pComer = null; posePerro = null; refrescarPerro(); vuelveFantasma(a.f, platoP(a.l)); }
});
// Pistas cuando no toca nada un rato (como la manita del tablero): en su cuarto, con hambre y comida hecha, la comida va sola del
// plato a su boca (2 veces cada vez que se abre); en su cocina, dos iguales se mueven (o la bolsa, si no hay qué unir)
let tPista = 0, pistasComer = 0;
function pistaLuego(ms = 3500) { clearTimeout(tPista); tPista = setTimeout(pistaYa, ms); }
function pistaYa() {
  const p = $('panel'); if (!p.classList.contains('ver') || !S.mascota || !p.querySelector('.perroV.hud, .cocinaP')) return;
  if (pArr || pComer || frote) return pistaLuego();
  if ($('pTab')) {
    const t = S.mascota.tab, visto = {}; let par = null;
    for (let i = 0; i < t.length && !par; i++) { const o = t[i]; if (!o || !o.l || o.l >= nivelesPerro()) continue; if (visto[o.l] != null) par = [visto[o.l], i]; else visto[o.l] = i; }
    // Se mueven con el.animate(): si en ese momento se toca otra cosa, el tablerito se redibuja y antes cortaba el movimiento de golpe
    (par || (t.includes(null) ? [PGEN] : [])).forEach(i => animaP(pcEl(i)?.querySelector('.pic'), [{ transform: 'none' }, { transform: 'rotate(-12deg) scale(1.12)', offset: .25 },
      { transform: 'rotate(10deg) scale(1.12)', offset: .75 }, { transform: 'none' }], 800, { iterations: 2, easing: 'ease-in-out', id: 'pistaP' }));
    return pistaLuego(4000);
  }
  const v = p.querySelector('.perroV.hud'), pl = v.querySelector('.plato'), f = v.querySelector('.perroFig'), m = S.mascota;
  if (pestanaP === 'comida' && pl && pistasComer < 2 && m.comida < 60 && !durmiendo() && m.banio == null) {
    pistasComer++;
    const a = pl.getBoundingClientRect(), [x, y] = bocaDe(f), dx = (x - a.left - a.width / 2).toFixed(1), dy = (y - a.top - a.height / 2).toFixed(1), e = document.createElement('div');
    e.className = 'pistaC'; e.style.cssText = `left:${a.left + a.width / 2}px;top:${a.top + a.height / 2}px;width:${a.width * .8}px;height:${a.height * .8}px`;
    e.innerHTML = pl.querySelector('.pic').outerHTML; document.body.appendChild(e); setTimeout(() => e.remove(), 1700);
    const en = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    if (e.animate) e.animate([{ transform: 'translate(-50%,-50%)', opacity: 0 }, { transform: 'translate(-50%,-50%)', opacity: .9, offset: .15 },
      { transform: en, opacity: .9, offset: .8 }, { transform: en + ' scale(.3)', opacity: 0 }], { duration: 1600, easing: 'ease-in-out' });
  }
  pistaLuego();
}
// Cualquier toque en su ventana o su cocina quita la pista (se apaga rápido, no desaparece de golpe) y la vuelve a esperar
$('panel').addEventListener('pointerdown', () => { if (!tPista) return;
  document.querySelectorAll('.pistaC:not(.va)').forEach(e => { e.classList.add('va'); const a = animaP(e, [{ opacity: 0 }], 150, { fill: 'forwards' }); if (a) a.onfinish = () => e.remove(); else e.remove(); });
  pistaLuego(); }, true);
$('panel').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nombrePerro') { if ($('panel').querySelector('.adopta')) adoptar(); else guardarNombrePerro(); } });
