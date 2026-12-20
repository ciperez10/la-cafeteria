// La Cafetería · la brisa, la calle y el polvo de construir (v3.92): se mecen las matas, las palmas y el letrero, pasan sombras de nubes por la grama y, por la calle, la guagua, una bicicleta o la pasola con un pedido.
// js/cafeteria.js lo llama al pintar con «m», sus herramientas (igual que js/afuera.js). Nada de esto da premios ni se guarda. Números en AFUERA.calle (config.js).
// ---------- La brisa ----------
// Un solo viento para todo: entra por la izquierda, con una ráfaga de vez en cuando (de −1 a 1,6)
function vientoEn(t, u, v) {
  const r = Math.pow(Math.max(0, Math.sin(t * .23 - u * .045)), 5);
  return (.55 * Math.sin(t * 1.15 - u * .24 - v * .1) + .3 * Math.sin(t * 2.4 - u * .45 + v * .2)) * (.6 + .9 * r) + .75 * r;
}
// Se inclina desde donde está sembrada: abajo no se mueve nada. cuanto: cuánto se va de lado por cada px de alto
function mece(m, u, v, cuanto, pinta) {
  if (m.quieto || m.construye) return pinta();
  const y = m.P(u, v)[1], t = Date.now() / 1000, viento = vientoEn(t, u, v), { c } = m;
  // Las flores vibran más deprisa, la copa de las palmas cede con la ráfaga.
  const fino = cuanto > .08, pulso = Math.sin(t * (fino ? 5.4 : 2.2) + u * .7 - v * .3);
  const s = cuanto * (viento + (fino ? .34 : .13) * pulso), baja = Math.abs(s) * (fino ? .32 : .17);
  c.save(); c.transform(1, 0, -s, 1 - baja, s * y, baja * y); pinta(); c.restore();
}
// Sombras de nubes: un lienzo chiquito que se estira (son borrosas). formas: los cuartos, que tienen techo aunque no se vea
const NUBES = [[0, 3, 1], [41, 17, 1.25], [78, 9, .85], [103, 34, 1.1]], lienzoNubes = document.createElement('canvas'); let manchaNube = null;
function pintaNubes(m, ahora, fuerza, cam, formas) {
  if (fuerza < .03) return;
  if (!manchaNube) {
    manchaNube = document.createElement('canvas'); manchaNube.width = 256; manchaNube.height = 128; const x = manchaNube.getContext('2d');
    for (const [a, b, r, f] of [[128, 66, 60, .5], [78, 72, 42, .42], [178, 70, 46, .42], [108, 46, 36, .34], [158, 44, 32, .3], [42, 78, 26, .26], [218, 78, 26, .26]]) {
      const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(18,44,40,${f})`); g.addColorStop(.6, `rgba(18,44,40,${f * .55})`); g.addColorStop(1, 'rgba(18,44,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    }
  }
  const { c } = m, E4 = 5, w = Math.ceil(m.ancho / E4), h = Math.ceil(m.alto / E4); if (lienzoNubes.width !== w || lienzoNubes.height !== h) { lienzoNubes.width = w; lienzoNubes.height = h; }
  const x = lienzoNubes.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); x.setTransform(cam.z / E4, 0, 0, cam.z / E4, cam.x / E4, cam.y / E4);
  const t = m.quieto ? 20 : ahora / 1000; let hay = false;
  for (const [de, v, esc] of NUBES) {
    const u = -45 + (t * .62 + de) % 130, [px, py] = m.P(u, v), W = 620 * esc, H = 270 * esc, sx = px * cam.z + cam.x, sy = py * cam.z + cam.y;
    if (sx + W * cam.z / 2 < 0 || sx - W * cam.z / 2 > m.ancho || sy + H * cam.z / 2 < 0 || sy - H * cam.z / 2 > m.alto) continue;
    hay = true; x.drawImage(manchaNube, px - W / 2, py - H / 2, W, H);
  }
  if (!hay) return;
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (const f of formas) x.fill(f);
  c.save(); m.pantalla(); c.globalAlpha = fuerza; c.drawImage(lienzoNubes, 0, 0, w * E4, h * E4); c.restore();
}
// ---------- La calle ----------
// rodando: { tipo, dir (1 = baja hacia la derecha; −1 = sube hacia la izquierda), u, vel, s (metros), para (dónde se detiene; null = no), parado (desde cuándo), dura, hizo, t }
const CARRIL = { 1: 28.05, [-1]: 26 }, rodando = []; let proximaRueda = 0;
function ponerEnCalle(tipo, dir, ahora) {
  const A = AFUERA.calle, cs = OBRA.camino(), pu = cs.length ? cs[0][0] + .5 : 12.5, r = { tipo, dir, u: dir > 0 ? A.de : A.a, vel: A.tipos[tipo].vel, s: 0, para: null, parado: 0, dura: 0, hizo: false, t: ahora };
  if (tipo === 'carro') Object.assign(r, { dir: -1, u: A.a, para: pu + (pu < 25 ? 3.1 : -3.1), dura: 3600 });
  if (tipo === 'motor' && dir < 0 && OBRA.puerta() && cs.length) Object.assign(r, { para: pu + 1.6, dura: 4600, pedido: true });   // viene a buscar un pedido
  if (tipo === 'guagua' && dir < 0) Object.assign(r, { para: pu > 10 ? pu - 7 : pu + 9, dura: 3400 });   // deja a alguien
  rodando.push(r); return r;
}
function pasaCalle(m, ahora, ag, lista) {
  if (m.quieto || !ag || m.construye || $('carga') || camion || calleOcupada()) { rodando.length = 0; return false; }
  const A = AFUERA.calle; if (!proximaRueda || proximaRueda > ahora + 9e5) proximaRueda = ahora + 2500;
  if (ahora > proximaRueda) {
    const dir = Math.random() < .5 ? 1 : -1, tipos = Object.keys(A.tipos).filter(t => !rodando.some(r => r.tipo === t) && (t !== 'carro' || dir < 0 && OBRA.puerta() && !pasajeroBahia)); proximaRueda = ahora + (A.cada[0] + Math.random() * (A.cada[1] - A.cada[0])) * 1000;
    if (rodando.length < 2 && !rodando.some(r => r.dir === dir)) ponerEnCalle(tipos[azar(0, tipos.length - 1)], dir, ahora);
  }
  for (let i = rodando.length - 1; i >= 0; i--) {
    const r = rodando[i], x = A.tipos[r.tipo], dt = Math.min(.12, Math.max(0, (ahora - r.t) / 1000)); r.t = ahora;
    const falta = r.para == null ? 1e3 : (r.para - r.u) * r.dir;   // frena suave y arranca suave
    if (r.parado) { r.vel = 0; if (ahora - r.parado > r.dura) { r.parado = 0; r.para = null; } } else if (falta < .04) { r.parado = ahora; r.vel = 0; } else { const tope = Math.min(x.vel, Math.sqrt(2 * 3.2 * falta) + .12); r.vel += Math.max(-9 * dt, Math.min(2.6 * dt, tope - r.vel)); }
    const paso = Math.min(r.vel * dt, falta); r.u += r.dir * paso; r.s += paso;
    if ((r.dir > 0 && r.u > A.a) || (r.dir < 0 && r.u < A.de)) { rodando.splice(i, 1); continue; }
    if (r.tipo === 'carro') {
      m.foto('carro_bahia');
      if (r.parado && !r.hizo && ahora - r.parado > 750) { r.hizo = true; bajaDelCarro(r, ahora); }
      const arranque = r.para == null ? Math.max(0, 1 - r.vel / x.vel) : Math.max(0, 1 - falta / 5);
      const v = CARRIL[-1] - .2 * arranque;
      lista.push({ k: r.u + v, o: 1, mundo: 1, f: () => { m.c.save(); m.c.globalAlpha *= ag; pintaCarroBahia(m, r, v, ahora); m.c.restore(); } });
      continue;
    }
    if (r.parado && r.tipo === 'guagua' && !r.hizo && ahora - r.parado > 1200) { r.hizo = true; bajaDeGuagua(m, r); }
    const v = CARRIL[r.dir], atras = r.dir < 0, pieza = r.tipo === 'guagua' && !atras ? 'evento' : 'calle', color = r.tipo === 'guagua' ? (atras ? 'guagua_v' : 'guagua') : r.tipo === 'motor' ? (atras ? 'motor_v' : 'motor') : `bici${1 + Math.floor(r.s / .62) % 4}${atras ? '_v' : ''}`;
    const orilla = Math.min(1, Math.min(Math.abs(r.u - A.de), Math.abs(r.u - A.a)) / 2), tiembla = r.tipo === 'bici' ? 0 : (r.parado ? .006 : .012) * Math.sin(ahora / (r.parado ? 34 : 60));
    lista.push({ k: r.u + v, o: 1, mundo: 1, f: () => { const { c } = m; c.save(); c.globalAlpha *= ag * orilla; if (r.tipo !== 'bici') humo(m, r, v, ahora); m.dMundo(pieza, color, 0, r.u, v, Math.max(0, tiembla)); if (r.pedido) funda(m, r, v, ahora); c.restore(); },
      g: { tipo: 'vivo', ref: 'rueda:' + r.tipo, pol: m.polMundo(pieza, color, r.u, v) } });
  }
  return rodando.length > 0;
}
function humo(m, r, v, ahora) {   // tres bolitas que salen del escape y se pierden
  const { c } = m, g0 = c.globalAlpha, largo = r.tipo === 'guagua' ? 2.4 : .9; c.fillStyle = '#eef1f4';
  for (let k = 0; k < 3; k++) { const z = (ahora / 620 + k / 3) % 1, [x, y] = m.P(r.u - r.dir * (largo + z * .9), v + .25, .16 + z * .3); c.globalAlpha = g0 * .3 * (1 - z); c.beginPath(); c.arc(x, y, 2 + z * 6, 0, 2 * Math.PI); c.fill(); }
  c.globalAlpha = g0;
}
const FUNDA = { sale: 900, vuela: 1000 };
function funda(m, r, v, ahora) {   // el pedido sale volando de la puerta a la caja de la pasola
  const t = r.parado ? ahora - r.parado - FUNDA.sale : -1; if (t < 0 || t > FUNDA.vuela + 60) return;
  const p = OBRA.puerta(), im = m.foto('icono_entrega'); if (!p || !im) return;
  const z = Math.min(1, t / FUNDA.vuela), q = z * z * (3 - 2 * z), [a, b] = m.P(p[0], p[1], 1), [e, f] = m.P(r.u + .85, v, 1.25), x = a + (e - a) * q, y = b + (f - b) * q - Math.sin(Math.PI * q) * 46, n = 24 * (.7 + .5 * Math.sin(Math.PI * Math.min(1, z * 1.1)));
  m.c.drawImage(im, x - n / 2, y - n / 2, n, n);
  if (z >= 1 && !r.hizo) { r.hizo = true; SON.sale(); }
}
function bajaDeGuagua(m, r) {   // alguien se baja y sigue por la acera
  const libres = ELENCO.map(idPaseo).filter(id => id !== idPaseo(encargado()) && !andando.has(id) && quienHora() !== id && !paseo.some(p => p.id === id)); if (!libres.length) return;
  const id = libres[azar(0, libres.length - 1)], u = r.u - 1.5, ruta = [[u, 25.05], [u, ACERA], [u + (Math.random() < .5 ? -1 : 1) * AFUERA.gente.lejos, ACERA]]; paseo.push({ id, tipo: 'pasa', ruta, largo: largoDe(ruta), t0: 0, para: -1, dice: '' });
}
function globosCalle() {
  const r = rodando.find(x => x.pedido && x.parado); if (!r) return [];
  return [{ k: 'rueda:motor', u: r.u, v: CARRIL[-1], h: 1.95, cuello: .9, html: `<span class="globo"><b>${r.hizo ? AFUERA.calle.gracias : AFUERA.calle.busca}</b></span>`, cls: 'diceA' }];
}
function tocaCalle(que) {   // la bocina o el timbre; true = era de aquí
  if (!que.startsWith('rueda:')) return false;
  if (que.endsWith('bici')) [0, .16].forEach(r => campana(2093, r, .06)); else if (que.endsWith('motor')) [0, .15].forEach(r => nota(520, { d: .09, tipo: 'square', vol: .04, ret: r })); else [0, .22].forEach(r => { nota(311, { d: .17, tipo: 'sawtooth', vol: .05, ret: r }); nota(392, { d: .17, tipo: 'sawtooth', vol: .04, ret: r }); });
  return true;
}
// ---------- El polvo al construir ----------
const polvos = [];   // { u, v, r, t0 }
const olvidaCalle = () => { rodando.length = polvos.length = 0; };   // cambió de cafetería (js/visita.js)
const soltarPolvo = (u, v, r) => { if (!pocoMovimiento.matches) polvos.push({ u, v, r, t0: performance.now() }); };
function pintaPolvo(m) {   // true = todavía hay
  const { c } = m, t = performance.now();
  for (let i = polvos.length - 1; i >= 0; i--) {
    const p = polvos[i], z = (t - p.t0) / 620; if (z >= 1) { polvos.splice(i, 1); continue; }
    const q = 1 - Math.pow(1 - z, 3); c.save(); c.fillStyle = '#f3e3c6'; c.strokeStyle = '#d9bf95'; c.lineWidth = .8;
    for (let k = 0; k < 11; k++) { const a = k / 11 * 2 * Math.PI + i, d = p.r * (.55 + .75 * q) * (1 + .18 * Math.sin(k * 5)), [x, y] = m.P(p.u + Math.cos(a) * d, p.v + Math.sin(a) * d, .08 + .16 * q), n = (3.4 + 2.6 * Math.sin(k * 3 + 1)) * (.6 + q) * (1 - z * .55); c.globalAlpha = .85 * (1 - z) * (1 - z * .3); c.beginPath(); c.arc(x, y, Math.max(.4, n), 0, 2 * Math.PI); c.fill(); c.stroke(); }
    c.restore();
  }
  return polvos.length > 0;
}

// Un carro de la bahía se acerca a la acera para dejar a un visitante.
// Solo baja alguien del elenco que esté libre y tenga un camino hasta una silla.
let pasajeroBahia = null;
function bajaDelCarro(r, ahora) {
  const libres = ELENCO.map(idPaseo).filter(q => q !== idPaseo(encargado()) && q !== quienHora() &&
    !andando.has(q) && !paseo.some(p => p.id === q) && !S.pedidos.some(p => p && CLIENTES[p.q]?.id === q));
  const primo = libres.includes('erito') && Math.random() < (andando.has('christian') ? .84 : .52);
  const id = primo ? 'erito' : libres[Math.floor(Math.random() * libres.length)];
  if (!id || pasajeroBahia && pasajeroBahia.hasta > ahora) return;
  pasajeroBahia = { id, u: r.u + .3, hasta: ahora + 61000, obra: S.obra };
  r.pasajero = id;
}
function pintaCarroBahia(m, r, v, ahora) {
  const im = m.foto('carro_bahia'); if (!im) return;
  const { c } = m, [x, y] = m.P(r.u, v), w = 129, h = w * im.naturalHeight / im.naturalWidth;
  const frena = r.parado ? Math.min(1, (ahora - r.parado) / 230) : 0;
  c.save(); c.translate(x, y);
  c.save(); c.rotate(.46); c.scale(1, .42);
  const sombra = c.createRadialGradient(0,0,14,0,0,74);
  sombra.addColorStop(0,'#14213d94'); sombra.addColorStop(.76,'#14213d62'); sombra.addColorStop(1,'#14213d00');
  c.fillStyle = sombra; c.fillRect(-75,-75,150,150); c.restore();
  const bote = r.parado ? Math.sin(frena * Math.PI) : .5 * Math.sin(r.s * 5);
  c.drawImage(im,-w/2, -h + 39 + bote, w, h);
  c.restore();
}
