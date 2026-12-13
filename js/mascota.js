// La Cafetería · la perrita (v3.19; ventana nueva y cocina en v3.21; más vida en v3.26): se cuida como un Tamagotchi (números en MASCOTA, config.js). No crece (por ahora).
// S.mascota = { nombre, nace, t, comida, agua, higiene, feliz (el cariño), energia, siesta: desde cuándo (0 = despierta), popos: [cuándo], popoH, banio?, regalo, regaloT, racha: { n, k, hoy }, mimos,
//               tiene: [ids comprados], ropa, jugo: { juguete: cuándo }, comioT,
//               tab: su cocina (tablerito de 6×7, formato 9), vista: lo más rico que ya hizo }   agua, energia y siesta: formato 17   (null hasta que se adopta)
// Las barras bajan solas con las horas (se calcula al mirar, con S.mascota.t; dormida bajan a la mitad). Su comida (cadena 'perro') se hace
// en su cocina (un tablerito aparte con su Bolsa de croquetas) y se arrastra hasta ella; cariño frotando con el dedo, popó que se limpia
// tocándola, baño frotando, regalo con la felicidad al tope, racha y su tienda (lo comprado aparece en su cuarto).
// Su botón (#perroBtn) va en la cafetería; ella pasea por la cafetería, duerme en su camita y come en su platito (js/cafeteria.js).
function perritaNueva(nombre, comida = 70, feliz = 70, nace = Date.now()) {
  const t = Date.now();
  return { nombre, nace, t, comida: Math.round(comida), agua: 85, higiene: 90, feliz: Math.round(feliz), energia: 85, siesta: 0, popos: [], popoH: 0, regalo: null, regaloT: 0,
    racha: { n: 0, k: '', hoy: null }, mimos: 0, tiene: [], ropa: '', estilo: { ...ESTILO_NANI }, jugo: {}, cuartos: [], cuarto: CUARTO_INICIAL, comioT: 0, tab: cocinaNueva(1, [{ l: 1 }, { l: 1 }, { l: 2 }]), vista: 2 };
}

// ---------- Su cuerpo (v3.82) ----------
// Los dibujos animados del dueño, con su ropa y su barro encima: js/nani.js. Aquí solo se dice qué está haciendo (poseNani)
let posePerro = null;   // { id, ms, hasta, luego }: lo que está haciendo ahora mismo (comer, mimos, saltar…: una pose de js/nani_atlas.js) y lo que sigue
const durmiendoEn = t => { const h = new Date(t).getHours(); return h >= MASCOTA.noche[0] || h < MASCOTA.noche[1]; };
const durmiendo = () => !!S.mascota && (!!S.mascota.siesta || durmiendoEn(Date.now()));   // de noche, o en su siesta
const hayDibujo = id => !!DIBUJOS[id];
// Hace algo un momento y, si se le dice, otra cosa después: posar('comer', 3000, ['feliz', 1500]). El tiempo corre desde que su hoja entra de verdad
// (empezoPose): así, con internet lento, ningún movimiento se corta a la mitad. Si la hoja no llega en 4 s, sigue con lo demás
function posar(id, ms, ...luego) {
  const espera = naniV && naniV.c.listo && !(naniV.c.pose === id && !UNA_VEZ.has(id)) ? 4000 : 0;
  posePerro = { id, ms, luego, va: !espera, hasta: Date.now() + espera + ms + 250 }; cuentaPose(espera + ms);
}
function cuentaPose(ms) {
  const p = posePerro; clearTimeout(posar.t);
  posar.t = setTimeout(() => { if (posePerro === p) { posePerro = null; if (p.luego.length) posar(...p.luego[0], ...p.luego.slice(1)); } refrescarPerro(); pintarPerroBtn(); }, ms);
}
function empezoPose(id) {   // (la llama js/nani.js)
  const p = posePerro; if (p && p.id === id && p.ms && !p.va) { p.va = true; p.hasta = Date.now() + p.ms + 250; cuentaPose(p.ms); }
  claseEscena(); ponGlobo();
}
// La perrita que se ve ahora: en su cuarto o, en la cocina, su retrato
const figPerro = () => $('panel').querySelector('.perroV.hud .perroFig, .cocinaP .retratoP');
// ---------- Que todo empiece y termine suave (v3.26, pedido del dueño: «que se vea fluido y bien siempre») ----------
const quietaP = matchMedia('(prefers-reduced-motion: reduce)');
// Un movimiento de un momento hecho con el.animate(): no lo corta parchar() (que le quita las clases de un momento) ni el reloj de cada segundo
function animaP(el, cuadros, ms, extra = {}) { if (el && el.animate && !quietaP.matches) return el.animate(cuadros, { duration: ms, easing: 'ease-out', ...extra }); }
// Si lo de abajo de su ventana cambia de alto (otra pestaña, algo que se compró), la ventana crece o se achica despacito: antes
// saltaba (en el iPad, al abrir la Tienda, su cuarto subía de golpe 120 px)
function suaveAlto(el, h0) {
  const h1 = el.offsetHeight; if (!h0 || h0 === h1 || !el.animate || quietaP.matches) return;
  el.style.overflow = 'hidden';
  const a = el._alto = el.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 240, easing: 'cubic-bezier(.3,.7,.4,1)' });
  a.onfinish = a.oncancel = () => { if (el._alto === a) { el._alto = null; el.style.overflow = ''; } };
}
// Dónde tiene la boca (sus dibujos tienen todos el mismo marco): ahí llega la comida y salen las migas
function bocaDe(f) { const a0 = !f.classList.contains('retratoP') && anclaN('boca'); if (a0) return a0; const r = f.getBoundingClientRect(), [a, b] = f.classList.contains('retratoP') ? [.62, .7] : [.66, .58]; return [r.left + r.width * a, r.top + r.height * b]; }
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
    const paso = Math.min(ahora - t, 600e3), h = paso / 3600e3, duerme = !!m.siesta || durmiendoEn(t), f = duerme ? .5 : 1, np = m.popos.length;
    m.comida = Math.max(0, m.comida - MASCOTA.baja.comida * h * f);
    m.agua = Math.max(0, m.agua - MASCOTA.baja.agua * h * f);
    m.energia = Math.max(0, Math.min(100, m.energia + (duerme ? MASCOTA.duerme.sube : -MASCOTA.baja.energia) * h));
    if (m.siesta && m.energia >= 100 && t + paso - m.siesta >= MASCOTA.duerme.minutos * 60e3) m.siesta = 0;   // ya descansó: despierta sola
    m.higiene = Math.max(0, m.higiene - (MASCOTA.baja.higiene + np * MASCOTA.popoBaja.higiene) * h * f);
    m.feliz = Math.max(0, m.feliz - (MASCOTA.baja.feliz + np * MASCOTA.popoBaja.feliz + (m.higiene < MASCOTA.sucia ? MASCOTA.sucioBaja : 0)) * h * f);
    if (!duerme && (m.popoH += h) >= MASCOTA.popoCada) { m.popoH = 0; if (m.popos.length < MASCOTA.popoMax) m.popos.push(t + paso); }
    t += paso;
  }
  m.t = ahora;
}
const humorPerro = () => { const m = S.mascota; if (!m) return 'feliz';
  const x = Math.min(m.comida, m.agua, m.feliz, m.energia); return x < MASCOTA.triste ? 'triste' : x >= 60 ? 'feliz' : 'normal'; };
