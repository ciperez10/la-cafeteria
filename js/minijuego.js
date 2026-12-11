// La Cafetería · eventos con reloj y el minijuego Tesoros de la marea.
// ---------- Eventos con reloj: el minijuego (cada 3 días) y el pase de temporada (cada 14 días) ----------
const INICIO_EVENTOS = new Date(2026, 0, 5);  // un lunes: de ahí se cuentan los turnos
function periodo(dias) {
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const id = Math.floor(Math.round((hoy - INICIO_EVENTOS) / 864e5) / dias);
  const fin = new Date(INICIO_EVENTOS); fin.setDate(fin.getDate() + (id + 1) * dias);
  return { id, fin: +fin };
}
// "2d 5h", "13h 59m" o "45m" (como los relojitos de los botones)
const tiempoCorto = ms => { const m = Math.max(1, Math.ceil(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m`; };
const picEmo = e => `<span class="pic"><span class="emo">${e}</span></span>`;

// ---------- Minijuego: Tesoros de la marea ----------
// Un tablerito aparte con una sola serie, los flotadores, en 4 fases. El generador gasta gotas 💧 (se ganan sirviendo
// pedidos) y tiene multiplicador: ×2, ×4 y ×8 sacan de una vez la pieza que valen. Cada fase pide un flotador más alto
// (la llave 🔑); al pasar, lo que sobra va a la reserva 🎒 y sale primero del generador. La arena esconde cosas (se destapa
// uniendo al lado) y las piezas medio enterradas se liberan llevándoles una igual. Unir flotadores grandes a veces suelta
// una concha: es la segunda colección, que termina en la Concha con perla. El libro 📖 da un premio por cada cosa nueva.
// En el tablero: { c, l } pieza (c = MINI_SERIE o 'concha'; en las conchas, l es el paso de MINI_CONCHAS),
// { e: id } cosa de ESPECIALES (se toca para cobrarla), atr: 1 = medio enterrada, { arena: 1, x: lo que esconde }, { gen: 1 }.
const MINI_COLS = 6, MINI_FILAS = 7, MINI_GEN = 3 * MINI_COLS + 2;
function miniActual() {
  const p = periodo(MINI_DIAS);
  if (!S.mini || S.mini.ev !== p.id) {
    // Al terminar una marea se cobra lo que quedó ganado (monedas, energía, diamantes y cofres sueltos)
    if (S.mini && S.mini.b) cobrarExtrasMini([...S.mini.b.filter(o => o && !o.arena), ...(S.mini.reserva || [])]);
    S.mini = { v: 2, ev: p.id, fase: 1 };
    S.gotas = (S.gotas || 0) + MINI_GOTAS_INICIO;
  }
  const M = S.mini;
  if (!M.b || (!M.b.length && M.fase <= MINI_FASES.length)) M.b = M.fase <= MINI_FASES.length ? tableroMini(M.fase) : [];
  M.vistos = M.vistos || []; M.cob = M.cob || []; M.reserva = M.reserva || []; M.multi = M.multi || 1;
  return M;
}
const faseMini = () => MINI_FASES[S.mini.fase - 1];
function tableroMini(f) {
  const F = MINI_FASES[f - 1], b = Array(MINI_COLS * MINI_FILAS).fill(null);
  b[MINI_GEN] = { gen: 1 };
  const al = () => { const l = b.map((o, i) => o ? -1 : i).filter(i => i >= 0); return l[azar(0, l.length - 1)]; };
  const serie = l => ({ c: MINI_SERIE, l });
  F.atrapadas.forEach(l => { b[al()] = { ...serie(l), atr: 1 }; });
  // La arena esconde flotadores chicos, una concha y las cosas propias de la fase
  [serie(1), serie(1), serie(1), serie(1), serie(2), serie(2), { c: 'concha', l: 1 }, ...F.extra.map(e => ({ e }))]
    .forEach(x => { b[al()] = { arena: 1, x }; });
  for (let n = 0; n < 3; n++) b[al()] = serie(1);
  return b;
}
const nivelReal = o => o.c === 'concha' ? MINI_CONCHAS[o.l - 1] : o.l;
const idMini = o => o.e || `${o.c}_${nivelReal(o)}`;
const nombreMini = o => o.e ? ESPECIALES[o.e].nombre : CADENAS[o.c].niveles[nivelReal(o) - 1][0];
const picMini = o => o.e ? picDe({ t: 'esp', id: o.e }) : pic(idMini(o), CADENAS[o.c].niveles[nivelReal(o) - 1][1]);
// El libro: los flotadores hasta la última llave y las conchas
const LIBRO_MINI = [...Array.from({ length: MINI_FASES[MINI_FASES.length - 1].llave }, (_, k) => ({ c: MINI_SERIE, l: k + 1 })),
  ...MINI_CONCHAS.map((_, k) => ({ c: 'concha', l: k + 1 }))];
const totalMini = () => LIBRO_MINI.length;
const porCobrarLibro = () => LIBRO_MINI.filter(o => S.mini.vistos.includes(idMini(o)) && !S.mini.cob.includes(idMini(o)));
function verMini(o) {  // anota lo descubierto (para el libro)
  if (!o || !o.c) return false;
  const M = S.mini, id = idMini(o);
  if (M.vistos.includes(id)) return false;
  M.vistos.push(id); return true;
}
// Qué sale al unir dos iguales (null = ya no sube más)
function siguienteMini(A) {
  if (A.e) return ESPECIALES[A.e].une ? { e: ESPECIALES[A.e].une } : null;
  if (A.c === 'concha') return A.l < MINI_CONCHAS.length ? { c: 'concha', l: A.l + 1 } : null;
  return A.l < faseMini().llave ? { c: A.c, l: A.l + 1 } : null;
}
const igualesMini = (A, B) => A.e ? A.e === B.e : !B.e && A.c === B.c && A.l === B.l;
// Multiplicadores que se pueden usar en esta fase (nunca uno que saque la llave de un toque)
const multisMini = () => MINI_MULTI.filter(n => Math.log2(n) + 1 < faseMini().llave);
function cobrarExtrasMini(lista) {
  const r = {};
  lista.forEach(o => { if (!o || !o.e) return; const e = ESPECIALES[o.e];
    if (e.energia || e.monedas || e.diamantes) ['energia', 'monedas', 'diamantes'].forEach(k => { if (e[k]) r[k] = (r[k] || 0) + e[k]; });
    else S.regalos.push({ t: 'esp', id: o.e }); });
  darPremio(r); return r;
}
function celdaMini(o, i) {
  if (!o) return `<div class="mc" data-i="${i}"></div>`;
  if (o.gen) { const F = faseMini(), M = S.mini;
    return `<div class="mc gen" data-i="${i}">${pic(F.gen, GENERADORES[F.gen].emo)}<b>${M.reserva.length ? iconoT('bolso') + M.reserva.length : '×' + M.multi}</b></div>`; }
  if (o.arena) return `<div class="mc arena" data-i="${i}"></div>`;
  const cls = o.atr ? ' atr' : o.e ? ' esp' : o.c === 'concha' ? '' : o.l === faseMini().llave - 1 ? ' casi' : '';
  return `<div class="mc${cls}" data-i="${i}">${picMini(o)}</div>`;
}
const cadenaMini = (lista, fin) => lista.map(o => `<span class="${S.mini.vistos.includes(idMini(o)) ? '' : 'no'}">${picMini(o)}</span>`).join('') + fin;
function abrirMini() {
  const M = miniActual(), p = periodo(MINI_DIAS);
  M.b.forEach(o => { if (o && !o.arena) verMini(o); });  // lo que ya está a la vista cuenta para el libro
  const pend = porCobrarLibro().length;
  const fases = MINI_FASES.map((_, k) => `<span class="${k + 1 < M.fase ? 'ya' : k + 1 === M.fase ? 'hoy' : ''}">${k + 1 < M.fase ? icono('llave') : k + 1}</span>`).join('');
  const libroB = `<button class="mLibroB" data-mlibro="1">${iconoT('libro')} <b id="mCol">${M.vistos.length}/${totalMini()}</b>${pend ? '<i>!</i>' : ''}</button>`;
  if (M.fase > MINI_FASES.length) {
    $('panel').innerHTML = `<div class="caja mini"><button class="cerrar" title="Cerrar">✕</button>${tituloV('tesoros', 'Tesoros de la marea')}
      <div class="mFase"><div class="dots">${fases}</div>${libroB}</div>
      <div class="mFin">${pic('cofre_girasol', '🧰')}<b>¡Encontraste todos los tesoros!</b>Vuelve en ${tiempoCorto(p.fin - Date.now())}: llega una marea nueva con más tesoros.</div></div>`;
    return $('panel').classList.add('ver');
  }
  const F = faseMini(), top = { c: MINI_SERIE, l: F.llave };
  const serie = Array.from({ length: F.llave }, (_, k) => ({ c: MINI_SERIE, l: k + 1 })), conchas = MINI_CONCHAS.map((_, k) => ({ c: 'concha', l: k + 1 }));
  $('panel').innerHTML = `<div class="caja mini tesorosV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('tesoros', 'Tesoros de la marea')}
    <div class="mFase"><div class="dots">${fases}</div>${libroB}<span class="mReloj">${iconoT('cronometro')} ${tiempoCorto(p.fin - Date.now())}</span></div>
    <div class="mObj">${picMini(top)}<div><b>Fase ${M.fase} de ${MINI_FASES.length}</b>Une flotadores hasta «${nombreMini(top)}» y saca la llave ${iconoT('llave')}</div></div>
    <div class="mCadena" id="mCadena">${cadenaMini(serie, `<span class="llave">${icono('llave')}</span>`)}</div>
    <div class="mCadena conchas" id="mConchas">${M.perla ? '<span class="perlaYa">🐚 ¡Concha con perla lista!</span>' : cadenaMini(conchas, `<span class="llave">${pic('cofre_dorado', '🧰')}</span>`)}</div>
    <div id="mTab"></div>
    <div class="mAbajo"><span class="mGotas">${iconoT('gota')} <b id="mGotas">${S.gotas || 0}</b></span><button class="mMulti" data-mmulti="1" title="Multiplicador">×<b id="mMulti">${M.multi}</b></button>
      <span class="mInfo" id="mInfo">${M.reserva.length ? `Toca el generador: primero salen tus ${M.reserva.length} piezas de la reserva ${iconoT('bolso')}` : `Toca el generador: ×${M.multi} gasta ${M.multi} ${iconoT('gota')}`}</span>
      <button class="mComprar" data-mcomprar="1">+${MINI_COMPRA.gotas} ${iconoT('gota')}<br>${MINI_COMPRA.diamantes} ${pic('icono_diamante', '💎')}</button></div></div>`;
  $('panel').classList.add('ver');
  if (!multisMini().includes(M.multi)) M.multi = 1;
  dibujarMini(); ajustarMini();
  if (M.b.some(o => o && o.c === MINI_SERIE && !o.arena && !o.atr && o.l >= F.llave)) setTimeout(faseLista, 500);
}
function dibujarMini() {
  const t = $('mTab'); if (!t || !S.mini) return;
  const M = S.mini;
  parchar(t, M.b.map(celdaMini));
  $('mGotas').textContent = S.gotas || 0;
  $('mMulti').textContent = M.multi;
  $('mCol').textContent = `${M.vistos.length}/${totalMini()}`;
  const F = faseMini(); if (!F) return;
  [...$('mCadena').children].forEach((el, k) => { if (k < F.llave) el.className = M.vistos.includes(`${MINI_SERIE}_${k + 1}`) ? '' : 'no'; });
  if (!M.perla) [...$('mConchas').children].forEach((el, k) => { if (k < MINI_CONCHAS.length) el.className = M.vistos.includes(idMini({ c: 'concha', l: k + 1 })) ? '' : 'no'; });
}
// Si la ventana no cabe en la pantalla, el tablerito se achica lo justo: así la ventana nunca se desplaza (ni se mueve al arrastrar).
// Sirve para Tesoros (#mTab) y para la cocina de la perrita (#pTab). Antes medía la caja (que crece con lo de adentro) y nunca achicaba
function ajustarMini() {
  const p = $('panel'), t = p.querySelector('#mTab, #pTab'); if (!t || !p.classList.contains('ver')) return;
  t.style.width = ''; t.style.margin = '';
  for (let k = 0; k < 2; k++) {   // dos pasadas: el alto no baja justo en proporción (bordes y espacios)
    const sobra = p.scrollHeight - p.clientHeight; if (sobra <= 0) break;
    t.style.width = Math.max(180, t.offsetWidth * (t.offsetHeight - sobra - 2) / t.offsetHeight) + 'px'; t.style.margin = '0 auto';
  }
}
const mcEl = i => $('mTab')?.children[i];
// Movimientos de un momento en las casillas de los tableritos (Tesoros y la cocina de la perrita): se mueve el dibujo, nunca la casilla
// (el piso se queda quieto, como en el tablero de la cafetería). Con el.animate(), así parchar() no los corta a la mitad
const MUEVE_CASILLA = {
  pop: [[{ transform: 'scale(.3)' }, { transform: 'scale(1.25)', offset: .6 }, { transform: 'scale(1)' }], 350],
  aprieta: [[{ transform: 'scale(1)' }, { transform: 'scale(.8,.88)', offset: .35 }, { transform: 'scale(1.08)', offset: .7 }, { transform: 'scale(1)' }], 280],
  sacude: [[{ transform: 'none' }, { transform: 'translateX(-4px) rotate(-7deg)', offset: .25 }, { transform: 'translateX(4px) rotate(7deg)', offset: .75 }, { transform: 'none' }], 300]
};
function mueveCasilla(c, tipo) {
  const p = c && c.querySelector('.pic'), [cuadros, ms] = MUEVE_CASILLA[tipo];
  if (p && p.animate && !quietaP.matches) p.animate(cuadros, { duration: ms, easing: 'ease-out' });
}
function mMarca(i, tipo) { mueveCasilla(mcEl(i), tipo); }
// Lo que sale del generador vuela de él a su casilla (como en el tablero de la cafetería)
function brotaDe(gen, cel) {
  const p = cel && cel.querySelector('.pic'); if (!gen || !p || !p.animate || quietaP.matches) return mueveCasilla(cel, 'pop');
  const ra = gen.getBoundingClientRect(), rz = cel.getBoundingClientRect();
  p.animate([{ transform: `translate(${(ra.left - rz.left).toFixed(1)}px,${(ra.top - rz.top).toFixed(1)}px) scale(.35)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.25,1.35,.5,1)' });
}
// Lo movido sale de donde iba la copia del dedo (r) y se posa en su casilla con un rebotito, sin saltar
function aterrizaEn(cel, r) {
  const p = cel && cel.querySelector('.pic'); if (!p || !r) return;
  const q = p.getBoundingClientRect(); if (!q.width) return;
  const dx = (r.left + r.width / 2 - q.left - q.width / 2).toFixed(1), dy = (r.top + r.height / 2 - q.top - q.height / 2).toFixed(1);
  if (p.animate && !quietaP.matches) p.animate([{ transform: `translate(${dx}px,${dy}px) scale(${(r.width / q.width).toFixed(2)})` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.3,1.35,.5,1)' });
}
// La arena no se mueve al tocarla: suelta unos granitos
function arenaMini(i) {
  const c = mcEl(i); if (!c || quietaP.matches) return;
  const r = c.getBoundingClientRect();
  for (let k = 0; k < 7; k++) {
    const g = document.createElement('i'), a = Math.PI * (1.1 + .8 * Math.random()), d = r.width * (.25 + Math.random() * .25);
    g.className = 'granoM'; g.style.left = r.left + r.width * (.3 + .4 * Math.random()) + 'px'; g.style.top = r.top + r.height * .55 + 'px';
    document.body.appendChild(g);
    g.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${(Math.cos(a) * d).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * d).toFixed(1)}px)) scale(.6)`, opacity: .9, offset: .6 },
      { transform: `translate(calc(-50% + ${(Math.cos(a) * d * 1.2).toFixed(1)}px), calc(-50% + ${(Math.sin(a) * d * .4 + r.height * .15).toFixed(1)}px)) scale(.4)`, opacity: 0 }],
      { duration: 420 + Math.random() * 120, easing: 'ease-out' }).onfinish = () => g.remove();
  }
}
function mInfo(t) { const el = $('mInfo'); if (el) el.innerHTML = t; }
// La casilla libre más cerca de una casilla (-1 si no hay)
function libreCercaMini(desde) {
  const r0 = Math.floor(desde / MINI_COLS), c0 = desde % MINI_COLS; let mejor = -1, dist = 1e9;
  S.mini.b.forEach((o, i) => { if (o) return; const d = Math.hypot(Math.floor(i / MINI_COLS) - r0, i % MINI_COLS - c0) + Math.random() * .3; if (d < dist) { dist = d; mejor = i; } });
  return mejor;
}
function mGenerar() {
  const M = S.mini, F = faseMini(); if (!F) return;
  const lugar = libreCercaMini(MINI_GEN);
  if (lugar < 0) { SON.error(); mMarca(MINI_GEN, 'sacude'); return mInfo('¡No hay espacio! Une cosas iguales'); }
  let o, txt;
  if (M.reserva.length) { o = M.reserva.shift(); txt = `De tu reserva ${iconoT('bolso')} ${M.reserva.length ? `(quedan ${M.reserva.length})` : '(ya no queda)'}`; }
  else {
    const n = M.multi;
    if ((S.gotas || 0) < n) { SON.error(); mMarca(MINI_GEN, 'sacude');
      return mInfo(S.gotas > 0 ? `Te faltan gotas para ×${n}: baja el multiplicador` : `¡Sin gotas! ${iconoT('gota')} Sirve pedidos para ganar más`); }
    S.gotas -= n;
    const l = Math.log2(n) + 1, extra = Math.random() < MINI_NIVEL2 && l + 1 < F.llave ? 1 : 0;
    o = { c: MINI_SERIE, l: l + extra };
  }
  M.b[lugar] = o; const nuevo = verMini(o);
  SON.sale(); dibujarMini(); brotaDe(mcEl(MINI_GEN), mcEl(lugar)); mMarca(MINI_GEN, 'aprieta');
  mInfo(nuevo ? `¡Nuevo! ${nombreMini(o)} ✨ ${verLibro()}` : txt || `${nombreMini(o)}${o.c === MINI_SERIE ? ` (${o.l} de ${F.llave})` : ''}`);
  guardar();
}
const verLibro = () => porCobrarLibro().length ? `· premio en el ${iconoT('libro')}` : '';
// Unir al lado de la arena la destapa: sale lo que escondía
function destaparMini(b) {
  const M = S.mini, r = Math.floor(b / MINI_COLS), c = b % MINI_COLS, dest = [];
  [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([y, x]) => {
    if (y < 0 || x < 0 || y >= MINI_FILAS || x >= MINI_COLS) return;
    const j = y * MINI_COLS + x, q = M.b[j];
    if (q && q.arena) { M.b[j] = q.x; verMini(q.x); dest.push(j); }
  });
  return dest;
}
// Soltar lo que se arrastra (de la casilla a a la b): une, mueve o cambia de lugar. g: dónde iba la copia del dedo (lo movido sale de
// ahí, sin saltar). Devuelve false si ahí no se puede: la copia vuelve volando a su casilla
function mSoltar(a, b, g) {
  const M = S.mini, A = M.b[a], B = M.b[b], F = faseMini();
  if (a === b || !A || A.gen || A.arena || A.atr) return false;
  if (B && (B.gen || B.arena)) { SON.error(); B.arena ? arenaMini(b) : mMarca(b, 'sacude'); return false; }
  const o = B && igualesMini(A, B) ? siguienteMini(A) : null;
  if (o) {
    const libero = !!B.atr;
    M.b[a] = null; M.b[b] = o;
    const nuevo = verMini(o), dest = destaparMini(b);
    // Unir flotadores grandes a veces suelta una concha (al lado, o a la reserva si no hay espacio)
    let concha = null;
    if (o.c === MINI_SERIE && o.l >= 3 && !M.perla && Math.random() < MINI_CONCHA_PROB) {
      concha = { c: 'concha', l: Math.min(MINI_CONCHAS.length - 1, Math.max(1, o.l - 3)) };
      const j = libreCercaMini(b); if (j >= 0) { M.b[j] = concha; dest.push(j); } else M.reserva.push(concha);
      verMini(concha);
    }
    SON.une(Math.min(o.l || 1, 9)); dibujarMini(); mMarca(b, 'pop'); dest.forEach(j => mMarca(j, 'pop'));
    const rb = mcEl(b)?.getBoundingClientRect(); if (rb) chispas(-1, rb);   // brilla como al unir en la cafetería
    if (dest.length) SON.sorpresa();
    const paso = o.c === MINI_SERIE ? ` (${o.l} de ${F.llave})` : '';
    mInfo(o.c === MINI_SERIE && o.l >= F.llave ? `¡${nombreMini(o)}! ${iconoT('llave')} ¡Sacaste la llave!`
      : o.c === 'concha' && o.l >= MINI_CONCHAS.length ? `¡${nombreMini(o)}! 🐚 ¡Completaste las conchas!`
      : (libero ? '¡La sacaste de la arena! ' : '') + (nuevo ? `¡Nuevo! ${nombreMini(o)} ✨${paso} ${verLibro()}` : `${nombreMini(o)}${paso}`) + (concha ? ' · ¡salió una concha! 🐚' : ''));
    if (o.c === MINI_SERIE && o.l >= F.llave) setTimeout(faseLista, 700);
    if (o.c === 'concha' && o.l >= MINI_CONCHAS.length) setTimeout(() => perlaLista(b), 700);
  } else if (B && B.atr) { SON.error(); mMarca(b, 'sacude'); mInfo('Está medio enterrada: tráele una igual para sacarla'); return false; }
  else {
    const rb = B && mcEl(b)?.querySelector('.pic')?.getBoundingClientRect();
    M.b[b] = A; M.b[a] = B || null; dibujarMini(); aterrizaEn(mcEl(b), g);
    if (rb) aterrizaEn(mcEl(a), rb);   // lo que estaba ahí se va a la casilla de donde salió el otro
  }
  guardar(); return true;
}
// Tocar una moneda, energía, diamante o cofre del tablerito: se cobra
function recogerMini(i) {
  const M = S.mini, o = M.b[i]; if (!o || !o.e) return;
  M.b[i] = null; const r = cobrarExtrasMini([o]);
  SON.monedas(); dibujarMini(); dibujar(); guardar();
  mInfo(Object.keys(r).length ? `¡${textoPremio(r)}!` : `${ESPECIALES[o.e].nombre}: está en tu caja de regalos 🎁`);
}
// La segunda colección completa: la Concha con perla se cambia por su premio
function perlaLista(i) {
  const M = S.mini, o = M.b[i]; if (!o || o.c !== 'concha' || o.l < MINI_CONCHAS.length) return;
  const rc = mcEl(i)?.getBoundingClientRect();   // v3.29: los diamantes vuelan desde la concha; en el aviso queda el cofre
  M.b[i] = null; M.perla = true; darPremio(MINI_PERLA); SON.cofre(); guardar(); dibujar();
  aviso(`¡Concha con perla! 🐚<br>${premioVuela(MINI_PERLA, rc)}`);
  abrirMini();
}
function faseLista() {
  const M = S.mini, F = faseMini(); if (!F) return;
  const k = M.b.findIndex(o => o && o.c === MINI_SERIE && !o.arena && !o.atr && o.l >= F.llave); if (k < 0) return;
  M.b[k] = null;
  // Lo que sobra a la vista pasa a la reserva (lo más alto sale primero)
  const pasa = M.b.filter(o => o && !o.gen && !o.arena && !o.atr).sort((x, y) => (y.e ? 0 : y.l) - (x.e ? 0 : x.l));
  darPremio(F.premio); M.fase++;
  const ultima = M.fase > MINI_FASES.length;
  let extra = '';
  if (ultima) { const r = cobrarExtrasMini([...pasa, ...M.reserva]); M.reserva = []; M.b = []; if (Object.keys(r).length) extra = `<br>Lo que quedó en el tablero: ${textoPremio(r)}`; }
  else { M.reserva.push(...pasa); M.b = tableroMini(M.fase); if (M.reserva.length) extra = `<br>Tus ${M.reserva.length} piezas sueltas pasan a la reserva ${iconoT('bolso')}: salen primero del generador.`; }
  SON.cofre(); guardar(); dibujar();
  $('panel').innerHTML = `<div class="caja mini"><h2>${ultima ? '¡Tesoros completos!' : `¡Fase ${M.fase - 1} lista!`}</h2>
    <div class="mFin">${picMini({ c: MINI_SERIE, l: F.llave })}<b>${iconoT('llave')} ¡Abriste el cofre de la fase!</b></div>
    <div class="premioFase">${picsPremio(F.premio).map(([h, n]) => `<span>${h}${n ? `<b>${n}</b>` : ''}</span>`).join('')}</div>
    <div class="nota">${textoPremio(F.premio)}${F.premio.id ? '<br>(lo que no es energía, monedas o diamantes está en tu caja de regalos 🎁)' : ''}${extra}</div>
    <button class="ajuste" data-mseguir="1">${ultima ? '¡Genial!' : `¡A la fase ${M.fase}!`}</button></div>`;
  chispas(-1, $('panel').querySelector('.mFin').getBoundingClientRect());
}
// El libro: cada cosa descubierta trae un premio que se cobra una vez
function abrirLibroMini() {
  const M = miniActual(), pend = porCobrarLibro();
  const precio = r => picsPremio(r).map(([h, n]) => `${h}<b>${n}</b>`).join('');
  const item = o => { const id = idMini(o), visto = M.vistos.includes(id), r = MINI_LIBRO(o.c, o.l);
    const fin = M.cob.includes(id) ? '<span class="hecho">✔</span>' : visto ? `<button class="cobrar" data-mcob="${id}">${precio(r)}</button>` : `<span class="lPremio">${precio(r)}</span>`;
    return `<div class="lItem${visto ? '' : ' no'}">${picMini(o)}<small>${visto ? nombreMini(o) : '¿…?'}</small>${fin}</div>`; };
  $('panel').innerHTML = `<div class="caja mini libro"><button class="cerrar" title="Cerrar">✕</button><h2>Libro de tesoros</h2>
    <div class="sub">${M.vistos.length} de ${totalMini()} descubiertos · cada cosa nueva trae un premio</div>
    ${pend.length > 1 ? `<button class="ajuste" data-mcobtodo="1">¡Cobrar todo! (${pend.length})</button>` : ''}
    <h3>Flotadores</h3><div class="lGrid">${LIBRO_MINI.filter(o => o.c === MINI_SERIE).map(item).join('')}</div>
    <h3>Conchas</h3><div class="lGrid">${LIBRO_MINI.filter(o => o.c === 'concha').map(item).join('')}</div>
    <button class="ajuste" data-mseguir="1">Volver al tablero</button></div>`;
  $('panel').classList.add('ver');
}
function cobrarLibroMini(ids, rect) {
  const M = S.mini, r = {};
  ids.forEach(id => { const o = LIBRO_MINI.find(x => idMini(x) === id);
    if (!o || !M.vistos.includes(id) || M.cob.includes(id)) return;
    M.cob.push(id); const p = MINI_LIBRO(o.c, o.l); darPremio(p); Object.entries(p).forEach(([k, v]) => r[k] = (r[k] || 0) + v); });
  SON.monedas(); guardar(); dibujar(); abrirLibroMini(); if (rect) chispas(-1, rect);
  // v3.29: el premio vuela a su contador; el aviso solo si queda algo que no vuela (o no se sabe desde dónde)
  const resto = Object.keys(r).length ? premioVuela(r, rect) : '';
  if (resto) aviso(`¡Premio del libro! ${iconoT('libro')}<br>${resto}`);
}
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-mcob]'); if (c) return cobrarLibroMini([c.dataset.mcob], c.getBoundingClientRect());
  const t = e.target.closest('[data-mcobtodo]'); if (t) return cobrarLibroMini(porCobrarLibro().map(idMini), t.getBoundingClientRect());
  if (e.target.closest('[data-mlibro]')) { SON.toc(); return abrirLibroMini(); }
  if (e.target.closest('[data-mmulti]')) {
    const M = S.mini, ns = multisMini(); M.multi = ns[(ns.indexOf(M.multi) + 1) % ns.length]; SON.toc(); guardar(); dibujarMini();
    return mInfo(M.multi === 1 ? `×1: cada toque gasta 1 ${iconoT('gota')}` : `×${M.multi}: gasta ${M.multi} 💧 y saca de una vez «${nombreMini({ c: MINI_SERIE, l: Math.log2(M.multi) + 1 })}»`);
  }
});
// Arrastrar en el tablerito (el dedo lleva una copia; al soltar se une, se mueve o se cambia de lugar). Tocar cobra monedas y demás
let mArr = null, noCerrarHasta = 0;
$('panel').addEventListener('pointerdown', e => {
  const c = e.target.closest('#mTab .mc'); if (!c) return;
  const i = +c.dataset.i, o = S.mini.b[i];
  if (!o) return;
  if (o.gen) return mGenerar();
  if (o.arena) { arenaMini(i); return mInfo('Arena: une algo al lado para destaparla 🏖️'); }
  if (o.atr) { mMarca(i, 'sacude'); return mInfo(`${nombreMini(o)} medio enterrada: tráele una igual para sacarla`); }
  e.preventDefault();
  const r = c.getBoundingClientRect();
  mArr = { i, x0: e.clientX, y0: e.clientY, movio: false, tam: r.width };
  mInfo(o.e ? `${nombreMini(o)}: tócala para cobrarla${ESPECIALES[o.e].une ? ' o une 2 iguales' : ''}` : o.c === 'concha' ? `${nombreMini(o)} (${o.l} de ${MINI_CONCHAS.length} conchas)` : `${nombreMini(o)} (${o.l} de ${faseMini().llave})`);
});
addEventListener('pointermove', e => {
  if (!mArr) return;
  if (!mArr.movio && Math.hypot(e.clientX - mArr.x0, e.clientY - mArr.y0) < 6) return;
  if (!mArr.movio) {
    mArr.movio = true;
    const f = mArr.f = document.createElement('div'); f.className = 'mFantasma';
    f.style.width = f.style.height = mArr.tam + 'px'; f.style.fontSize = mArr.tam * .7 + 'px';
    f.innerHTML = picMini(S.mini.b[mArr.i]); document.body.appendChild(f);
    if (f.animate && !quietaP.matches) f.animate([{ transform: 'translate(-50%,-60%) scale(.85)' }, { transform: 'translate(-50%,-60%) scale(1.2)' }], { duration: 140, easing: 'cubic-bezier(.3,1.5,.5,1)' });   // se levanta
    mcEl(mArr.i)?.classList.add('levantada');   // v3.42: antes 'lleva', que chocaba con la lista de Tareas (#panel .lleva le ponía margen: el tablero saltaba)
  }
  mArr.f.style.left = e.clientX + 'px'; mArr.f.style.top = e.clientY + 'px';
});
addEventListener('pointerup', e => {
  if (!mArr) return;
  const a = mArr; mArr = null;
  if (!a.movio) { if (S.mini.b[a.i]?.e) recogerMini(a.i); return; }
  noCerrarHasta = Date.now() + 400;
  const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('#mTab .mc');
  if (c && mSoltar(a.i, +c.dataset.i, a.f.getBoundingClientRect())) return a.f.remove();
  vuelveFantasma(a.f, mcEl(a.i), dibujarMini);   // ahí no se puede (o fuera del tablero): vuelve volando a su casilla
});
addEventListener('pointercancel', () => { if (mArr) { const a = mArr; mArr = null; if (a.f) vuelveFantasma(a.f, mcEl(a.i), dibujarMini); else dibujarMini(); } });
$('tarjMini').addEventListener('click', () => {
  if (S.nivel < MINI_DESDE) { SON.error(); return aviso(`Tesoros de la marea 🐚<br>Se abre en el nivel ${MINI_DESDE}`); }
  SON.toc(); abrirMini();
});
