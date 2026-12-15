// La Cafetería · el modo historia (v3.70): el principio (personaje, nombre y cuenta), las misiones y el cuento que sale al cumplir cada una.
// Los textos y las misiones están en HISTORIA (config.js). La historia es siempre la de Majo; quien juega es la persona cuya cara escogió y la ve desde su lado (v3.80).
// S.cuento = qué versión de la historia sigue (HISTORIA.version). S.historia = { m: en qué misión va (-1 = falta ver el principio), n: lo que lleva de la de ahora, luego: 1 = dijo «Luego» } · se arma sola (no cambia el formato)
// ---------- Misiones ----------
const MISIONES = HISTORIA.capitulos.flatMap((c, k) => c.misiones.map((m, i) => ({ ...m, cap: k, i, premio: k ? { ...m.premio, det: Object.keys(AMISTAD.regalos)[i % 4] } : m.premio })));   // desde el capítulo 2, también un regalo para un amigo
const CUENTA_MISION = ['servir', 'unir', 'resenas', 'sobres', 'caja'];
const hayHistoria = () => HISTORIA.activa && !!S && !!S.historia;
const faltaPrincipio = () => HISTORIA.activa && !DIA_PRUEBA && S.tuto < 0 && (S.cuento !== HISTORIA.version || !S.historia || S.historia.m < 0);   // una partida de antes que todavía no ha visto cómo empezó todo
// ---------- La fila (v3.88, el dueño: «historia y construir van en una sola fila, una a la vez») ----------
// Cada paso es una misión de la historia ({ h }), una tarea de construir ({ t }) o las dos juntas: la historia pide esa tarea y, al cobrarla, sigue su escena.
// Antes de cada misión van las tareas que ella pide y las de «tras»; las que sobran, al final (HISTORIA.despues). No se guarda nada: el de ahora es el primero que falta.
const CAPITULOS = [...HISTORIA.capitulos, ...HISTORIA.despues];
const FILA = (() => {
  const f = []; let t = 0;
  MISIONES.forEach((m, h) => { const pide = m.pide.tarea || 0; while (t < Math.max(m.tras || 0, pide - 1)) f.push({ t: t++, cap: m.cap }); f.push(pide > t ? { t: t++, h, cap: m.cap } : { h, cap: m.cap }); });
  HISTORIA.despues.forEach((d, k) => { while (t < Math.min(d.hasta, TAREAS.length)) f.push({ t: t++, cap: HISTORIA.capitulos.length + k }); });
  return f;
})();
const enFila = () => hayHistoria() && S.historia.m >= 0;
const pasoHecho = p => p.h === undefined ? S.tarea > p.t : S.historia.m > p.h;
const pasoDe = () => enFila() && FILA.find(p => !pasoHecho(p)) || null;
const tareaDePaso = p => p && p.t >= S.tarea ? TAREAS[p.t] : null;   // null también cuando ya se cobró y solo falta su escena
const misionDe = () => { const p = pasoDe(); return p && p.h !== undefined && !tareaDePaso(p) ? MISIONES[p.h] : null; };
// La tarea de construir de ahora: solo si es su turno en la fila (sin historia, la que siga)
const tareaActual = () => enFila() ? tareaDePaso(pasoDe()) : TAREAS[S.tarea] || null;
const quienPaso = p => tareaDePaso(p) ? pideH(TAREAS[p.t]) : p.h === undefined ? pideH(TAREAS[p.t]) : pideH(MISIONES[p.h]);
const textoPaso = p => tareaDePaso(p) ? TAREAS[p.t].que : textoMision(MISIONES[p.h]);
// Cuánto lleva: { hay, total, lista }. La que pide una tarea está lista al cobrarla
function progresoMision(m) {
  const [k, n] = Object.entries(m.pide)[0], de = (hay, total = n) => ({ hay: Math.min(hay, total), total, lista: hay >= total });
  if (CUENTA_MISION.includes(k)) return de(S.historia.n);
  if (k === 'nivel') return de(S.nivel);
  if (k === 'perrita') return de(S.mascota ? 1 : 0);
  if (CADENAS[k]) return de(S.historia.n || S.b.some(o => o && o.t === 'obj' && !o.bloq && o.c === k && o.l >= n) ? 1 : 0, 1);
  if (k === 'tarea') return de(S.tarea >= n ? 1 : 0, 1);
  return de(OBRA.cuanto(k));
}
const misionEspera = () => hayHistoria() && !!S.historia.luego && misionLista();   // dijo «Luego»: el «!» de la libreta se lo recuerda
const misionLista = () => { const m = misionDe(); return !!m && progresoMision(m).lista; };
// Lo llama contarSemana() (js/retos.js): todo lo que se cuenta en el juego pasa por ahí. La caja la cuenta OBRA al cobrarla
function contarHistoria(t, n = 1) {
  const m = misionDe(); if (!m || !m.pide[t]) return;
  if (CUENTA_MISION.includes(t)) S.historia.n += n; else if (CADENAS[t] && n >= m.pide[t]) S.historia.n = 1;   // una comida recién unida (js/tablero.js)
}
// Lo que pide, en corto
function textoMision(m) {
  const [k, n] = Object.entries(m.pide)[0];
  return { servir: `Atiende ${n} pedidos`, unir: `Une ${n} veces`, resenas: `Gana ${n} reseñas`, sobres: 'Abre un sobre', caja: `Recoge la caja ${n} veces`, nivel: `Llega al nivel ${n}`, perrita: S.mascota ? 'Conoce a la perrita' : 'Ve a ver quién rasca',
    tarea: (TAREAS[n - 1] || {}).que }[k] || (CADENAS[k] ? `Haz: ${CADENAS[k].niveles[n - 1][0].toLowerCase()}` : NOMBRE_PIDE[k]);
}
// ---------- Quién es quién ----------
// guia = quien acompaña y pide: Majo, la gerente; si juegas con ella, Christian
const guiaH = () => encargado() === 'jugadora' ? 'christian' : 'jugadora';
const papel = rol => rol === 'majo' ? 'jugadora' : rol === 'guia' ? guiaH() : rol;
const pideH = m => { const id = papel(m.quien); return id === encargado() ? guiaH() : id; };   // nadie se pide cosas a sí mismo
const personaH = id => id === 'jugadora' ? JUGADORA : CLIENTES.find(c => c.id === id);
const nombreH = rol => { const id = papel(rol); return (id === encargado() ? S.perfil.nombre : personaH(id).nombre).split(' ')[0]; };
const sinHtml = t => t.replace(/</g, '&lt;');
const conNombres = t => t.replace(/\{(\w+)\}/g, (_, r) => `<b>${sinHtml(r === 'cafe' ? nombreCafe() : nombreH(r))}</b>`);
// Dónde pisa la gente en cada escena de dos capas: desde ahí crecen y respiran (si no, sus pies se despegarían del piso). Sin nada: salen cortados por abajo
const PIES = { hi_llegada: '77% 84.5%', hi_camino: '41% 95%', hi_guagua: '70% 94%', hi_maletas: '50% 92%', hi_lata: '50% 94%', hi_mesa: '50% 94%', hi_caracola: '50% 92%', hi_muelle: '50% 94%', hi_tornillo: '45% 96%' };
// Lo que se mueve solo en cada escena (v3.86): qué, x, y y ancho, en % del dibujo. luz = resplandor que titila (faroles, velas, bombillos); luna = uno frío y lento; vapor = el humito del café; chispa = un destello.
// Antes de la | va detrás de la gente; después, en lo que tienen delante
const VIDA_H = {
  hi_guagua: 'chispa 72 41 5, chispa 91 39 4, chispa 64 44 4 | chispa 53.5 20 5', hi_casita: 'luz 7.6 56 26, chispa 4 64 4, chispa 52 40 7', hi_llegada: 'chispa 60 49 4, chispa 90 49 4, chispa 86 52 3',
  hi_fila: '| chispa 86 54 6', hi_ventana: 'luz 92.3 10 18 | vapor 51 57 9', hi_selfi: 'luz 91 13 17', hi_maletas: 'luz 69 21 12 | chispa 49.5 26 4', hi_perrita: 'luz 83 25 24, chispa 82 37 4, chispa 77 42 5, chispa 88 41 4',
  hi_amigas: 'luz 14 14 26, chispa 50 12 3, chispa 78 12 3 | luz 46.5 45 11', hi_pintura: '', hi_receta: 'luz 73 9.5 17, luz 90 8 17', hi_faro: 'luna 25.6 24 30, chispa 43 8 3, chispa 82 16 4, chispa 90 30 3, chispa 36 22 3, chispa 22 74 4, chispa 27 79 5',
  hi_camino: 'chispa 60 65 4, chispa 93 66 4', hi_tornillo: 'luz 7 4 15, luz 95 5 15', hi_lata: 'chispa 45 8 3, chispa 54 19 4, chispa 49 26 3 | luz 90.7 77 30', hi_elias: 'luz 88 39.5 8, chispa 20 8 3, chispa 45 7 4, chispa 70 4 3, chispa 91 10 4, chispa 49 31 4 | luz 62 55 26',
  hi_correo: 'luz 64.6 19 11 | chispa 82 70 6', hi_llegan: 'luz 42 14.6 12, luz 73.6 14.3 10', hi_apuesta: 'luz 63 3 16, luz 95 4 16 | vapor 48 79 8', hi_mesa: 'luz 42.5 20.5 22, chispa 43 28 5, chispa 62 27 4', hi_caracola: 'luz 50 19.5 11, chispa 91 55 4 | chispa 55.5 47.5 4',
  hi_muelle: 'luz 49.7 13 24, luna 12.8 9.7 18, luz 88.7 29 13, luz 79 28 9, chispa 12 39 4, chispa 15 46 5, chispa 8 53 4', hi_hoy: 'luz 4.5 17 18, luz 18 16 13, luz 50.5 9 13, luz 65 1 15, luz 81.5 23 12, luna 94.5 22 14',
  hi_fiesta: 'luz 23 13.5 12, luz 34 16.7 10, luz 45.7 18 10, luz 57 20 10, luz 67 18.7 10, luna 78.7 16.4 11, luz 87 13 12 | luz 31 70 9, luz 34 66 9, luz 72.7 66 9, luz 77 69 9',
};
const vidaE = (t, n) => (t || '').split(',').map(x => x.trim().split(' ')).filter(x => x[1]).map(([q, x, y, w], k) => `<i class="vidaE ${q}E" style="left:${x}%;top:${y}%;width:${w}%;--d:${-((k + n) * 1.3 % 5).toFixed(1)}s"></i>`).join('');
// Una escena: el lugar, lo que brilla detrás, la gente y lo que brilla delante. La cámara (.camR) se acerca a todo junto
function escenaH(id) {
  const [detras, delante] = (VIDA_H[id] || '').split('|'), g = id + '_gente';
  return `<span class="capasR" style="--pie:${PIES[id] || '50% 100%'}"><span class="camR">${pic(id, '🖼️')}${vidaE(detras, 0)}<span class="genR">${archivoDe(g) ? pic(g, '') : ''}${vidaE(delante, 3)}</span></span></span>`;
}
// Un renglón del cuento (ver HISTORIA en config.js)
function leerEscena(txt) {
  return txt.trim().split('\n').map(r => { let x;
    if (x = /^\* (.*)/.exec(r)) return { t: 'nar', txt: x[1] };
    if (x = /^\[(\w+)\]/.exec(r)) return { t: 'vin', img: x[1] };
    if (x = /^# (.*?) \| (\w+) \| (.*)/.exec(r)) return archivoDe(x[2]) ? { t: 'rec', tit: x[1], img: x[2], txt: x[3] } : { t: 'nar', txt: x[3] };   // sin su dibujo todavía (HISTORIA.porLlegar), se cuenta y ya
    x = /^(\w+)( cel)?: (.*)/.exec(r); return { t: 'glo', rol: x[1], cel: !!x[2], txt: x[3] }; });
}

// ---------- La pantalla del cuento ----------
// Tapa todo con el mundo borroso detrás. Cada toque trae lo que sigue; lo de antes sube. ⏭ lleva al final
let cuento = null;   // { filas, k, fin, lado } mientras se ve uno. lado = quién sale a la derecha: tú, si hablas en esa escena; si no, Majo
const enCuento = () => $('cuento').classList.contains('ver');
// El fondo borroso: el dibujo del capítulo en un lienzo chiquito que se estira (borroso gratis, sin filtros)
function fondoCuento(id) {
  const c = $('cuento').querySelector('.cuFondo'), u = archivoDe(id); if (!u) return;
  const im = new Image(); im.onload = () => { const x = c.getContext('2d'), w = c.width, h = c.height, k = Math.max(w / im.width, h / im.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); }; im.src = u;
}
function armarCuento(clase) {
  const el = $('cuento'); el.className = 'ver ' + clase;
  el.innerHTML = `<canvas class="cuFondo" width="30" height="56"></canvas>${'<i class="cuLuz"></i>'.repeat(6)}<div class="cuLista"></div><div class="cuPie"></div>`;
}
// La ola que tapa y destapa: se entra y se sale del cuento con ella. cambia = lo que pasa mientras todo está tapado
async function olaCuento(cambia) {
  const o = $('olaH'); if (pocoMovimiento.matches) { cambia(); return; }
  o.style.display = 'block'; SON.telonBaja();
  await o.animate([{ transform: 'translateY(104%)' }, { transform: 'translateY(-8%)' }], { duration: 520, easing: 'cubic-bezier(.4,0,.3,1)', fill: 'forwards' }).finished;
  cambia(); await espera(120); SON.telonSube();
  await o.animate([{ transform: 'translateY(-8%)' }, { transform: 'translateY(-124%)' }], { duration: 560, easing: 'cubic-bezier(.5,0,.7,.6)', fill: 'forwards' }).finished;
  o.style.display = 'none';
}
// fin(): qué sale abajo al terminar ([html, alTocar(botón)]). Sin cubrir = ya estaba puesta la pantalla (el principio)
async function contarCuento(texto, fondo, fin, cubre = true) {
  const filas = leerEscena(texto); cuento = { filas, k: 0, fin, ocupado: true, lado: filas.some(f => f.t === 'glo' && papel(f.rol) === encargado()) ? encargado() : 'jugadora' };
  const monta = () => { $('panel').classList.remove('ver'); armarCuento('charla'); fondoCuento(fondo);
    $('cuento').insertAdjacentHTML('beforeend', '<button class="cuSalta" title="Saltar">⏭</button>'); $('cuento').querySelector('.cuPie').innerHTML = '<span class="cuSigue">Toca para seguir</span>'; };
  if (cubre) await olaCuento(monta); else monta();
  if (cuento) { cuento.ocupado = false; sigueCuento(); }
}
const caraH = (id, viva) => { const p = personaH(id); return (viva ? picViva : pic)(p.id, p.emo); };
function filaCuento(f) {
  if (f.t === 'nar') return `<p class="cuNar">${conNombres(f.txt)}</p>`;
  if (f.t === 'vin') return `<div class="cuVin"><div>${pic(f.img, '✨')}${f.img === 'hi_carta' ? `<em>${sinHtml(nombreH('majo'))}</em>` : ''}</div></div>`;   // la carta es para Majo
  if (f.t === 'rec') return `<div class="cuRec"><b>${conNombres(f.tit)}</b><div>${escenaH(f.img)}</div><p>${conNombres(f.txt)}</p></div>`;
  const id = papel(f.rol), yo = id === cuento.lado;
  const gesto = /[¿?]/.test(f.txt) ? 'pregunta' : /gracias|[¡!]/i.test(f.txt) ? 'celebra' : 'cuenta';
  const sonrisa = (id === 'jugadora' ? 'majo' : id) + '_agradece';
  const foto = gesto === 'celebra' && DIBUJOS[sonrisa] && !pocoMovimiento.matches ? pic(sonrisa, '', 'cuSonrie') : '';
  return `<div class="cuFila${yo ? ' yo' : ''}${f.cel ? ' cel' : ''}" style="--c:${HISTORIA.colores[id]}" data-quien="${id}" data-gesto="${gesto}"><div class="cuCara">${caraH(id, true)}${foto}<em>${nombreH(f.rol).replace(/</g, '&lt;')}</em></div><div class="cuGlobo">${f.cel ? '<i class="cuCel"><i></i><i></i><i></i></i>' : ''}<span>${conNombres(f.txt)}</span></div></div>`;
}
function sigueCuento() {
  if (!cuento || cuento.ocupado) return;
  const l = $('cuento').querySelector('.cuLista'), f = cuento.filas[cuento.k]; if (!f) return finCuento();
  cuento.k++; $('cuento').classList.toggle('tocado', cuento.k > 2);
  // Los de antes ya no respiran (una sola foto viva a la vez) y un recuerdo se queda con la pantalla para él solo
  l.querySelectorAll('.cuFila:not(.quieta)').forEach(x => { x.classList.add('quieta'); x.querySelector('.cuSonrie')?.remove(); const p = x.querySelector('.conVida'); if (p) p.outerHTML = caraH(x.dataset.quien); });
  const antes = new Map([...l.children].map(x => [x, x.offsetTop]));
  if (f.t === 'rec') [...l.children].forEach(x => { x.classList.add('sale'); const r = x.offsetTop; Object.assign(x.style, { position: 'absolute', top: r + 'px', left: 0, right: 0 }); antes.delete(x); x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: pocoMovimiento.matches ? 1 : 260, fill: 'forwards' }).finished.then(() => x.remove()); });
  l.insertAdjacentHTML('beforeend', filaCuento(f)); const el = l.lastElementChild;
  antes.forEach((y, x) => animaP(x, [{ translate: `0 ${y - x.offsetTop}px` }, { translate: '0 0' }], 300, { easing: 'cubic-bezier(.2,.8,.3,1)' }));
  [...l.children].forEach(x => { if (x.classList.contains('sale') || x === el) return; if (x.offsetTop + x.offsetHeight < -40) x.remove(); else x.classList.toggle('ido', x.offsetTop < 50); });   // lo que ya no cabe entero se va
  const lado = el.classList.contains('yo') ? 1 : -1;
  if (f.t === 'glo') {
    const txt = el.querySelector('.cuGlobo>span');
    animaP(txt, [{ opacity: 0, translate: '0 4px' }, { opacity: 1, translate: '0 0' }], 270, { delay: 145, fill: 'backwards' });
    SON.globito(f.cel); animaP(el.querySelector('.cuCara'), [{ scale: '.5', opacity: 0 }, { scale: '1.08', opacity: 1, offset: .7 }, { scale: '1' }], 320); animaP(el.querySelector('.cuGlobo'), [{ scale: '.7', translate: `${lado * 24}px 14px`, opacity: 0 }, { scale: '1.03', translate: '0 -2px', opacity: 1, offset: .7 }, { scale: '1', translate: '0 0' }], 340, { delay: 70, fill: 'backwards' }); }
  else if (f.t === 'vin') { SON.golpe(); animaP(el, [{ translate: `${cuento.k % 2 ? '-' : ''}110% 0` }, { translate: `${cuento.k % 2 ? '' : '-'}2% 0`, offset: .75 }, { translate: '0 0' }], 460); }
  else { if (f.t === 'rec') SON.recuerdo(); animaP(el, [{ opacity: 0, scale: f.t === 'rec' ? '.92' : '1', translate: '0 10px' }, { opacity: 1, scale: '1', translate: '0 0' }], f.t === 'rec' ? 620 : 420); }
  if (!cuento.filas[cuento.k]) { cuento.ocupado = true; setTimeout(finCuento, pocoMovimiento.matches ? 200 : 750); }   // el final llega solo, un momento después de lo último
}
function finCuento() {
  if (!cuento || cuento.acabo) return; cuento.acabo = true; cuento.ocupado = true;
  const pie = $('cuento').querySelector('.cuPie'), l = $('cuento').querySelector('.cuLista'), alto = l.clientHeight, s = $('cuento').querySelector('.cuSalta'); if (s) s.remove();
  pie.innerHTML = cuento.fin(); const sube = alto - l.clientHeight; if (sube) animaP(l, [{ translate: `0 ${sube}px` }, { translate: '0 0' }], 420, { easing: 'cubic-bezier(.2,.8,.3,1)' });
  [...l.children].forEach(x => x.classList.toggle('ido', !x.matches('.cuRec,:last-child') && x.offsetTop < 50));
  animaP(pie.firstElementChild, [{ translate: '0 60px', opacity: 0 }, { translate: '0 -5px', opacity: 1, offset: .7 }, { translate: '0 0' }], 420);
}
function cerrarCuento(luego) { cuento = null; return olaCuento(() => { $('cuento').className = ''; $('cuento').innerHTML = ''; dibujar(); if (enCafe()) dibujarCafe(); }).then(() => luego && luego()); }
$('cuento').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b?.dataset.tono) {
    SON.toc(); OBRA.elegirTono(b.dataset.tono);
    for (const muestra of b.parentElement.children) muestra.setAttribute('aria-pressed', String(muestra === b));
    return;
  }
  if (b && b.classList.contains('cuSalta')) { SON.toc(); if (cuento && !cuento.ocupado) { cuento.k = cuento.filas.length; finCuento(); } return; }
  if (b && b.dataset.cu === 'arma') { SON.toc(); return cierraArma(); }
  if (b && b.dataset.cu) { SON.toc(); return tocaCuento(b.dataset.cu, b); }
  if (!b && cuento && !cuento.acabo) sigueCuento();
});

