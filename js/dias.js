// La Cafetería · días: metas, regalo diario y hora feliz.
// ---------- Días: metas, regalo diario y hora feliz ----------
const claveDia = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const claveAyer = () => { const d = new Date(); d.setDate(d.getDate() - 1); return claveDia(d); };
// Cada cuánto se recarga sola la energía, dicho fácil (v3.42: «1 cada 2 minutos»)
const textoRecarga = () => SEGUNDOS_POR_ENERGIA === 60 ? '1 por minuto' : `1 cada ${SEGUNDOS_POR_ENERGIA / 60} minutos`;
const textoDuracion = min => min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
// Cuánto falta para la medianoche (ahí se renuevan las metas)
const faltaManana = () => { const d = new Date(), m = new Date(d); m.setHours(24, 0, 0, 0); return textoDuracion(Math.ceil((m - d) / 60000)); };
// Un premio { energia, monedas, diamantes, id, feliz }: los contadores se suman al momento; los objetos van a la caja de regalos
function darPremio(r) {
  if (r.energia) S.energia += r.energia;
  if (r.monedas) S.monedas += r.monedas;
  if (r.diamantes) S.diamantes += r.diamantes;
  if (r.gotas) S.gotas = (S.gotas || 0) + r.gotas;
  if (r.id) S.regalos.push({ t: 'esp', id: r.id });
  if (r.sobre) S.album.sobres += r.sobre;
  if (r.feliz) empezarFeliz();
}
// Los dibujitos de un premio con su cantidad: [[html, cantidad], …]
const picsPremio = r => [r.energia && [pic('icono_energia', '⚡'), '+' + r.energia], r.monedas && [pic('icono_moneda', '🪙'), '+' + r.monedas],
  r.diamantes && [pic('icono_diamante', '💎'), '+' + r.diamantes], r.gotas && [icono('gota'), '+' + r.gotas], r.id && [picDe({ t: 'esp', id: r.id }), ''], r.sobre && [sobreP(), '+' + r.sobre], r.feliz && [icono('confeti'), '']].filter(Boolean);
// Qué es cada uno de picsPremio (mismo orden): adónde vuela al recogerlo
const tiposPremio = r => [r.energia && 'energia', r.monedas && 'monedas', r.diamantes && 'diamantes', r.gotas && 'gotas', r.id && 'regalo', r.sobre && 'sobre', r.feliz && 'feliz'].filter(Boolean);
const textoPremio = r => [r.energia && `+${r.energia} ⚡`, r.monedas && `+${r.monedas} ${monedaT()}`, r.diamantes && `+${r.diamantes} 💎`, r.gotas && `+${r.gotas} ${iconoT('gota')}`,
  r.id && ESPECIALES[r.id].nombre.toLowerCase(), r.sobre && `${r.sobre} ${r.sobre > 1 ? 'sobres' : 'sobre'} de cromos`, r.feliz && `hora feliz ${iconoT('confeti')}`].filter(Boolean).join(' · ');
// v3.29 (Majo: «feos esos carteles de más 25»): lo que tiene contador arriba (energía, monedas, diamantes) vuela desde rect con su «+N»
// (recursoVuela). Devuelve el texto de lo demás (gotas, cofres, hora feliz) para el aviso, '' si no queda nada. Sin rect, todo en texto
function premioVuela(r, rect) {
  if (!rect) return textoPremio(r);
  for (const t in RECURSO) recursoVuela(t, r[t], rect);
  return textoPremio({ ...r, energia: 0, monedas: 0, diamantes: 0 });
}
// Un aviso que espera a que se vaya el que está en pantalla
const avisoLuego = (t, son) => setTimeout(() => { aviso(t); son && son(); }, Math.max(0, avisoHasta - Date.now()) + 150);

// Hora feliz: mientras dura, cada pedido da energía extra
const felizActiva = () => (S.feliz || 0) > Date.now();
function empezarFeliz() { S.feliz = Math.max(Date.now(), S.feliz || 0) + FELIZ_MINUTOS * 60000; }

