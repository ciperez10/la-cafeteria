// La Cafetería · el cuerpo de Nani (v3.82): une los dibujos animados del dueño (js/nani242.js, imagenes/nani/) con la perrita del juego (js/mascota.js).
// Aquí solo se ve y se mueve: lo que necesita, su ropa y si duerme viven en S.mascota, como siempre.
// Las hojas (imagenes/nani/png/<pose>/<capa>.webp) tienen 4 columnas de 242×384. Todas las capas llevan el mismo encuadre: por eso la ropa va
// pegada en cualquier movimiento. Los objetos sueltos van en la misma ruta del paquete (objN). Los dibujos nani_<pose> (un solo cuadro) son para lo quieto.
const NANI_RUTA = 'imagenes/nani/';
// Los dibujos de antes de la perrita: siguen en imagenes/, pero el juego ya no los usa ni los baja
const NANI_DE_ANTES = /^perro_(feliz|triste|sucia|boca|come|mimo|durmiendo|camina|come_anim|mimo_anim|ropa_\w+)$/;
const objN = (ruta, emo = '', cls = '') => `<span class="pic hasimg ${cls}"><span class="emo">${emo}</span><img src="${NANI_RUTA}${ruta}.webp" draggable="false" onerror="picFalla(this)"></span>`;
// Lo que eligió la jugadora (S.mascota.estilo): se guardan solo los nombres
const ESTILO_NANI = { alas: '', collar: '', tocado: '', cama: 'rosa', manta: '', comedero: 'rosa', bebedero: 'turquesa', bocado: '', juguete: '' };
const estiloNani = () => ({ ...ESTILO_NANI, ...(S.mascota && S.mascota.estilo) });
// Lo que lleva encima ahora, de atrás hacia adelante. La bandana y la placa van en el mismo sitio: con la bandana, la placa espera guardada.
// Bañándola va sin ropa; al terminar vuelve sola, porque lo elegido no se toca
function ropaNani() {
  const m = S.mascota; if (!m || m.banio != null) return [];
  const e = estiloNani(); return [e.alas, m.ropa, m.ropa === 'bandana' ? '' : e.collar, e.tocado].filter(x => NaniCuidados242.prendas.includes(x));
}
// El barro se empieza a notar por debajo de 90 de higiene y va a pasitos (no se repinta por cada décima)
const limpiaNani = () => { const h = S.mascota ? S.mascota.higiene : 100; return h >= 90 ? 100 : Math.round(h / .9 / 4) * 4; };
const camaNani = () => NANI_COSAS.camas[estiloNani().cama][1];
const enCamaN = pose => /cama$/.test(pose);

// ---------- Bajar sus dibujos ----------
const ropaSuya = r => !MASCOTA.tienda.ropa[r] || S.mascota.tiene.includes(r);   // lo que se vende, si ya lo compró; lo demás, siempre
const urlNani = ruta => NANI_RUTA + ruta + '.webp';
const hojasNani = (poses, capas) => [...new Set(poses.map(p => NANI_ATLAS.inversas[p] || p))].flatMap(p => capas.map(c => urlNani(`png/${p}/${c}`)));
// Para abrir el juego: solo lo que se ve en la cafetería. Lo demás llega después (bajarNani)
const hojasPrimero = () => !S.mascota ? [] : hojasNani(['sentada', 'caminar', poseNani()], ['base', ...(limpiaNani() < 100 ? ['barro'] : []), ...ropaNani()]);
// Todo, en orden de lo que más falta hace: su cuerpo con lo que lleva puesto, los objetos, los ojos y, con `todo`, el resto del vestidor
function hojasTodas(todo) {
  if (!S.mascota) return [];
  const P = Object.keys(NANI_ATLAS.poses), puesto = ropaNani();
  const cuarto = c => urlNani('cuartos/fondos/' + NANI_CUARTOS[c].fondo), C = Object.keys(NANI_CUARTOS), suyos = C.filter(tieneCuarto);
  return [cuarto(cuartoPuesto()), urlNani('cuartos/tienda/sombra'), ...hojasNani(P, ['base', 'barro', ...puesto]), ...NANI_ATLAS.sueltos.map(urlNani),
    ...Object.keys(NANI_ATLAS.ojos).flatMap(p => ['sin_ojos', ...OJOS_N].map(o => urlNani(`extra/ojos/${p}/${o}`))),
    ...['candado', 'equipado'].map(x => urlNani('cuartos/tienda/' + x)), ...C.map(c => urlNani('cuartos/miniaturas/' + NANI_CUARTOS[c].fondo)), ...suyos.map(cuarto),
    ...!todo ? [] : C.map(cuarto), ...!todo ? [] : hojasNani(P, NaniCuidados242.prendas.filter(r => r !== 'sin' && !puesto.includes(r) && ropaSuya(r)))];
}
let bajandoNani = null;
async function bajarNani(todo) {
  if (bajandoNani) { await bajandoNani; if (!todo) return; }
  // El vestidor entero (unos 20 MB) solo si en el aparato sobra sitio: que nunca empuje afuera lo demás del juego ni la partida
  if (todo) try { const e = await navigator.storage.estimate(); if (e.quota - e.usage < 120e6) todo = false; } catch (e) { /* no lo dice: se baja */ }
  return bajandoNani = (async () => { for (const u of hojasTodas(todo)) if (!bajarNani.ya.has(u) && await llega(u)) bajarNani.ya.add(u); })().finally(() => { bajandoNani = null; });
}
bajarNani.ya = new Set();
// Dibujos para los lienzos: se piden la primera vez y mientras llegan devuelve null. Las hojas grandes se sueltan al cerrar su ventana
const IMG_N = new Map();
function imgNani(ruta) {
  let i = IMG_N.get(ruta); if (!i) { IMG_N.set(ruta, i = new Image()); i.onerror = () => insiste(i); i.src = urlNani(ruta); }
  return i.complete && i.naturalWidth ? i : null;
}