// ---------- Una misión: al cumplirse cuenta su pedacito, paga y enseña la que sigue ----------
const premiosH = p => picsPremio(p).map(([h, n]) => `<span>${h}<b>${n}</b></span>`).join('');
// Una muestra solo elige el pincel. Pintar y pagar siguen requiriendo tocar la pared en Construir.
const paletaCuento = p => tareaDePaso(p)?.pide.pintada ? `<div class="cuPaleta">${ACABADOS.slice(1, 4).map(a =>
  `<button data-tono="${a.id}" aria-pressed="false" style="--muestra:${a.c}">${a.nombre}</button>`).join('')}</div>` : '';
const sigueP = p => `<div class="cuSig">${caraH(quienPaso(p))}<div><small>Sigue</small><b>${textoPaso(p)}</b></div></div>${paletaCuento(p)}`;
// La tarjeta de abajo al terminar un cuento: lo ganado y lo que sigue
function finMision(m, sig) {
  if (sig && sig.h !== undefined && MISIONES[sig.h].pide.perrita) bajarLlegada();   // lo que sigue es la llegada de Nani: que esté lista
  const cambia = !sig || sig.cap !== m.cap, ya = sig && misionLista();
  return `<div class="cuFin">${cambia ? `<h3>Fin del capítulo ${m.cap + 1}</h3>` : '<h3>¡Misión cumplida!</h3>'}<div class="cuPremios">${premiosH(m.premio)}</div>
    ${sig ? `${cambia ? `<div class="cuCapN">Capítulo ${sig.cap + 1}: <b>${CAPITULOS[sig.cap].nombre}</b></div>` : ''}${sigueP(sig)}` : '<div class="cuCapN">La historia sigue pronto</div>'}
    <div class="cuBotones"><button class="cuBoton" data-cu="cobrar">${ya ? 'Seguir la historia' : 'Continuar'}</button>${ya ? '<button class="cuLuego" data-cu="luego">Luego</button>' : ''}</div></div>`;
}
function contarMision() {
  const m = misionDe(); if (!m || !progresoMision(m).lista || cuento) return;
  if (m.pide.perrita && !S.historia.llego && !S.historia.ya) return abrirLlegada();   // ya la tenía: primero vive cómo llegó (js/llegada.js)
  S.historia.ya = 1; contarCuento(m.escena, HISTORIA.capitulos[m.cap].foto, () => {
    if (S.historia.ya) { darPremio(m.premio); S.historia = { m: S.historia.m + 1, n: 0 }; guardar(); }   // ya es suyo aunque cierre el juego ahí
    return finMision(m, pasoDe()); });
}
// v3.88: al cobrar una tarea, quien la pidió suelta su cuento. Lo ganado ya está guardado (hacerTarea()); cierra = lo que se avisa al volver
let alCerrarT = null;
function contarTarea(k, cierra, repite) {
  const t = TAREAS[k], cap = FILA.find(p => p.t === k).cap; alCerrarT = cierra;
  contarCuento(CUENTO_TAREA[k + 1], CAPITULOS[cap].foto, () => { const sig = !repite && pasoDe();
    return `<div class="cuFin">${repite ? '' : `<h3>¡${t.que}: listo!</h3><div class="cuPremios">${premiosTarea(t)}</div>${sig ? (sig.cap !== cap ? `<div class="cuCapN">Sigue: <b>${CAPITULOS[sig.cap].nombre}</b></div>` : '') + sigueP(sig) : '<div class="cuCapN">¡Hiciste todas las misiones!</div>'}`}<div class="cuBotones"><button class="cuBoton" data-cu="${repite ? `volver" data-cap="${cap}` : 'tarea'}">Continuar</button></div></div>`; });
}
// Volver a ver un cuento que ya pasó (no paga otra vez). -1 = el principio
function repetirCuento(k) {
  if (k < 0) return cuento ? 0 : contarCuento(HISTORIA.inicio.trim(), HISTORIA.capitulos[0].foto, () => '<div class="cuFin"><div class="cuBotones"><button class="cuBoton" data-cu="volver" data-cap="-1">Continuar</button></div></div>');
  const p = FILA[k]; if (cuento || !pasoHecho(p)) return; if (p.h === undefined) return contarTarea(p.t, null, true);
  const m = MISIONES[p.h];
  contarCuento(m.escena, HISTORIA.capitulos[m.cap].foto, () => `<div class="cuFin"><div class="cuBotones"><button class="cuBoton" data-cu="volver" data-cap="${m.cap}">Continuar</button></div></div>`);
}
function tocaCuento(q, b) {
  if (b.disabled) return; b.disabled = true;
  if (q === 'cobrar' || q === 'luego') {
    if (q === 'luego') { S.historia.luego = 1; guardar(); } else if (misionLista()) { cuento = null; return contarMision(); }   // la que sigue ya está cumplida: un cuento detrás del otro
    const p = MISIONES[S.historia.m - 1].premio, r = $('cuento').querySelector('.cuPremios').getBoundingClientRect();
    for (const t in RECURSO) enCamino[t] += p[t] || 0;   // ya es suyo, pero el contador lo suma cuando llegue volando
    return cerrarCuento(() => { for (const t in RECURSO) enCamino[t] -= p[t] || 0; premioVuela(p, r); dibujar(); });
  }
  if (q === 'tarea') return cerrarCuento(alCerrarT);
  if (q === 'amigo') return cierraMomento(+b.dataset.nv);   // un momento con un amigo (js/amigos.js)
  if (q === 'volver') return cerrarCuento(() => abrirMisiones(+b.dataset.cap));
  if (q === 'empezar') return cerrarCuento(() => { vidaGuia(); });
  if (q === 'crear') return crearPersonaje();
  if (q === 'bautizar') return pantallaCafe();
  if (q === 'nombrar') return nombrarCafe();
  if (q === 'dejar') return cerrarCuento();
  if (q === 'entrar') { b.disabled = false; return abrirSesion(); }
}