const necesitaPerro = () => { const m = S.mascota; return !m || humorPerro() === 'triste' || m.higiene < MASCOTA.sucia || m.popos.length > 0 || !!m.regalo; };
// Lo que más necesita ahora: sale en una burbujita sobre su cabeza y tocarla lleva ahí. [qué, dibujo, emoji] o null
function pideAhora() {
  const m = S.mascota; if (!m || durmiendo() || m.banio != null) return null;
  if (m.comida < MASCOTA.pide) return ['comida', 'hambre', '🍖'];
  if (m.agua < MASCOTA.pide) return ['agua', 'sed', '💧'];
  if (m.energia < MASCOTA.triste) return ['sueno', 'descanso', '💤'];
  if (m.popos.length) return ['higiene', 'nube', '💩', 'perro_popo'];
  if (m.higiene < MASCOTA.sucia) return ['higiene', 'banar', '🛁'];
  if (m.feliz < MASCOTA.pide) return ['carino', 'mimos', '💗'];
  return null;
}
// Lo que se le ve en el pensamiento: lo que necesita; si no necesita nada, cada tanto algo que le gusta; y dormida, cuando sueña, la luna
function piensa() {
  const p = pideAhora(), m = S.mascota, t = Math.floor(Date.now() / 1000); if (p) return p;
  if (durmiendo()) return /^sonar/.test(poseNani(true)) ? ['', 'nube', '🌙', 'luna'] : null;
  if (m.banio != null || posePerro || miraN || t % 40 > 6) return null;
  const e = estiloNani(), L = [['gusto', 'amor', '💗'], ...(e.bocado ? [['bocado', e.bocado, '🍘']] : []), ...(e.juguete ? [['juguete', e.juguete, '🎾']] : []), ...(m.energia > 50 ? [['juguete', 'jugar', '🎾']] : [])];
  return L[Math.floor(t / 40) % L.length];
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
function abrirRegaloPerro(rect) {   // rect: dónde se tocó en la cafetería (v3.29: de ahí vuela el premio)
  const m = S.mascota; if (!m || !m.regalo) return;
  const p = m.regalo; m.regalo = null; darPremio(p); guardar(); dibujarBarra(); SON.cofre();
  // En su cuarto el regalo se abre (crece y se apaga, con brillitos) en vez de desaparecer de golpe
  const g = $('panel').classList.contains('ver') && cuartoP()?.querySelector('.regaloC');
  if (g) { const r = g.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, va = document.createElement('i'); va.className = 'chispaP regaloVa'; rect = r;
    va.style.cssText = `left:${cx}px;top:${cy}px;width:${r.width}px;height:${r.height}px`; va.innerHTML = g.querySelector('.pic').outerHTML;
    document.body.appendChild(va); setTimeout(() => va.remove(), 600); chispasP(cx, cy, 10, 'brillo', '✨', 50); }
  const resto = premioVuela(p, rect);   // v3.29: el premio vuela a su contador (antes: «¡Regalo de Nani! +40»)
  resto ? avisoPremio(`¡Regalo de ${m.nombre}!`, p, rect) : aviso(`¡Regalo de ${m.nombre}! 🎁`); refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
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
  if (S.energia < e) { SON.error(); aviso(`Te falta energía ⚡<br>Se llena sola: ${textoRecarga()}`); return false; }
  S.energia -= e; dibujarBarra(); return true;
}
const shh = () => { SON.toc(); aviso(`Shh… ${S.mascota.nombre} está durmiendo ${iconoT('dormir')}<br>${cuandoDespierta()}`); };
const cuandoDespierta = () => S.mascota.siesta && !durmiendoEn(Date.now()) ? 'Tócale «Despertar» en Jugar' : `Despierta a las ${MASCOTA.noche[1]}:00`;
const cuartoP = () => $('panel').querySelector('.perroV .cuarto');
const banandose = () => S.mascota.banio != null && (SON.toc(), aviso('Primero termina de bañarla 🫧'), true);
// Comer: la comida se arrastra hasta ella (con la boca abierta) y al soltarla mastica (salen migas) y se lame. No gasta energía (hacerla ya gastó).
// i: la casilla de su cocina de donde sale (si no, la primera de ese nivel). Devuelve true si comió
function darDeComer(l, i = -1) {
  horasPerro(); const m = S.mascota;
  if (durmiendo()) { shh(); return false; }
  if (banandose()) return false;
  if (m.comida >= 99) { SON.toc(); posePerro = null; refrescarPerro(); aviso(`${m.nombre} está llenita 🐶`); return false; }
  if (!(m.tab[i] && m.tab[i].l === l)) i = m.tab.findIndex(o => o && o.l === l);
  if (i < 0) return false;
  m.tab[i] = null;
  m.comida = Math.min(100, m.comida + MASCOTA.llena(l)); m.feliz = Math.min(100, m.feliz + MASCOTA.felizComer); m.comioT = Date.now();
  SON.nam(); cuidado('comio'); revisarRegalo(); guardar();
  const f = figPerro(); if (f) { const [x, y] = bocaDe(f); chispasP(x, y, 8, 'miga', '', 34); }
  clearTimeout(darDeComer.t);
  cuencoN = 'comida'; posar('comer', msNani('comer')); refrescarPerro(); dibujarCocina();   // su comedero se va vaciando (GANCHOS_N)
  darDeComer.t = setTimeout(() => { if (S.mascota.comida >= 99) feliz100(`¡${S.mascota.nombre} quedó llenita!`); }, 2400);
  return true;
}
// El agua (v3.82): su tazón se arrastra hasta ella (o se toca). No gasta nada. Devuelve true si bebió
function darAgua() {
  horasPerro(); const m = S.mascota;
  if (durmiendo()) { shh(); return false; }
  if (banandose()) return false;
  if (m.agua >= 99) { SON.toc(); posePerro = null; refrescarPerro(); aviso(`${m.nombre} no tiene sed 💧`); return false; }
  m.agua = Math.min(100, m.agua + MASCOTA.beber); [0, 400, 800, 1200].forEach(t => setTimeout(() => SON.burbuja(), 700 + t)); guardar();
  posar('beber', msNani('beber')); refrescarPerro(); return true;
}
// Un gustito (v3.82): gratis, no llena ninguna barra. El favorito la pone a dar vueltas de contenta. Devuelve true si se lo comió
function darBocado(id) {
  horasPerro(); const fav = estiloNani().bocado === id;
  if (durmiendo()) { shh(); return false; }
  if (banandose()) return false;
  cuencoN = id; SON.nam(); posar('comer', msNani('comer'), ...(fav ? contenta('girar') : [])); refrescarPerro();
  const f = figPerro(); if (f) { const [x, y] = bocaDe(f); chispasP(x, y, 6, 'miga', '', 30); }
  if (fav) festeja(msNani('comer'));
  return true;
}
const contenta = salto => [['feliz', 1400], [salto, msNani(salto)]];
const festeja = ms => setTimeout(() => { const a = cuartoP() && anclaN('cabeza'); if (a) { SON.guau(); chispasP(a[0], a[1], 7, 'corazon', '❤', 55); } }, ms);
// Un mimo (frotar con el dedo): sube la felicidad; cada `mimo.energiaCada` mimos, 1 ⚡. k: cuántos van seguidos (el sonidito sube de tono).
// cabeza: le pasan el dedo por la cabecita (cierra los ojitos); por el cuerpo se pone contenta. Devuelve false si ya no se puede seguir
function mimo(k = 0, cabeza = true) {
  horasPerro(); const m = S.mascota, cu = cuartoP();
  if (durmiendo()) { shh(); return false; }
  if (banandose()) return false;
  if (m.feliz >= 99) {   // ya no sube nada ni gasta, pero igual le encanta
    if (k <= 1) aviso(`¡${m.nombre} ya está feliz!`);
    SON.mimo(k); posar(cabeza ? 'mimos' : 'boca', 1800); if (cu) corazon(cu); refrescarPerro(); return true;
  }
  if (m.mimos % MASCOTA.mimo.energiaCada === 0 && !gasta(1)) return false;
  m.mimos++; m.feliz = Math.min(100, m.feliz + MASCOTA.mimo.sube);
  SON.mimo(k); cuidado('mimo'); revisarRegalo(); guardar();
  posar(cabeza ? 'mimos' : 'boca', 1800); if (cu) corazon(cu); refrescarPerro();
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
    e.innerHTML = pic('icono_escoba', '🧹'); e.style.left = (r.left - rc.left) / ESC + 'px'; e.style.top = (r.top - rc.top - r.height * .4) / ESC + 'px'; cu.appendChild(e); setTimeout(() => e.remove(), 700);
    // La popó se achica y se va con brillitos (es una copia: la de verdad ya se quitó)
    const va = document.createElement('i'), cx = r.left + r.width / 2, cy = r.top + r.height / 2; va.className = 'chispaP popoVa';
    va.style.cssText = `left:${cx}px;top:${cy}px;width:${r.width}px;height:${r.height}px`; va.innerHTML = el.querySelector('.pic').outerHTML;
    document.body.appendChild(va); setTimeout(() => va.remove(), 600); chispasP(cx, cy, 6, 'brillo', '✦', 28); }
  m.popos.splice(k, 1); sitiosPopo.splice(k, 1); m.higiene = Math.min(100, m.higiene + MASCOTA.limpiar);
  SON.toc(); cuidado(); guardar(); aviso('¡Limpiecito! ✨'); refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
}
// Bañarla (v3.82, en tres pasos): cuesta energía al empezar y va sin ropa (al terminar vuelve sola). Con el dedo: la esponja la llena de espuma por
// donde pasa, la ducha se lleva la espuma y el barro, y la toalla recoge las gotas. S.mascota.banio = px de dedo que lleva (por eso una partida que
// quedó a mitad de baño sigue donde iba); lavado (js/nani.js) = cuánta espuma y agua lleva en el cuerpo y en la cabeza
const PASO_B = ['esponja', 'ducha', 'toalla'];
const finPaso = k => MASCOTA.banio.pasos.slice(0, k + 1).reduce((a, b) => a + b, 0);
const pasoBanio = () => S.mascota.banio == null ? -1 : S.mascota.banio < finPaso(0) ? 0 : S.mascota.banio < finPaso(1) ? 1 : 2;
// Lo que toca se dice en el renglón de abajo de su cuarto, sin letrero: le tapaba la cara
const DICE_B = ['Pásale la esponja por todo el cuerpo', 'Enjuágala con la ducha', 'Sécala con la toalla'];
function preparaLavado() {
  const b = S.mascota.banio || 0, P = MASCOTA.banio.pasos, f = x => Math.max(0, Math.min(1, x));
  lavado.jabon.fill(f(b / P[0])); lavado.agua.fill(f((b - P[0]) / P[1]));
}
function empezarBanio() {
  horasPerro(); const m = S.mascota;
  if (durmiendo()) return shh();
  if (m.banio == null) {
    if (m.higiene >= 99) { SON.toc(); return aviso(`${m.nombre} ya está limpiecita ✨`); }
    if (!gasta(MASCOTA.banio.energia)) return;
    m.banio = 0; guardar();
  }
  util = ''; clearTimeout(posar.t); posePerro = null; preparaLavado(); SON.toc(); refrescarPerro();
}
function frotarBanio(d, x, y) {
  const m = S.mascota, cu = cuartoP(); if (m.banio == null || !cu || durmiendo()) return;
  const zona = naniV && naniV.c.listo ? zonaNani(x, y, 40) : 'cuerpo'; if (!zona) return;   // solo cuenta lo que se le pasa por encima
  const k = pasoBanio(), z = zona === 'cabeza' ? 1 : 0, P = MASCOTA.banio.pasos, suena = (cada, son) => { if (Date.now() - (frotarBanio.son || 0) > cada) { frotarBanio.son = Date.now(); son(); } };
  if (k < 2) m.higiene = Math.min(100, m.higiene + (100 - m.higiene) * Math.min(1, d / Math.max(1, finPaso(1) - m.banio)));   // sube de a poco: llega a 100 al terminar de enjuagar
  m.banio += d;
  if (k === 0) { lavado.jabon[z] = Math.min(1, lavado.jabon[z] + d * 1.6 / P[0]); if (Math.random() < Math.min(1, d / 25)) burbujaPerro(cu, x, y); suena(120, () => SON.burbuja()); }
  else if (k === 1) { lavado.agua[z] = Math.min(1, lavado.agua[z] + d * 1.6 / P[1]); if (Math.random() < Math.min(1, d / 18)) chispasP(x, y, 1, 'gota', '', 26); suena(150, () => SON.burbuja()); }
  else { secaGotas(cu, x, y); suena(260, () => SON.cepilla()); }
  if (m.banio >= MASCOTA.banio.frote) return acabaBanio();
  if (pasoBanio() !== k) {   // ya terminó este paso: lo que faltaba se completa solo y sale lo siguiente
    (k ? lavado.agua : lavado.jabon).fill(1); if (k) { m.higiene = 100; ponGotas(cu); }
    SON.mimo(4); guardar();
  }
  refrescarPerro();
}
function acabaBanio() {
  const m = S.mascota, cu = cuartoP();
  if (frote) { frote.para = true; frote.n = 1; frote.fin = true; }   // el mismo dedo ya no sigue con mimos (gastaban energía sin querer, v3.61)
  delete m.banio; m.higiene = 100; m.feliz = Math.min(100, m.feliz + MASCOTA.banio.feliz); lavado.jabon.fill(0); lavado.agua.fill(0);
  cuidado(); revisarRegalo(); guardar(); if (cu) cu.querySelectorAll('.gotaB').forEach(secaGota);
  SON.sacude(); posar('feliz', 1400, ['girar', msNani('girar')]); refrescarPerro(); pintarPerroBtn();
  setTimeout(() => {
    const c = cuartoP(); if (!c) return;
    SON.nivel(); aviso(`¡${S.mascota.nombre} quedó limpiecita y brillante! ✨`);
    c.classList.remove('brilla'); void c.offsetWidth; c.classList.add('brilla');
    const g = figPerro(); if (g) { const r = g.getBoundingClientRect(); chispasP(r.left + r.width / 2, r.top + r.height * .4, 7, 'brillo', '✨', 70); }
  }, 500);
}
// Las gotas que le quedan después de enjuagarla (en % de su cuadro); la toalla las va recogiendo
const SITIO_GOTA = [[38, 50], [60, 47], [49, 61], [33, 68], [58, 72], [44, 82], [66, 84], [30, 86]];
function ponGotas(cu) {
  const f = cu.querySelector('.perroFig'); if (!f || ponGotas.de === S.mascota && f.dataset.gotas) return;
  ponGotas.de = S.mascota; f.dataset.gotas = 1;   // una sola vez por baño: las que ya secó no vuelven
  SITIO_GOTA.forEach(([x, y], k) => { const g = document.createElement('i'); g.className = 'gotaB'; g.style.left = x + '%'; g.style.top = y + '%'; g.innerHTML = objN('extra/bano/' + (k % 3 ? 'gota' : 'gotas'), '💧'); f.appendChild(g);
    animaP(g, [{ opacity: 0, transform: 'translateY(-14px) scale(.4)' }, { opacity: 1, transform: 'none' }], 260, { delay: k * 50, fill: 'backwards' }); });
}
function secaGota(g) { g.classList.add('va'); const a = animaP(g, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.2)' }], 220, { fill: 'forwards' }); if (a) a.onfinish = () => g.remove(); else g.remove(); }
function secaGotas(cu, x, y) {
  const e = cu.getBoundingClientRect().width * .13;
  for (const q of cu.querySelectorAll('.gotaB:not(.va)')) { const r = q.getBoundingClientRect(); if (Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) < e) secaGota(q); }
}
function burbujaPerro(cu, x, y) {
  const r = cu.getBoundingClientRect(), b = document.createElement('i'); b.className = 'burbujaP';
  b.innerHTML = objN('extra/bano/' + ['burbuja', 'pompas', 'espuma_suelta'][Math.floor(Math.random() * 3)], '🫧'); b.style.left = (x - r.left) / ESC + 'px'; b.style.top = (y - r.top) / ESC + 'px'; b.style.setProperty('--s', (.8 + Math.random() * .7).toFixed(2));
  cu.appendChild(b); setTimeout(() => b.remove(), 1100);
}
// Cepillarla (v3.82, gratis): se elige el cepillo y se le pasa con el dedo. Quita lo suelto, hasta `cepillo.tope`; para quedar brillante, el baño
let util = '';   // 'cepillo' mientras está elegido
function elegirCepillo() {
  horasPerro(); const m = S.mascota; if (durmiendo()) return shh();
  if (m.banio != null) { SON.toc(); return aviso('Primero termina de bañarla 🫧'); }
  SON.toc(); util = util ? '' : 'cepillo'; refrescarPerro();
}
function cepillar(d, x, y) {
  const m = S.mascota, cu = cuartoP(), C = MASCOTA.cepillo; if (!cu || durmiendo()) return;
  const h0 = m.higiene; if (h0 < C.tope) m.higiene = Math.min(C.tope, h0 + C.sube * d / C.frote);
  if (Math.random() < d / 45) chispasP(x, y, 1, h0 < 70 ? 'miga' : 'brillo', h0 < 70 ? '' : '✦', 26);
  if (Date.now() - (cepillar.son || 0) > 260) { cepillar.son = Date.now(); SON.cepilla(); }
  if (!posePerro || posePerro.id !== 'limpiar' || posePerro.hasta - Date.now() < 500) posar('limpiar', 1000);
  refrescarPerro();
  if (h0 < C.tope && m.higiene >= C.tope) { cuidado(); guardar(); pintarPerroBtn(); aviso(`¡${m.nombre} quedó peinadita! ✨<br>Para que brille, dale un baño`); }
}
// Los juguetes de la pestaña Jugar y el paseo (v3.82, gratis): gastan energía de ella y la ensucian un poquito. Con sueño no juega: pide dormir
function gastaNani(x) {
  horasPerro(); const m = S.mascota;
  if (durmiendo()) { shh(); return false; }
  if (m.banio != null) { SON.toc(); aviso('Primero termina de bañarla 🫧'); return false; }
  if (posePerro && Date.now() < posePerro.hasta && ['saltar', 'caminar', 'girar'].includes(posePerro.id)) return false;   // deja que termine
  if (m.energia < MASCOTA.cansada) { SON.toc(); aviso(`${m.nombre} está cansadita ${iconoT('dormir')}<br>Acuéstala un rato`); return false; }
  m.energia = Math.max(0, m.energia - x.energia); m.higiene = Math.max(0, m.higiene - x.higiene); util = ''; guardar(); return true;
}
function jugarCon(id) {
  if (banandose() || !gastaNani(MASCOTA.pelota)) return false;
  const cu = cuartoP(), fav = estiloNani().juguete === id, salta = id === 'pelota' || id === 'hueso', pose = salta ? 'saltar' : 'girar', ms = msNani(pose);
  posar(pose, ms, ...(fav ? contenta(salta ? 'girar' : 'saltar') : [])); refrescarPerro(); SON.boing(); setTimeout(() => SON.guau(), 750); if (fav) festeja(ms);
  if (!cu) return true;
  const e = document.createElement('i'); e.className = 'pelotaC'; e.innerHTML = objN(NANI_COSAS.juguetes[id][2], NANI_COSAS.juguetes[id][1]); cu.appendChild(e);
  // La pelota y el hueso pasan por encima de ella (entran, rebotan y salen por el otro lado); la cuerda y el patito dan la vuelta con ella
  const a = animaP(e, salta ? [{ left: '-16%', bottom: '13%', rotate: '0deg', easing: 'ease-out' }, { left: '34%', bottom: '84%', rotate: '260deg', offset: .42, easing: 'ease-in' },
    { left: '70%', bottom: '13%', rotate: '470deg', offset: .72, easing: 'ease-out' }, { left: '86%', bottom: '34%', rotate: '560deg', offset: .86, easing: 'ease-in' }, { left: '104%', bottom: '13%', rotate: '700deg' }]
    : [{ left: '74%', bottom: '11%', opacity: 0, scale: .4 }, { left: '74%', bottom: '11%', opacity: 1, scale: 1, offset: .08, easing: 'ease-out' }, { left: '66%', bottom: '32%', rotate: '-20deg', offset: .25, easing: 'ease-in' }, { left: '60%', bottom: '11%', rotate: '10deg', offset: .42, easing: 'ease-out' },
      { left: '34%', bottom: '28%', rotate: '-14deg', offset: .6, easing: 'ease-in' }, { left: '17%', bottom: '11%', rotate: '8deg', offset: .78 }, { left: '17%', bottom: '11%', opacity: 1, scale: 1, offset: .92 }, { left: '17%', bottom: '11%', opacity: 0, scale: .4 }], ms, { easing: 'linear' });
  if (a) a.onfinish = () => e.remove(); else setTimeout(() => e.remove(), 900);
  return true;
}
function pasear() {
  if (!gastaNani(MASCOTA.paseo)) return;
  posar('caminar', 4200); refrescarPerro(); SON.guau();
  // Va hacia la derecha, se voltea, cruza su cuarto y vuelve a su sitio
  const f = figPerro(), q = (x, m) => ({ transform: `translateX(${x}%) scaleX(${m})` });
  animaP(f, [{ ...q(0, 1), offset: 0 }, { ...q(46, 1), offset: .25 }, { ...q(46, -1), offset: .27 }, { ...q(-46, -1), offset: .73 }, { ...q(-46, 1), offset: .75 }, { ...q(0, 1), offset: 1 }], 4200, { easing: 'linear', id: 'paseo' });
}
// Su siesta (v3.82): se acuesta cuando se lo piden y recupera energía; despierta con el botón o sola al llenarse. De noche duerme como siempre
function dormirDespertar() {
  horasPerro(); const m = S.mascota;
  if (durmiendoEn(Date.now())) return shh();
  if (m.banio != null) { SON.toc(); return aviso('Primero termina de bañarla 🫧'); }
  clearTimeout(posar.t); posePerro = null; util = '';
  if (m.siesta) { m.siesta = 0; SON.guau(2); }   // se levanta sola: refrescarPerro()
  else { m.siesta = Date.now(); SON.mimo(0); }
  guardar(); refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
}
// Jugar con un juguete (se toca en su cuarto): sube la felicidad (cada juguete una vez por hora)
function jugar(id) {
  horasPerro(); const m = S.mascota, [nom] = MASCOTA.tienda.juguetes[id];
  if (durmiendo()) return shh();
  const falta = Math.ceil(((m.jugo[id] || 0) + MASCOTA.juguete.horas * 3600e3 - Date.now()) / 60000);
  if (falta > 0) { SON.toc(); return aviso(`Ya jugó con ${nom.toLowerCase()}<br>Otra vez en ${textoDuracion(falta)}`); }
  m.jugo[id] = Date.now(); m.feliz = Math.min(100, m.feliz + MASCOTA.juguete.sube);
  SON.boing(); cuidado(); revisarRegalo(); guardar();
  posar('saltar', 1500); refrescarPerro();
  // El juguete salta (con el.animate: antes era una clase y el mismo refrescarPerro se la quitaba enseguida, así que no se veía)
  const cu = cuartoP(), el = cu?.querySelector(`[data-juega="${id}"]`);
  if (el) animaP(el, [{ transform: 'none' }, { transform: 'translateY(-55%) rotate(-18deg)', offset: .3 }, { transform: 'translateY(0) rotate(10deg)', offset: .6 },
    { transform: 'translateY(-15%) rotate(0deg)', offset: .8 }, { transform: 'none' }], 900);
  if (cu) corazon(cu);
}

