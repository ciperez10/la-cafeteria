// La Cafetería · el cuerpo de Nani (v3.79): une los dibujos animados del dueño (js/nani242.js, imagenes/nani/) con la perrita del juego (js/mascota.js).
// Aquí solo se ve y se mueve: lo que necesita, su ropa y si duerme viven en S.mascota, como siempre.
// Las hojas (imagenes/nani/png/<pose>/<capa>.webp) tienen 4 columnas de 242×384. Capas: base, barro y una por prenda, todas con el mismo encuadre:
// por eso la ropa va pegada en cualquier movimiento. Los dibujos nani_<pose> (un solo cuadro) son para lo quieto.
const NANI_RUTA = 'imagenes/nani/', NANI_PRENDAS = NaniCuidados242.prendas.filter(x => x !== 'sin');
// Los dibujos de antes de la perrita: siguen en imagenes/, pero el juego ya no los usa ni los baja
const NANI_DE_ANTES = /^perro_(feliz|triste|sucia|boca|come|mimo|durmiendo|camina|come_anim|mimo_anim|ropa_\w+)$/;
// Lo que lleva encima ahora. El barro se empieza a notar por debajo de 90 de higiene y va a pasitos (no se repinta por cada décima)
const prendaNani = () => { const r = S.mascota && S.mascota.ropa; return NANI_PRENDAS.includes(r) ? r : 'sin'; };
const limpiaNani = () => { const h = S.mascota ? S.mascota.higiene : 100; return h >= 90 ? 100 : Math.round(h / .9 / 4) * 4; };
const capasNani = () => ['base', ...(limpiaNani() < 100 ? ['barro'] : []), ...(prendaNani() === 'sin' ? [] : [prendaNani()])];
const hojasNani = (poses, capas) => poses.flatMap(p => capas.map(c => `${NANI_RUTA}png/${p}/${c}.webp`).concat(p === 'cama' ? NANI_RUTA + 'accesorios/cama.webp' : []));
// Para abrir el juego: solo lo que se ve en la cafetería. Lo demás llega después (bajarNani), y de ropa solo la que tiene
const hojasPrimero = () => !S.mascota ? [] : hojasNani([...new Set(['sentada', 'caminar', poseNani()])], capasNani());
const hojasTodas = () => !S.mascota ? [] : hojasNani(NaniCuidados242.poses, ['base', 'barro', ...S.mascota.tiene.filter(r => NANI_PRENDAS.includes(r))]);
let bajandoNani = null;
function bajarNani() {
  if (bajandoNani) return bajandoNani;
  return bajandoNani = (async () => { for (const u of hojasTodas()) if (!bajarNani.ya.has(u) && await llega(u)) bajarNani.ya.add(u); })().finally(() => { bajandoNani = null; });
}
bajarNani.ya = new Set();

// Su retrato quieto (el Tamagotchi, el perchero, la tienda y mientras llega su hoja): un cuadro de cada capa, una encima de otra
function retratoNani(prenda = prendaNani(), pose = !S.mascota ? 'sentada' : durmiendo() ? 'dormida' : humorPerro() === 'triste' ? 'triste' : 'sentada', limpia = limpiaNani(), cls = '') {
  const id = 'nani_' + pose, capa = (c, o) => pic(`${id}_${c}`, '').replace('class="', `${o ? `style="opacity:${o}" ` : ''}class="`);
  return `<span class="pic naniQ ${cls}">${pic(id, '🐶')}${limpia < 100 ? capa('barro', ((100 - limpia) / 100).toFixed(2)) : ''}${prenda === 'sin' ? '' : capa(prenda)}</span>`;
}

// Qué está haciendo. cuarto: en su ventana (se ve lo de un momento, posePerro, y duerme en su camita si la tiene)
function poseNani(cuarto) {
  const m = S.mascota; if (!m) return 'sentada';
  if (cuarto && posePerro && Date.now() < posePerro.hasta) return posePerro.id;
  if (durmiendo()) return cuarto && m.tiene.includes('camita') ? 'cama' : 'dormir';
  if (humorPerro() === 'triste') return 'triste';
  return cuarto && humorPerro() === 'feliz' && Math.floor(Date.now() / 6000) % 3 === 2 ? 'feliz' : 'sentada';   // contenta, cada tanto mueve la cola
}