// ---------- El principio: quién eres, cómo te llamas y, si ya tienes, tu cuenta ----------
const creando = () => $('cuento').classList.contains('crea');
let elegida = 0;
function pantallaPersonaje() {
  armarCuento('crea'); fondoCuento('hi_casita'); elegida = AVATARES.findIndex(a => a.id === ELENCO[0]);
  $('cuento').querySelector('.cuLista').innerHTML = `<h2>¿Quién quieres ser?</h2><div class="crFoto"></div><p class="crQuien"></p><div class="crFila">${ELENCO.map(id => { const k = AVATARES.findIndex(a => a.id === id); return `<button data-cr="${k}" title="${AVATARES[k].nombre}">${pic(id, AVATARES[k].emo)}</button>`; }).join('')}</div>
    <label class="crNombre"><span>Tu nombre</span><input id="crNombre" maxlength="16" autocomplete="off" enterkeyhint="done"></label>`;
  $('cuento').querySelector('.cuPie').innerHTML = `<div class="cuBotones"><button class="cuBoton" data-cu="crear">¡Empezar!</button>${NUBE_URL ? `<button class="cuLuego" data-cu="entrar">Ya tengo cuenta</button>` : ''}</div>`;
  pintarPersonaje();
}
function pintarPersonaje() {
  const a = AVATARES[elegida], f = $('cuento').querySelector('.crFoto');
  f.innerHTML = picViva(a.id, a.emo); animaP(f.firstChild, [{ scale: '.9', opacity: .3 }, { scale: '1.03', opacity: 1, offset: .6 }, { scale: '1' }], 320);
  $('cuento').querySelectorAll('[data-cr]').forEach(b => b.classList.toggle('on', +b.dataset.cr === elegida)); $('crNombre').placeholder = a.nombre.split(' ')[0]; $('cuento').querySelector('.crQuien').innerHTML = `<b>${HISTORIA.puesto[a.id === 'jugadora' ? 0 : 1]}</b>${HISTORIA.quienes[a.id]}`;
}
$('cuento').addEventListener('click', e => { const b = e.target.closest('[data-cr]'); if (b && +b.dataset.cr !== elegida) { elegida = +b.dataset.cr; SON.toc(); pintarPersonaje(); } });
function crearPersonaje() {
  S.perfil.avatar = elegida; S.perfil.nombre = $('crNombre').value.trim() || AVATARES[elegida].nombre.split(' ')[0]; $('crNombre').blur();
  S.historia = { m: -1, n: 0 }; S.cuento = HISTORIA.version; soltarEncargado(); guardar(); pintarAvatar(); dibujar(); contarInicio();
}
const contarInicio = cubre => contarCuento((encargado() !== 'jugadora' ? HISTORIA.contexto.trim() + '\n' : S.tuto < 0 ? '* ¿Recuerdas cómo empezó todo?\n' : '') + HISTORIA.inicio.trim(), 'hi_casita', () => {
  if (S.historia.m < 0) { S.historia = { m: 0, n: 0 }; guardar(); }
  return `<div class="cuFin"><div class="cuCapN">Capítulo 1: <b>${HISTORIA.capitulos[0].nombre}</b></div><div class="cuBotones"><button class="cuBoton" data-cu="${S.cafe ? 'empezar">¡Vamos!' : 'bautizar">Ponerle nombre'}</button></div></div>`; }, cubre);