// ---------- Su ventana (v3.21): su cuarto con ella en el centro, las tres barras arriba y abajo Comida, Higiene y Tienda ----------
let pestanaP = 'comida', tabTienda = 'ropa', saludoT = 0;
// Según lo que está haciendo: con la cama grande se guardan la del piso, los juguetes y los cuencos; comiendo o bebiendo, el cuenco que está usando
function claseEscena() {
  const cu = cuartoP(); if (!cu || !naniV) return; const p = naniV.c.pose || poseNani(true);
  cu.classList.toggle('enCamita', enCamaN(p)); cu.classList.toggle('suena', /^sonar/.test(p)); cu.classList.toggle('come', p === 'comer' && cuencoN === 'comida'); cu.classList.toggle('bebe', p === 'beber');
}
// Lo suyo en el cuarto: camita, platito, juguetes (se tocan para jugar), y el regalo (la ropa no: se compra y se pone en su Tienda, v3.82)
function abrirPerro() {
  if (!S.mascota) return abrirAdopcion();
  horasPerro(); guardar(); pruebaCuarto = null; const ya = $('panel').classList.contains('ver');
  $('panel').innerHTML = `<div class="caja perroV hud"><button class="cerrar" title="Cerrar">✕</button>
    <h2 class="perroNom"><span></span><button class="editar" title="Cambiar el nombre">${icono('lapiz')}</button></h2>
    <div class="barrasP">
      <div class="barraP comida"><span class="ico">${pic('icono_comida_perro', '🍖')}</span><b>Hambre</b><span class="tubo"><i></i></span></div>
      <div class="barraP agua"><span class="ico">${objN('accesorios/agua', '💧')}</span><b>Sed</b><span class="tubo"><i></i></span></div>
      <div class="barraP higiene"><span class="ico">${pic('icono_higiene', '🫧')}</span><b>Higiene</b><span class="tubo"><i></i></span></div>
      <div class="barraP feliz"><span class="ico">${pic('icono_carino', '💗')}</span><b>Cariño</b><span class="tubo"><i></i></span></div>
      <div class="barraP energia"><span class="ico">${icono('dormir')}</span><b>Energía</b><span class="tubo"><i></i></span></div>
    </div>
    <div class="cuarto" title="Frótala para darle cariño"><i class="fondoC"><i class="escenaN cuadroC" style="${enEscena([162, 40, 54, 54])}">${pic('jugadora', '👩')}${pic('christian', '🧔')}</i></i>
      <span class="cosasC sombrasC"></span><span class="cosasC suyasC"></span><span class="tinaC">${pic('perro_banera', '🛁')}<i class="patoC">${pic('flotador_1', '🦆')}</i></span>
      <div class="perroFig"></div><span class="utilC"></span><span class="burbujasC"><i></i><i></i><i></i><i></i><i></i></span>
      <span class="popos"></span><span class="zzz">z<b>z</b><b>z</b></span>
      <button class="globoP" data-pide="" title="Lo que piensa"><span></span></button>
      <button class="rachaC" data-racha="1" title="Racha de cuidados"></button></div>
    <p class="pista pistaF"></p>
    <div class="tabsH">${[['comida', 'icono_comida_perro', '🍖', 'Comida'], ['higiene', 'perro_banera', '🛁', 'Higiene'], ['jugar', '', '🏐', 'Jugar'], ['tienda', 'perro_tienda', '🏪', 'Tienda']]
      .map(([k, id, emo, t]) => `<button data-hud="${k}">${id ? pic(id, emo) : objN('accesorios/pelota', emo)}<b>${t}</b></button>`).join('')}</div>
    <div class="hudCuerpo"></div></div>`;
  $('panel').classList.add('ver'); cambiaVentanaP(ya); if (S.mascota.banio != null) preparaLavado();
  // Al llegar te saluda con un ladridito y un saltito (como mucho cada 3 minutos): los dos juntos, cuando la ventana ya casi se asentó
  const saluda = !durmiendo() && S.mascota.banio == null && Date.now() - saludoT > 180e3;
  if (saluda) { saludoT = Date.now(); setTimeout(() => { SON.guau(2); if ($('panel').classList.contains('ver') && cuartoP() && !posePerro) { posar('feliz', 2000); refrescarPerro(); } }, 250); }
  pistasComer = 0; util = ''; refrescarPerro(); pistaLuego();
}
// Al pasar de su cuarto a su cocina (o al revés) la ventana nueva aparece suave; el rebote de las ventanas es solo al abrirlas
function cambiaVentanaP(ya) { if (ya) animaP($('panel').querySelector('.caja'), [{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], 200); }
// Cambia solo lo que cambió (sin parpadeos)
function refrescarPerro() {
  soltarNani(); pintarRetrato();
  const v = $('panel').querySelector('.perroV.hud'); if (!v) return;
  const m = S.mascota, humor = humorPerro(), duerme = durmiendo(), ahora = Date.now();
  const nom = v.querySelector('.perroNom span'); if (nom) nom.textContent = m.nombre;
  const cu = v.querySelector('.cuarto'), hora = new Date().getHours(), paso = pasoBanio();
  // Se acaba de dormir o de despertar: se acuesta o se levanta, en su cama si la tiene
  if (v._duerme !== undefined && v._duerme !== duerme) {
    const c = suCama() ? '_cama' : '', anda = !quietaP.matches;
    if (duerme) { if (anda) posar('acostarse' + c, msNani('acostarse')); } else if (anda) posar('levantarse' + c, msNani('acostarse'), ['feliz', 2000]); else posar('feliz', 2000);
  }
  v._duerme = duerme;
  const fig = v.querySelector('.perroFig'); vivaNani(fig);
  fig.className = 'perroFig ' + humor + (pComer && pComer.movio && !pComer.boca ? ' atenta' : '');
  cu.classList.toggle('banio', m.banio != null); cu.classList.toggle('duerme', duerme); claseEscena(); ponCuarto();
  if (!fig.querySelector(':scope>.sombraN')) fig.insertAdjacentHTML('afterbegin', `<i class="sombraN"><img src="${urlNani('cuartos/tienda/sombra')}" draggable="false"></i>`);
  // Lo que lleva el dedo: la mano para el cariño, el cepillo o lo del paso del baño (que espera a su lado hasta que lo tomen)
  const u = cu.querySelector('.utilC'), q = paso >= 0 ? PASO_B[paso] : util || 'mano';
  if (u._q !== q) {
    u._q = q; u.dataset.q = q;
    u.innerHTML = objN((q === 'ducha' || q === 'toalla' ? 'extra/bano/' : 'accesorios/') + q, { cepillo: '🪮', esponja: '🧽', ducha: '🚿', toalla: '🧺', mano: '🖐️' }[q]) + (q === 'ducha' ? `<i class="chorrosC"><img src="${urlNani('extra/bano/chorros')}" draggable="false"></i>` : '');
    if (paso >= 0) animaP(u.firstElementChild, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .6 }, { transform: 'none' }], 320);
  }
  if (!frote) esperaUtil(u, paso >= 0 && !duerme);
  if (paso === 2) ponGotas(cu); else delete fig.dataset.gotas;
  // La ventana sigue la hora de verdad: de día, al atardecer y de noche (con luna y estrellas; el cuarto se oscurece un poco)
  cu.classList.toggle('tarde', !duerme && hora >= 17 && hora < 19); cu.classList.toggle('noche', duerme || hora >= 19 || hora < 6);
  // Su pensamiento: lo que más necesita (o lo que le gusta, o lo que sueña)
  const pide = piensa(), g = v.querySelector('.globoP');
  if (pide && g._k !== pide.join()) {
    const s = g.querySelector('span'), ya = g._k && g.classList.contains('ver');   // si ya se veía, lo nuevo entra con un pop
    g._k = pide.join(); g.dataset.pide = pide[0];
    s.innerHTML = objN('extra/pensamientos/' + pide[1], pide[3] ? '' : pide[2]) + (!pide[3] ? '' : pide[3] === 'luna' ? objN('extra/pensamientos/luna', '🌙', 'enNube') : pic(pide[3], pide[2], 'enNube'));
    if (ya) animaP(s, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .6 }, { transform: 'none' }], 320);
  }
  g.classList.toggle('ver', !!pide); g.classList.toggle('sueno', !!pide && !pide[0]); ponGlobo();
  // Lo suyo en el cuarto
  // Cada cosa con su sombra en el piso. La camita y el platito que compró llevan «!» mientras no estén puestos en la cafetería
  const cosas = [], som = [], e = estiloNani(), aviso1 = id => m.tiene.includes(id) && !OBRA.deNani(id) ? '<i class="cuenta">!</i>' : '';
  const cosa = (cl, r, datos, tit, dib, s) => { som.push(sombraN(s || sombraJug(r)).replace('sombraN', 'sombraN ' + cl)); cosas.push(`<button class="escenaN cosaC ${cl}" ${datos} title="${tit}" style="${enEscena(r)}">${dib}</button>`); };
  if (m.tiene.includes('camita')) cosa('camita', SITIO_N.camita, 'data-pon="camita"', 'Ponerla en la cafetería', objN(camaNani(), '🛏️', 'bajoN') + aviso1('camita'), SOMBRA_N.camita);
  m.tiene.filter(j => MASCOTA.tienda.juguetes[j]).forEach((j, k) => cosa('jug', SITIO_N.juguetes[k % 4], `data-juega="${j}"`, 'Jugar', pic('perro_juguete_' + j, MASCOTA.tienda.juguetes[j][1])));
  if (e.juguete) { const [nom, emo, ruta, baja] = NANI_COSAS.juguetes[e.juguete], [x, y, w, h] = SITIO_N.favorito; cosa('jug', [x, y + baja, w, h], `data-favorito="${e.juguete}"`, nom + ' · su favorito', objN(ruta, emo), [347, 352, 76, 24]); }
  // Sus cuencos se ven tan llenos como sus barras
  const nivel = x => x < 10 ? 0 : x < 40 ? 1 : x < 75 ? 2 : 3;
  cosa('platito', SITIO_N.comida, aviso1('platito') ? 'data-pon="platito"' : 'data-pide="comida"', 'Su comida', objN(cuencoDe('comida', nivel(m.comida)), '🥣') + aviso1('platito'), SOMBRA_N.comida);
  cosa('aguaC', SITIO_N.agua, 'data-bebe="1"', 'Su agua', objN(cuencoDe('agua', nivel(m.agua)), '💧'), SOMBRA_N.agua);
  parchar(v.querySelector('.sombrasC'), som);
  if (m.regalo) cosas.push(`<button class="escenaN regaloC" style="${enEscena(SITIO_N.regalo)}" data-regalo="1" title="¡Te dejó un regalo!">${pic('perro_regalo', '🎁')}</button>`);
  parchar(v.querySelector('.suyasC'), cosas);
  // Cada popó se queda en su sitio: al limpiar una, las otras ya no se corren de lugar (limpiarPopo quita el suyo de sitiosPopo)
  const claves = clavesPopo(); sitiosPopo.length = Math.min(sitiosPopo.length, m.popos.length);
  while (sitiosPopo.length < m.popos.length) sitiosPopo.push([0, 1, 2].find(x => !sitiosPopo.includes(x)) ?? sitiosPopo.length);
  parchar(v.querySelector('.popos'), m.popos.map((t, k) => `<button class="escenaN popoP p${sitiosPopo[k]}" style="${enEscena(SITIO_N.popos[sitiosPopo[k]])}" data-popo="${claves[k]}" title="Limpiar">${pic('perro_popo', '💩')}${ahora - t > MASCOTA.moscas * 3600e3 ? `<i class="mosca">${pic('perro_mosca', '🪰')}</i>` : ''}</button>`));
  const rc = v.querySelector('.rachaC'), n = rachaPerro();   // solo se cambia si cambió (y entonces salta)
  if (rc._n !== n) { if (rc._n != null) { rc.classList.remove('sube'); void rc.offsetWidth; rc.classList.add('sube'); } rc._n = n; rc.innerHTML = `${iconoT('llamita')}<b>${n}</b>`; }
  const en = pic('icono_energia', '⚡', 'enTexto');
  const pista = duerme ? `Está durmiendo ${iconoT('dormir')} ${cuandoDespierta()}`
    : paso >= 0 ? DICE_B[paso]
    : util ? 'Pásale el cepillo con el dedo'
    : `Frótala con el dedo para darle cariño · 1 ${en} cada ${MASCOTA.mimo.energiaCada} mimos`, pe = v.querySelector('.pista');
  if (pe._h !== pista) pe.innerHTML = pe._h = pista;   // solo si cambió (esto corre cada segundo)
  pintarBarras(v);
  v.querySelectorAll('[data-hud]').forEach(b => b.classList.toggle('on', b.dataset.hud === pestanaP));
  v.querySelector('[data-hud="higiene"]').classList.toggle('alerta', m.popos.length > 0 || m.higiene < MASCOTA.sucia);
  v.querySelector('[data-hud="comida"]').classList.toggle('alerta', !duerme && Math.min(m.comida, m.agua) < MASCOTA.pide);
  v.querySelector('[data-hud="jugar"]').classList.toggle('alerta', !duerme && m.energia < MASCOTA.triste);
  // Lo de abajo: al cambiar de pestaña lo nuevo entra suave y la ventana cambia de alto despacito (suaveAlto). Si no cambió nada
  // (el reloj de cada segundo) no se mide ni se toca lo que se esté moviendo
  const cuerpo = v.querySelector('.hudCuerpo'), hs = pestanaP === 'comida' ? cuerpoComida() : pestanaP === 'higiene' ? cuerpoHigiene() : pestanaP === 'jugar' ? cuerpoJugar() : cuerpoTienda();
  const clave = pestanaP === 'tienda' ? 'tienda_' + tabTienda : pestanaP, cambia = hs.map(sinReloj).join('') !== (cuerpo._h || []).join('');
  const h0 = cambia ? cuerpo.offsetHeight : 0; if (cambia && cuerpo._alto) cuerpo._alto.cancel();
  v.classList.toggle('deTienda', pestanaP === 'tienda'); cuerpo.dataset.p = pestanaP; parchar(cuerpo, hs);
  if (cuerpo._clave && cuerpo._clave !== clave) [...cuerpo.children].forEach((c, k) =>
    animaP(c, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 200, { delay: k * 40, fill: 'backwards' }));
  cuerpo._clave = clave; if (cambia) suaveAlto(cuerpo, h0);
}
// El pensamiento sale de donde dice el atlas (arriba de su cabeza), hacia el lado de su cara. Se usa el promedio de la pose: así no tiembla con ella
function ponGlobo() {
  const cu = cuartoP(), g = cu && cu.querySelector('.globoP'), f = cu && cu.querySelector('.perroFig'); if (!g || !f || !naniV || !naniV.c.pose) return;
  const pose = naniV.c.pose, A = NANI_ATLAS.poses[NANI_ATLAS.inversas[pose] || pose][2], medio = i => A.reduce((t, a) => t + a[i], 0) / A.length, e = f.offsetWidth / 242, z = enCamaN(pose) ? 1.4711 : 1, w = g.offsetWidth;
  const x = f.offsetLeft + (121 + (medio(6) - 121) * z) * e, y = f.offsetTop + (293 + (medio(7) - 293) * z) * e, arriba = y - w * .98;
  if (enCamaN(pose)) { g.style.left = f.offsetLeft + (SITIO_N.sueno[0] - 119) * e + 'px'; g.style.top = f.offsetTop + (SITIO_N.sueno[1] - 34) * e + 'px'; return; }   // soñando en su cama: el sitio de la guía
  // Sin sitio arriba, se corre al lado para no taparle los ojos
  g.style.left = Math.min(cu.offsetWidth - w - 4, x + (arriba < 4 ? w * .42 : -w * .08)).toFixed(0) + 'px'; g.style.top = Math.max(4, arriba).toFixed(0) + 'px';
}
// Las cinco barras (al subir, brillan y sale «+N»)
function pintarBarras(v) {
  if (!v) return; const m = S.mascota;
  const barra = (cl, x, bajo) => { const b = v.querySelector('.barraP.' + cl); if (!b) return;
    b.querySelector('i').style.width = Math.round(x) + '%'; b.title = Math.round(x) + '%';
    // Al salir de «bajo» la barra deja de latir: vuelve a su tamaño despacito (antes se encogía de golpe)
    if (b.classList.contains('bajo') && x >= bajo) { const t = b.querySelector('.tubo'), de = getComputedStyle(t).transform; b.classList.remove('bajo');
      if (de && de !== 'none') animaP(t, [{ transform: de }, { transform: 'none' }], 200); }
    b.classList.toggle('bajo', x < bajo); subeBarra(b, x); };
  barra('comida', m.comida, MASCOTA.triste); barra('agua', m.agua, MASCOTA.triste); barra('energia', m.energia, MASCOTA.triste); barra('higiene', m.higiene, MASCOTA.sucia); barra('feliz', m.feliz, MASCOTA.triste);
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
  const m = S.mascota, e = estiloNani();
  if (!k) return;
  if (k === 'carino' || k === 'gusto') {
    const cu = cuartoP(); if (cu && !cu.querySelector('.manoP')) { const h = document.createElement('i'); h.className = 'manoP'; h.innerHTML = objN('accesorios/mano', '🖐️'); cu.appendChild(h); setTimeout(() => h.remove(), 2700); }
    return aviso('Frótala con el dedo para darle cariño 💗');
  }
  pestanaP = k === 'agua' || k === 'bocado' ? 'comida' : k === 'sueno' || k === 'juguete' ? 'jugar' : k; refrescarPerro();
  const el = $('panel').querySelector(k === 'agua' ? '.plato.agua' : k === 'sueno' ? '.duermeB' : k === 'bocado' ? platoDe('b:' + e.bocado) : k === 'juguete' ? platoDe('j:' + (e.juguete || 'pelota')) : k === 'comida' ? (platosPerro().length ? '.plato.hecha' : '.hacerC') : m.popos.length ? '.limpiaB' : '.banioB');
  if (el) { el.getAnimations().forEach(a => a.id === 'llama' && a.cancel());   // brilla 3 veces (antes el reloj le quitaba la clase a la mitad)
    animaP(el, [{ transform: 'none', filter: 'none' }, { transform: 'scale(1.1)', filter: 'drop-shadow(0 0 8px #ffd84a) brightness(1.08)' }, { transform: 'none', filter: 'none' }], 500, { iterations: 3, easing: 'ease-in-out', id: 'llama' }); }
}
const platoDe = l => `.perroV.hud .plato[data-l="${l}"]`;
// Un gustito ('b') o un juguete ('j'): se toca o se arrastra hasta ella; el favorito lleva su corazón
function gustito(k, id, [nom, emo, ruta]) {
  const fav = estiloNani()[k === 'b' ? 'bocado' : 'juguete'] === id;
  return `<button class="plato ${k === 'b' ? 'gusto' : 'juega'}${fav ? ' fav' : ''}" data-l="${k}:${id}" title="${nom}${fav ? ' · su favorito' : ''}">${objN(fav ? 'extra/favoritos/' + id : ruta || 'extra/comida/' + id, emo)}</button>`;
}
function cuerpoComida() {
  const ps = platosPerro(), e = estiloNani();
  return [`<div class="platos${ps.length > 3 ? ' muchos' : ''}"><button class="plato agua" data-l="agua" title="Agua fresca">${objN(`extra/comida/agua_${e.bebedero}_3`, '💧')}<b>+${MASCOTA.beber}</b></button>${ps.map(p => `<button class="plato hecha" data-l="${p.l}" title="${nombreComida(p.l)}">${picComida(p.l)}<b>+${MASCOTA.llena(p.l)}</b>${p.n > 1 ? `<i>×${p.n}</i>` : ''}</button>`).join('')}${ps.length ? '' : `<p class="vacio">No tiene comida hecha. Entra a su cocina y une sus croquetas.</p>`}</div>`,
    `<p class="pista corta">Tócalo o arrástralo hasta ella · Los gustitos no la llenan</p>`,
    `<div class="pieC"><span class="gustos">${Object.entries(NANI_COSAS.bocados).map(([id, x]) => gustito('b', id, x)).join('')}</span><button class="hacerC" data-cocina="1">${pic('croquetas_' + S.mascota.tab[PGEN].gen, '🛍️')}<b>Hacer comida</b></button></div>`];
}
function cuerpoHigiene() {
  const m = S.mascota, en = pic('icono_energia', '⚡', 'enTexto'), paso = pasoBanio();
  return [paso >= 0 ? `<div class="accionesH pasosB">${[['accesorios/esponja', '🧽', 'Jabón'], ['extra/bano/ducha', '🚿', 'Enjuague'], ['extra/bano/toalla', '🧺', 'Secar']].map(([r, emo, t], k) => `<span class="accP${k === paso ? ' on' : k < paso ? ' hecho' : ' falta'}">${objN(r, emo)}<b>${k < paso ? '✓' : k + 1 + '.'} ${t}</b></span>`).join('')}</div>`
    : `<div class="accionesH">
    <button class="accP banioB" data-banio="1">${pic('perro_banera', '🛁')}<b>Bañar</b><small>${MASCOTA.banio.energia} ${en}</small></button>
    <button class="accP cepilloB${util ? ' on' : ''}" data-cepillo="1">${objN('accesorios/cepillo', '🪮')}<b>Cepillar</b></button>
    <button class="accP limpiaB" data-limpia="1"${m.popos.length ? '' : ' disabled'}>${pic('icono_escoba', '🧹')}<b>Limpiar popó</b>${m.popos.length ? `<i class="cuenta">${m.popos.length}</i>` : ''}</button></div>`,
    `<p class="pista corta">${paso >= 0 ? (m.ropa || estiloNani().alas ? 'Su ropa vuelve sola al terminar' : 'Pásaselo con el dedo por encima') : util ? `Pásale el cepillo a ${m.nombre}` : m.popos.length ? 'También puedes tocar la popó para limpiarla' : m.higiene < MASCOTA.sucia ? `¡${m.nombre} necesita un baño!` : m.higiene < MASCOTA.cepillo.tope ? 'El cepillo le quita lo suelto; el baño la deja brillante' : 'Está limpiecita ✨'}</p>`];
}
function cuerpoJugar() {
  const m = S.mascota, duerme = durmiendo(), noche = durmiendoEn(Date.now());
  return [`<div class="platos juegos">${Object.entries(NANI_COSAS.juguetes).map(([id, x]) => gustito('j', id, x)).join('')}</div>`,
    `<div class="accionesH dos">
    <button class="accP paseoB" data-paseo="1"${duerme ? ' disabled' : ''}>${pic('nani_de_pie', '🐾', 'naniI')}<b>Pasear</b></button>
    <button class="accP duermeB" data-duerme="1"${noche ? ' disabled' : ''}>${duerme ? pic('nani_sentada', '🐶', 'naniI') : objN('extra/pensamientos/luna', '💤')}<b>${duerme ? 'Despertar' : 'Dormir'}</b></button></div>`,
    `<p class="pista corta">${duerme ? `Está recuperando energía. ${noche ? cuandoDespierta() : 'Despierta sola al llenarse'}` : m.energia < MASCOTA.triste ? `${m.nombre} tiene sueño: acuéstala un rato` : 'Toca un juguete o arrástralo hasta ella'}</p>`];
}
// ---------- Su Tienda (v3.82, el dueño: la ropa «se selecciona donde mismo se compra»): en el mismo sitio se compra y se pone ----------
// Lo que está en MASCOTA.tienda cuesta monedas; lo de NANI_COSAS es gratis. Lo puesto va marcado y al tocarlo otra vez se quita
const GRUPOS_T = [['ropa', 'Ropa'], ['adornos', 'Adornos'], ['cuarto', 'Cuarto'], ['cama', 'Cama'], ['platos', 'Platos'], ['juguetes', 'Juguetes']];
const puestoN = (campo, id) => (campo === 'ropa' ? S.mascota.ropa : estiloNani()[campo]) === id;
// Una tarjeta: campo = qué se elige con ella (ropa, alas, cama…), lista = de qué grupo de MASCOTA.tienda es si se vende, fijo = siempre hay una elegida
function tarjetaT(dib, nom, { campo, id, lista, fijo }) {
  const suyo = !lista || S.mascota.tiene.includes(id), on = suyo && campo && puestoN(campo, id);
  const boton = !suyo ? `<button class="compraP" data-compra="${id}">${MASCOTA.tienda[lista][id][2]} ${monedaT()}</button>` : campo ? `<button class="poneP">${on ? fijo ? 'En uso' : 'Quitar' : fijo ? 'Usar' : 'Poner'}</button>`
    : lista === 'cosas' ? `<button class="poneP" data-pon="${id}">${OBRA.deNani(id) ? 'Mover' : 'Poner'}</button>` : '<span class="poneP ya">En su cuarto</span>';
  return `<div class="artP${on ? ' on' : ''}"${suyo && campo ? ` data-viste="${campo}:${id}"` : ''}>${dib}<b>${nom}</b>${boton}</div>`;
}
function cuerpoTienda() {
  const C = NANI_COSAS, T = MASCOTA.tienda, fig = (id, campo) => `<span class="figT ${campo}">${retratoNani([id], 'sentada', 100)}</span>`, todos = (o, f) => Object.entries(o).map(([id, x]) => f(id, x));
  const gusto = (campo, o) => todos(o, (id, [nom, emo, ruta]) => tarjetaT(objN(puestoN(campo, id) ? 'extra/favoritos/' + id : ruta || 'extra/comida/' + id, emo), nom, { campo, id }));
  const cosa = (lista, id) => tarjetaT(pic((lista === 'juguetes' ? 'perro_juguete_' : 'perro_') + id, T[lista][id][1]), T[lista][id][0], { lista, id });
  const grupos = {
    cuarto: cuerpoCuartos,
    ropa: () => [[...todos(T.ropa, (id, [nom]) => tarjetaT(fig(id, 'ropa'), nom, { campo: 'ropa', id, lista: 'ropa' })), ...todos(C.prendas, (id, nom) => tarjetaT(fig(id, 'ropa'), nom, { campo: 'ropa', id }))], 'Cómprala y póntela aquí mismo: se le ve al momento'],
    adornos: () => [['alas', 'tocado', 'collar'].flatMap(campo => todos(C[campo], (id, nom) => tarjetaT(fig(id, campo), nom, { campo, id }))), 'Se combinan con cualquier ropa'],
    cama: () => [[cosa('cosas', 'camita'), ...todos(C.camas, (id, [nom, ruta]) => tarjetaT(objN(ruta, '🛏️', 'bajoN'), nom, { campo: 'cama', id, fijo: 1 })), ...todos(C.mantas, (id, nom) => tarjetaT(objN('extra/descanso/manta_' + id, '🧣', 'mantaN'), nom, { campo: 'manta', id }))], S.mascota.tiene.includes('camita') ? 'Duerme en la que elijas, con su mantita' : 'Primero cómprale su camita: después eliges cuál y con qué mantita'],
    platos: () => [[cosa('cosas', 'platito')], 'De qué color come y bebe', [...todos(C.colores, (id, nom) => tarjetaT(objN(`extra/comida/comida_${id}_3`, '🥣'), 'Comida', { campo: 'comedero', id, fijo: 1 })), ...todos(C.colores, (id, nom) => tarjetaT(objN(`extra/comida/agua_${id}_3`, '💧'), 'Agua', { campo: 'bebedero', id, fijo: 1 }))], 'Su gustito favorito', gusto('bocado', C.bocados)],
    juguetes: () => [todos(T.juguetes, id => cosa('juguetes', id)), 'Su juguete favorito', gusto('juguete', C.juguetes)],
  };
  // Cada grupo: tarjetas, un renglón y, si trae, más tarjetas chiquitas (sin botón: se tocan). Siempre 5 partes, para que parchar() solo cambie lo que cambió
  const partes = grupos[tabTienda]();
  return [`<div class="tabsP">${GRUPOS_T.map(([k, t]) => `<button data-tab="${k}" class="${k === tabTienda ? 'on' : ''}">${t}</button>`).join('')}</div>`,
    ...[0, 1, 2, 3, 4].map(k => { const p = partes[k]; return !p ? '<i hidden></i>' : k % 2 ? p[0] === '<' ? p : `<p class="pista corta">${p}</p>` : `<div class="articulos${k ? ' favs' : ''}${k && p.length > 4 ? ' seis' : ''}">${p.join('')}</div>`; })];
}
// Elegir algo suyo (o quitárselo). Se le cambia sin cortar lo que esté haciendo
function elegirN(campo, id) {
  const m = S.mascota, quita = puestoN(campo, id), fijo = ['cama', 'comedero', 'bebedero'].includes(campo), viste = ['ropa', 'alas', 'tocado', 'collar'].includes(campo);
  SON.toc(); if (quita && fijo) return;
  if ((campo === 'cama' || campo === 'manta') && !m.tiene.includes('camita')) return aviso(`Primero cómprale su camita a ${m.nombre}`);
  if (campo === 'ropa') m.ropa = quita ? '' : id; else m.estilo = { ...estiloNani(), [campo]: quita ? '' : id };
  guardar(); refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
  if (quita) return;
  if (viste && m.banio != null) return aviso('Se lo pones al terminar el baño 🫧');
  const a = viste && anclaN(campo === 'tocado' ? 'cabeza' : 'cuerpo'); if (a) chispasP(a[0], a[1], 7, 'brillo', '✨', 46);
  if (campo === 'collar' && m.ropa === 'bandana') aviso('Con la bandana el collar no se ve:<br>al quitársela, aparece');
  if (campo === 'bocado' || campo === 'juguete') { aviso('¡Su favorito! 💗'); if (!durmiendo() && m.banio == null) { posar('feliz', 2000); refrescarPerro(); } }
}
function corazon(cu) {
  const h = document.createElement('i'); h.className = 'corazonP'; h.textContent = '❤'; h.style.left = (35 + Math.random() * 30) + '%';
  h.style.setProperty('--dx', (Math.random() * 40 - 20).toFixed(0) + 'px'); h.style.fontSize = (16 + Math.random() * 12).toFixed(0) + 'px';
  cu.appendChild(h); setTimeout(() => h.remove(), 900);
}
function verRacha() {
  const hoy = hoyPerro(), n = rachaPerro(), sig = Object.keys(MASCOTA.racha.metas).map(Number).find(d => d > n);
  const pasos = [['comio', 'Comió'], ['limpia', 'Limpia'], ['mimo', 'Cariño']].map(([k, t]) => `${hoy[k] ? iconoT('tarea_lista') : '⬜'} ${t}`).join(' · ');
  SON.toc(); aviso(`${iconoT('llamita')} Racha de cuidados: ${n} día${n === 1 ? '' : 's'}<br>Hoy: ${pasos}${sig ? `<br>Día ${sig}: ${textoPremio(MASCOTA.racha.metas[sig])}` : ''}`);
}
const TAMA = () => hayDibujo('tamagotchi') ? `<img class="tamaImg" src="${archivoDe('tamagotchi')}" alt="">` : '';
function abrirAdopcion() {
  $('panel').innerHTML = `<div class="caja perroV adopta"><button class="cerrar" title="Cerrar">✕</button><h2>¡Llegó una perrita!</h2>
    <div class="tama${TAMA() ? ' dibujado' : ''}">${TAMA()}<div class="tamaPant"><div class="perroFig feliz">${retratoNani([], 'sentada', 100)}</div></div><div class="tamaBotones"><i></i><i></i><i></i></div></div>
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

// ---------- Comprar en su Tienda (con monedas): la ropa queda puesta; lo demás aparece en su cuarto ----------
function comprarPerro(id) {
  const m = S.mascota, g = Object.keys(MASCOTA.tienda).find(k => MASCOTA.tienda[k][id]), [nom, , precio] = MASCOTA.tienda[g][id];
  if (m.tiene.includes(id)) return;
  if (S.monedas < precio) { SON.error(); return aviso(`Te faltan ${precio - S.monedas} ${monedaT()}`); }
  S.monedas -= precio; m.tiene.push(id); if (g === 'ropa') { m.ropa = id; if (!durmiendo() && m.banio == null) posar('feliz', 2000); bajarNani(); }
  guardar(); dibujarBarra(); SON.monedas(); refrescarPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
  aviso(`¡${nom} para ${m.nombre}! 🐾<br>${g === 'ropa' ? 'Ya la tiene puesta' : 'Ya está en su cuarto'}`);
  const cu = cuartoP(), el = cu && cu.querySelector(`[data-juega="${id}"],[data-pon="${id}"]`);
  if (el) { animaP(el, [{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: .6 }, { transform: 'none' }], 450);   // aparece con un pop
    const r = el.getBoundingClientRect(); chispasP(r.left + r.width / 2, r.top + r.height / 2, 8, 'brillo', '✨', 42); }
}
// La camita o el platito en la cafetería: se cierra la ventana y se abre Construir con el suyo en la mano (v3.77: es un mueble como los demás)
function colocarCosa(id) {
  $('panel').classList.remove('ver');
  if (enCafe()) OBRA.colocar(id); else cambiarModo().then(() => OBRA.colocar(id));   // (a su ventana también se llega desde el tablero, sin energía)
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
  $('panel').classList.add('ver'); cambiaVentanaP(ya); dibujarCocina(); ajustarMini(); pistaLuego();   // ajustarMini: que la ventana quepa sin desplazarse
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
  vivaNani(r);
  const t = $('panel').querySelector('.cocinaP .hambreC i'); if (t) t.style.width = Math.round(S.mascota.comida) + '%';
}
const pcEl = i => $('pTab')?.children[i];
function pMarca(i, tipo) { mueveCasilla(pcEl(i), tipo); }   // se mueve el dibujo, no la casilla (js/minijuego.js)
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
  if (!gasta(1)) { pMarca(PGEN, 'sacude'); return pInfo(`¡Sin energía! ${iconoT('energia')} Se llena sola: ${textoRecarga()}`); }
  const k = GEN_UNE.croquetas.cuantos[m.tab[PGEN].gen - 1] || 1, l = 1 + Math.floor(Math.random() * Math.random() * k);
  m.tab[lugar] = { l }; m.vista = Math.max(m.vista || 1, l);
  SON.sale(); dibujarCocina(); brotaDe(pcEl(PGEN), pcEl(lugar));   // vuela de la bolsa a su casilla
  pMarca(PGEN, 'aprieta'); pInfo(`${nombreComida(l)} (${l} de ${nivelesPerro()})`); guardar();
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
    t[b] = A; t[a] = B || null; dibujarCocina(); aterrizaEn(pcEl(b), g);
    if (rb) aterrizaEn(pcEl(a), rb);   // lo que estaba ahí se va a la casilla de donde salió el otro
  }
  guardar(); return true;
}

// El botón del Tamagotchi en la cafetería: la perrita en su pantallita; «!» si necesita algo (🎁 si dejó un regalo)
function pintarPerroBtn() {
  const b = $('perroBtn'); if (!b) return;
  horasPerro();
  const m = S.mascota, alerta = necesitaPerro();
  const html = `${TAMA()}<span class="tamaPant">${retratoNani()}</span><span class="tamaBotones"><i></i><i></i><i></i></span><b class="nom">${m ? m.nombre : '¡Nueva!'}</b>${alerta ? `<i class="cuenta">${m && m.regalo ? '🎁' : '!'}</i>` : ''}`;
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
  if ((x = q('[data-hud]'))) { SON.toc(); pestanaP = x.dataset.hud; util = ''; pruebaCuarto = null; return refrescarPerro(); }
  if ((x = q('[data-tab]'))) { SON.toc(); tabTienda = x.dataset.tab; pruebaCuarto = null; return refrescarPerro(); }
  if ((x = q('[data-compra]'))) return comprarPerro(x.dataset.compra);
  if ((x = q('[data-pon]'))) { SON.toc(); return colocarCosa(x.dataset.pon); }
  if ((x = q('[data-viste]'))) return elegirN(...x.dataset.viste.split(':'));
  if ((x = q('[data-popo]'))) return limpiarPopo(Math.max(0, clavesPopo().indexOf(x.dataset.popo)));
  if (q('[data-limpia]')) return limpiarPopo(0);
  if (q('[data-regalo]')) return abrirRegaloPerro();
  if (q('[data-racha]')) return verRacha();
  if (q('[data-banio]')) return empezarBanio();
  if (q('[data-cepillo]')) return elegirCepillo();
  if (q('[data-paseo]')) return pasear();
  if (q('[data-duerme]')) return dormirDespertar();
  if ((x = q('[data-juega]'))) return jugar(x.dataset.juega);
  if ((x = q('[data-favorito]'))) return jugarCon(x.dataset.favorito);
  if (q('[data-bebe]')) return darAgua();
  if (q('[data-cancelac]')) return cancelaCuarto();
  if (q('[data-comprac]')) return compraCuarto();
  if ((x = q('[data-cuarto]'))) return tocaCuarto(x.dataset.cuarto);
});
// Frotar en su cuarto (sobre ella o cerca): mimos (o, bañándola, burbujas). Un toque sin frotar también es un mimo
let frote = null;
// Lo que se lleva en el dedo lo sigue. La ducha va más arriba: donde está el dedo cae el agua
function llevaUtil(x, y, ver) { const cu = cuartoP(), u = cu && cu.querySelector('.utilC'); if (!u) return; const r = cu.getBoundingClientRect(); u.classList.remove('espera'); u.style.left = (x - r.left) / ESC + 'px'; u.style.top = (y - r.top) / ESC + 'px'; u.classList.toggle('ver', ver && !!u._q); }
// Bañándola, lo que toca usar espera a su lado hasta que lo tomen
function esperaUtil(u, si) { if (u.classList.contains('espera') === si) return; u.classList.toggle('espera', si); u.classList.toggle('ver', si); if (si) { u.style.left = '84%'; u.style.top = '56%'; } }
// Qué le toca el dedo: 'cabeza', 'cuerpo' o '' (nada: solo lo sigue con la mirada)
const tocaNani = (x, y) => naniV && naniV.c.listo ? zonaNani(x, y) : 'cuerpo';
$('panel').addEventListener('pointerdown', e => {
  const p = e.target.closest('.perroV.hud .cuarto');
  if (!p || e.target.closest('button')) return;
  frote = { x: e.clientX, y: e.clientY, d: 0, total: 0, n: 0, para: false, id: e.pointerId }; if (!durmiendo()) { llevaUtil(e.clientX, e.clientY, true); miraNani(e.clientX, e.clientY); refrescarPerro(); }
  try { p.setPointerCapture(e.pointerId); } catch (_) { /* sin captura igual funciona */ }
});
$('panel').addEventListener('pointermove', e => {
  if (!frote || e.pointerId !== frote.id || !S.mascota) return;
  const d = Math.hypot(e.clientX - frote.x, e.clientY - frote.y); frote.x = e.clientX; frote.y = e.clientY; frote.total += d;
  llevaUtil(e.clientX, e.clientY, !frote.fin && !durmiendo()); if (!durmiendo()) miraNani(e.clientX, e.clientY);
  if (S.mascota.banio != null) return frotarBanio(d, e.clientX, e.clientY);
  if (util) return cepillar(d, e.clientX, e.clientY);
  const zona = tocaNani(e.clientX, e.clientY); if (!zona) return;   // lejos de ella: solo mira el dedo
  frote.d += d;
  while (!frote.para && frote.d >= MASCOTA.mimo.frote) { frote.d -= MASCOTA.mimo.frote; frote.n++; if (!mimo(frote.n, zona === 'cabeza')) frote.para = true; }
});
const sueltaFrote = e => {
  if (!frote || e.pointerId !== frote.id) return;
  const f = frote; frote = null; miraNani(); llevaUtil(e.clientX, e.clientY, false); refrescarPerro();
  if (S.mascota && (S.mascota.banio != null || util) && f.total) guardar();   // lo que avanzó el baño o el cepillo
  if (e.type !== 'pointerup' || f.n || f.total > 12 || !S.mascota) return;
  if (S.mascota.banio != null) return;
  if (util) { if (durmiendo()) shh(); return; }
  const zona = tocaNani(e.clientX, e.clientY); if (zona) mimo(0, zona === 'cabeza');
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
  e.preventDefault(); pComer = { l: /^\d+$/.test(c.dataset.l) ? +c.dataset.l : c.dataset.l, id: e.pointerId, x0: e.clientX, y0: e.clientY, movio: false, boca: false, tam: c.offsetWidth };
});
// Lo que se le lleva: comida (su nivel), 'agua', un gustito ('b:galleta') o un juguete ('j:pelota'): cómo se ve y qué pasa al dárselo
const picLleva = l => typeof l === 'number' ? picComida(l) : l === 'agua' ? objN(`extra/comida/agua_${estiloNani().bebedero}_3`, '💧') : l[0] === 'b' ? objN('extra/comida/' + l.slice(2), NANI_COSAS.bocados[l.slice(2)][1]) : objN(NANI_COSAS.juguetes[l.slice(2)][2], NANI_COSAS.juguetes[l.slice(2)][1]);
const dale = l => typeof l === 'number' ? darDeComer(l) : l === 'agua' ? darAgua() : l[0] === 'b' ? darBocado(l.slice(2)) : jugarCon(l.slice(2));
const laQuiere = l => l === 'agua' ? S.mascota.agua < 99 : typeof l !== 'number' || S.mascota.comida < 99;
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
function sueltaCasilla(i) { if (pArr && pArr.movio && pArr.i === i) return; pcEl(i)?.classList.remove('levantada'); }
addEventListener('pointermove', e => {
  const a = pArr || pComer; if (!a || pComer && e.pointerId !== pComer.id) return;
  if (!a.movio && Math.hypot(e.clientX - a.x0, e.clientY - a.y0) < 6) return;
  if (!a.movio) { a.movio = true; if (pArr) { fantasmaP(a, picComida(S.mascota.tab[a.i].l)); pcEl(a.i)?.classList.add('levantada'); } else { fantasmaP(a, picLleva(a.l)); refrescarPerro(); } }
  a.f.style.left = e.clientX + 'px'; a.f.style.top = e.clientY + 'px';
  if (pComer && !durmiendo()) miraNani(e.clientX, e.clientY);   // lo sigue con la mirada
  // Encima de ella (en su cuarto, o su retrato en la cocina) abre la boca; llenita o dormida, no
  const encima = (pComer ? sobrePerro(e.clientX, e.clientY) : sobreRetrato(e.clientX, e.clientY)) && !durmiendo() && S.mascota.banio == null && laQuiere(pArr ? S.mascota.tab[a.i].l : a.l);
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
    if (e.pointerId !== pComer.id) return;
    const a = pComer; pComer = null; miraNani();
    if (!a.movio) {   // un toque también se lo da: va volando del plato a su boca
      const p = platoP(a.l), r = p && p.getBoundingClientRect(); if (!dale(a.l) || !r || typeof a.l === 'string' && a.l[0] === 'j') return;
      fantasmaP(a, picLleva(a.l)); a.f.style.left = r.left + r.width / 2 + 'px'; a.f.style.top = r.top + r.height / 2 + 'px'; return vuelaABoca(a.f, figPerro());
    }
    if (sobrePerro(e.clientX, e.clientY) && dale(a.l)) return vuelaABoca(a.f, figPerro());
    posePerro = null; refrescarPerro(); vuelveFantasma(a.f, platoP(a.l));   // vuelve a su plato
  }
});
const platoP = l => $('panel').querySelector(platoDe(l));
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
  const v = p.querySelector('.perroV.hud'), pl = v.querySelector('.plato.hecha'), f = v.querySelector('.perroFig'), m = S.mascota;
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
