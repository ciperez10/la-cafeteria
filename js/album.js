// La Cafetería · Cartas de la bahía (v3.88; hasta v3.84, el álbum de cromos): colecciones por temporada, la ventana y la animación de abrir un sobre.
// Los datos (temporadas, temas, cartas, premios) están en ALBUM de config.js. S.album = { c: { <carta>: cuántas }, sobres, t: temporada puesta, hechos: [temas cobrados y 'gran'], vista }
const MES_DIA = (s, a) => { const [m, d] = s.split('-'); return new Date(a, m - 1, d); };
// La temporada que toca en una fecha, o la próxima (hay: false): { T, clave, ini, fin, hay }
function temporadaDe(d = new Date()) {
  const l = [-1, 0, 1].flatMap(k => ALBUM.temporadas.map(T => { const ini = MES_DIA(T.desde, d.getFullYear() + k), fin = new Date(ini); fin.setDate(fin.getDate() + T.dias); return { T, clave: T.id + ini.getFullYear(), ini: +ini, fin: +fin, hay: ini <= d && d < fin }; }));
  return l.find(x => x.hay) || l.filter(x => x.ini > d).sort((a, b) => a.ini - b.ini)[0];
}
const cartasDe = (T, tema) => tema.cartas.map((nombre, k) => ({ id: `${T.id}_${tema.id}_${k + 1}`, nombre, est: +tema.est[k], tono: tema.tono }));
const todasCartas = T => T.temas.flatMap(x => cartasDe(T, x));
const tengoCarta = id => (S.album.c[id] || 0) > 0;
const cuantasDe = l => l.filter(c => tengoCarta(c.id)).length;
const albumAbierto = () => S.nivel >= ALBUM.desde;
const albumNuevo = () => ({ c: {}, sobres: 0, hechos: [], t: '' });
const nuevasAlbum = new Set();   // Solo durante esta partida abierta, hasta verlas en grande
// Los premios listos para cobrar de una temporada: números de tema y 'gran'
const listosAlbum = T => [...T.temas.map((x, k) => cuantasDe(cartasDe(T, x)) === x.cartas.length && k), cuantasDe(todasCartas(T)) === T.temas.length * 6 && 'gran'].filter(k => k !== false && !S.album.hechos.includes(k === 'gran' ? k : T.temas[k].id));
const premioAlbum = (T, k) => k === 'gran' ? T.premio : T.temas[k].premio;

// Cambió la temporada: lo completo sin cobrar llega solo, las cartas se vacían y la nueva empieza con `guarda` sobres como mucho (los demás, por monedas)
function revisarCartas() {
  const A = S.album, t = temporadaDe(), hoy = t.hay ? t.clave : ''; if (A.t === hoy) return;
  const antes = ALBUM.temporadas.find(T => A.t && A.t.startsWith(T.id));
  if (antes) pagarOlvidados(listosAlbum(antes).map(k => premioAlbum(antes, k)), antes.nombre, sobreP());
  if (S.invitaciones) { S.invitaciones = S.invitaciones.filter(p => !p.visita); pintarInvitacion(); }
  A.c = {}; A.hechos = []; A.t = hoy; nuevasAlbum.clear();
  const sobran = t.hay ? Math.max(0, A.sobres - ALBUM.guarda) : 0;
  if (sobran) { A.sobres -= sobran; darPremio({ monedas: sobran * ALBUM.sobra }); letreroLogro('Tus sobres de más, en monedas', { monedas: sobran * ALBUM.sobra }, '¡Cartas nuevas!', sobreP()); }
  guardar(); pintarAlbum();
}

