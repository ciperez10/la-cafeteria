// La Cafetería · eventos con reloj y el minijuego Tesoros de la marea.
// ---------- Eventos con reloj: el minijuego (cada 3 días) y la ruta de sellos (cada 14 días) ----------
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
// { e: id } cosa de ESPECIALES (se toca para cobrarla), atr: 1 = medio enterrada, { arena: 1, x: lo que esconde }.
// v3.57: el generador es el botón grande de abajo (#mGenB); lo que saca cae en la casilla libre más cercana a MINI_SALE.
const MINI_COLS = 6, MINI_FILAS = 7, MINI_SALE = 5 * MINI_COLS + 2;
function miniActual() {
  const p = periodo(MINI_DIAS);
  if (!S.mini || S.mini.ev !== p.id) {
    // Al terminar una marea se cobra lo que quedó ganado (monedas, energía, diamantes y cofres sueltos)
    if (S.mini && S.mini.b) cobrarExtrasMini([...S.mini.b.filter(o => o && !o.arena), ...(S.mini.reserva || [])]);
    S.mini = { v: 2, ev: p.id, fase: 1 };
    S.gotas = (S.gotas || 0) + MINI_GOTAS_INICIO;
    if (ventanaAbierta('.mareaV')) setTimeout(abrirMini);   // cambió la marea con la ventana abierta: sale la nueva (v3.61)
  }
  const M = S.mini;
  if (!M.b || (!M.b.length && M.fase <= MINI_FASES.length)) M.b = M.fase <= MINI_FASES.length ? tableroMini(M.fase) : [];
  M.vistos = M.vistos || []; M.cob = M.cob || []; M.reserva = M.reserva || []; M.multi = M.multi || 1;
  return M;
}
const faseMini = () => MINI_FASES[S.mini.fase - 1];
function tableroMini(f) {
  const F = MINI_FASES[f - 1], b = Array(MINI_COLS * MINI_FILAS).fill(null);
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
// Una colección por marea. El libro y la reserva conservan los mismos identificadores.
const rutasMarea = {
  mar: { titulo: 'Rumbo al tesoro', nombres: ['Pergamino', 'Mapa del tesoro', 'Brújula', 'Catalejo', 'Mensaje en botella', 'Velero', 'Galeón', 'Tesoro de la bahía'] },
  mar_n: { titulo: 'Viaje al Polo', nombres: ['Bastón de azúcar', 'Calcetín', 'Pingüino', 'Foca', 'Osito polar', 'Pino de Navidad', 'Trineo', 'Faro nevado'] }
};
function temaMarea() {
  const id = Math.floor(S.mini.ev * MINI_DIAS / PASE_DIAS), fin = new Date(INICIO_EVENTOS);
  fin.setDate(fin.getDate() + (id + 1) * PASE_DIAS);
  return FEST.traje({ fin: +fin }) ? 'mar_n' : id % 2 ? '' : 'mar';
}
const nombreMini = o => o.e ? ESPECIALES[o.e].nombre : (o.c === MINI_SERIE && rutasMarea[temaMarea()]?.nombres[o.l - 1] || CADENAS[o.c].niveles[nivelReal(o) - 1][0]);
function picMini(o) {
  if (o.e) return picDe({ t: 'esp', id: o.e });
  const tema = o.c === MINI_SERIE && temaMarea();
  return pic(tema ? 'icono_bahia_' + tema + o.l : idMini(o), CADENAS[o.c].niveles[nivelReal(o) - 1][1]);
}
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
  if (o.arena) return `<div class="mc arena" data-i="${i}"></div>`;
  const cls = o.atr ? ' atr' : o.e ? ' esp' : o.c === 'concha' ? '' : o.l === faseMini().llave - 1 ? ' casi' : '';
  return `<div class="mc${cls}" data-i="${i}">${picMini(o)}</div>`;
}
const cadenaMini = (lista, fin) => lista.map(o => `<span class="${S.mini.vistos.includes(idMini(o)) ? '' : 'no'}">${picMini(o)}</span>`).join('') + fin;
// ---------- La ventana por capas (v3.57, dibujos del dueño; css/marea.css) ----------
// El paisaje: los rayos de luz, las burbujas y los peces se mueven solos; dentro va lo de cada ventana (boyas, almeja, reloj)
const caletaMini = dentro => `<div class="mrCaleta"><span class="mrRayos"></span><i class="mrPez"></i><i class="mrPez dos"></i>${'<i class="mrBurb"></i>'.repeat(5)}${dentro}</div>`;
const almejaMini = '<span class="mrLuz"></span><i></i>';
// v3.58: la almeja abierta de verdad (la tapa y el cuenco lleno de tesoro salen del mismo dibujo, taller/linea_grafica/armar_almeja_abierta.py)
const almejaAbierta = '<span class="mrAlmeja abierta"><span class="mrLuz"></span><i class="tapa"></i><i class="cuenco"></i></span>';
// Las 4 fases como boyas: las pasadas con su ✓, la de hoy encendida
const boyasMini = () => `<i class="mrOla"></i><div class="mrBoyas">${MINI_FASES.map((_, k) => { const de = k + 1 - S.mini.fase; return `<span class="${de < 0 ? 'ya' : de ? 'falta' : 'hoy'}" style="--k:${k}" title="Fase ${k + 1}"><u></u><u></u><em class="bajo"><i></i></em><em><i></i></em><s></s>${de < 0 ? icono('tarea_lista') : ''}</span>`; }).join('')}</div>`;
const maximoMini = () => Math.max(0, ...[...S.mini.b, ...S.mini.reserva].filter(o => o && o.c === MINI_SERIE && !o.atr).map(o => o.l));
function abrirMini() {
  const M = miniActual(), p = periodo(MINI_DIAS);
  M.b.forEach(o => { if (o && !o.arena) verMini(o); });  // lo que ya está a la vista cuenta para el libro
  const pend = porCobrarLibro().length;
  const libroB = `<button class="mLibroB" data-mlibro="1" title="Libro de tesoros">${icono('libro')}<b id="mCol">${M.vistos.length}/${totalMini()}</b>${pend ? '<i>!</i>' : ''}</button>`;
  if (M.fase > MINI_FASES.length) {
    $('panel').innerHTML = `<div class="caja mini mareaV avisoM"><span class="mrFondo"></span>${tituloV('tesoros', '¡Todo encontrado!')}<button class="cerrar" title="Cerrar">✕</button>
      ${caletaMini(almejaAbierta)}<span class="mrMarco"></span>${libroB}
      <div class="mrCarta"><b>¡Encontraste todos los tesoros!</b>Vuelve en ${tiempoCorto(p.fin - Date.now())}: llega una marea nueva con más tesoros.</div></div>`;
    $('panel').classList.add('ver'); return ajustarMini();
  }
  const F = faseMini(), serie = Array.from({ length: F.llave }, (_, k) => ({ c: MINI_SERIE, l: k + 1 })), conchas = MINI_CONCHAS.map((_, k) => ({ c: 'concha', l: k + 1 }));
  if (!multisMini().includes(M.multi)) M.multi = 1;
  $('panel').innerHTML = `<div class="caja mini mareaV juegoM"><span class="mrFondo"></span>
    ${caletaMini(`${boyasMini()}<button class="mrAlmeja" data-malmeja="1" title="La almeja del tesoro">${almejaMini}</button>`)}
    <span class="mrMarco"></span><span class="mrRed izq"></span><span class="mrRed der"></span>
    <span class="mrReloj">${tiempoCorto(p.fin - Date.now())}</span><h2 class="mrCartel" aria-label="Tesoros de la marea"></h2>
    <button class="mrAyuda" data-mayuda="1" title="Cómo se juega"></button><button class="cerrar" title="Cerrar">✕</button>${libroB}${accesoSellos()}
    <div class="mrTabla"><i class="fondoT"></i><div class="mCadena" id="mCadena">${cadenaMini(serie, '')}</div><div class="mrRiel"><i id="mBarra"></i></div>
      <div class="mCadena conchas" id="mConchas">${M.perla ? '<span class="perlaYa">🐚 ¡Concha con perla lista!</span>' : cadenaMini(conchas, `<span class="llave">${pic('cofre_dorado', '🧰')}</span>`)}</div><span class="mrLlave"></span></div>
    <div class="mrMesa"><div id="mTab"></div></div>
    <div class="mInfo" id="mInfo"><span>${M.reserva.length ? `Primero salen tus ${M.reserva.length} piezas de la reserva ${iconoT('bolso')}` : `Fase ${M.fase} de ${MINI_FASES.length}: une hasta «${nombreMini({ c: MINI_SERIE, l: F.llave }).replace(/ /g, '\u00a0')}» y saca la llave`}</span></div>
    <div class="mrBase"><button class="mGotas" data-mcomprar="1" title="Más gotas"><span>${icono('gota')}<b id="mGotas">${S.gotas || 0}</b></span><span class="precio">${pic('icono_diamante', '💎')}<b>${MINI_COMPRA.diamantes}</b></span><em>+</em></button>
      <button class="mGenB" id="mGenB" title="Sacar una pieza">${pic(F.gen, GENERADORES[F.gen].emo)}<span><b>¡Sacar!</b><small id="mCosto"></small></span></button>
      <button class="mMulti" data-mmulti="1" title="Multiplicador">×<b id="mMulti">${M.multi}</b></button></div></div>`;
  $('panel').classList.add('ver');
  dibujarMini(); ajustarMini();
  if (M.b.some(esLlaveMini)) setTimeout(llaveAlmeja, 500);
  if (M.b.some(esPerla)) setTimeout(perlaLista, 700);
}
function dibujarMini() {
  const t = $('mTab'); if (!t || !S.mini) return;
  const M = S.mini;
  parchar(t, M.b.map(celdaMini));
  $('mGotas').textContent = S.gotas || 0; $('mGotas').parentNode.classList.toggle('largo', S.gotas > 999);
  $('mMulti').textContent = M.multi;
  $('mCol').textContent = `${M.vistos.length}/${totalMini()}`;
  const F = faseMini(); if (!F) return;
  // El botón dice lo que cuesta el próximo toque; con reserva, lo primero que sale es gratis. Sin gotas se ve apagado
  const gratis = M.reserva.length, costo = gratis ? `${iconoT('bolso')} ${gratis} gratis` : `${M.multi} ${iconoT('gota')}`;
  if ($('mCosto')._c !== costo) { $('mCosto')._c = costo; $('mCosto').innerHTML = costo; }
  $('mGenB').classList.toggle('sin', !gratis && (S.gotas || 0) < M.multi);
  $('mBarra').style.width = Math.min(100, 100 * maximoMini() / F.llave) + '%';
  const prende = (el, visto) => { const antes = el.className; el.className = visto ? '' : 'no'; if (antes === 'no' && visto) animaP(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: .4 }, { transform: 'scale(1)' }], 500); };
  [...$('mCadena').children].forEach((el, k) => prende(el, M.vistos.includes(`${MINI_SERIE}_${k + 1}`)));
  if (!M.perla) [...$('mConchas').children].forEach((el, k) => { if (k < MINI_CONCHAS.length) prende(el, M.vistos.includes(idMini({ c: 'concha', l: k + 1 }))); });
}
// Las medidas de la ventana salen de --u (1/100 de su ancho): todo crece parejo. En el juego se reparte el alto que haya entre el
// paisaje (--L) y el tablero (--b), así llena la pantalla sin deslizarse; en las otras (premio, libro, ayuda) se achica si no cabe
const FIJO_MAREA = 50.5;   // lo que miden, en --u, la tabla de la cadena, el texto y la arena de abajo
function ajustarMarea(c) {
  const p = $('panel'), e = getComputedStyle(p), pon = (k, v) => c.style.setProperty(k, v);
  const an = p.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight), al = p.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom);
  if (!c.classList.contains('juegoM')) {
    const fase = c.classList.contains('faseM');
    let u = Math.min(an, fase ? 640 : 520, al / (fase ? 1.34 : 1.2)) / 100;
    // Fase lista: lo que sobra de alto es para el paisaje, y la almeja crece con él (las boyas quedan a los lados)
    if (fase) { const alto = Math.max(62, Math.min(74, al / u - 70)); pon('--c', alto.toFixed(1)); pon('--alF', Math.min(52, alto * .76).toFixed(1)); } pon('--u', u.toFixed(3) + 'px');
    for (let k = 0; k < 20 && p.scrollHeight > p.clientHeight; k++) { u *= .96; pon('--u', u.toFixed(3) + 'px'); }
    return;
  }
  const u = Math.min(an, al / (TABLETA ? 1.95 : 1.74)) / 100, libre = al / u - FIJO_MAREA, lim = (a, x, b) => Math.max(a, Math.min(b, x)), R = 691 / 608;
  const b = Math.min(78.5, (libre - lim(40, 40 + (libre - 124) * .5, 80)) / R), L = Math.min(84, libre - b * R), x = lim(0, (L - 40) / 18, 1), ct = 60 + 15 * x;
  // Las boyas van parejas sobre la línea del agua; si ahí el reloj las tapa (pantallas bajitas), dos a cada lado
  const hunde = 8.5 * (1 - x), caben = L - (21.5 - hunde) - 10.5 > ct * .3385 + 7; 
  [...c.querySelectorAll('.mrBoyas>span')].forEach((b, k) => b.style.setProperty('--x', (caben ? [13, 37.7, 62.3, 87] : [17.5, 31, 69, 82.5])[k] + '%'));
  Object.entries({ u: u.toFixed(3) + 'px', L: L.toFixed(2), b: b.toFixed(2), ct: ct.toFixed(2), bar: (ct * .3385 * .69).toFixed(2), hunde: hunde.toFixed(2), bo: (7.4 + 1.4 * x).toFixed(2), al: (26 + 6 * x).toFixed(2) }).forEach(([k, v]) => pon('--' + k, v));
}
// Si la ventana no cabe en la pantalla, el tablerito se achica lo justo: así la ventana nunca se desplaza (ni se mueve al arrastrar).
// Es de la cocina de la perrita (#pTab); Tesoros reparte su alto en ajustarMarea(). Antes medía la caja (que crece con lo de adentro) y nunca achicaba
function ajustarMini() {
  const mar = $('panel').querySelector('.mareaV'); if (mar) return ajustarMarea(mar);
  const p = $('panel'), t = p.querySelector('#pTab'); if (!t || !p.classList.contains('ver')) return;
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
  const dx = (ra.left + ra.width / 2 - rz.left - rz.width / 2) / ESC, dy = (ra.top + ra.height / 2 - rz.top - rz.height / 2) / ESC;   // de centro a centro (el botón de Tesoros es más grande que una casilla)
  p.animate([{ transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(.35)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.25,1.35,.5,1)' });
}
// Lo movido sale de donde iba la copia del dedo (r) y se posa en su casilla con un rebotito, sin saltar
function aterrizaEn(cel, r) {
  const p = cel && cel.querySelector('.pic'); if (!p || !r) return;
  const q = p.getBoundingClientRect(); if (!q.width) return;
  const dx = ((r.left + r.width / 2 - q.left - q.width / 2) / ESC).toFixed(1), dy = ((r.top + r.height / 2 - q.top - q.height / 2) / ESC).toFixed(1);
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
function mInfo(t) { const el = $('mInfo'); if (el) el.innerHTML = `<span>${t}</span>`; }
// La casilla libre más cerca de una casilla (-1 si no hay)
function libreCercaMini(desde) {
  const r0 = Math.floor(desde / MINI_COLS), c0 = desde % MINI_COLS; let mejor = -1, dist = 1e9;
  S.mini.b.forEach((o, i) => { if (o) return; const d = Math.hypot(Math.floor(i / MINI_COLS) - r0, i % MINI_COLS - c0) + Math.random() * .3; if (d < dist) { dist = d; mejor = i; } });
  return mejor;
}
function mGenerar() {
  const M = S.mini, F = faseMini(); if (!F) return;
  const lugar = libreCercaMini(MINI_SALE), boton = $('mGenB'), no = () => { SON.error(); mueveCasilla(boton, 'sacude'); };
  if (lugar < 0) { no(); return mInfo('¡No hay espacio! Une cosas iguales'); }
  let o, txt;
  if (M.reserva.length) { o = M.reserva.shift(); txt = `De tu reserva ${iconoT('bolso')} ${M.reserva.length ? `(quedan ${M.reserva.length})` : '(ya no queda)'}`; }
  else {
    const n = M.multi;
    if ((S.gotas || 0) < n) { no(); animaP(document.querySelector('#panel .mrBase .mGotas'), [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: .4 }, { transform: 'scale(1)' }], 420);
      return mInfo(S.gotas > 0 ? `Te faltan gotas para ×${n}: baja el multiplicador` : `¡Sin gotas! ${iconoT('gota')} Sirve pedidos para ganar más`); }
    S.gotas -= n; sumarSellos(n);
    const l = Math.log2(n) + 1, extra = Math.random() < MINI_NIVEL2 && l + 1 < F.llave ? 1 : 0;
    o = { c: MINI_SERIE, l: l + extra };
  }
  M.b[lugar] = o; const nuevo = verMini(o);
  SON.sale(); dibujarMini(); brotaDe(boton?.querySelector('.pic'), mcEl(lugar)); mueveCasilla(boton, 'aprieta');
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
  if (a === b || !A || A.arena || A.atr) return false;
  if (B && B.arena) { SON.error(); arenaMini(b); return false; }
  const o = B && igualesMini(A, B) ? siguienteMini(A) : null;
  if (o) {
    const libero = !!B.atr;
    M.b[a] = null; M.b[b] = o;
    const nuevo = verMini(o), dest = destaparMini(b);
    if (nuevo) sumarSellos(1);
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
    if (o.c === MINI_SERIE && o.l >= F.llave) setTimeout(llaveAlmeja, 450);
    if (o.c === 'concha' && o.l >= MINI_CONCHAS.length) setTimeout(perlaLista, 700);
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
  // v3.58: las monedas, la energía y los diamantes vuelan a su contador (antes solo decía «¡+3!» abajo)
  const rc = mcEl(i)?.getBoundingClientRect(); SON.monedas(); dibujarMini(); dibujar(); guardar();
  if (!Object.keys(r).length) return mInfo(`${ESPECIALES[o.e].nombre}: está en tu caja de regalos 🎁`);
  premioVuela(r, rc);
}
// La segunda colección completa: la Concha con perla se cambia por su premio
// (v3.61: se busca dónde está y también se mira al abrir la ventana: si se movía o se cerraba el juego antes de tiempo, el premio se perdía)
const esPerla = o => o && o.c === 'concha' && !o.arena && !o.atr && o.l >= MINI_CONCHAS.length;
function perlaLista() {
  const M = S.mini, i = M.b.findIndex(esPerla); if (i < 0) return;
  const rc = mcEl(i)?.getBoundingClientRect();   // v3.29: los diamantes vuelan desde la concha; en el aviso queda el cofre
  M.b[i] = null; M.perla = true; darPremio(MINI_PERLA); SON.cofre(); guardar(); dibujar();
  premioVuela(MINI_PERLA, rc); avisoPremio('¡Concha con perla!', MINI_PERLA, rc);
  if (ventanaAbierta('.juegoM')) abrirMini();
}
const esLlaveMini = o => o && o.c === MINI_SERIE && !o.arena && !o.atr && o.l >= faseMini().llave;
// Sacaste la llave: vuela de su casilla a la almeja, que tiembla, se llena de luz y da el premio. Si la ventana se cerró a la mitad, pasa al volver a abrirla
let llaveVa = false;
function llaveAlmeja() {
  if (llaveVa || !faseMini()) return;
  const k = S.mini.b.findIndex(esLlaveMini), al = $('panel').querySelector('.juegoM .mrAlmeja'), c = k >= 0 && mcEl(k);
  if (!c || !al || !$('panel').classList.contains('ver')) return;
  if (!al.animate || quietaP.matches) return faseLista();
  llaveVa = true;
  const a = c.getBoundingClientRect(), z = al.getBoundingClientRect(), f = document.createElement('div'), m = `translate(-50%,-50%)`;
  const x = z.left + z.width / 2 - a.left - a.width / 2, y = z.top + z.height * .62 - a.top - a.height / 2;
  f.className = 'mrVuela'; f.innerHTML = icono('llave'); Object.assign(f.style, { left: a.left + a.width / 2 + 'px', top: a.top + a.height / 2 + 'px', width: a.width * 1.3 + 'px', height: a.width * 1.3 + 'px' }); document.body.appendChild(f);
  SON.brota(); const fin = () => { llaveVa = false; f.remove(); if ($('mTab') && $('panel').classList.contains('ver')) faseLista(); };
  f.animate([{ transform: `${m} scale(.2)` }, { transform: `${m} translateY(-30%) scale(1.25) rotate(-12deg)`, offset: .3 }, { transform: `${m} translateY(-30%) scale(1.15) rotate(8deg)`, offset: .45 },
    { transform: `${m} translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(.55) rotate(0)` }], { duration: 950, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => {
    f.style.visibility = 'hidden'; SON.sorpresa(); al.classList.add('abre'); chispas(-1, z);
    al.animate([{ transform: 'none' }, { transform: 'rotate(-4deg) scale(1.03)' }, { transform: 'rotate(4deg) scale(1.05)' }, { transform: 'rotate(-4deg) scale(1.08)' }, { transform: 'rotate(3deg) scale(1.1)' }, { transform: 'scale(1.2)' }], { duration: 620, easing: 'ease-in' }).onfinish = fin; };
}
function faseLista() {
  const M = S.mini, F = faseMini(); if (!F) return;
  const k = M.b.findIndex(esLlaveMini); if (k < 0) return;
  M.b[k] = null;
  // Lo que sobra a la vista pasa a la reserva (lo más alto sale primero)
  const pasa = M.b.filter(o => o && !o.arena && !o.atr).sort((x, y) => (y.e ? 0 : y.l) - (x.e ? 0 : x.l));
  darPremio(F.premio); sumarPuntos('ev'); M.fase++;
  const ultima = M.fase > MINI_FASES.length, P = { ...F.premio }, notas = [];
  if (ultima) { const r = cobrarExtrasMini([...pasa, ...M.reserva]); M.reserva = []; M.b = []; for (const k in r) P[k] = (P[k] || 0) + r[k]; }   // lo que quedó en el tablero se suma al premio
  else { M.reserva.push(...pasa); M.b = tableroMini(M.fase); if (M.reserva.length) notas.push(`Tus ${M.reserva.length} piezas sueltas salen primero ${iconoT('bolso')}`); }
  if (P.id) notas.unshift('El cofre te espera en tus regalos 🎁');
  SON.cofre(); guardar(); dibujar();
  // v3.58 (el dueño: «eso está feo, mejóralo»): la almeja se abre de verdad, de adentro saltan los premios a la tabla y la boya de la fase recibe su ✓
  const ps = picsPremio(P), tipos = tiposPremio(P);
  $('panel').innerHTML = `<div class="caja mini mareaV avisoM faseM"><span class="mrFondo"></span>${tituloV('tesoros', ultima ? '¡Tesoros completos!' : `¡Fase ${M.fase - 1} lista!`)}
    ${caletaMini(boyasMini() + almejaAbierta)}<span class="mrMarco"></span>
    <div class="mrTabla"><i class="fondoT"></i><div class="premioFase" style="--n:${ps.length}">${ps.map(([h, n], q) => `<span data-t="${tipos[q]}" data-c="${P[tipos[q]] || 0}" style="--k:${q}">${h}<b>${n || '×1'}</b></span>`).join('')}</div></div>
    <div class="mInfo"><span>${notas.join('<br>') || '¡La marea te trajo un regalo!'}</span></div>
    <div class="mrBase"><button class="mrBoton" data-mseguir="1">${ultima ? '¡Genial!' : `¡A la fase ${M.fase}!`}</button></div></div>`;
  $('panel').querySelectorAll('.mrBoyas>span')[M.fase - 2].classList.add('recien');
  ajustarMini();
}
// Al seguir, los premios de la fase vuelan de la tabla a su contador (ya estaban sumados) y las gotas a su pastilla. Se miden antes de
// cambiar de ventana; lo que devuelve los echa a volar ya con el tablero puesto
function premiosFase() {
  const l = [...$('panel').querySelectorAll('.faseM [data-t]')].map(e => [e.dataset.t, +e.dataset.c, e.querySelector('.pic').getBoundingClientRect()]);
  return () => l.forEach(([t, n, r]) => {
    if (RECURSO[t]) return recursoVuela(t, n, r);
    const g = t === 'gotas' && document.querySelector('#panel .mGotas>span .pic'); if (!g) return;
    for (let k = 0; k < Math.min(5, n); k++) vuela(icono('gota'), r, g.getBoundingClientRect(), { dur: 620, arco: 40, tam: 30, grande: 1.2, chico: .8, retraso: 1 + k * 80 });
  });
}
// La «i» del barco: cómo se juega, en cuatro dibujos
function abrirAyudaMini() {
  const F = faseMini() || MINI_FASES[0], paso = (dib, txt) => `<div>${dib}<span>${txt}</span></div>`;
  $('panel').innerHTML = `<div class="caja mini mareaV avisoM ayudaM"><span class="mrFondo"></span>${tituloV('tesoros', 'Cómo se juega')}<button class="cerrar" title="Cerrar">✕</button><span class="mrMarco"></span>
    <div class="mrCarta">${paso(icono('gota'), 'Sirve pedidos para ganar <b>gotas</b>.')}${paso(pic(F.gen, GENERADORES[F.gen].emo), 'Toca <b>¡Sacar!</b> y une dos iguales.')}
      ${paso('<i class="mrMonton"></i>', 'Une al lado de la <b>arena</b>: esconde sorpresas.')}${paso(icono('llave'), 'Saca la <b>llave</b> y se abre la almeja.')}</div>
    <button class="mrBoton" data-mseguir="1">¡A jugar!</button></div>`;
  $('panel').classList.add('ver'); ajustarMini();
}
// El libro: cada cosa descubierta trae un premio que se cobra una vez
function abrirLibroMini() {
  const M = miniActual(), pend = porCobrarLibro();
  const precio = r => picsPremio(r).map(([h, n]) => `${h}<b>${n}</b>`).join('');
  const item = o => { const id = idMini(o), visto = M.vistos.includes(id), r = MINI_LIBRO(o.c, o.l);
    const fin = M.cob.includes(id) ? '<span class="hecho">✔</span>' : visto ? `<button class="cobrar" data-mcob="${id}">${precio(r)}</button>` : `<span class="lPremio">${precio(r)}</span>`;
    return `<div class="lItem${visto ? '' : ' no'}">${picMini(o)}<small>${visto ? nombreMini(o) : '¿…?'}</small>${fin}</div>`; };
  $('panel').innerHTML = `<div class="caja mini mareaV avisoM libro"><span class="mrFondo"></span>${tituloV('tesoros', 'Libro de tesoros')}<button class="cerrar" title="Cerrar">✕</button><span class="mrMarco"></span>
    <div class="sub">${M.vistos.length} de ${totalMini()} descubiertos · cada uno trae un premio</div>
    ${pend.length > 1 ? `<button class="mrBoton todo" data-mcobtodo="1">¡Cobrar todo! (${pend.length})</button>` : ''}
    <h3>${rutasMarea[temaMarea()]?.titulo || 'Flotadores'}</h3><div class="lGrid">${LIBRO_MINI.filter(o => o.c === MINI_SERIE).map(item).join('')}</div>
    <h3>Conchas</h3><div class="lGrid">${LIBRO_MINI.filter(o => o.c === 'concha').map(item).join('')}</div>
    <button class="mrBoton" data-mseguir="1">Volver al tablero</button></div>`;
  $('panel').classList.add('ver'); ajustarMini();
}
function cobrarLibroMini(ids, rect) {
  const M = S.mini, r = {};
  ids.forEach(id => { const o = LIBRO_MINI.find(x => idMini(x) === id);
    if (!o || !M.vistos.includes(id) || M.cob.includes(id)) return;
    M.cob.push(id); const p = MINI_LIBRO(o.c, o.l); darPremio(p); Object.entries(p).forEach(([k, v]) => r[k] = (r[k] || 0) + v); });
  SON.monedas(); guardar(); dibujar(); abrirLibroMini(); if (rect) chispas(-1, rect);
  // v3.29: el premio vuela a su contador; el aviso solo si queda algo que no vuela (o no se sabe desde dónde)
  const resto = Object.keys(r).length ? premioVuela(r, rect) : '';
  if (resto) avisoPremio('¡Premio del libro!', r, rect);
}
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-mcob]'); if (c) return cobrarLibroMini([c.dataset.mcob], c.getBoundingClientRect());
  const t = e.target.closest('[data-mcobtodo]'); if (t) return cobrarLibroMini(porCobrarLibro().map(idMini), t.getBoundingClientRect());
  if (e.target.closest('[data-mlibro]')) { SON.toc(); return abrirLibroMini(); }
  if (e.target.closest('[data-mayuda]')) { SON.toc(); return abrirAyudaMini(); }
  const al = e.target.closest('[data-malmeja]');
  if (al) { SON.toc(); animaP(al, [{ transform: 'none' }, { transform: 'rotate(-3deg) scale(1.04)' }, { transform: 'rotate(3deg) scale(1.04)' }, { transform: 'none' }], 360); return mInfo(`La almeja guarda: ${textoPremio(faseMini().premio)}`); }
  if (e.target.closest('#mGenB') && !e.detail) return mGenerar();   // con el teclado (con el dedo saca al apoyar, abajo)
  if (e.target.closest('[data-mmulti]')) {
    const M = S.mini, ns = multisMini(); M.multi = ns[(ns.indexOf(M.multi) + 1) % ns.length]; SON.toc(); guardar(); dibujarMini();
    return mInfo(M.multi === 1 ? `×1: cada toque gasta 1 ${iconoT('gota')}` : `×${M.multi}: gasta ${M.multi} ${iconoT('gota')} y saca de una vez «${nombreMini({ c: MINI_SERIE, l: Math.log2(M.multi) + 1 })}»`);
  }
});
// Arrastrar en el tablerito (el dedo lleva una copia; al soltar se une, se mueve o se cambia de lugar). Tocar cobra monedas y demás
let mArr = null, noCerrarHasta = 0;
$('panel').addEventListener('pointerdown', e => {
  if (e.target.closest('#mGenB')) return mGenerar();
  const c = e.target.closest('#mTab .mc'); if (!c) return;
  const i = +c.dataset.i, o = S.mini.b[i];
  if (!o) return;
  if (o.arena) { arenaMini(i); return mInfo('Arena: une algo al lado para destaparla 🏖️'); }
  if (o.atr) { mMarca(i, 'sacude'); return mInfo(`${nombreMini(o)} en la arena: trae una pieza igual para liberarla`); }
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
  if (!EVENTOS_EXTRA.marea) return;
  if (S.nivel < MINI_DESDE) { SON.error(); return aviso(`Tesoros de la marea 🐚<br>Se abre en el nivel ${MINI_DESDE}`); }
  SON.toc(); abrirMini();
});