// Su retrato quieto (el Tamagotchi, el perchero, el vestidor y mientras llega su hoja): un cuadro de cada capa, una encima de otra
function retratoNani(ropa = ropaNani(), pose = !S.mascota ? 'sentada' : durmiendo() ? 'dormida' : humorPerro() === 'triste' ? 'triste' : 'sentada', limpia = limpiaNani(), cls = '') {
  const id = 'nani_' + pose, capa = (c, o) => pic(`${id}_${c}`, '').replace('class="', `${o ? `style="opacity:${o}" ` : ''}class="`);
  return `<span class="pic naniQ ${cls}">${pic(id, '🐶')}${limpia < 100 ? capa('barro', ((100 - limpia) / 100).toFixed(2)) : ''}${ropa.map(r => capa(r)).join('')}</span>`;
}

// ---------- Qué está haciendo ----------
// cuarto: en su ventana (se ve lo de un momento, posePerro, y duerme en su cama si la tiene)
const UNA_VEZ = new Set(['comer', 'beber', 'saltar', 'girar', 'rascarse', 'acostarse', 'acostarse_cama', 'levantarse', 'levantarse_cama']);   // se quedan en su último cuadro
const suCama = () => S.mascota.tiene.includes('camita');
function poseNani(cuarto) {
  const m = S.mascota; if (!m) return 'sentada';
  const t = Date.now();
  if (cuarto && posePerro && t < posePerro.hasta) return posePerro.id;
  if (durmiendo()) { const suena = cuarto && t % 16000 < 4000; return cuarto && suCama() ? suena ? 'sonar_cama' : 'cama' : suena ? 'sonar' : 'dormir'; }   // cada tanto sueña y mueve la colita
  if (cuarto && m.banio != null) return 'banar';
  if (humorPerro() === 'triste') return 'triste';
  if (!cuarto || miraN) return 'sentada';   // (si está mirando el dedo, no se distrae)
  const n = Math.floor(t / 6000) % 8;   // cada tanto cambia: contenta mueve la cola, se para un ratito o se rasca
  return n === 7 && t % 6000 < 2500 ? 'rascarse' : n === 4 ? 'de_pie' : humorPerro() === 'feliz' && n % 4 === 2 ? 'feliz' : 'sentada';
}