const estrellasT = n => `<span class="ctEst">${pic('carta_estrella', '⭐').repeat(n)}</span>`;
// El botón solo existe en las cartas que ya se consiguieron, nunca dentro de la portada de un tema.
const htmlCarta = (c, { clase = '', rep = 0, falta, ampliar } = {}) => `<div class="carta${c.est > 3 ? ' oro' : ''}${falta ? ' falta' : ''} ${clase}" data-cr="${c.id}" style="--ct:${c.tono}">
  <div class="ctCara"><div class="ctArte">${pic('carta_' + c.id, '🃏')}</div><b class="ctNom">${falta ? '?' : c.nombre}</b></div>
  <div class="ctPie">${estrellasT(c.est)}${rep > 1 ? `<small>+${rep - 1}</small>` : ''}</div>
  ${ampliar ? `<button class="ctVer" aria-label="Ampliar ${c.nombre}, ${c.est} ${c.est === 1 ? 'estrella' : 'estrellas'}"></button>` : ''}</div>`;

function ampliarCarta(carta) {
  const id = carta.dataset.cr, c = todasCartas(temporadaDe().T).find(k => k.id === id);
  if (!c || !tengoCarta(id)) return;
  const d = document.createElement('dialog');
  d.className = 'ctDetalle'; d.setAttribute('aria-label', c.nombre);
  d.innerHTML = htmlCarta(c, { rep: S.album.c[id], clase: nuevasAlbum.has(id) ? 'nuevo' : '' }) + '<button class="ctVolver">Volver al álbum</button>';
  d.addEventListener('click', () => d.close());
  d.addEventListener('close', () => { nuevasAlbum.delete(id); carta.classList.remove('nuevo'); d.remove(); }, { once: true });
  $('app').appendChild(d); d.showModal(); SON.toc();
}

// Saca una carta al azar: primero las estrellas (ALBUM.suerte), después una de esas estrellas. Si ya la tiene, a veces (ayuda) se cambia por la más fácil que falte
function cartaAlAzar(T, desde = 1) {
  const l = todasCartas(T).filter(x => x.est >= desde);
  const pesos = ALBUM.suerte.map((p, i) => l.some(x => x.est === i + 1) ? p : 0);
  let r = Math.random() * pesos.reduce((a, b) => a + b, 0), est = desde;
  for (let i = desde - 1; i < pesos.length; i++) { r -= pesos[i]; if (r < 0) { est = i + 1; break; } }
  const uno = q => q[Math.floor(Math.random() * q.length)], c = uno(l.filter(x => x.est === est)), faltan = l.filter(x => !tengoCarta(x.id));
  if (!tengoCarta(c.id) || !faltan.length || Math.random() >= ALBUM.ayuda) return c;
  const min = Math.min(...faltan.map(x => x.est)); return uno(faltan.filter(x => x.est === min));
}
// Abre un sobre: suma las cartas (las repetidas dan monedas) y devuelve qué salió
const contenidoPostal = id => id === 'ruta' ? { cartas: 1, min: 1 } : VISITAS_CARTAS[id];
const detalleVisita = id => {
  const v = contenidoPostal(id);
  return (v.cartas === 1 ? '1 carta de ' : v.cartas + ' cartas · una de ') + v.min + ' ★ o más';
};
const sobresDisponibles = () => S.album.sobres + (S.album.postales?.length || 0);
function sacarSobre(T) {
  const v = contenidoPostal(S.album.postales?.shift());
  if (!v) S.album.sobres--;
  const sale = [];
  for (let i = 0; i < (v ? v.cartas : ALBUM.porSobre); i++) {
    const c = cartaAlAzar(T, v && !i ? v.min : 1), nuevo = !tengoCarta(c.id);
    if (nuevo) nuevasAlbum.add(c.id);
    S.album.c[c.id] = (S.album.c[c.id] || 0) + 1;
    const mon = nuevo ? 0 : ALBUM.repetida * c.est;
    S.monedas += mon;
    sale.push({ c, nuevo, mon });
  }
  contarSemana('sobres'); contarSemana('cromos', sale.length);
  guardar();
  return sale;
}
// Entre temporadas un sobre se puede cambiar por monedas (cuenta como abierto: así ni la historia ni la semana se traban)
function cambiarSobre(el) {
  if (!S.album.sobres) return;
  S.album.sobres--; S.monedas += ALBUM.sobra;
  contarSemana('sobres'); contarSemana('cromos', ALBUM.porSobre); guardar(); SON.monedas();
  recursoVuela('monedas', ALBUM.sobra, el.getBoundingClientRect()); abrirAlbum(); dibujar();
}