// Un cuerpo: dos copias que se turnan. La que no se ve prepara lo siguiente y entra fundiéndose cuando ya está lista, así nunca parpadea ni se
// queda en blanco, y solo hay dos poses en la memoria. nodo: dónde va en la página (sin nodo se pinta con dibujar(), en la cafetería)
function cuerpoNani(nodo) {
  const lados = [null, null]; let act = -1, quiere = '', t0 = -1e9, vivo = true, error = 0;
  const alDia = l => {   // su ropa y su barro, sin cortar lo que está haciendo
    const r = prendaNani(), h = limpiaNani();
    if (l.r !== r) { l.r = r; l.n.vestir(r).catch(() => {}); }
    if (l.h !== h) { l.h = h; l.n.higiene(h).catch(() => {}); }
  };
  function lado(k) {
    if (lados[k]) return lados[k];
    let caja = null;
    if (nodo) { caja = document.createElement('div'); caja.className = 'naniC'; caja.style.opacity = 0; nodo.appendChild(caja); }
    const r = prendaNani(), h = limpiaNani();
    return lados[k] = { caja, r, h, pose: '', listo: false, n: NaniCuidados242.crear({ nodo: caja, ruta: NANI_RUTA, extension: 'webp', animar: !quietaP.matches, umbralTriste: -1,
      estado: { comida: 100, agua: 100, carino: 100, energia: 100, higiene: h, prenda: r }, alError: () => {} }) };   // si una hoja no llega, carga() insiste
  }
  function carga(k, pose) {
    const l = lado(k); alDia(l);
    if (l.pose === pose && (l.listo || l.va)) return l.va || Promise.resolve(true);
    l.pose = pose; l.listo = false;
    // Si mientras llega le cambian la ropa, manda el último pedido (n.lista)
    const sigue = ok => !ok && vivo && l.pose === pose ? l.n.lista.then(sigue) : ok;
    const va = l.va = l.n.mostrar(pose).then(sigue).then(ok => { if (l.va === va) l.va = null; if (ok && l.pose === pose) { l.listo = true; error = 0; } return ok && l.pose === pose; }, () => {
      if (l.va === va) l.va = null; if (!vivo || l.pose !== pose) return false;
      l.pose = ''; setTimeout(() => { if (vivo && quiere === pose && !(act >= 0 && lados[act].pose === pose)) { quiere = ''; poner(pose); } }, Math.min(4000, 400 * 2 ** error++));
      return false;
    });
    return va;
  }
  function entra(k) {
    const de = act; act = k; t0 = performance.now();
    if (!nodo) return OBRA.pedir && OBRA.pedir();
    nodo.querySelectorAll(':scope>.naniQ').forEach(x => x.remove());
    lados[k].caja.dataset.pose = lados[k].pose;
    const n = lados[k].caja, v = de >= 0 && de !== k ? lados[de].caja : null;
    for (const x of [n, v]) if (x) x.getAnimations().forEach(a => a.cancel());
    n.style.cssText = 'z-index:2'; if (!v) return;
    v.style.cssText = 'z-index:1';
    const fuera = () => { if (act !== de) v.style.cssText = 'display:none'; };
    if (quietaP.matches || !n.animate) return fuera();
    n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 130, easing: 'ease-out' });
    const a = v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90, delay: 70, easing: 'ease-in', fill: 'both' }); a.onfinish = () => { fuera(); a.cancel(); };
  }
  function poner(pose) {
    if (!vivo) return;
    if (act >= 0) alDia(lados[act]);
    if (quiere === pose) return;
    quiere = pose;
    if (act >= 0 && lados[act].pose === pose) return;
    const k = act < 0 ? 0 : 1 - act;
    if (lados[k] && lados[k].pose === pose && lados[k].listo) lados[k].pose = '';   // ya la tenía: la empieza desde el principio
    if (nodo && lados[k]) lados[k].caja.style.cssText = 'opacity:0';
    carga(k, pose).then(ok => { if (ok && vivo && quiere === pose) entra(k); });
  }
  return { poner,
    get pose() { return act < 0 ? '' : lados[act].pose; },
    get listo() { return act >= 0; },
    // Deja lista la próxima pose sin enseñarla: true cuando ya se puede usar
    prepara(pose) { if (act < 0) return false; if (lados[act].pose === pose) return true; const k = 1 - act; if (quiere !== lados[act].pose) return false; carga(k, pose); return lados[k].listo; },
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
  naniV.c.poner(poseNani(true));
}
function soltarNani() { if (naniV && (!naniV.el.isConnected || !$('panel').classList.contains('ver'))) { naniV.c.quitar(); naniV = null; } }