// Metas del día
function metasDeHoy() {
  const hoy = claveDia();
  if (!S.metas || S.metas.dia !== hoy) {
    const otras = Object.keys(METAS).filter(k => !METAS_FIJAS.includes(k)).sort(() => Math.random() - .5).slice(0, 5 - METAS_FIJAS.length);
    S.metas = { dia: hoy, lista: [...METAS_FIJAS, ...otras].map(t => ({ t, meta: METAS[t].meta(S.nivel), n: 0, cobrada: false })), cofre: false };
  }
  return S.metas;
}
const estrellasMetas = () => metasDeHoy().lista.filter(x => x.cobrada).length;
const metasPorCobrar = () => { const m = metasDeHoy(); return m.lista.some(x => x.n >= x.meta && !x.cobrada) || (!m.cofre && m.lista.every(x => x.cobrada)); };
// Suma a una meta (servir, unir, generar, monedas, caritas, cofres)
function contar(t, n = 1) {
  contarSemana(t, n);   // los retos de la semana cuentan lo mismo (js/retos.js)
  const x = metasDeHoy().lista.find(y => y.t === t);
  if (!x || x.n >= x.meta || !(n > 0)) return;
  x.n = Math.min(x.meta, x.n + n);
  if (x.n >= x.meta) avisoLuego(`¡Meta cumplida! ⭐<br>${METAS[t].txt(x.meta)}<br><small>Cóbrala en Metas del día, arriba</small>`, () => SON.nivel());
}
function abrirMetas() {
  const m = metasDeHoy(), est = estrellasMetas(), todas = m.lista.every(x => x.cobrada);
  const filas = m.lista.map((x, k) => {
    const d = METAS[x.t], pct = Math.round(100 * x.n / x.meta);
    const fin = x.cobrada ? '<span class="hecho">✔</span>' : x.n >= x.meta ? `<button class="cobrar" data-meta="${k}">¡Cobrar!</button>`
      : `<span class="premioM">${picsPremio(d.premio).map(([h, n]) => h + n).join('')}</span>`;
    return `<div class="meta${x.cobrada ? ' cobrada' : ''}">${d.pic === 'xp' ? xpIco() : pic(...d.pic)}<div class="t">${d.txt(x.meta)}<div class="barraR"><i style="width:${pct}%"></i><b>${x.n}/${x.meta}</b></div></div>${fin}</div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button>${tituloV('metas', 'Metas del día')}${arteV('metas')}
    <div class="sub">Metas nuevas en ${faltaManana()}</div>
    <div class="estrellas5">${[0, 1, 2, 3, 4].map(k => `<span class="${k < est ? 'on' : ''}">${pic('ventana_estrella', '★')}</span>`).join('')}</div>${filas}
    <div class="cofreMetas${todas && !m.cofre ? '' : ' no'}">${pic(COFRE_METAS.id, '🧰')}<div><b>${m.cofre ? '¡Ya abriste el cofre de hoy!' : 'Cofre del día'}</b>${m.cofre ? 'Mañana hay metas nuevas.'
      : `Con las 5 estrellas: ${textoPremio(ESPECIALES[COFRE_METAS.id].trae)} y ${FELIZ_MINUTOS} min de hora feliz ${iconoT('confeti')}`}</div><button class="cobrar" data-cofre="1">¡Abrir!</button></div></div>`;
  $('panel').classList.add('ver');
}
$('tarjMetas').addEventListener('click', () => { SON.toc(); abrirMetas(); });

// Regalo por entrar cada día seguido
function revisarRacha() {
  const hoy = claveDia();
  if (S.logros && S.logros.dia !== hoy) { S.logros.dia = hoy; sumarLogro('dias'); }
  if (S.racha && S.racha.dia === hoy) return;
  // Si tiene una ventana abierta (minijuego, tienda, premio…), el regalo espera a que la cierre
  if ($('panel').classList.contains('ver') || $('premio').classList.contains('ver')) { clearTimeout(revisarRacha.t); revisarRacha.t = setTimeout(revisarRacha, 1500); return; }
  const dias = S.racha && S.racha.dia === claveAyer() ? S.racha.dias % RACHA.length + 1 : 1;
  S.racha = { dia: hoy, dias };
  darPremio(RACHA[dias - 1]); dibujar();
  abrirRacha();
}
function abrirRacha() {
  const d = S.racha.dias, r = RACHA[d - 1];
  const cajas = RACHA.map((x, k) => `<div class="dRacha${k === RACHA.length - 1 ? ' d7' : ''}${k + 1 < d ? ' ya' : ''}${k + 1 === d ? ' hoy' : ''}"><span class="dN">Día ${k + 1}</span>
    <div class="ps">${picsPremio(x).map(([h, n]) => `<span>${h}${n ? `<b>${n}</b>` : ''}</span>`).join('')}</div></div>`).join('');
  // v2.77: el regalo de hoy, grande, con rayos de luz que giran y confeti; al recogerlo sale volando (ver [data-racha] abajo).
  // v3.22: llega cerrado y se abre con 3 toques (tocarRegalo)
  const tipos = tiposPremio(r), grandes = picsPremio(r).map(([h, n], k) => `<span class="gp" data-t="${tipos[k]}" style="--k:${k}">${h}${n ? `<b>${n}</b>` : ''}</span>`).join('');
  const confeti = Array.from({ length: 22 }, (_, k) => `<i style="left:${(k * 37 + 7) % 100}%;--c:${['#ff6b8b', '#ffc93c', '#4cc3ff', '#7bd15a', '#b57cff'][k % 5]};--r:${(k * 53) % 360}deg;--t:${(k % 7) * .09}s;--d:${1.3 + (k % 5) * .18}s"></i>`).join('');
  $('panel').innerHTML = `<div class="caja grandeV rachaV cerrada"><div class="confeti">${confeti}</div><h2>¡Regalo del día ${d}!</h2>
    <div class="sub">${d > 1 ? `¡Llevas ${d} días seguidos! ${iconoT('llamita')} Vuelve mañana por el siguiente` : 'Entra cada día seguido: los regalos crecen hasta el día 7'}</div>
    <div class="regaloHoy"><div class="rayos"></div><button class="cajaR" data-abrir="1" aria-label="Abrir el regalo">${pic('caja_sorpresa', '🎁')}<b>¡Tócalo!</b></button><div class="gps">${grandes}</div></div>
    <div class="racha">${cajas}</div>
    ${r.id ? '<div class="nota">Lo que no es energía, monedas o diamantes va a tu caja de regalos 🎁</div>' : ''}
    <button class="ajuste recogerR" data-racha="1">¡Recoger!</button></div>`;
  $('panel').classList.add('ver'); SON.nivel();
}
// v3.22: el regalo de hoy llega cerrado y se abre con 3 toques. Cada toque lo agranda, lo sacude y suelta chispas; al tercero
// revienta en luz y salen los premios, el confeti y «¡Recoger!» (los premios ya estaban sumados: cerrar antes no pierde nada)
function tocarRegalo(b) {
  const v = b.closest('.rachaV'); if (!v || !v.classList.contains('cerrada')) return;
  const n = (+b.dataset.n || 0) + 1, r = b.querySelector('.pic').getBoundingClientRect();
  b.dataset.n = n; b.style.setProperty('--n', n);
  b.classList.remove('golpe'); void b.offsetWidth; b.classList.add('golpe');
  chispas(-1, r);
  if (n < 3) { b.querySelector('b').textContent = n === 1 ? '¡Otra vez!' : '¡Una más!'; return SON.une(2 + n * 2); }
  const [x, y] = centro(r), e = document.createElement('div');
  e.className = 'estallido'; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 650);
  v.classList.replace('cerrada', 'abierta'); SON.cofre();
}
// Al recoger, cada cosa del regalo de hoy vuela adonde va: energía, monedas y diamantes a su contador (ya están sumados desde que se abrió
// la ventana: aquí solo se ven llegar), lo demás a la caja de regalos (o al batidor, en la cafetería)
function recogerRacha() {
  const gps = [...$('panel').querySelectorAll('.regaloHoy .gp')].map(x => ({ t: x.dataset.t, r: x.getBoundingClientRect(), html: x.querySelector('.pic')?.outerHTML || '' }));
  $('panel').classList.remove('ver'); SON.cofre();
  const destino = [$('regalos'), $('batidorBtn')].find(el => el.getBoundingClientRect().width);
  gps.forEach((x, k) => {
    chispas(-1, x.r);
    const ico = RECURSO[x.t] && $(RECURSO[x.t][2]), a = ico || (x.t === 'regalo' && destino);
    if (!a) return;
    vuela(x.html, x.r, a.getBoundingClientRect(), { dur: 620, arco: 90, tam: 44, retraso: 120 + k * 120 })
      .then(() => ico ? saltaPill(ico) : a.animate([{ scale: '1' }, { scale: '1.2' }, { scale: '1' }], { duration: 240, easing: 'ease-out' }));
  });
}

// ---------- Logros (v2.78, LOGROS en config.js) ----------
// S.logros: cuántos días entró (y cuál fue el último), pedidos servidos, muebles comprados y cuántos logros cumplió de cada fila (hechos)
const logrosNuevos = () => ({ dia: '', dias: 0, pedidos: 0, muebles: 0, hechos: {} });
const valorLogro = (g, L) => L.cuenta === 'tareas' ? g.tarea || 0 : g.logros[L.cuenta] || 0;
const textoLogro = (L, n) => L.texto.split('|')[n === 1 ? 0 : 1].replace('{n}', n);
// Da los logros que ya se cumplieron (diamantes) y, si no es callado, los pone en fila para su letrero. Devuelve cuántos y cuántos diamantes
function revisarLogros(g, callado) {
  let n = 0, d = 0;
  for (const L of LOGROS) {
    let k = g.logros.hechos[L.cuenta] || 0;
    while (k < L.metas.length && valorLogro(g, L) >= L.metas[k]) {
      const dd = LOGRO_DIAMANTES[Math.min(k, LOGRO_DIAMANTES.length - 1)];
      g.diamantes = (g.diamantes || 0) + dd; n++; d += dd;
      if (!callado) letreroLogro(textoLogro(L, L.metas[k]), dd);
      g.logros.hechos[L.cuenta] = ++k;
    }
  }
  if (n && !callado) { dibujar(); guardar(); }
  return { n, d };
}
function sumarLogro(cuenta) { if (!S.logros) return; S.logros[cuenta] = (S.logros[cuenta] || 0) + 1; revisarLogros(S); }
// El letrerito baja desde arriba, se queda un rato y sube; los diamantes vuelan a su contador (ya están sumados). Uno detrás de otro.
// v3.29: también lo usa la partida que se puso al día al abrir (letreroPartida, sin diamantes): ico es lo que va en el círculo
const filaLogros = [];
function letreroLogro(texto, diamantes, titulo = '¡Logro cumplido!', ico = icono('copa')) {
  filaLogros.push({ texto, diamantes, titulo, ico });
  if (filaLogros.length === 1) siguienteLogro();
}
function siguienteLogro() {
  const x = filaLogros[0]; if (!x) return;
  const el = document.createElement('div'); el.className = 'logro';
  el.innerHTML = `<span class="copa">${x.ico}</span><span class="tx"><small>${x.titulo}</small>${x.texto}</span>${x.diamantes ? `<span class="dm">+${x.diamantes}${pic('icono_diamante', '💎')}</span>` : ''}`;
  $('app').appendChild(el); SON.une();
  setTimeout(() => {
    const ico = $('icoDiamante'), dm = el.querySelector('.dm .pic');
    if (dm && ico.getBoundingClientRect().width) vuela(dm.outerHTML, dm.getBoundingClientRect(), ico.getBoundingClientRect(), { dur: 600, arco: 60, tam: 30 }).then(() => saltaPill(ico));
  }, 900);
  setTimeout(() => { el.remove(); filaLogros.shift(); siguienteLogro(); }, 3300);
}
// Al abrir: los logros que ya se habían cumplido antes de que existieran (se dieron al leer la partida), en un solo letrero
function logrosAtrasados() {
  const a = S.logros && S.logros.atrasados; if (!a) return;
  delete S.logros.atrasados; guardar();
  letreroLogro(`Ya cumpliste ${a.n} ${a.n === 1 ? 'logro' : 'logros'} jugando`, a.d, '¡Logros!');
}

// Turbo de los generadores: x1 → x2 (desde TURBO_DESDE) → x4 (desde TURBO4_DESDE)
const turbosAbiertos = () => TURBOS.filter(t => t === 1 || S.nivel >= (t === 2 ? TURBO_DESDE : TURBO4_DESDE));
const turboActual = () => turbosAbiertos().filter(t => t <= (S.turbo || 1)).pop();
$('turboBtn').addEventListener('click', () => {
  if (S.nivel < TURBO_DESDE) { SON.error(); return aviso(`Turbo x2 ⚡<br>Se abre en el nivel ${TURBO_DESDE}`); }
  const ab = turbosAbiertos(); S.turbo = ab[(ab.indexOf(turboActual()) + 1) % ab.length];
  SON.toc(); dibujar();
  aviso(S.turbo === 1 ? 'Turbo apagado<br>Cada toque gasta 1 ⚡' : `Turbo x${S.turbo} ⚡<br>Cada toque gasta ${S.turbo} ⚡ y saca cosas<br>${S.turbo === 2 ? '1 nivel' : '2 niveles'} más alto${S.turbo === 2 && S.nivel < TURBO4_DESDE ? `<br>El x4 llega en el nivel ${TURBO4_DESDE}` : ''}`);
});

// Sin energía: cuánto falta para que se llene y la energía de la tienda a la mano
function abrirSinEnergia(falta = 1) {
  actualizarEnergia();
  const sg = Math.max(0, SEGUNDOS_POR_ENERGIA - Math.floor((Date.now() - S.recarga) / 1000));
  // v3.43: con la barra llena (o más) decía «se llena en -20 min»
  const llena = S.energia >= ENERGIA_MAX ? null : textoDuracion(Math.ceil(((ENERGIA_MAX - S.energia - 1) * SEGUNDOS_POR_ENERGIA + sg) / 60));
  const arts = [0, 1].map(i => {
    const a = precioTienda(i), [n, ico] = precioDe(a), alcanza = a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes;
    return `<div class="art">${pic('icono_energia', '⚡')}<small>+${a.energia} de energía</small><button class="compra${alcanza ? '' : ' no'}" data-i="${i}">${n} ${ico}</button></div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja grandeV sinEV"><button class="cerrar" title="Cerrar">✕</button><h2>${S.energia < 1 ? '¡Sin energía!' : 'Falta energía'}</h2>
    <div class="sub">${falta > 1 ? `El turbo x${falta} gasta ${falta} ⚡ por toque y tienes ${S.energia}.<br>` : ''}${llena ? `+1 ⚡ en ${Math.floor(sg / 60)}:${String(sg % 60).padStart(2, '0')} · se llena en ${llena}` : 'Tu energía está llena'}</div>
    <div class="sinE">${arts}</div>
    ${falta > 1 ? '<button class="ajuste" data-sinturbo="1">Apagar el turbo</button>' : ''}
    <div class="nota">También ganas energía con las metas del día ★, el regalo diario y la hora feliz ${iconoT('confeti')}</div></div>`;
  $('panel').classList.add('ver');
}

// Botones de las ventanas nuevas
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-meta]');
  if (c) {
    const x = metasDeHoy().lista[+c.dataset.meta]; if (!x || x.cobrada || x.n < x.meta) return;
    const r = c.getBoundingClientRect(), pr = METAS[x.t].premio;
    x.cobrada = true; darPremio(pr); SON.monedas(); dibujar(); abrirMetas(); chispas(-1, r);
    // v3.29 (Majo: «feos esos carteles de más 25»): el premio vuela a su contador y la estrella nueva se prende en la fila
    // con un giro (antes salía el aviso «⭐ 3/5 +25»)
    premioVuela(pr, r);
    const on = $('panel').querySelectorAll('.estrellas5 .on'), nueva = on[on.length - 1];
    if (nueva) { nueva.animate([{ scale: '0', rotate: '-140deg' }, { scale: '1.45', rotate: '12deg', offset: .65 }, { scale: '1', rotate: '0deg' }], { duration: 560, easing: 'ease-out' });
      chispas(-1, nueva.getBoundingClientRect()); }
    return;
  }
  const f = e.target.closest('[data-cofre]');
  if (f) {
    const m = metasDeHoy(); if (m.cofre || !m.lista.every(x => x.cobrada)) return;
    const r = f.getBoundingClientRect();
    m.cofre = true; darPremio(COFRE_METAS); SON.cofre(); $('panel').classList.remove('ver'); dibujar(); chispas(-1, r);
    return aviso(`¡Cofre del día! 🎁 Está en tu caja de regalos<br>¡Empezó la hora feliz! ${iconoT('confeti')}<br>Cada pedido te da energía`);
  }
  if (e.target.closest('[data-abrir]')) return tocarRegalo(e.target.closest('[data-abrir]'));
  if (e.target.closest('[data-racha]')) return recogerRacha();
  if (e.target.closest('[data-sinturbo]')) { S.turbo = 1; $('panel').classList.remove('ver'); SON.toc(); dibujar(); return aviso('Turbo apagado<br>Cada toque gasta 1 ⚡'); }
});

// ¡Combo! Unir una vez tras otra sin parar (cada 5 seguidas, +2 de energía)
const combo = { n: 0, hasta: 0 };
function unio(i) {
  contar('unir');
  const ahora = Date.now();
  combo.n = ahora < combo.hasta ? combo.n + 1 : 1; combo.hasta = ahora + 2500;
  if (combo.n < 3) return;
  const bono = combo.n % 5 === 0 ? 2 : 0;
  if (bono) { S.energia += bono; dibujarBarra(); }
  const r = celdaEl(i)?.getBoundingClientRect(); if (!r) return;
  const t = document.createElement('div'); t.className = 'combo';
  t.textContent = `¡Combo x${combo.n}!${bono ? ` +${bono} ⚡` : ''}`;
  t.style.left = r.left + r.width / 2 + 'px'; t.style.top = r.top + 'px';
  document.body.appendChild(t); setTimeout(() => t.remove(), 950);
}