// ---------- La ventana ----------
// temaAlbum: null = la colección entera (los 6 temas y el premio mayor); 0 a 5 = las 6 cartas de ese tema
let temaAlbum = null;
const premioCarta = p => `<span class="ctPremio">${picsPremio(p).map(([h, q]) => `<span>${h}<b>${q}</b></span>`).join('')}</span>`;
const barraCartas = (n, de) => `<div class="barraR"><i style="width:${n / de * 100}%"></i><b>${n}/${de}</b></div>`;
// Se puede volver a consultar desde el álbum sin gastar un sobre.
function guiaAlbum(paso = 0) {
  const t = temporadaDe(), { T } = t;
  if (!t.hay) return abrirAlbum(null);
  const visitas = Object.keys(VISITAS_CARTAS).map(id => `<span>${CLIENTES.find(c=>c.id === id).nombre} · ${detalleVisita(id)}</span>`).join('');
  const pasos = [
    [T.nombre, 'carta_abierto', `Cada sobre normal trae <b>${ALBUM.porSobre} cartas</b>. Reúne las seis de cada tema para ganar su premio. Con las 36 desbloqueas el premio mayor.`],
    ['Sobres especiales', 'carta_sobre', `Sirve estos pedidos para conseguir sobres con una carta garantizada de la rareza indicada.<div class="pbVisitas">${visitas}</div>`],
    ['¿Y si se repite?', 'carta_cofre', `Cada repetida te da <b>${ALBUM.repetida} monedas por estrella</b>. Una de tres estrellas te da ${3*ALBUM.repetida} monedas.`]
  ];
  const [titulo, dibujo, texto] = pasos[paso], fin = paso === pasos.length - 1;
  cartelBahia({ titulo, sello: `Álbum · ${paso + 1} de ${pasos.length}`, fondo: T.id === 'nav' ? 'fest_taller_n' : 'fest_isla',
    quien:'majo', objeto:pic(dibujo, '🃏'), texto, accion:fin ? 'Ver mi álbum' : 'Siguiente' }, () => fin ? abrirAlbum(null) : guiaAlbum(paso+1));
  $('panel').querySelector('.estrenoB').classList.add('ctGuia');
  $('panel').querySelector('.cerrar').onclick = e => { e.stopPropagation(); abrirAlbum(null); };
}
function abrirAlbum(k = temaAlbum) {
  revisarCartas();
  const t = temporadaDe(), T = t.T, A = S.album; temaAlbum = t.hay ? k : null;
  if (t.hay && A.vista !== t.clave) { A.vista = t.clave; guardar(); }
  const listos = t.hay ? listosAlbum(T) : [], reloj = `<span class="esReloj ctReloj">${icono('reloj_arena')}<b>${tiempoCorto((t.hay ? t.fin : t.ini) - Date.now())}</b></span>`;
  const postal = A.postales?.[0];
  const sobre = postal && t.hay ? `<button class="ajuste ctAbrir" data-asob>${sobreP()}<span>Abrir · ${detalleVisita(postal)}</span><b>${sobresDisponibles()}</b></button>` : !A.sobres ? '<p class="nota">Ganas sobres al subir de nivel, en retos y eventos</p>'
    : t.hay ? `<button class="ajuste ctAbrir" data-asob>${sobreP()}<span>Abrir sobre</span><b>${A.sobres}</b></button>` : `<button class="ajuste ctAbrir" data-acam>${sobreP()}<span>Cambiar 1 por ${ALBUM.sobra}</span>${monedaT()}</button>`;
  let dentro;
  if (!t.hay) dentro = `<div class="ctViene"><div class="ctAbanico">${[0, 3, 5].map((x, i) => htmlCarta(cartasDe(T, T.temas[x])[i * 2], { clase: 'f' + i })).join('')}</div><p class="ctCuando">Empieza en${reloj}</p>
      <div class="ctGran">${pic('carta_cofre', '🎁', 'ctCofre')}<div><b>El premio mayor</b>${premioCarta(T.premio)}</div></div>
      ${postal ? '<p class="nota">Tus sobres especiales se guardan hasta la próxima colección.</p>' : ''}${A.sobres ? `<p class="nota">Tienes ${A.sobres} ${A.sobres > 1 ? 'sobres' : 'sobre'}. Guarda hasta ${ALBUM.guarda} para empezar: los demás se cambian por monedas</p>` : ''}</div>${sobre}`;
  else if (temaAlbum == null) {
    const n = cuantasDe(todasCartas(T)), gran = listos.includes('gran'), ya = A.hechos.includes('gran');
    dentro = `<button class="ctGran${gran ? ' lista' : ''}"${gran ? ' data-acob="gran"' : ' tabindex="-1"'}>${pic('carta_cofre', '🎁', 'ctCofre')}<div><b>${ya ? '¡Colección completa!' : gran ? '¡Tócalo, es tuyo!' : 'Reúne las 36 a tiempo'}</b>${ya ? icono('tarea_lista') : premioCarta(T.premio)}${barraCartas(n, 36)}</div></button>
      <div class="ctTemas">${T.temas.map((x, i) => { const l = cartasDe(T, x), q = cuantasDe(l), cara = l.filter(c => tengoCarta(c.id)).pop();
        return `<button class="ctTema${listos.includes(i) ? ' lista' : ''}${A.hechos.includes(x.id) ? ' ya' : ''}" data-ag="${i}" style="--ct:${x.tono};--k:${i}"><span class="ctMazo"><i class="ctDorso"></i><i class="ctDorso b"></i>${cara ? htmlCarta(cara) : '<i class="ctDorso c"></i>'}</span><b>${x.nombre}</b>${barraCartas(q, 6)}</button>`; }).join('')}</div>${sobre}`;
  } else {
    const x = T.temas[temaAlbum], l = cartasDe(T, x), n = cuantasDe(l), hecho = A.hechos.includes(x.id);
    dentro = `<div class="ctNav"><button class="ctFl" data-ag="${(temaAlbum + 5) % 6}" title="Anterior">‹</button><b>${x.nombre}</b><button class="ctFl" data-ag="${(temaAlbum + 1) % 6}" title="Siguiente">›</button></div>
      <div class="ctHoja" style="--ct:${x.tono}"><div class="ctCartas">${l.map(c => htmlCarta(c, tengoCarta(c.id) ? { rep: A.c[c.id], ampliar: true, clase: nuevasAlbum.has(c.id) ? 'nuevo' : '' } : { falta: true })).join('')}</div></div>
      ${listos.includes(temaAlbum) ? `<button class="ajuste" data-acob="${temaAlbum}">¡Cobrar premio!</button>` : `<div class="ctMeta">${hecho ? `${icono('tarea_lista')}<b>¡Tema completo!</b>` : `${barraCartas(n, 6)}${premioCarta(x.premio)}`}</div>`}
      <button class="ajuste ctTodo" data-ag="">Ver la colección</button>`;
  }
  // v3.89 (dibujos del dueño, css/album.css): el álbum abierto en la arena; al cambiar de tema se pasa la página
  const antes = $('panel').querySelector('.albumV .ctPag')?.dataset.k, v = abrirLugar('cartas', `albumV${temaAlbum == null ? '' : ' ctDeTema'}`, ['cartel_album', T.nombre], `${t.hay ? reloj + '<button class="ctAyuda" aria-label="Cómo conseguir cartas">?</button>' : ''}<div class="ctPag" data-k="${temaAlbum}">${dentro}</div>`), pag = v.querySelector('.ctPag');
  if (antes !== undefined && antes !== pag.dataset.k) animaP(pag, [{ transform: 'perspective(900px) rotateY(-70deg)', opacity: 0 }, { transform: 'perspective(900px) rotateY(0deg)', opacity: 1 }], 380, { easing: 'ease-out' });
}
function cobrarAlbum(k, el) {
  const t = temporadaDe(); if (!t.hay || !listosAlbum(t.T).includes(k)) return;
  const r = el.getBoundingClientRect(), p = premioAlbum(t.T, k);
  S.album.hechos.push(k === 'gran' ? k : t.T.temas[k].id);
  darPremio(p); guardar(); SON.nivel(); if (p.feliz) SON.cofre();
  const resto = premioVuela(p, r);
  if (resto) avisoPremio(k === 'gran' ? '¡Colección completa!' : '¡Tema completo!', p, true);
  chispas(-1, r);
  abrirAlbum(k === 'gran' ? null : k); dibujar();
}

