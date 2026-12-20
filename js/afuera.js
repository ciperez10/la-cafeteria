// La Cafetería · lo de afuera (v3.88): el caminito de piedras de la calle a la puerta, la gente que pasa, lo que hay a cada hora, el clima y los lugares de la historia. Números en AFUERA (config.js).
// js/cafeteria.js lo llama al pintar con «m», sus herramientas: { c, P, dMundo, foto, traer, quieto, calma }. Aquí se decide qué se ve; nada de esto da premios ni se guarda (solo cuánto va del caminito).
// ---------- El caminito ----------
// Por dónde va lo dice OBRA.camino() (casillas de la calle a la puerta: se busca solo cada vez que cambia la cafetería). S.vivo.camino = cuántos tramos puso (3 = terminado)
const TRAMOS = 3, caminitoHecho = () => (vivo().camino || 0) >= TRAMOS;
let cayendo = null;   // las piedras que están cayendo: { de, a: lugares del camino, t0, sonó }
const piedrasDe = (n, tramos) => Math.ceil(n * Math.min(TRAMOS, tramos) / TRAMOS);
function pintaCaminito(m, ahora, quietas) {   // quietas: las que ya están en el piso (van en la capa del suelo); si no, las que caen y el dibujo de por dónde va
  const cs = OBRA.camino(), hay = piedrasDe(cs.length, vivo().camino || 0), { c, P } = m;
  if (quietas) {
    cs.forEach(([u, v, piso], k) => { if (k < hay && !piso && !(cayendo && k >= cayendo.de && k < cayendo.a)) m.dMundo('laja', 'abc'[(u * 5 + v * 3) % 3], 0, u + .5, v + .5); });
    if (hay < cs.length && S.nivel) {   // por dónde va a ir: piedritas marcadas con tiza
      c.save(); c.setLineDash([4, 4]); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.85)'; c.fillStyle = 'rgba(255,246,220,.28)';
      cs.forEach(([u, v, piso], k) => { if (k < hay || piso) return; const [x, y] = P(u + .5, v + .5); c.beginPath(); c.ellipse(x, y, 21, 10.5, 0, 0, 2 * Math.PI); c.fill(); c.stroke(); });
      c.restore();
    }
    return;
  }
  if (!cayendo) return;
  const DUR = 300, PASO = 170; let sigue = false;
  for (let k = cayendo.de; k < cayendo.a; k++) {
    const [u, v, piso] = cs[k] || []; if (u == null || piso) continue;
    const x = (ahora - cayendo.t0 - (k - cayendo.de) * PASO) / DUR; if (x < 0) { sigue = true; continue; }
    if (x < 1.5) sigue = true;
    const h = x < 1 ? 2.1 * (1 - x * x) : .12 * Math.sin(Math.min(1, (x - 1) * 2) * Math.PI);
    if (x >= 1 && !cayendo.oidas.has(k)) { cayendo.oidas.add(k); SON.piedra(); const [a, b] = OBRA.aPantalla(u + .5, v + .5, 0), r = $('cafe').getBoundingClientRect(); chispasP(r.left + a * ESC, r.top + b * ESC, 5, 'miga', '', 30); }
    c.save(); c.globalAlpha *= Math.min(1, x * 3 + .2); m.dMundo('laja', 'abc'[(u * 5 + v * 3) % 3], 0, u + .5, v + .5, Math.max(0, h)); c.restore();
  }
  if (!sigue) { cayendo = null; OBRA.pedir(); }
}
function ponerPiedras(rect) {
  const V = vivo(), cs = OBRA.camino(), de = piedrasDe(cs.length, V.camino || 0); if (caminitoHecho() || cayendo) return;
  let a = de; while (a === de && V.camino !== TRAMOS) { V.camino = (V.camino || 0) + 1; a = piedrasDe(cs.length, V.camino); }   // con un camino cortico, cada toque pone al menos una
  SON.toc(); if (!pocoMovimiento.matches) cayendo = { de, a, t0: Date.now(), oidas: new Set() };
  guardar(); OBRA.pedir();
  if (caminitoHecho()) setTimeout(() => { SON.nivel(); const [x, y] = centro(rect); chispasP(x, y, 9, 'brillo', '✨', 70); aviso('¡Quedó el caminito!<br>Ya pueden llegar hasta tu puerta'); paseo.length = 0; proximoPaseo = Date.now() + 900; estrena = true; }, 500 + (a - de) * 170);
}
// ---------- La gente que pasa ----------
// Cada quien en paseo: { id, tipo, ruta: [[u, v]…], largo, t0 (0 = espera su dibujo), para: dónde se detiene a saludar, dice }
const ACERA = 24.85, ENFRENTE = 29.4, paseo = []; let proximoPaseo = 0, estrena = false;
const idPaseo = id => id === 'jugadora' ? 'majo' : id;
function nuevoPaseo(ocupados, ahora) {
  const cs = OBRA.camino(), quienes = ELENCO.map(idPaseo).filter(id => !ocupados.has(id) && !paseo.some(p => p.id === id) && DIBUJOS[hojaPaso(id)] !== undefined); if (!quienes.length) return;
  const llega = caminitoHecho() && cs.length, r = Math.random(), id = quienes[azar(0, quienes.length - 1)], lado = Math.random() < .5 ? 1 : -1, pu = cs.length ? cs[0][0] + .5 : 12.5;
  const tipo = estrena && llega ? 'entra' : r < .6 ? 'pasa' : 'saluda';   // v3.92: los que entran y salen de verdad son los clientes (js/pasos.js)
  estrena = false;
  const dentro = cs.map(([u, v]) => [u + .5, v + .5]), lejos = [pu - lado * AFUERA.gente.lejos, ACERA], otro = [pu + lado * AFUERA.gente.lejos, ACERA];
  let ruta = tipo === 'entra' ? [lejos, [pu, ACERA], ...dentro] : [lejos, otro];
  if (tipo === 'pasa' && Math.random() < .5) ruta = ruta.map(([u]) => [u, ENFRENTE]);
  if (tipo === 'entra') { const p = OBRA.puerta(); if (p) ruta.push(p); }
  paseo.push({ id, tipo, ruta, largo: largoDe(ruta), t0: 0, para: tipo === 'saluda' ? AFUERA.gente.lejos - 1.2 : -1, dice: tipo === 'saluda' ? AFUERA.gente.saludos[azar(0, AFUERA.gente.saludos.length - 1)].replace('{majo}', nombreH('majo')) : '' });
}