// ---------- El nombre de la cafetería (v3.80, el dueño: «que se pueda poner nombre a la cafetería, cositas así hacen especial al juego») ----------
// S.cafe = cómo se llama (no cambia el formato). Se pone al terminar el principio y se cambia tocando el letrero de la entrada.
// Sale en ese letrero (dJardin() en js/cafeteria.js), en el telón, en la historia ({cafe}), en las fotos y en lo que dicen los clientes
function ideaCafe(nombre = nombreH('majo')) {
  const idea = `Café ${nombre}`;
  if (idea.length <= CAFE.largo) return idea;
  return nombre.length <= CAFE.largo ? nombre : 'Mi café';
}
const nombreCafe = () => S.cafe || ideaCafe();
const medidaCafe = document.createElement('canvas').getContext('2d');
function letrasCafe(nom) {
  // El tamaño de .letreroC reserva el borde de madera incluso con mayúsculas anchas.
  medidaCafe.font = `700 100px ${getComputedStyle(document.body).fontFamily}`;
  return Math.max(nom.length, medidaCafe.measureText(nom).width / 52);
}
const letreroCafe = (nom, arriba) => `<div class="letreroC" style="--n:${letrasCafe(nom)}"><svg viewBox="0 0 200 46"><path d="M22 46 100 8l78 38"/><circle cx="100" cy="8" r="7"/></svg><div class="leT"><small>${arriba}</small><b>${sinHtml(nom)}</b></div><i class="leFlor"></i><i class="leFlor otra"></i></div>`;
function pantallaCafe() {
  armarCuento('crea bautiza'); fondoCuento('hi_llegada'); const ideas = [ideaCafe(), ...CAFE.ideas];
  $('cuento').querySelector('.cuLista').innerHTML = `<h2>¿Cómo se llama la cafetería?</h2>${letreroCafe(nombreCafe(), 'Bienvenidos a')}<div class="caIdeas">${ideas.map(i => `<button data-idea>${sinHtml(i)}</button>`).join('')}</div>
    <label class="crNombre"><span>O escribe el tuyo (máx. ${CAFE.largo} caracteres)</span><input id="caNombre" maxlength="${CAFE.largo}" autocomplete="off" enterkeyhint="done"></label>`;
  $('cuento').querySelector('.cuPie').innerHTML = `<div class="cuBotones"><button class="cuBoton" data-cu="nombrar">¡Así se llama!</button>${S.cafe ? '<button class="cuLuego" data-cu="dejar">Dejarlo como está</button>' : ''}</div>`;
  $('caNombre').value = S.cafe || ''; $('caNombre').placeholder = ideas[0]; $('caNombre').addEventListener('input', pintarNombreCafe);
  animaP($('cuento').querySelector('.cuLista'), [{ opacity: 0, translate: '0 14px' }, { opacity: 1, translate: '0 0' }], 380);
}
function escritoCafe() {
  const campo = $('caNombre');
  if (S.cafe && campo.value === S.cafe) return S.cafe;   // Conserva los nombres anteriores si no se cambian.
  return campo.value.trim().replace(/\s+/g, ' ').slice(0, CAFE.largo).trimEnd() || campo.placeholder;
}
function pintarNombreCafe() {
  const t = escritoCafe(), l = $('cuento').querySelector('.letreroC'); l.style.setProperty('--n', letrasCafe(t)); l.querySelector('b').textContent = t;
  $('cuento').querySelectorAll('[data-idea]').forEach(b => b.classList.toggle('on', b.textContent === t));
}
$('cuento').addEventListener('click', e => { const b = e.target.closest('[data-idea]'); if (!b) return; SON.toc(); $('caNombre').value = b.textContent; pintarNombreCafe(); animaP($('cuento').querySelector('.leT b'), [{ scale: '.86' }, { scale: '1.08', offset: .6 }, { scale: '1' }], 280); });
async function nombrarCafe() {
  S.cafe = escritoCafe(); $('caNombre').blur(); guardar(); SON.nivel();
  const l = $('cuento').querySelector('.leT'), r = l.getBoundingClientRect(); chispasP(r.left + r.width / 2, r.top + r.height / 2, 10, 'brillo', '✨', 110);
  animaP(l, [{ scale: '1' }, { scale: '1.12', offset: .35 }, { scale: '.98', offset: .7 }, { scale: '1' }], 520); await espera(900);
  cerrarCuento(() => { if (S.tuto >= 0) vidaGuia(); });
}
// Se tocó el letrero de la entrada: cambiarle el nombre
const cambiarNombreCafe = () => olaCuento(() => { $('panel').classList.remove('ver'); pantallaCafe(); });
// Al abrir el juego por primera vez (js/inicio.js): tapa el tablero antes de que se vea
function empezarHistoria() { if (!HISTORIA.activa || S.tuto < 0) return; if (S.historia) { if (S.historia.m < 0) contarInicio(false); } else pantallaPersonaje(); }
// Salir de la sesión devuelve a la creación del personaje cuando se abrió desde allí. En el juego se vuelve a Ajustes.
const volverSesion = () => { if (!creando()) return abrirAjustes(); borrador = null; $('panel').classList.remove('ver'); };