// ---------- La mirada y el parpadeo ----------
// Solo en las poses de NANI_ATLAS.ojos. Una hoja de ojos abierta ocupa 7 MB y hay 14 por pose: al llegar se recorta la zona de los ojos de cada una
// (la piel sin ojos con los ojos encima) y se guarda todo en un solo lienzo chiquito; las hojas se sueltan. Mientras no está, se ve la base completa
const OJOS_N = ['centro', 'n', 'ne', 'e', 'se', 's', 'so', 'o', 'no', 'parpado_25', 'parpado_55', 'parpado_80', 'parpado_100'];
const PARPADEO = [[25, 27], [55, 25], [80, 24], [100, 50], [80, 27], [55, 29], [25, 32]];   // [cuánto baja, ms]
const OJOS_LISTOS = {};
let miraN = '', parpN = 0;   // hacia dónde mira ('' = al frente) y cuándo empezó (o empieza) el próximo parpadeo
async function cargaOjos(pose) {
  if (OJOS_LISTOS[pose]) return; const o = OJOS_LISTOS[pose] = {}, [x, y, w, h] = NANI_ATLAS.ojos[pose];
  const trae = n => new Promise((si, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => si(i)); i.onerror = no; i.src = urlNani(`extra/ojos/${pose}/${n}`); });
  try {
    const c = document.createElement('canvas'); c.width = w * 4; c.height = h * 5 * OJOS_N.length; const g = c.getContext('2d'), piel = await trae('sin_ojos');
    for (let v = 0; v < OJOS_N.length; v++) {
      const im = await trae(OJOS_N[v]); if (OJOS_LISTOS[pose] !== o) return void (c.width = 0);   // se cerró su ventana
      for (let k = 0; k < 20; k++) for (const s of [piel, im]) g.drawImage(s, (k % 4) * 242 + x, (k >> 2) * 384 + y, w, h, (k % 4) * w, (v * 5 + (k >> 2)) * h, w, h);
    }
    o.c = c;
  } catch (e) { if (OJOS_LISTOS[pose] === o) setTimeout(() => { if (OJOS_LISTOS[pose] === o) delete OJOS_LISTOS[pose]; }, 4000); }   // sin internet: se vuelve a pedir
}
function ojoAhora(t) {
  if (!parpN) parpN = t + 1500;
  let d = t - parpN; if (d < 0 || quietaP.matches) return miraN || 'centro';
  for (const [n, ms] of PARPADEO) if ((d -= ms) < 0) return 'parpado_' + n;
  parpN = t + 2600 + Math.random() * 3600; return miraN || 'centro';
}
// Mira hacia (x, y) de la pantalla; sin nada, vuelve al frente
function miraNani(x, y) {
  const a = x == null || !naniV ? null : anclaN('cabeza'); if (!a) return miraN = '';
  const dx = x - a[0], dy = y - a[1]; if (Math.hypot(dx, dy) < 16 * a[2]) return miraN = 'centro';
  return miraN = ['e', 'se', 's', 'so', 'o', 'no', 'n', 'ne'][(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8];
}

// ---------- Lo que va con ella en el mismo cuadro: ojos, cuencos, espuma y manta ----------
let cuencoN = 'comida';   // de qué come: 'comida' = de su comedero; si no, el bocadito que le dieron (va en el piso y se va achicando)
const nivelCuenco = (pose, k) => pose === 'comer' ? (k < 4 ? 3 : k < 10 ? 2 : k < 16 ? 1 : 0) : k < 8 ? 3 : k < 12 ? 2 : k < 16 ? 1 : 0;   // baja al terminar cada bocado (3, 9 y 15) o cada lamida
const cuencoDe = (que, n) => `extra/comida/${que}_${estiloNani()[que === 'agua' ? 'bebedero' : 'comedero']}_${n}`;
const lavado = { jabon: [0, 0], agua: [0, 0] };   // el baño: cuánta espuma y cuánta agua lleva [el cuerpo, la cabeza], de 0 a 1 (js/mascota.js)
const espumaN = z => Math.max(0, lavado.jabon[z] - lavado.agua[z]);
let mantaT = 0;   // cuándo se acurrucó: la manta entra despacito
const mantaN = t => Math.min(1, Math.max(0, (t - mantaT - 250) / 600));
const GANCHOS_N = {
  trasBase(c, k, pose) {
    const o = OJOS_LISTOS[pose]; if (!o || !o.c) return;
    const [x, y, w, h] = NANI_ATLAS.ojos[pose], v = OJOS_N.indexOf(ojoAhora(performance.now()));
    c.clearRect(x, y, w, h); c.drawImage(o.c, (k % 4) * w, (v * 5 + (k >> 2)) * h, w, h, x, y, w, h);
  },
  encima(c, k, pose, real) {
    const hoja = (ruta, a = 1) => { const i = a > 0 && imgNani(ruta); if (i) { c.globalAlpha = a; c.drawImage(i, (k % 4) * 242, (k >> 2) * 384, 242, 384, 0, 0, 242, 384); c.globalAlpha = 1; } };
    const pon = (ruta, ...r) => { const i = imgNani(ruta); if (i) c.drawImage(i, ...r); };
    if (pose === 'comer') { const n = nivelCuenco(pose, real), t = [0, 30, 44, 58][n]; if (cuencoN === 'comida') pon(cuencoDe('comida', n), 137, 302, 94, 94); else if (n) pon('extra/comida/' + cuencoN, 184 - t / 2, 378 - t, t, t); }
    if (pose === 'beber') { pon(cuencoDe('agua', nivelCuenco(pose, real)), 108, 322, 74, 74); hoja('extra/comida/lengua'); }
    if (pose === 'banar') { hoja('extra/bano/espuma_cuerpo', espumaN(0)); hoja('extra/bano/espuma_cabeza', espumaN(1)); }
    const m = estiloNani().manta; if (m && (pose === 'cama' || pose === 'sonar_cama')) { c.globalAlpha = mantaN(performance.now()); pon(`extra/descanso/manta_${m}`, 0, 0, 242, 384); c.globalAlpha = 1; }
  },
  // Lo que, si cambia, obliga a pintar otra vez el mismo cuadro
  firma(pose, real) {
    const t = performance.now(), e = estiloNani(), esta = r => imgNani(r) ? 1 : 0;
    if (NANI_ATLAS.ojos[pose]) return OJOS_LISTOS[pose]?.c ? ojoAhora(t) : '';
    if (pose === 'comer' || pose === 'beber') { const n = nivelCuenco(pose, real), r = pose === 'comer' && cuencoN !== 'comida' ? 'extra/comida/' + cuencoN : cuencoDe(pose === 'beber' ? 'agua' : 'comida', n); return r + n + esta(r) + (pose === 'beber' ? esta('extra/comida/lengua') : ''); }
    if (pose === 'banar') return [espumaN(0), espumaN(1)].map(x => x.toFixed(2)) + (espumaN(0) + espumaN(1) > 0 ? esta('extra/bano/espuma_cuerpo') + esta('extra/bano/espuma_cabeza') : '');
    return e.manta && /cama$/.test(pose) ? e.manta + mantaN(t).toFixed(2) + esta(`extra/descanso/manta_${e.manta}`) : '';
  },
};

// ---------- Un cuerpo ----------
// Dos copias que se turnan. La que no se ve prepara lo siguiente y entra fundiéndose cuando ya está lista, así nunca parpadea ni se
// queda en blanco, y solo hay dos poses en la memoria. nodo: dónde va en la página (sin nodo se pinta con dibujar(), en la cafetería)
function cuerpoNani(nodo, recien) {   // recien = como llegó: sin ropa y limpia (js/llegada.js)
  const ropaC = () => recien ? 'sin' : ropaNani().join('+') || 'sin', limpiaC = () => recien ? 100 : limpiaNani();
  const lados = [null, null]; let act = -1, quiere = '', t0 = -1e9, vivo = true, error = 0, malaHasta = 0, vez = null;
  const alDia = l => {   // su ropa, su barro y su cama, sin cortar lo que está haciendo
    const r = ropaC(), h = limpiaC(), c = camaNani();
    if (l.r !== r) { l.r = r; l.n.vestir(r).catch(() => {}); }
    if (l.h !== h) { l.h = h; l.n.higiene(h).catch(() => {}); }
    if (l.c !== c) { l.c = c; l.n.acostar(c).catch(() => {}); }
  };
  function lado(k) {
    if (lados[k]) return lados[k];
    let caja = null;
    if (nodo) { caja = document.createElement('div'); caja.className = 'naniC'; caja.style.opacity = 0; nodo.appendChild(caja); }
    const r = ropaC(), h = limpiaC(), c = camaNani();
    return lados[k] = { caja, r, h, c, pose: '', listo: false, n: NaniCuidados242.crear({ nodo: caja, ruta: NANI_RUTA, extension: 'webp', animar: !quietaP.matches, umbralTriste: -1, alFin() {}, ...(nodo ? GANCHOS_N : {}),
      estado: { comida: 100, agua: 100, carino: 100, energia: 100, higiene: h, prenda: r, cama: c }, alError: () => {} }) };   // si una hoja no llega, carga() insiste
  }
  function carga(k, pose) {
    const l = lado(k); alDia(l);
    if (l.pose === pose && (l.listo || l.va)) return l.va || Promise.resolve(true);
    l.pose = pose; l.listo = false;
    // Si mientras llega le cambian la ropa, manda el último pedido (n.lista)
    const sigue = ok => !ok && vivo && l.pose === pose ? l.n.lista.then(sigue) : ok;
    const va = l.va = l.n.mostrar(pose, !!nodo && UNA_VEZ.has(pose)).then(sigue).then(ok => { if (l.va === va) l.va = null; if (ok && l.pose === pose) { l.listo = true; error = 0; } return ok && l.pose === pose; }, () => {
      if (l.va === va) l.va = null; if (!vivo || l.pose !== pose) return false;
      const ms = Math.min(4000, 400 * 2 ** error++); malaHasta = performance.now() + ms;
      l.pose = ''; setTimeout(() => { if (vivo && quiere === pose && !(act >= 0 && lados[act].pose === pose)) { quiere = ''; poner(pose, vez); } }, ms);
      return false;
    });
    return va;
  }
  function entra(k) {
    const de = act, antes = de >= 0 ? lados[de].pose : ''; act = k; t0 = performance.now();
    if (!nodo) return OBRA.pedir && OBRA.pedir();
    const pose = lados[k].pose, n = lados[k].caja, v = de >= 0 && de !== k ? lados[de].caja : null, cambia = antes && enCamaN(pose) !== enCamaN(antes);
    nodo.querySelectorAll(':scope>.naniQ').forEach(x => x.remove());
    n.dataset.pose = pose; n.classList.toggle('enCamaN', enCamaN(pose));
    if (/^(cama|sonar_cama)$/.test(pose) && !/^(cama|sonar_cama)$/.test(antes)) mantaT = antes ? t0 : t0 - 9e3;   // al abrir la ventana ya está tapadita
    if (NANI_ATLAS.ojos[pose]) cargaOjos(pose);
    empezoPose(pose);
    for (const x of [n, v]) if (x) x.getAnimations().forEach(a => a.cancel());
    n.style.cssText = 'z-index:2'; if (!v) return;
    v.style.cssText = 'z-index:1';
    const fuera = () => { if (act !== de) v.style.cssText = 'display:none'; }, ms = cambia ? 320 : 130;   // al entrar o salir de la cama se ve más chiquita: un fundido más largo
    if (quietaP.matches || !n.animate) return fuera();
    n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-out' });
    const a = v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms * .7, delay: ms * .55, easing: 'ease-in', fill: 'both' }); a.onfinish = () => { fuera(); a.cancel(); };
  }
  // cual: el gesto (posePerro) que la pide; si es otro con la misma pose (come dos veces seguidas), la empieza otra vez
  function poner(pose, cual = null) {
    if (!vivo) return;
    if (act >= 0) alDia(lados[act]);
    if (quiere === pose) {
      if (cual && cual !== vez && UNA_VEZ.has(pose) && act >= 0 && lados[act].pose === pose) { vez = cual; lados[act].n.mostrar(pose, true).then(ok => ok && empezoPose(pose), () => {}); }
      return;
    }
    quiere = pose; vez = cual;
    if (act >= 0 && lados[act].pose === pose) return;
    const k = act < 0 ? 0 : 1 - act;
    if (lados[k] && lados[k].pose === pose && lados[k].listo) lados[k].pose = '';   // ya la tenía: la empieza desde el principio
    if (nodo && lados[k]) lados[k].caja.style.cssText = 'opacity:0';
    carga(k, pose).then(ok => { if (ok && vivo && quiere === pose) entra(k); });
  }
  // En la página: un solo reloj pinta la que se ve (y la que se va, mientras se funde). Con el juego oculto el navegador lo detiene solo
  if (nodo) requestAnimationFrame(function reloj(t) {
    if (!vivo) return; requestAnimationFrame(reloj);
    if (act >= 0) lados[act].n.pintar(t);
    if (act >= 0 && lados[1 - act] && lados[1 - act].listo && t - t0 < 500) lados[1 - act].n.pintar(t);
  });
  return { poner,
    get pose() { return act < 0 ? '' : lados[act].pose; },
    get listo() { return act >= 0; },
    get capas() { return act < 0 ? [] : lados[act].n.capas; },
    get cuadro() { return act < 0 ? 0 : lados[act].n.fotograma(); },
    get lienzo() { return act < 0 || !nodo ? null : lados[act].caja.firstChild; },
    // Deja lista la próxima pose sin enseñarla: true cuando ya se puede usar. Si una hoja no llega (sin internet), espera antes de pedirla otra vez
    prepara(pose) { if (act < 0) return false; if (lados[act].pose === pose) return true; const k = 1 - act; if (quiere !== lados[act].pose || performance.now() < malaHasta) return false; carga(k, pose); return lados[k].listo; },
    // En un canvas: de pie en (x, y), con `alto` px de alto; mira: 1 a la derecha, -1 a la izquierda
    dibujar(ctx, x, y, alto, mira = 1) {
      if (act < 0) return false;
      const ahora = performance.now(), f = quietaP.matches ? 1 : Math.min(1, (ahora - t0) / 140), otro = lados[1 - act], e = alto / 384, g0 = ctx.globalAlpha;
      alDia(lados[act]);
      ctx.save(); ctx.translate(x, y); if (mira < 0) ctx.scale(-1, 1);
      if (f < 1 && otro && otro.listo && otro.pose !== lados[act].pose) otro.n.dibujar(ctx, 0, 0, e, ahora);
      ctx.globalAlpha = g0 * f; lados[act].n.dibujar(ctx, 0, 0, e, ahora);
      ctx.restore(); return true;
    },
    quitar() { vivo = false; lados.forEach(l => l && l.n.destruir()); } };
}
// La Nani viva de su ventana o de su cocina: una por elemento; la de antes se suelta al cambiar de ventana
let naniV = null;
function vivaNani(el) {
  if (!naniV || naniV.el !== el) { if (naniV) naniV.c.quitar(); el.innerHTML = retratoNani(); naniV = { el, c: cuerpoNani(el) }; bajarNani(); }
  const p = poseNani(true); naniV.c.poner(p, posePerro && posePerro.id === p ? posePerro : null);
}
// Cuánto dura un movimiento
const msNani = id => NANI_ATLAS.poses[NANI_ATLAS.inversas[id] || id][1];
// Al cerrar su ventana se suelta todo lo que ocupa: las dos poses, los ojos y las hojas sueltas
function soltarNani() {
  if (!naniV || naniV.el.isConnected && $('panel').classList.contains('ver')) return;
  naniV.c.quitar(); naniV = null; miraN = ''; IMG_N.clear();
  for (const p in OJOS_LISTOS) { if (OJOS_LISTOS[p].c) OJOS_LISTOS[p].c.width = 0; delete OJOS_LISTOS[p]; }
}