// Las visitas cortas usan la misma acera y los mismos personajes que el paseo normal.
let otraVisitaCalle = 0, ultimoPlan = '';
function paseoEspecial(m, ocupados, ahora) {
  if (estrena || m.construye || VISITA || S.tuto >= 0 || ahora < otraVisitaCalle ||
      paseo.some(p => p.plan) || climaDe(ahora, m.hora).llueve > .1) return false;
  const libre = id => !ocupados.has(id) && !andando.has(id) && !paseo.some(p => p.id === id) &&
    pasajeroBahia?.id !== id && !S.pedidos.some(p => p && CLIENTES[p.q]?.id === id);
  const h = horaYa, acto = h && !h.solo && h.id;
  const invitados = (acto === 'coco' ? ['mary'] :
    acto === 'guitarra' ? ['mayer'] : []).filter(libre);
  const aves = libre('cano') && (!invitados.length || ultimoPlan === acto);
  if (!aves && !invitados.length) return false;
  const plan = aves ? 'palomas' : acto, id = aves ? 'cano' : invitados[azar(0, invitados.length - 1)];
  const u = aves ? (OBRA.puerta()?.[0] ?? 12) - 2 : h.u + h.lado[0] + ACERA - h.v - h.lado[1] - 1.82;
  const d = AFUERA.gente.lejos, ruta = [[u-d, ACERA], [u+d, ACERA]];
  paseo.push({ id, plan, tipo: 'saluda', anfitrion: aves ? null : h.quien, ruta, largo: 2*d, para: d, t0: 0,
    dice: aves ? '' : plan === 'coco' ? '¡Qué rico!' : '¡Bravo!' });
  otraVisitaCalle = ahora + 32000; ultimoPlan = plan;
  return true;
}
// La hoja del personaje ya lleva las manos, la mirada y lo que sostiene.
function escenaAcera(m, p, ahora) {
  const { c, P } = m, { u, v, desde } = p.x, ms = ahora - desde;
  const mov = p.plan === 'coco' ? 'recibe' : p.plan === 'guitarra' ? 'palmas' : 'grano';
  const fase = (ms % 1650) / 1650;
  const f = mov === 'palmas' ? Math.abs(Math.sin(ms / 166)) :
    mov === 'recibe' ? Math.min(1, (ms - 1200) / 920, (4600 - ms) / 840) : Math.sin(fase * Math.PI) ** 2;
  const im = m.foto(COSTUMBRES3D.mesa.f), [x,y] = P(u,v);
  if (mov === 'recibe' && ms < 1200) {
    if (!p.ofrecido) { ofertaCoco = { inicio: ahora, desde: cuadroCoco(ahora) }; p.ofrecido = true; }
    const h = horaYa, [a,b] = P(h.u + h.lado[0], h.v + h.lado[1]);
    dePie3D(m, p.id, u, v, { hacia: 1, gesto: 'habla', desde });
    const t = Math.max(0,(ms - 450) / 750);
    if (im && t > 0) objetoBahia(c, im, 'coco', a+(x+10-a)*t, b+(y-b)*t-33-13*Math.sin(t*Math.PI), 30);
    return true;
  }
  if (!pinta3D(m, p.id, 'costumbre', mov, f * .999, u, v, { espejo: true })) return false;
  if (mov !== 'grano' || !im) return true;
  c.save(); c.translate(x, y); c.globalAlpha *= Math.min(1,ms/520,(4600-ms)/550);
  for (let i=0; i<7; i++) {
    const t = Math.min(1,Math.max(0,(fase-.24-i*.031)*3));
    if (t > 0) objetoBahia(c, im, 'miga', 15+t*(4+i*2), -34+t*(37+i%3*2)-8*Math.sin(t*Math.PI), 6);
  }
  for (let i=0; i<2; i++) {
    c.save(); c.translate(16+i*17, 9-i*7);
    c.beginPath(); c.ellipse(0,0,7,2,0,0,Math.PI*2); c.fillStyle='#29224040'; c.fill();
    if (!i) c.scale(-1,1);
    objetoBahia(c, im, 'paloma', 0,-5,30, Math.max(0, Math.sin(ms/192+i*3)));
    c.restore();
  }
  c.restore();
  return true;
}
const PARADA = 2600;
function dondeVa(p, ahora) {   // { u, v, du, dv, s (metros andados), quieta, al }
  const V = AFUERA.gente.paso; let s = (ahora - p.t0) / 1000 * V, quieta = false;
  if (p.para >= 0 && s > p.para) { const x = (s - p.para) / V * 1000; const parada = p.plan ? 4600 : PARADA; if (x < parada) { s = p.para; quieta = ahora - x; } else s -= parada / 1000 * V; }
  if (s >= p.largo) return null;
  const x = enRuta(p.ruta, s); return x && { ...x, s, quieta: !!quieta, gesto: p.plan ? 'habla' : 'saluda', hacia: p.plan ? 1 : 0, desde: quieta, al: Math.min(1, s / .5, (p.largo - s) / .5) };
}
// Una persona de una hoja de dibujos: hoja (id), su cuadro [x, y, ancho, alto] en px, alto (m de mundo que mide el cuadro en px del mundo) y dónde tiene los pies (0 a 1)
function pintaGente(m, hoja, [sx, sy, sw, sh], u, v, alto, pies, espejo, salto = 0) {
  const im = m.foto(hoja); if (!im) return;
  const { c, P } = m, [x, y] = P(u, v), w = alto * sw / sh;
  c.beginPath(); c.ellipse(x, y, w * .27 * (1 - salto * .02), w * .1, 0, 0, 2 * Math.PI); c.fillStyle = 'rgba(40,40,20,.2)'; c.fill();
  c.save(); c.translate(x, y - salto); if (espejo) c.scale(-1, 1); c.drawImage(im, sx, sy, sw, sh, -w / 2, -alto * pies, w, alto); c.restore();
}
// Alguien de su hoja de caminar: para dónde va (du, dv) dice si se le ve la espalda y si va en espejo; s (metros andados), qué pierna va adelante
function dibujaPaso(m, id, x, s, alto, brinco) {
  const atras = x.dv < -.01 || (Math.abs(x.dv) <= .01 && x.du < 0), espejo = Math.abs(x.du) > Math.abs(x.dv), cuadro = x.quieta ? 1 : Math.floor(s / AFUERA.gente.zancada) % 4;
  if (en3D(id)) {
    const pintado = x.quieta ? dePie3D(m, id, x.u, x.v, x) : camina3D(m, id, x.u, x.v, s, atras, espejo);
    if (pintado) paraguasBahia(m, id, x, s);
    return pintado;
  }   // v3.98: en 3D (js/gente3d.js)
  pintaGente(m, 'camina_' + id, [cuadro * 192, atras && !x.quieta ? 256 : 0, 192, 256], x.u, x.v, alto, .95, espejo && !(x.quieta && atras), brinco);
}
const ALTO_PASO = 76;   // px del mundo que mide el cuadro entero (los ojos, a la altura de todos)
function gentePasando(m, ahora, esta, ag, lista) {
  if (m.quieto || $('carga') || !ag) { if (!ag) paseo.length = 0; return; }
  const ocupados = new Set([...esta.ids, idPaseo(encargado()), quienHora()]);
  if (!proximoPaseo) proximoPaseo = ahora + 1500;
  if (ahora > proximoPaseo && paseo.length < AFUERA.gente.max) {
    if (!paseoEspecial(m, ocupados, ahora)) nuevoPaseo(ocupados, ahora);
    const [a, b] = AFUERA.gente.cada; proximoPaseo = ahora + (a + Math.random() * (b - a)) * 1000; }
  for (let i = paseo.length - 1; i >= 0; i--) {
    const p = paseo[i];
    if (p.plan && (ocupados.has(p.id) || andando.has(p.id))) { paseo.splice(i, 1); continue; }
    if (p.anfitrion && (horaYa?.id !== p.plan || horaYa.solo || esta.ids.has(p.anfitrion))) {
      p.plan = p.anfitrion = null; p.dice = '';
    }
    if (p.plan && !p.t0) m.foto(COSTUMBRES3D[p.id].f);
    if (!p.t0) { if (m.foto(hojaPaso(p.id))) p.t0 = ahora; else continue; }
    const x = p.x = dondeVa(p, ahora); if (!x) { paseo.splice(i, 1); continue; }
    const alto = ALTO_PASO, brinco = x.quieta ? Math.abs(Math.sin((ahora - p.t0) / 190)) * 2.2 : 0;
    const [px, py] = m.P(x.u, x.v);
    lista.push({ k: x.u + x.v + .01, o: 2, mundo: 1, f: () => { m.c.save(); m.c.globalAlpha *= ag * x.al;
      const actua = p.plan && x.quieta && (!p.anfitrion || horaYa?.id === p.plan && !horaYa.solo);
      if (!actua || !escenaAcera(m, p, ahora)) dibujaPaso(m, p.id, x, x.s, alto, brinco);
      m.c.restore(); },
      g: { tipo: 'vivo', ref: 'paso:' + p.id, pol: [[px - 15, py - alto], [px + 15, py - alto], [px + 15, py + 4], [px - 15, py + 4]] } });
  }
}
// ---------- Cada hora, algo distinto ----------
// AFUERA.horas: coco frío en la mañana, un castillo de arena en la tarde (solo, sin nadie) y guitarra en la noche. Va en un pedazo de grama libre cerca de la puerta (OBRA.sitioLibre())
const GUITARRA_ODILIO = 'hora_odilio_8aaad8';   // Odilio-guitarra.blend · 80 cuadros, 10 por fila, 20 por segundo
const COCO_HERIBERTO = 'hora_heriberto_coco';   // Blender, 80 cuadros de 230 × 340 a 16 por segundo
let ofertaCoco = null;
function cuadroCoco(ahora) {
  if (!ofertaCoco) return Math.floor(ahora * .016) % 80;
  // Desde la postura visible, acerca el coco y asiente antes de retomar la vuelta.
  const { inicio, desde } = ofertaCoco, t = (ahora - inicio) / 850;
  if (t < 1) return Math.round(desde + (41 - desde) * t * t * (3 - 2 * t));
  return (41 + Math.floor((ahora - inicio - 850) * .016)) % 80;
}
let horaYa = null, hechoHora = 0, diceHora = ''; const DICE_H = 2400;   // lo que dura el globito, en ms
const quienHora = () => horaYa ? idPaseo(horaYa.quien || '') : '';
function loDeLaHora(m, ahora, esta, ag, lista) {
  const h = m.hora, x = AFUERA.horas.find(q => h >= q.de && h < q.a), sitio = x && !$('carga') && S.nivel >= AFUERA.desde && OBRA.sitioLibre();
  if (horaYa && x && horaYa.id !== x.id) hechoHora = 0;
  // Si esa persona está adentro (esperando un pedido o atendiendo), el puesto se queda solo: nadie está en dos sitios
  horaYa = sitio ? { ...x, u: sitio[0], v: sitio[1], solo: !x.quien || encargado() === x.quien || esta.ids.has(x.quien) } : null; if (!horaYa || !ag) return;
  const { u, v, id } = horaYa, pinta = f => () => { m.c.save(); m.c.globalAlpha *= ag; f(); m.c.restore(); }, t = m.quieto ? 0 : ahora / 1000;
  const im = (q => [[q[0] - 34, q[1] - 70], [q[0] + 34, q[1] - 70], [q[0] + 34, q[1] + 18], [q[0] - 34, q[1] + 18]])(m.P(u, v));
  const g = { tipo: 'vivo', ref: 'hora', pol: im };
  // Si toca, la hoja incluye los dos bancos, el farol y la guitarra en sus manos. La guitarra apoyada solo sale si el puesto está libre o falta la hoja.
  const hoja = id === 'guitarra' && !horaYa.solo && m.foto(GUITARRA_ODILIO);
  if (!hoja) lista.push({ k: u + v, o: 1, mundo: 1, f: pinta(() => m.dMundo('hora', id, 0, u, v)), g });
  if (horaYa.solo) return;
  const [du, dv] = horaYa.lado, pu = u + du, pv = v + dv;
  if (id === 'guitarra') {
    if (!hoja) return;
    const [x0, y0] = m.P(pu, pv), n = m.quieto ? 0 : Math.floor(ahora / 50) % 80;
    lista.push({ k: u + v, o: 1, mundo: 1, g, f: pinta(() => {
      // El pie del banco de Odilio está en (81, 238) del cuadro, a 4 px por px del mundo.
      m.c.drawImage(hoja, n % 10 * 264, Math.floor(n / 10) * 328, 264, 328, x0 - 81 / 4, y0 - 238 / 4, 66, 82);
    }) });
    lista.push({ k: 90, o: 3, mundo: 1, f: pinta(() => {   // las notas suben a un lado de la cara
      const { c } = m, alfa = c.globalAlpha; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let j = 0; j < 3; j++) {
        const z = (t * .42 + j / 3) % 1;
        c.globalAlpha = alfa * Math.sin(z * Math.PI); c.font = `700 ${9 + j}px sans-serif`;
        c.fillStyle = ['#ffe08a', '#ffffff', '#ffc2d4'][j]; c.fillText(j % 2 ? '♫' : '♪', x0 + 14 + Math.sin(z * 6 + j) * 3 + j * 4, y0 - 39 - z * 29);
      }
    }) });
    return;
  }
  const coco = id === 'coco' && m.foto(COCO_HERIBERTO);
  if (coco) {
    const [x, y] = m.P(pu, pv), n = m.quieto ? 0 : cuadroCoco(ahora);
    const pol = [[x-22,y-51],[x-10,y-69],[x+9,y-69],[x+14,y-51],[x+12,y+3],[x-12,y+3],[x-13,y-32],[x-22,y-32]];
    lista.push({ k: pu + pv + .01, o: 2, mundo: 1, g: { tipo: 'vivo', ref: 'hora', pol }, f: pinta(() => {
      sombra3D(m, pu, pv, 1);
      // El mismo tamaño y punto de apoyo que Heriberto al caminar.
      m.c.drawImage(coco, n % 10 * 230, Math.floor(n / 10) * 340, 230, 340, x - 126 * .2487, y - 305 * .2487, 230 * .2487, 340 * .2487);
    }) });
    return;
  }
  // Mientras llega la animación se conserva el saludo de pie.
  const toco = hechoHora - DICE_H, turno = ahora - ahora % 11e3, gesto = turno > toco + 2600 ? { gesto: 'habla', desde: turno } : { gesto: 'saluda', desde: toco };
  lista.push({ k: pu + pv + .01, o: 2, mundo: 1, f: pinta(() => dePie3D(m, horaYa.quien, pu, pv, gesto)) });
}
// ---------- El clima ----------
// Cada AFUERA.clima.cada horas puede caer una llovizna: después quedan charcos que se van secando y, de día, un arcoíris. Igual para todos (sale de la hora)
let climaFijo = null;   // para las pruebas y ?clima=
function climaDe(ahora, hora) {   // { llueve, charcos, arco }, de 0 a 1
  if (climaFijo) return climaFijo;
  const A = AFUERA.clima, M = 60e3, tramo = A.cada * 60 * M, n = Math.floor(ahora / tramo), r = azarFijo(n * 3 + 11); if (r > A.suerte || S.nivel < AFUERA.desde) return { llueve: 0, charcos: 0, arco: 0 };
  const t = (ahora - n * tramo) / M - azarFijo(n * 3 + 12) * (A.cada * 60 - A.llueve - A.seca), rampa = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), L = A.llueve;
  const de = hora > 6.3 && hora < 17.5;
  return { llueve: rampa(0, .8) * (1 - rampa(L - 1, L)), charcos: rampa(.6, 3) * (1 - rampa(L + 4, L + A.seca)), arco: de ? rampa(L - 1.5, L) * (1 - rampa(L + A.arco - 1.5, L + A.arco)) : 0 };
}
const CHARCOS = [[8.6, 26.1, 1.2], [15.9, 27.9, 1.5], [21.6, 26, .95], [4.2, 28.1, 1.3], [10.9, 24.55, .5], [18.6, 24.6, .6], [26.5, 27.6, 1.4], [13.2, 30.9, .9]];
function pintaMojado(m, ahora, k) {   // en el suelo, debajo de todo lo que tiene alto: los charcos y el arcoíris al fondo
  const { c, P } = m, t = ahora / 1000;
  if (k.charcos > .01) CHARCOS.forEach(([u, v, r], i) => {
    const [x, y] = P(u, v), R = r * 30 * (.55 + .45 * k.charcos); c.save(); c.translate(x, y); c.scale(1, .42); c.globalAlpha *= Math.min(1, k.charcos * 1.4);
    const g = c.createRadialGradient(-R * .25, -R * .35, R * .1, 0, 0, R); g.addColorStop(0, 'rgba(226,246,255,.8)'); g.addColorStop(.55, 'rgba(134,190,220,.62)'); g.addColorStop(1, 'rgba(70,110,140,.5)');
    c.fillStyle = g; c.beginPath(); for (let a = 0; a <= 12; a++) { const q = a / 12 * 2 * Math.PI, rr = R * (1 + .13 * Math.sin(q * 3 + i * 2)); a ? c.lineTo(Math.cos(q) * rr, Math.sin(q) * rr) : c.moveTo(Math.cos(q) * rr, Math.sin(q) * rr); } c.closePath(); c.fill();
    if (k.llueve > .05 && !m.quieto) for (let j = 0; j < 2; j++) { const z = (t * 1.3 + i * .37 + j * .5) % 1; c.strokeStyle = `rgba(255,255,255,${.7 * (1 - z) * k.llueve})`; c.lineWidth = 1.6; c.beginPath(); c.arc(Math.sin(i * 5 + j * 3) * R * .4, Math.cos(i * 3 + j) * R * .3, 2 + z * R * .4, 0, 2 * Math.PI); c.stroke(); }
    c.restore();
  });
  if (k.arco > .01) {
    const [x, y] = P(12.5, 19), R = 262;   // nace y muere en la grama, por detrás de la cafetería
    c.save(); c.globalAlpha *= .42 * k.arco; c.lineWidth = 7.5;
    ['#f2635f', '#f89b4b', '#fbdb5c', '#6fca78', '#55b4e8', '#8c7be0'].forEach((col, i) => {
      const r = R - i * 7, g = c.createLinearGradient(x - r, 0, x + r, 0); g.addColorStop(0, col + '00'); g.addColorStop(.2, col); g.addColorStop(.8, col); g.addColorStop(1, col + '00');
      c.strokeStyle = g; c.beginPath(); c.ellipse(x, y, r, r * .82, 0, Math.PI * 1.02, Math.PI * 1.98); c.stroke();
    });
    c.restore();
  }
}
function pintaLluvia(m, ahora, k) {   // encima de todo, del tamaño de la pantalla (m.ancho × m.alto); adentro de los cuartos no llueve (lo recorta js/cafeteria.js)
  if (k.llueve < .02) return;
  const { c, ancho, alto } = m, t = m.quieto ? 3 : ahora / 1000; c.fillStyle = `rgba(70,95,125,${.13 * k.llueve})`; c.fillRect(0, 0, ancho, alto);
  c.strokeStyle = `rgba(232,244,255,${.62 * k.llueve})`; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath();
  for (let i = 0, n = Math.round(ancho * alto / 2700); i < n; i++) {
    const a = azarFijo(i + 1), b = azarFijo(i + 501), vel = 430 + a * 260, y = (b * alto + t * vel) % (alto + 40) - 20, x = ((a * 7919 + b * 331) % 1 * (ancho + 80) + azarFijo(i + Math.floor((b * alto + t * vel) / (alto + 40)) * 97) * ancho) % (ancho + 40) - y * .12, l = 9 + a * 7;
    c.moveTo(x, y); c.lineTo(x - l * .16, y + l);
  }
  c.stroke();
}
// ---------- Los lugares de la historia ----------
// El muelle, el barquito y el faro viejo de Elías, que se enciende cuando la historia llega a «Hoy sí»
const FARO = [-5.5, -11, 6.65], MUELLE = [1, -8.6], BARQUITO = [4.4, -11.2];
const faroEncendido = () => !!S.historia && S.historia.m >= MISIONES.length;
function lugares(m, ahora, lista) {
  const t = m.quieto ? 0 : ahora / 1000, pon = (color, u, v, f) => lista.push({ k: u + v, o: 1, mundo: 1, f: f || (() => m.dMundo('lugar', color, 0, u, v)) });
  pon('faro', FARO[0], FARO[1]); pon('muelle', MUELLE[0], MUELLE[1]);
  pon('barquito', BARQUITO[0], BARQUITO[1], () => {   // se mece: sube, baja y se ladea
    const { c, P } = m, [x, y] = P(...BARQUITO); c.save(); c.globalAlpha *= .5; c.strokeStyle = '#fff'; c.lineWidth = 1.2; for (let j = 0; j < 2; j++) { const z = (t * .28 + j / 2) % 1; c.globalAlpha = .45 * (1 - z); c.beginPath(); c.ellipse(x, y + 4, 40 + z * 22, 17 + z * 9, 0, 0, 2 * Math.PI); c.stroke(); } c.restore();
    c.save(); c.translate(x, y); c.rotate(Math.sin(t * .9) * .035); c.translate(-x, -y + Math.sin(t * 1.25) * 2.2); m.dMundo('lugar', 'barquito', 0, ...BARQUITO); c.restore();
  });
}
function lucesAfuera() {   // de noche (js/cafeteria.js, fuentesDeLuz)
  const r = [{ u: MUELLE[0] - .62, v: MUELLE[1] - 3.62, h: 1.62, R: 2.4, s: .85, col: '255,214,150' }];
  if (faroEncendido()) r.push({ u: FARO[0] - 8.1, v: FARO[1] - 8.1, h: 0, R: 2.1, s: 1, col: '255,236,180' });   // corrido: así la luz cae arriba, en la lámpara
  if (horaYa && horaYa.id === 'guitarra') r.push({ u: horaYa.u + (horaYa.solo ? .2 : .44), v: horaYa.v + (horaYa.solo ? .5 : .03), h: .4, R: 3, s: .95, col: '255,205,130' });
  return r;
}
function pintaFaro(m, ahora, noche) {   // la lámpara prendida y, de noche, su luz que da la vuelta sobre el mar
  if (!faroEncendido()) return;
  const { c, P } = m, [x, y] = P(FARO[0], FARO[1], FARO[2]), a0 = m.quieto ? .6 : ahora / 1000 * .55; c.save(); c.globalCompositeOperation = 'lighter';
  if (noche > 0) for (const d of [0, Math.PI]) {
    const a = a0 + d, L = 26, p = (e, l) => P(FARO[0] + Math.cos(a + e) * l, FARO[1] + Math.sin(a + e) * l, FARO[2]), [fx, fy] = p(0, L), g = c.createLinearGradient(x, y, fx, fy);
    g.addColorStop(0, `rgba(255,240,180,${.75 * noche})`); g.addColorStop(.5, `rgba(255,240,180,${.28 * noche})`); g.addColorStop(1, 'rgba(255,240,180,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(...p(-.1, L)); c.lineTo(...p(.1, L)); c.closePath(); c.fill();
  }
  const g = c.createRadialGradient(x, y, 1, x, y, 26); g.addColorStop(0, 'rgba(255,244,190,.95)'); g.addColorStop(1, 'rgba(255,230,150,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 26, 0, 2 * Math.PI); c.fill(); c.restore();
}
// ---------- Burbujas y toques (js/vivo.js) ----------
function globosAfuera() {
  const r = [], cs = OBRA.camino();
  if (!caminitoHecho() && cs.length && !cayendo && S.tuto < 0 && (!S.consejos || S.tarea > 0)) { const [u, v] = cs[cs.length >> 1]; r.push({ k: 'camino', u: u + .5, v: v + .5, h: .35, cuello: -.2, html: `<span class="globo">${pic('icono_caminito', '🪨')}<i class="excl">!</i></span>`, cls: 'avisa camino' }); }
  for (const p of paseo) if (p.x && p.x.quieta && p.dice) r.push({ k: 'paso:' + p.id, u: p.x.u, v: p.x.v, h: 1.82, cuello: 1.2, html: `<span class="globo"><b>${sinHtml(p.dice)}</b></span>`, cls: 'diceA' });
  if (horaYa && !horaYa.solo && Date.now() < hechoHora) r.push({ k: 'hora', u: horaYa.u + horaYa.lado[0], v: horaYa.v + horaYa.lado[1], h: horaYa.id === 'coco' ? 1.82 : 1.45, cuello: 1, html: `<span class="globo"><b>${diceHora}</b></span>`, cls: 'diceA' });
  return r;
}
function tocaAfuera(que, rect) {   // true = era de aquí
  if (que === 'camino') { ponerPiedras(rect); return true; }
  if (que === 'hora') {
    if (!horaYa || horaYa.solo) { SON.toc(); return true; }
    if (invitaEnMapa(quienHora())) return true;
    const ahora = Date.now();
    if (horaYa.id === 'coco') ofertaCoco = { inicio: ahora, desde: cuadroCoco(ahora) };
    hechoHora = ahora + DICE_H; diceHora = horaYa.dice[azar(0, horaYa.dice.length - 1)];
    if (horaYa.id === 'guitarra') {
      const cancion = Math.random() < .5 ? [196,294,392,494,440,392,330,294] : [220,330,440,523,494,440,392,330];
      cancion.forEach((f,k) => nota(f,{ d: .55, tipo: 'triangle', vol: .055, ret: k*.19 + (k>3 ? .18 : 0) }));
    } else SON.brota(2);
    OBRA.pedir(); return true;
  }
  if (que.startsWith('paso:')) {
    const p = paseo.find(x => 'paso:' + x.id === que); if (!p || !p.x) return true;
    if (invitaEnMapa(p.id)) return true;
    SON.toc(); if (p.para < 0) { p.para = p.x.s; p.dice = AFUERA.gente.saludos[azar(0, AFUERA.gente.saludos.length - 1)].replace('{majo}', nombreH('majo')); }   // se detiene y saluda
    return true;
  }
  return false;
}

// El techo del local corta la lluvia. El mango queda al costado de la cara.
function paraguasBahia(m, id, x, s) {
  const intensidad = climaDe(Date.now(), m.hora).llueve;
  if (m.quieto || intensidad <= .2 || m.adentro(x.u, x.v)) return;
  const { c } = m, [a,b] = m.P(x.u,x.v), lado = x.du - x.dv < 0 ? -1 : 1;
  const par = [['#ff996a','#df354c'],['#79efe3','#058ba7'],['#ffe999','#f49d28'],['#efadff','#8b50ab']][(id.charCodeAt(0)+id.length)%4];
  c.save(); c.translate(a + 6*lado,b - 74 + 1.1*Math.sin(s*6)); c.scale(lado,1);
  c.rotate(-.09); c.lineWidth = 2; c.lineCap = 'round'; c.strokeStyle='#694d3c';
  c.beginPath(); c.moveTo(0,-16); c.lineTo(0,37); c.bezierCurveTo(0,44,7,44,7,37); c.stroke();
  c.lineWidth=.8; c.strokeStyle='#fff3ca'; c.stroke();
  for (let i=0;i<6;i++) {
    const u=i*10-30, v=u+10, y=8-u*u/140, z=8-v*v/140;
    c.beginPath(); c.moveTo(0,-16); c.quadraticCurveTo(u*.96,-14,u,y);
    c.quadraticCurveTo(u+5,(y+z)/2-5,v,z); c.quadraticCurveTo(v*.96,-14,0,-16);
    const g=c.createLinearGradient(0,-16,0,9);
    g.addColorStop(0,'#fffada');g.addColorStop(.39,i%2 ? par[0] : '#fffaee');g.addColorStop(1,i%2 ? par[1] : par[0]);
    c.fillStyle=g; c.fill(); c.strokeStyle='#fff1deaa'; c.stroke();
  }
  c.fillStyle=par[1]; c.beginPath(); c.arc(0,-16,2.3,0,Math.PI*2); c.fill(); c.restore();
}
