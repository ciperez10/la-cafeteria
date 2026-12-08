// La Cafetería · la cafetería grande (salón isométrico, cámara) y el cambio de modo.
// ---------- La cafetería grande (taladro): salón visto en perspectiva isométrica ----------
// Piso de U×V baldosas. u corre por la pared de la derecha, v por la de la izquierda, h es la altura.
// La esquina del fondo (u=0, v=0) queda en (x0, y0) del mundo de 760×900.
const ISO = { k: 30, x0: 365, y0: 390, U: 12, V: 11, H: 170 };
const iso = (u, v, h = 0) => [ISO.x0 + (u - v) * ISO.k, ISO.y0 + (u + v) * ISO.k / 2 - h];
const pts = (...ps) => ps.map(p => iso(...p).map(n => n.toFixed(1)).join(',')).join(' ');
const prof = (u, v) => Math.round((u + v) * 10);  // lo que pisa más adelante queda encima
// Dónde va cada adorno [u, v, altura] (ahí sale la burbuja de la tarea). piso: marca el lugar en el suelo
const SITIOS = { mostrador: [6, 4.4, 88], toldo: [8, 0, 190], luces: [0, 4, 172], letrero: [0, 0, 232], banderitas: [6, 0, 155], globos: [2.6, 4.6, 128],
  plantas: [0.9, 0.9, 62, 1], pizarra: [0, 1.45, 148], gato: [5.2, 6.4, 46, 1], radio: [0.2, 5.5, 104], conchas: [5.3, 3.9, 104], sombrilla: [1.6, 12.6, 92, 1],
  campana: [7.8, 3.8, 104], pinata: [8.5, 7, 250], salvavidas: [11.65, 0, 140], flores: [12.8, 10.6, 50, 1], guitarra: [0.5, 9.6, 60, 1], palmera: [13.4, 1.6, 150, 1], gaviotas: [9, 0, 205],
  terraza_piso: [17.5, 5.5, 40, 1], terraza_pergola: [17.6, 4.6, 210], terraza_mesas: [17.6, 4.6, 80, 1], terraza_faroles: [21, 0.6, 110, 1],
  terraza_mecedoras: [21, 3.7, 70, 1], terraza_tinajas: [18.9, 10.5, 70, 1], terraza_barra: [20.3, 8.3, 90, 1], terraza_banco: [17.6, 0.7, 70, 1] };
// Muñecos de cuerpo entero: dónde pisan (u, v), dónde tienen los ojos en el dibujo y cómo están (de pie, en silla o en el piso).
// REGLA DE TAMAÑO: todos los que están igual tienen los OJOS A LA MISMA ALTURA del piso, aunque cada dibujo venga
// de otro tamaño o con otras proporciones. Así los de pie se ven todos del mismo alto, y los sentados también.
//   ojos: de arriba del dibujo a las pupilas, dividido entre el alto del dibujo (ej.: 122 px en uno de 520 → 122 / 520).
//         El dibujo va recortado: arriba el pelo o el sombrero, abajo la suela. Para uno nuevo, mídelo igual.
//   pose: 'silla' (sentado en silla) o 'piso' (sentado en el piso); sin pose = de pie. nino: niño de pie (más bajito).
const OJOS_ALTO = { pie: 124, silla: 89, piso: 45 }, OJOS_NINO = .7;  // px del mundo, del piso a los ojos
const PERSONAS = [
  { id: 'jugadora', u: 6.4, v: 2.4, ojos: 112 / 868 },   // Majo detrás del mostrador
  { id: 'cliente_2', u: 1.8, v: 9.7, ojos: 128 / 520, pose: 'silla' },  // Don Pedro con su cafecito
  { id: 'mariela', u: 2.2, v: 7.4, ojos: 122 / 520 },
  { id: 'nina', u: 4.6, v: 8.4, ojos: 142 / 350, pose: 'piso' },       // Sofi con sus bloques
  { id: 'christian', u: 7.65, v: 9.85, ojos: 140 / 520, pose: 'silla' },
  { id: 'cliente_1', u: 7.75, v: 7.25, ojos: 115 / 520 },  // Tía Rosa saludando
  { id: 'dona_ines', u: 10, v: 7, ojos: 150 / 520, pose: 'silla' },
  { id: 'nico', u: 10.5, v: 5, ojos: 115 / 520 },
  { id: 'capitan', u: 11.6, v: 3.4, ojos: 98 / 520 },
  { id: 'yaneth', u: 5.2, v: 12.2, ojos: 77 / 520 },     // con su cafecito
  { id: 'fiorella', u: 12.4, v: 8.6, ojos: 110 / 866 },
  { id: 'laura', u: 9.9, v: 9.4, ojos: 117 / 751, pose: 'silla' },      // sentada en su silla, cerca de una mesita
  { id: 'gabriella', u: 12.2, v: 5.6, ojos: 78 / 520 },    // saludando
  { id: 'sasha', u: 3.4, v: 5.4, ojos: 64 / 520 } ];       // saludando, con su medallón