// ---------- Abrir un sobre (pantalla aparte, encima de todo) ----------
// 1) la capa oscura y el sobre que cae y brilla, 2) se sacude, la tirita se arranca y las cartas salen volando a su sitio dando la vuelta,
// 3) «Toca para recoger», 4) las cartas vuelan al botón del álbum
let sobreEnCurso = false;
function abrirSobre(alTerminar) {
  if (sobreEnCurso || !sobresDisponibles()) return;
  revisarCartas(); const t = temporadaDe(); if (!t.hay || !sobresDisponibles()) return abrirAlbum(null);
  sobreEnCurso = true;
  $('panel').classList.remove('ver');
  const sale = sacarSobre(t.T);
  const capa = document.createElement('div');
  capa.id = 'sobreCapa';
  capa.innerHTML = `<div class="sLuz"></div><div class="sobre">${pic('carta_abierto', '', 'sAbre')}${pic('carta_tirita', '', 'sTira')}${pic('carta_sobre', '💌', 'sCierra')}</div><div class="sCromos cuenta${sale.length}">${sale.map((s, i) =>
    `<div class="sSitio p${i}" data-rareza="${s.c.est}"><div class="sGira">${htmlCarta(s.c, { clase: s.nuevo ? 'nuevo' : '' })}<i class="ctDorso"></i></div>${s.mon ? `<span class="sRep">+${s.mon} ${monedaT()}</span>` : ''}</div>`).join('')}</div><p class="sToca">Toca para recoger</p>`;
  $('app').appendChild(capa);
  const sobre = capa.querySelector('.sobre'), sitios = [...capa.querySelectorAll('.sSitio')];
  SON.cofre();
  if (pocoMovimiento.matches) {
    sobre.remove(); capa.classList.add('listo');
  } else {
    capa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: 'both' });
    sobre.animate([{ transform: 'translateY(-120%) scale(.6) rotate(-8deg)', opacity: 0 }, { transform: 'translateY(6%) scale(1.06) rotate(2deg)', opacity: 1, offset: .7 },
      { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'both' });
    // Se sacude y revienta en luz
    setTimeout(() => {
      sobre.animate([{ rotate: '0deg' }, { rotate: '-6deg' }, { rotate: '6deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], { duration: 420 });
      sobre.classList.add('rasgando');
      capa.querySelector('.sLuz').classList.add('on');
    }, 560);
    setTimeout(() => {
      sobre.classList.replace('rasgando', 'abierto'); vibrar(30);
      const r0 = sobre.getBoundingClientRect();
      sitios.forEach((s, i) => {
        const cr = s.querySelector('.sGira'), r1 = s.getBoundingClientRect();
        const dx = (r0.left + r0.width / 2 - (r1.left + r1.width / 2)) / ESC, dy = (r0.top + r0.height * .3 - (r1.top + r1.height / 2)) / ESC;
        // Vuela desde el sobre girando, se voltea (de atrás a la cara) y rebota en su sitio
        s.animate([{ transform: `translate(${dx}px,${dy}px) scale(.3) rotate(${i % 2 ? 25 : -25}deg)`, opacity: 0 },
          { opacity: 1, offset: .2 }, { transform: 'translate(0,0) scale(1.08) rotate(0)', offset: .8 }, { transform: 'none', opacity: 1 }],
          { duration: 620, delay: i * 170, easing: 'cubic-bezier(.25,.8,.35,1)', fill: 'both' });
        cr.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: .45 }, { transform: 'rotateY(0)' }], { duration: 780, delay: i * 170, easing: 'ease-out', fill: 'both' });
        setTimeout(() => {
          const estrellas = sale[i].c.est;
          SON.brota(i); s.classList.add('revela'); cr.classList.add('brilla');
          if (estrellas >= 3) {
            const q = s.getBoundingClientRect();
            chispasP(q.left + q.width / 2, q.top + q.height / 2, 3 * (estrellas - 2), '', '✨', 70);
          }
        }, 520 + i * 170);
      });
      setTimeout(() => capa.classList.add('listo'), 620 + sitios.length * 170);
    }, 1000);
  }
  // Recoger: cada carta vuela al botón del álbum, uno tras otro
  capa.addEventListener('click', () => {
    if (!capa.classList.contains('listo') || capa.classList.contains('va')) return;
    capa.classList.add('va');
    if (pocoMovimiento.matches) {
      capa.remove(); sobreEnCurso = false; dibujar(); if (alTerminar) alTerminar();
      return;
    }
    const btn = $('albumBtn'), rb = btn && !btn.hidden && btn.getBoundingClientRect();
    sitios.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const dx = rb && rb.width ? (rb.left + rb.width / 2 - (r.left + r.width / 2)) / ESC : 0, dy = rb && rb.width ? (rb.top + rb.height / 2 - (r.top + r.height / 2)) / ESC : 300;
      s.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .15}px,${dy * .15 - 30}px) scale(1.05)`, offset: .25 },
        { transform: `translate(${dx}px,${dy}px) scale(.15)`, opacity: .6 }], { duration: 560, delay: i * 110, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'both' });
    });
    for (const s of sale) if (s.mon) recursoVuela('monedas', s.mon, capa.getBoundingClientRect());
    setTimeout(() => {
      btn?.animate([{ scale: '1' }, { scale: '1.25' }, { scale: '1' }], { duration: 300, easing: 'ease-out' });
      capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'both' }).finished.then(() => {
        capa.remove(); sobreEnCurso = false; dibujar();
        if (alTerminar) alTerminar();
      });
    }, 560 + sitios.length * 110);
  });
}
// El botón redondo (arriba a la derecha en la cafetería): cuántos sobres hay; «!» si hay algo que cobrar o empezó otra colección
function pintarAlbum() {
  const b = $('albumBtn'); if (!b) return;
  b.hidden = !albumAbierto();
  if (b.hidden) return;
  const n = sobresDisponibles(), t = temporadaDe(), puesta = t.hay && S.album.t === t.clave;
  b.classList.toggle('alerta', t.hay && (n > 0 || S.album.vista !== t.clave || puesta && listosAlbum(t.T).length > 0));
  poner('albumBtnT', n ? `${n} ${n === 1 ? 'sobre' : 'sobres'}` : puesta ? `${cuantasDe(todasCartas(t.T))}/36` : '');
}

$('panel').addEventListener('click', e => {
  if (e.target.closest('.ctAyuda')) return guiaAlbum();
  if (e.target.closest('.ctVer')) return ampliarCarta(e.target.closest('.carta'));
  const t = e.target.closest('[data-ag],[data-asob],[data-acob],[data-acam]'); if (!t) return;
  if (t.dataset.ag != null) { SON.toc(); abrirAlbum(t.dataset.ag === '' ? null : +t.dataset.ag); }
  else if (t.dataset.asob != null) abrirSobre(() => abrirAlbum());
  else if (t.dataset.acam != null) cambiarSobre(t);
  else cobrarAlbum(t.dataset.acob === 'gran' ? 'gran' : +t.dataset.acob, t);
});

// Un sobre chiquito (para los premios)
const sobreP = () => pic('carta_sobre', '💌', 'sobreP');