// ---------- La ventana de misiones ----------
// Arriba el capítulo y su camino (un ✓ vuelve a contar esa parte); abajo, la de ahora: una tarea de construir (js/tareas.js) o una de la historia. ver = otro capítulo ya empezado (‹ ›)
function caminoFila(c, va) {
  const ahora = pasoDe(), pasos = FILA.map((p, k) => [p, k]).filter(([p]) => p.cap === c), cap = CAPITULOS[c], es = c < HISTORIA.capitulos.length;
  return `<div class="miCab">${fotoMis(cap.foto || CAPITULOS[0].foto)}<div class="hiCap"><button data-cap="${c - 1}">‹</button><span>${es ? `Capítulo ${c + 1}` : 'La historia sigue pronto'}<br><b>${cap.nombre}</b></span><button data-cap="${c + 1}"${c < va ? '' : ' disabled'}>›</button></div></div>
    <div class="hiCamino${pasos.length > 7 ? ' muchos' : ''}">${pasos.map(([p, k], i) => { const ya = pasoHecho(p), hoy = p === ahora; return `${i ? `<u class="${ya || hoy ? 'ya' : ''}"></u>` : ''}<button class="hiPaso${ya ? ' ya' : hoy ? ' hoy' : ''}" data-rep="${k}" title="${ya ? 'Volver a ver' : ''}"${ya ? '' : ' disabled'}>${ya ? pz('misiones_3') : hoy ? caraH(quienPaso(p)) + pz('misiones_4', 'aro') : pz('misiones_5')}</button>`; }).join('')}</div>`;
}
// La ventana es la libreta de Majo sobre su mesa (v3.89, dibujos del dueño, css/lugares.css): la foto del capítulo pegada con cinta, un sello por paso y el aro de flores en el de hoy
const fotoMis = f => `<div class="hiFoto">${escenaH(f)}${pz('misiones_2')}</div>`;
function hojaMisiones(clase, dentro) {
  const v = abrirLugar('misiones', 'grandeV ' + clase, ['misiones_1', 'Misiones'], `<div class="miHoja">${dentro}</div>`, '<i class="esVapor"></i><i class="esVapor"></i><i class="esVapor"></i>'); cabeE(v, '.miHoja');
}
// El principio también tiene su página (v3.86): una partida de antes empieza ahí la historia cuando quiera, y después se vuelve a ver
function abrirPrincipio() {
  const falta = faltaPrincipio();
  hojaMisiones('historiaV principioV', `<div class="miCab">${fotoMis('hi_guagua')}<div class="hiCap"><button disabled>‹</button><span>El principio<br><b>Cómo empezó todo</b></span><button data-cap="0"${falta ? ' disabled' : ''}>›</button></div></div>
    ${falta ? `<div class="pide"><div class="retrato">${caraH(guiaH(), true)}</div><div class="globo">¿Te cuento cómo empezó todo? Tu cafetería se queda igualita.</div></div>` : ''}<button class="hacer" data-mis="principio">${falta ? '¡Cuéntame!' : 'Volver a ver'}</button>`);
}
function abrirMisiones(ver) {
  if (ver === -1 || faltaPrincipio()) return abrirPrincipio();
  const paso = pasoDe(), va = paso ? paso.cap : CAPITULOS.length - 1, c = ver ?? va, mira = enFila() && c !== va, t = !mira && tareaActual(), m = !mira && misionDe(), p = m && progresoMision(m), camino = enFila() ? caminoFila(c, va) : '';
  if (t || !enFila()) return hojaMisiones('tareasV', htmlTareas(t, camino));
  hojaMisiones('historiaV', `${camino}
    ${m ? `<div class="pide"><div class="retrato">${caraH(pideH(m), true)}</div><div class="globo">${conNombres(m.dice)}${pz('misiones_6', 'clip')}</div></div>
      <div class="hiQue">${pz('misiones_7', p.lista ? 'lista' : '')}<b>${textoMision(m)}</b><div class="barraR"><i style="width:${Math.round(100 * p.hay / p.total)}%"></i><b>${p.lista ? '¡Lista!' : `${p.hay}/${p.total}`}</b></div></div>
      <div class="hiPremio">${pz('misiones_8')}<small>Premio</small>${premiosH(m.premio)}</div><button class="hacer" data-mis="${p.lista ? 'contar' : 'ir'}">${p.lista ? '¡Ver qué pasa!' : 'Ir'}</button>`
      : `<div class="nota">${c === va ? '¡Hiciste todas las misiones!<br>La historia sigue pronto.<br>' : ''}Toca un sello para volver a ver esa parte.</div>`}`);
}
// «Ir»: al sitio donde se hace
function irMision(m) {
  const k = Object.keys(m.pide)[0];
  $('panel').classList.remove('ver'); const en = (cafe, hace) => enCafe() === cafe ? hace && hace() : cambiarModo().then(() => hace && hace());
  if (k === 'sobres') return abrirAlbum();
  if (k === 'perrita') return en(true, abrirPerro);
  if (k === 'caja') return en(true, () => OBRA.centrar());
  if (CADENAS[k]) return en(false, () => abrirCadena(k, m.pide[k], true));
  return en(false);
}
$('panel').addEventListener('click', e => {
  const r = e.target.closest('.hiPaso.ya'); if (r) { SON.toc(); return repetirCuento(+r.dataset.rep); }
  const c = e.target.closest('.hiCap [data-cap]'); if (c) { SON.toc(); return abrirMisiones(+c.dataset.cap); }
  const q = e.target.closest('[data-mis]')?.dataset.mis; if (!q) return; SON.toc();
  if (q === 'principio') { if (!faltaPrincipio()) return repetirCuento(-1); $('panel').classList.remove('ver'); contarInicio(); }
  else if (q === 'contar') contarMision(); else irMision(misionDe());
});
// ---------- En el tablero: la misión en la barra de abajo, con nada elegido ----------
function htmlMision() {
  const t = enFila() && tareaActual();
  if (t) { const p = progresoTarea(t), falta = Math.max(0, t.cuesta - S.monedas), parte = p.hay ? p.hay / p.total : t.cuesta ? Math.min(1, S.monedas / t.cuesta) : 0;
    return `<button class="yaCasi mision" data-casi="historia">${caraH(pideH(t))}<span class="ycT"><b>${t.que}</b><small>${p.lista ? '¡Lista! Toca para cobrar' : p.hay || !t.cuesta ? `Misión · ${p.hay} de ${p.total}` : falta ? `Misión · te faltan ${falta} ${monedaT()}` : '¡Ya te alcanza! Toca para construir'}</small><i class="ycB"><i style="transform:scaleX(${(p.lista ? 1 : parte).toFixed(3)})"></i></i></span></button>`; }
  const m = misionDe(); if (!m) return ''; const p = progresoMision(m);
  return `<button class="yaCasi mision" data-casi="historia">${caraH(pideH(m))}<span class="ycT"><b>${p.lista ? '¡Misión cumplida!' : textoMision(m)}</b><small>${p.lista ? 'Toca para ver qué pasa' : `Misión · ${p.hay} de ${p.total}`}</small><i class="ycB"><i style="transform:scaleX(${(p.hay / p.total).toFixed(3)})"></i></i></span></button>`;
}
// Desde el reloj de inicio.js. El cuento sale solo cuando se cumple la misión, con nada más en pantalla y sin cortar lo que se está haciendo
let listaDesde = 0;
function vidaHistoria() {
  if (!HISTORIA.activa || !S || $('carga') || DIA_PRUEBA) return;
  if (S.tuto < 0 && S.cuento !== HISTORIA.version) { S.cuento = HISTORIA.version; S.historia = { m: -1, n: 0 }; guardar(); }   // una partida de antes, o de cuando la historia era otra: empieza ahora
  if (!S.historia) return;
  const t = Date.now() - paqDesde, libre = () => !enCuento() && nadaAbierto() && !consejo && !arr && !cambiando && !document.hidden && Date.now() - ultimoToque > 1100;
  // El principio sale en el primer descanso (v3.86): antes solo en los primeros 90 s, y el Regalo del día o un evento le quitaban el turno
  if (S.historia.m < 0) { if (S.tuto < 0 && t > 3000 && Date.now() - ultimoToque > 2000 && libre()) { paqDesde = 0; contarInicio(); } return; }
  const lista = misionLista() && !S.historia.luego; if (!lista) listaDesde = 0; else if (!listaDesde) listaDesde = Date.now();
  if (lista && Date.now() - listaDesde > 1600 && libre()) contarMision();
}