// Alto en pantalla (px del mundo) que pone sus ojos a la altura que le toca
const altoPersona = p => OJOS_ALTO[p.pose || 'pie'] * (p.nino ? OJOS_NINO : 1) / (1 - p.ojos);
const MESITAS = [[3.2, 9.9], [9, 7.9], [6.6, 10.6]];
// El salón es un dibujo (mundo_local.jpg: 1024×1536 = el mundo de 760×900 con 120 px de césped arriba).
// Encima: la sombra del mostrador y brillitos de olas que se mueven en las ventanas
function salaSVG() {
  const olas = (a, b, izq) => { const P = (x, h) => izq ? [0, x, h] : [x, 0, h];
    return `<polyline class="ola" points="${pts(P(a + .25, 84), P(b - .25, 84))}" stroke="#ffffffcc" stroke-width="2.5" stroke-dasharray="7 16" fill="none"/>
      <polyline class="ola b" points="${pts(P(a + .25, 90), P(b - .25, 90))}" stroke="#ffffff99" stroke-width="2" stroke-dasharray="5 19" fill="none"/>`; };
  return `<div class="pieza cesped"></div><img class="pieza fondoLocal" src="${archivoDe('mundo_local')}" alt="">
    <svg class="capa" viewBox="0 0 760 900"><defs><filter id="difuso" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <polygon points="${pts([2.9, 2.9], [9.8, 2.9], [9.8, 5.2], [2.9, 5.2])}" fill="#3a1f0c" opacity=".22" filter="url(#difuso)"/>
    ${olas(5, 8, true)}${olas(6.7, 9.5, false)}</svg>`;
}
// ---------- Zonas nuevas (la terraza y las que vengan, ZONAS y PIEZAS en config.js) ----------
// Hasta dónde llega el mundo [x0, y0, x1, y1]: el salón (760×900) y las zonas nuevas
const cajaMundo = () => ZONAS.reduce(([a, b, c, d], { caja: [x, y, an, al] }) => [Math.min(a, x), Math.min(b, y), Math.max(c, x + an), Math.max(d, y + al)], [0, 0, 760, 900]);
// Piso de una zona en bloques, mientras no llegue su dibujo: losas, el borde de adelante y el murito de atrás. Rota: gris y rajada
function pisoBloques({ u: [u0, u1], v: [v0, v1] }, ok) {
  const [losa, linea, frenteI, frenteD, muro, muroL] = ok ? ['#d9926a', '#b87452', '#b8805a', '#a06b48', '#f1e6d0', '#e2d4b8'] : ['#b9a493', '#9c8676', '#9b8573', '#86705f', '#d6cfc2', '#c4bcae'];
  const cara = (ps, c) => `<polygon points="${pts(...ps)}" fill="${c}" stroke="#4a3320" stroke-width="2" stroke-linejoin="round"/>`;
  const raya = (a, b, c = linea) => `<polyline points="${pts(a, b)}" stroke="${c}" stroke-width="1.5" fill="none"/>`;
  let s = cara([[u0, v1, 0], [u1, v1, 0], [u1, v1, -14], [u0, v1, -14]], frenteI) + cara([[u1, v0, 0], [u1, v1, 0], [u1, v1, -14], [u1, v0, -14]], frenteD) + cara([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], losa);
  for (let u = Math.floor(u0) + 1; u < u1; u++) s += raya([u, v0], [u, v1]);
  for (let v = Math.floor(v0) + 1; v < v1; v++) s += raya([u0, v], [u1, v]);
  if (!ok) s += [[.2, .18, .4, .3], [.6, .55, .82, .6], [.3, .78, .45, .93]].map(([a, b, c, d]) => raya([u0 + a * (u1 - u0), v0 + b * (v1 - v0)], [u0 + c * (u1 - u0), v0 + d * (v1 - v0)], '#5b4636')).join('');
  return s + cara([[u0, v0, 0], [u1, v0, 0], [u1, v0, 32], [u0, v0, 32]], muroL) + cara([[u1, v0 - .4, 0], [u1, v0, 0], [u1, v0, 32], [u1, v0 - .4, 32]], muroL)
    + cara([[u0, v0 - .4, 32], [u1, v0 - .4, 32], [u1, v0, 32], [u0, v0, 32]], muro);
}
// Una zona: su piso (roto o arreglado; su dibujo o, si no hay, en bloques) y sus piezas (su dibujo, el de antes de la tarea o un emoji)
// hay y w son los de dibujarCafe (qué tareas están hechas y cómo se pone un adorno de emoji)
function zonaHTML(z, hay, w) {
  const tareas = TAREAS.filter(t => t.zona === z.id), piso = tareas.find(t => PIEZAS[t.deco].fondo), ok = !piso || hay(piso.deco);
  const fondo = `mundo_${z.id}_base${ok ? '' : '_rota'}`, [cx, cy, cw, ch] = z.caja, caja = `left:${cx}px;top:${cy}px;width:${cw}px;height:${ch}px`, dd = piso && ok ? ` data-d="${piso.deco}"` : '';
  let s = DIBUJOS[fondo] ? `<img class="pieza" src="${archivoDe(fondo)}"${dd} alt="" style="${caja}">` : `<svg class="pieza"${dd} style="${caja}" viewBox="${z.caja.join(' ')}">${pisoBloques(z, ok)}</svg>`;
  for (const t of tareas) {
    const p = PIEZAS[t.deco], hecha = hay(t.deco), dib = hecha ? `mundo_${t.deco}_${S.estilos[t.deco] || 0}` : `mundo_${t.deco}_antes`;
    if (p.fondo) continue;
    s += p.en.map(([u, v]) => {
      const [x, y] = iso(u, v);
      if (DIBUJOS[dib]) return `<img class="pieza zonaP" src="${archivoDe(dib)}"${hecha ? ` data-d="${t.deco}"` : ''} alt="" style="left:${x}px;top:${y}px;width:${p.ancho}px;z-index:${prof(u, v)}">`;
      if (!hecha) return '';
      if (p.mesitas) return `<span class="sombraP" style="left:${x}px;top:${y}px;width:50px;height:20px"></span>` + vapor(...iso(u + .12, v - .12, 52), prof(u, v) + 1)
        + pieza('', [x - 29, y - 54, 58, 63], prof(u, v), ` data-d="${t.deco}" src="${archivoDe('mundo_mesita')}"`);
      return w(t.deco, '', p.emo, [u, v], { tam: p.tam, sombra: p.tam * .8 });
    }).join('');
  }
  return s;
}
// Una pieza dibujada en su caja exacta del mundo [x, y, ancho, alto] (salió de las plantillas)
const pieza = (cls, [x, y, an, al], z, mas = '', html = '', css = '') => `<${html ? 'span' : 'img'} class="pieza ${cls}" style="left:${x}px;top:${y}px;width:${an}px;height:${al}px;z-index:${z};${css}"${mas}${html ? `>${html}</span>` : ' alt="">'}`;
// Vapor que sale de una taza (x, y del mundo)
const vapor = (x, y, z) => `<span class="vapor" style="left:${x}px;top:${y}px;z-index:${z}"><i></i><i></i><i></i></span>`;
function dibujarCafe() {
  const d = TAREAS.slice(0, S.tarea).map(t => t.deco), hay = x => d.includes(x), tono = x => TONOS[S.estilos[x] || 0];
  // Una cosa puesta en el mundo: se para en (u, v, h); z según dónde pisa
  // Sombra suave en el piso (va debajo de todo lo que está parado)
  const sombra = (u, v, ancho) => { const [px, py] = iso(u, v); return `<span class="sombraP" style="left:${px}px;top:${py}px;width:${ancho}px;height:${ancho * .4}px"></span>`; };
  const w = (x, cls, html, [u, v, h = 0], { z, tam, mas = 0, css = '', sombra: sw } = {}) => {
    if (x && !hay(x)) return '';
    const [px, py] = iso(u, v, h);
    return (sw ? sombra(u, v, sw) : '') + `<span class="w ${cls}"${x ? ` data-d="${x}"` : ''} style="left:${px}px;top:${py}px;z-index:${z ?? prof(u, v)};${tam ? `font-size:${tam}px;` : ''}${x ? `--h:${tono(x) + mas}deg;` : ''}${css}">${html}</span>`;
  };
  const tc = hay('toldo') ? `hsl(${7 + tono('toldo')} 100% 67%)` : '#cfc3b4';  // antes de la tarea: desteñido
  const [ux, vx] = [8, 0], [tx, ty] = iso(ux, vx, 168);
  // La burbuja de la tarea va encima de quien la pide (si no está en el salón, en el sitio del adorno)
  // (las de una zona nueva van en el sitio de la pieza, que queda lejos del salón)
  const t = tareaActual(), [mu, mv, mh, enPiso] = SITIOS[t.deco], [sx, sy] = iso(mu, mv), pq = !t.zona && PERSONAS.find(p => p.id === t.quien);
  const [bx, by] = pq ? iso(pq.u, pq.v, altoPersona(pq) + 4) : iso(mu, mv, mh);
  // En el salón: Majo siempre, quien pide la tarea y dos más (cambian con cada tarea)
  const otros = PERSONAS.filter(p => p.id !== 'jugadora' && p.id !== t.quien), k0 = S.tarea * 2 % otros.length;
  const enSalon = PERSONAS.filter(p => p.id === 'jugadora' || p.id === t.quien || p === otros[k0] || p === otros[(k0 + 3) % otros.length]);
  $('mundo').innerHTML = salaSVG() + ZONAS.map(z => zonaHTML(z, hay, w)).join('') +
    pieza('', [319, 404, 230, 191], prof(9, 4.4), ` data-d="mostrador" src="${archivoDe('mundo_mostrador_' + (hay('mostrador') ? 'nuevo_' + (S.estilos.mostrador || 0) : 'viejo'))}"`) +
    MESITAS.map(([u, v]) => { const [x, y] = iso(u, v); return pieza('', [x - 29, y - 54, 58, 63], prof(u, v), ` src="${archivoDe('mundo_mesita')}"`); }).join('') +
    `<span class="w pared pd toldoW" data-d="toldo" style="left:${tx}px;top:${ty}px;width:${4.6 * ISO.k}px;z-index:3;--tc:${tc}"></span>` +
    (hay('luces') ? pieza('lucesI', [25, 211, 710, 214], 2, ` data-d="luces" src="${archivoDe('mundo_luces')}"`, '', `--h:${tono('luces')}deg`) : '') +
    (hay('banderitas') ? pieza('banderitasI', [25, 227, 710, 218], 2, ` data-d="banderitas" src="${archivoDe('mundo_banderitas')}"`, '', `--h:${tono('banderitas')}deg`) : '') +
    (hay('letrero') ? pieza('letreroI', [249.3, 168, 231.4, 54], 5, ' data-d="letrero"', '<b>☕ La Cafetería ☕</b>', `--h:${tono('letrero')}deg`) : '') +
    (hay('pizarra') ? pieza('pizarraI', [269.6, 235.4, 104.8, 132.2], 3, ' data-d="pizarra"', '<span><b>Menú</b>Café · Pan<br>Té frío</span>', `--h:${tono('pizarra')}deg`) : '') +
    w('salvavidas', 'pared pd', '🛟', [11.65, 0, 108], { z: 3, tam: 42 }) +
    // En el marco de la ventana de la izquierda (el dibujo de la casa de campo no tiene repisa)
    w('', '', '☕🫖', [0.2, 7.25, 66], { z: 4, tam: 22 }) + (hay('radio') ? w('radio', '', '📻', [0.2, 5.5, 66], { z: 4, tam: 34 }) : w('', '', '🥐🍩', [0.2, 5.5, 66], { z: 4, tam: 22 })) +
    w('plantas', '', '🪴', [0.9, 0.9], { tam: 52, sombra: 44 }) + w('plantas', '', '🪴', [11.1, 0.9], { tam: 52, sombra: 44 }) +
    w('guitarra', 'guitarraW', '🎸', [0.5, 9.6], { tam: 46, sombra: 30 }) + w('gato', 'gatoW', '🐈', [5.2, 6.4], { tam: 40, sombra: 40 }) +
    MESITAS.map(([u, v]) => sombra(u, v, 50) + vapor(...iso(u + .12, v - .12, 52), prof(u, v) + 1)).join('') + vapor(...iso(4.1, 3.5, 128), prof(9, 4.4) + 4) +
    `<img class="maquina" src="${archivoDe('espresso_9')}" alt="" style="left:${iso(4.1, 3.5, 72)[0]}px;top:${iso(4.1, 3.5, 72)[1]}px;z-index:${prof(9, 4.4) + 1}">` +
    w('conchas', '', '🐚', [5.3, 3.9, 72], { z: prof(9, 4.4) + 2, tam: 26 }) + w('campana', '', '🛎️', [7.8, 3.8, 72], { z: prof(9, 4.4) + 2, tam: 26 }) +
    w('globos', 'globoW', '🎈', [2.6, 4.6, 76], { z: prof(9, 4.4) + 3, tam: 46 }) + w('globos', 'globoW', '🎈', [9.4, 3.6, 76], { z: prof(9, 4.4) + 3, tam: 46, mas: 160 }) +
    w('pinata', 'pinataW', '🪅', [8.5, 7, 200], { tam: 46 }) +
    w('gaviotas', 'gaviotaW', '🕊️', [0, 7.5, ISO.H + 4], { z: 6, tam: 32 }) + w('gaviotas', 'gaviotaW', '🕊️', [9, 0, ISO.H + 4], { z: 6, tam: 28 }) +
    // Afuera, en la grama: árboles y matas (siempre están)
    [[4, 15.5, 110], [24.2, 10.8, 96], [23.8, 3, 104], [9.5, 15.5, 44, '🌼'], [22.6, 7, 40, '🌿'], [0.5, 15, 40, '🌿']].map(([u, v, tam, e = '🌳']) => w('', '', e, [u, v], { tam, sombra: tam * .7 })).join('') +
    w('sombrilla', '', '⛱️', [1.6, 12.6], { tam: 84, sombra: 70 }) + w('flores', '', '🌺', [12.8, 10.6], { tam: 42, sombra: 34 }) + w('palmera', '', '🌴', [13.4, 1.6], { tam: 140, sombra: 90 }) +
    // Vida afuera: mariposas cerca de las matas y una gaviota que cruza de vez en cuando (con su sombra)
    [[5.5, 15.2, 0], [23, 5.8, 2.3]].map(([u, v, r]) => { const [px, py] = iso(u, v, 70); return `<span class="mariposa" style="left:${px}px;top:${py}px;animation-delay:-${r}s">🦋</span>`; }).join('') +
    `<span class="vuelo"><i>🕊️</i></span><span class="vuelo sombraV"><i></i></span>` +
    enSalon.map((p, k) => { const [px, py] = iso(p.u, p.v); return sombra(p.u, p.v, p.pose === 'piso' || p.nino ? 56 : p.pose === 'silla' ? 84 : 68) + `<img class="persona" src="${archivoDe('cuerpo_' + p.id)}" alt="" onerror="this.remove()" style="left:${px}px;top:${py}px;z-index:${prof(p.u, p.v)};height:${altoPersona(p).toFixed(1)}px;--d:-${(k * .7) % 3.6}s">`; }).join('') +
    (enPiso ? `<div class="sitio" style="left:${sx}px;top:${sy}px"></div>` : '') +
    `<button class="marcaT" title="${t.que}" style="left:${bx}px;top:${by}px">${pic('icono_moneda', '🪙')}<b></b></button>`;
  dibujarBarra();
}
// Al entrar, la cámara mira la zona de la tarea que toca (el salón o una zona nueva)
function focoTarea() {
  const z = ZONAS.find(z => z.id === tareaActual().zona);
  if (!z) return [385, 500];
  const [x, y] = iso((z.u[0] + z.u[1]) / 2, (z.v[0] + z.v[1]) / 2); return [x, y - 40];
}
// Cámara: el salón se mueve arrastrando el dedo (sin salirse del mundo).
// Con dos dedos (o la rueda del ratón) se acerca o se aleja: z es cuánto, sobre la vista normal
const cam = { x: 0, y: 0, s: 1, z: 1 }, Z_MAX = 2.5;
function camara(centrar) {
  const W = $('cafe').offsetWidth, H = $('cafe').offsetHeight; if (!W) return;
  const [x0, y0, x1, y1] = cajaMundo(), MW = x1 - x0, MH = y1 - y0;
  const base = Math.min(W / 600, H / 640), zMin = Math.min(W / MW, H / MH) / base;  // lo más lejos: cabe el mundo entero
  if (centrar) cam.z = 1;
  cam.z = Math.min(Z_MAX, Math.max(zMin, cam.z)); cam.s = base * cam.z;
  if (centrar) { const [fx, fy] = focoTarea(); cam.x = W / 2 - fx * cam.s; cam.y = H / 2 - fy * cam.s; }
  // Si el mundo es más ancho/alto que la pantalla, no se sale de sus bordes; si cabe, queda centrado
  const lim = (v, pant, a, tam) => tam * cam.s > pant ? Math.min(-a * cam.s, Math.max(pant - (a + tam) * cam.s, v)) : (pant - tam * cam.s) / 2 - a * cam.s;
  cam.x = lim(cam.x, W, x0, MW); cam.y = lim(cam.y, H, y0, MH);
  $('mundo').style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.s})`;
}
// Punto de la pantalla (clientX/Y) en px de la vista; acercar a z dejando quieto ese punto del mundo
const enVista = (x, y) => { const r = $('cafeVista').getBoundingClientRect(); return [(x - r.left) / ESC, (y - r.top) / ESC]; };
function zoomA(z, fx, fy, w = [(fx - cam.x) / cam.s, (fy - cam.y) / cam.s]) {
  cam.z = z; camara();
  cam.x = fx - w[0] * cam.s; cam.y = fy - w[1] * cam.s; camara();
}
let paseo = null, paseoMovio = false, pinza = null;
const dedos = new Map();
const medio = () => { const [a, b] = [...dedos.values()]; return [...enVista((a.x + b.x) / 2, (a.y + b.y) / 2), Math.hypot(a.x - b.x, a.y - b.y)]; };
$('cafeVista').addEventListener('pointerdown', e => {
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (dedos.size === 1) { paseo = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y }; paseoMovio = false; }
  else if (dedos.size === 2) { const [mx, my, d] = medio(); pinza = { d, z: cam.z, w: [(mx - cam.x) / cam.s, (my - cam.y) / cam.s] }; paseo = null; paseoMovio = true; }
});
addEventListener('pointermove', e => {
  if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinza && dedos.size >= 2) { const [mx, my, d] = medio(); return zoomA(pinza.z * d / pinza.d, mx, my, pinza.w); }
  if (!paseo) return;
  const dx = (e.clientX - paseo.x) / ESC, dy = (e.clientY - paseo.y) / ESC;
  if (!paseoMovio && Math.hypot(dx, dy) < 8) return;
  paseoMovio = true; cam.x = paseo.cx + dx; cam.y = paseo.cy + dy; camara();
});
// Al soltar: si queda un dedo, sigue arrastrando desde donde está (sin saltos)
const suelta = e => {
  dedos.delete(e.pointerId);
  if (dedos.size < 2) pinza = null;
  const [q] = dedos.values();
  paseo = q ? { x: q.x, y: q.y, cx: cam.x, cy: cam.y } : null;
};
addEventListener('pointerup', suelta);
addEventListener('pointercancel', suelta);
$('cafeVista').addEventListener('wheel', e => { e.preventDefault(); zoomA(cam.z * Math.exp(-e.deltaY * .002), ...enVista(e.clientX, e.clientY)); }, { passive: false });
$('cafeVista').addEventListener('gesturestart', e => e.preventDefault());  // Safari: que no agrande la página entera
addEventListener('resize', () => { if (enCafe()) camara(); });
// Telón propio: toldo de rayas, cosas de la cafetería colgando y burbujas que suben
$('telon').innerHTML = '<div class="tToldo"></div>' +
  ['☕', '🥐', '🍊', '🐚', '🧁', '⭐', '🍹'].map((x, k) => `<div class="cuelga" style="left:${7 + k * 14}%;height:${[22, 40, 14, 32, 20, 46, 26][k]}cqw;--v:${1.8 + k % 3 * .4}s;--r:-${k * .37}s"><b>${x}</b></div>`).join('') +
  Array.from({ length: 14 }, (_, k) => `<i class="burbuja" style="left:${(k * 37) % 100}%;--s:${1.4 + k % 4 * .8}cqw;--v:${3 + k % 5 * .7}s;--r:-${k * .53}s"></i>`).join('') +
  '<div class="tMar"><span class="palma">🌴</span><span class="vela">⛵</span></div>';
let cambiando = false, yaLlegaron = false;
const espera = ms => new Promise(r => setTimeout(r, ms));
// Taladro: tablero → cafetería. Batidor: cafetería → tablero. El telón baja, se cambia la vista detrás y sube
function cambiarModo() {
  if (cambiando) return;
  cambiando = true;
  const tel = $('telon'), aCafe = !enCafe(), lento = matchMedia('(prefers-reduced-motion:reduce)').matches;
  tel.style.display = 'block'; SON.telonBaja();
  tel.animate([{ transform: 'translateY(-102%)' }, { transform: 'translateY(3%)', offset: .78 }, { transform: 'translateY(-1%)', offset: .9 }, { transform: 'translateY(0)' }],
    { duration: lento ? 1 : 400, easing: 'cubic-bezier(.45,0,.7,1)', fill: 'forwards' }).finished
    .then(() => {
      $('panel').classList.remove('ver');
      $('app').classList.toggle('cafe', aCafe);
      if (aCafe) { dibujarCafe(); camara(true); }
      // La primera vez que se ve el tablero, los clientes llegan saludando
      else if (!yaLlegaron) { yaLlegaron = true; S.pedidos.forEach((_, k) => llegada(k, 450 + k * 300)); dibujar(); }
      if (!aCafe) medirEventos();
      return espera(lento ? 0 : 160);
    })
    .then(() => {
      SON.telonSube();
      // La vista nueva se acomoda un poquito (como si la cámara se acercara)
      if (!lento) (aCafe ? $('cafeVista') : $('zona')).animate([{ scale: '1.05', opacity: .7 }, { scale: '1', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.2,.7,.3,1)' });
      return tel.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-102%)' }], { duration: lento ? 1 : 420, easing: 'cubic-bezier(.6,0,.8,.45)', fill: 'forwards' }).finished;
    })
    .then(() => { tel.style.display = 'none'; cambiando = false; });
}
$('modoBtn').addEventListener('click', cambiarModo);
$('batidorBtn').addEventListener('click', cambiarModo);
$('cafeVista').addEventListener('click', e => { if (!paseoMovio && e.target.closest('.marcaT')) { SON.toc(); abrirTareas(); } });
$('tareasBtn').addEventListener('click', abrirTareas);
$('deshacer').addEventListener('click', e => { if (e.target.closest('button')) deshacerVenta(); });
$('panel').addEventListener('click', e => { if (e.target.closest('.hacer')) hacerTarea(); });
$('panel').addEventListener('click', e => {
  if ((e.target === $('panel') && Date.now() > noCerrarHasta) || e.target.closest('.cerrar')) $('panel').classList.remove('ver');
  const b = e.target.closest('.cuantos'); if (b) resaltar(b.dataset.id);
});

$('clientes').addEventListener('click', e => {
  if (Date.now() - arrastreFila.fin < 250) return;  // fue un arrastre con el mouse, no un toque
  const b = e.target.closest('.servir'); if (b) return servir(+b.dataset.k);
  const o = e.target.closest('.obj'); if (o) abrirCadena(o.dataset.c, +o.dataset.l);
});
let esperaFila;
// Al deslizar la fila, las tarjetas de eventos se van junto con los clientes (como si estuvieran en la misma fila)
$('clientes').addEventListener('scroll', () => { $('filaClientes').style.setProperty('--corre', $('clientes').scrollLeft); clearTimeout(esperaFila); esperaFila = setTimeout(marcarPedidos, 120); }, { passive: true });
// La fila también se desliza arrastrando: con el mouse en la PC, y con el dedo o el mouse encima de las tarjetas de eventos
// (las tarjetas van por encima de la fila, así que el deslizar normal del teléfono no las mueve)
const arrastreFila = { x: null, izq: 0, movio: false, fin: 0 };
const empiezaArrastre = e => Object.assign(arrastreFila, { x: e.clientX, izq: $('clientes').scrollLeft, movio: false });
$('clientes').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') empiezaArrastre(e); });
$('eventos').addEventListener('pointerdown', e => { if (!$('app').classList.contains('cafe')) empiezaArrastre(e); });
// Si fue un arrastre, al soltar no se abre la tarjeta
$('eventos').addEventListener('click', e => { if (Date.now() - arrastreFila.fin < 250) { e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('pointermove', e => {
  if (arrastreFila.x === null) return;
  const dx = (e.clientX - arrastreFila.x) / ESC;
  if (Math.abs(dx) > 5) arrastreFila.movio = true;
  if (arrastreFila.movio) $('clientes').scrollLeft = arrastreFila.izq - dx;
});
const sueltaFila = () => { if (arrastreFila.x !== null && arrastreFila.movio) arrastreFila.fin = Date.now(); arrastreFila.x = null; };
addEventListener('pointerup', sueltaFila); addEventListener('pointercancel', sueltaFila);
$('info').addEventListener('click', e => {
  if (e.target.closest('#vender')) return vender();
  const v = e.target.closest('.ver'); if (v) abrirFicha(S.b[+v.dataset.i]);
});