// ---------- Dónde está cada parte de ella (anclajes del atlas, del cuadro que se ve ahora) ----------
const ANCLA_N = { cabeza: 0, cuerpo: 2, boca: 4, pensamiento: 6 };
const cuadroAncla = () => { const p = naniV.c.pose, A = NANI_ATLAS.poses[NANI_ATLAS.inversas[p] || p]; return A[2][naniV.c.cuadro % A[0]]; };
// Al revés: si está volteada (paseando), su izquierda es la derecha
const volteada = f => { const t = getComputedStyle(f).transform; return t !== 'none' && new DOMMatrixReadOnly(t).a < 0; };
// [x, y, px de pantalla por px del dibujo] o null si todavía no se ve
function anclaN(que) {
  const l = naniV && naniV.c.lienzo; if (!l) return null;
  const r = l.getBoundingClientRect(), e = r.width / 242, a = cuadroAncla(), i = ANCLA_N[que], x = volteada(naniV.el) ? 242 - a[i] : a[i];
  return [r.left + x * e, r.top + a[i + 1] * e, e];
}
// ¿Qué le toca el dedo? 'cabeza', 'cuerpo' o '' (aire: px del dibujo de más que todavía cuentan)
function zonaNani(x, y, aire = 22) {
  const l = naniV && naniV.c.lienzo; if (!l) return '';
  const r = l.getBoundingClientRect(), e = r.width / 242, a = cuadroAncla(), y1 = (y - r.top) / e; let x1 = (x - r.left) / e; if (volteada(naniV.el)) x1 = 242 - x1;
  if (x1 < a[8] - aire || y1 < a[9] - aire || x1 > a[10] + aire || y1 > a[11] + aire) return '';
  return y1 < a[1] + (a[3] - a[1]) * .5 ? 'cabeza' : 'cuerpo';
}
