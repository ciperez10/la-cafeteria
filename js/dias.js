// La Cafetería · días: metas, regalo diario y hora feliz.
// ---------- Días: metas, regalo diario y hora feliz ----------
const claveDia = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const claveAyer = () => { const d = new Date(); d.setDate(d.getDate() - 1); return claveDia(d); };
// Cada cuánto se recarga sola la energía, dicho fácil («1 cada 3 minutos»)
const textoRecarga = () => SEGUNDOS_POR_ENERGIA === 60 ? '1 por minuto' : `1 cada ${SEGUNDOS_POR_ENERGIA / 60} minutos`;
const textoDuracion = min => min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`;
// Un premio { energia, monedas, diamantes, id, feliz }: los contadores se suman al momento; los objetos van a la caja de regalos
function darPremio(r) {
  if (r.energia) S.energia += r.energia;
  if (r.monedas) S.monedas += r.monedas;
  if (r.diamantes) S.diamantes += r.diamantes;
  if (r.gotas) S.gotas = (S.gotas || 0) + r.gotas;
  if (r.id) S.regalos.push({ t: 'esp', id: r.id });
  if (r.comida) S.regalos.push({ t: 'obj', ...r.comida });
  if (r.carta) (S.album.postales ||= []).push('ruta');
  if (r.sobre) S.album.sobres += r.sobre;
  for (const d of detallesDe(r)) amigosS().r[d]++;   // un regalo para un amigo (js/amigos.js)
  if (r.mueble) { const c = S.recuerdos = S.recuerdos || {}; c[r.mueble] = (c[r.mueble] || 0) + 1; }   // un recuerdo de un evento (v3.69)
  if (r.feliz) empezarFeliz();
}
// Los dibujitos de un premio con su cantidad: [[html, cantidad], …]
const picsPremio = r => [r.energia && [pic('icono_energia', '⚡'), '+' + r.energia], r.monedas && [pic('icono_moneda', '🪙'), '+' + r.monedas],
  r.diamantes && [pic('icono_diamante', '💎'), '+' + r.diamantes], r.gotas && [icono('gota'), '+' + r.gotas], r.id && [picDe({ t: 'esp', id: r.id }), ''], r.comida && [picDe({ t: 'obj', ...r.comida }), ''], r.carta && [pic('carta_dorso', '🃏'), ''], r.sobre && [sobreP(), '+' + r.sobre], ...detallesDe(r).map(d => [picDetalle(d), '']), r.feliz && [icono('confeti'), ''], r.mueble && [picMueble(r.mueble), '']].filter(Boolean);
const picMueble = id => pic('recuerdo_' + id, '🎈');   // un recuerdo de un evento: su dibujo sin sombra
// Qué es cada uno de picsPremio (mismo orden): adónde vuela al recogerlo
const tiposPremio = r => [r.energia && 'energia', r.monedas && 'monedas', r.diamantes && 'diamantes', r.gotas && 'gotas', (r.id || r.comida) && 'regalo', (r.carta || r.sobre) && 'sobre', ...detallesDe(r).map(() => 'det'), r.feliz && 'feliz', r.mueble && 'mueble'].filter(Boolean);
const textoPremio = r => [r.energia && `+${r.energia} ⚡`, r.monedas && `+${r.monedas} ${monedaT()}`, r.diamantes && `+${r.diamantes} 💎`, r.gotas && `+${r.gotas} ${iconoT('gota')}`,
  r.id && ESPECIALES[r.id].nombre.toLowerCase(), r.comida && datos({ t: 'obj', ...r.comida }).nombre, r.carta && '1 carta para el álbum', r.sobre && `${r.sobre} ${r.sobre > 1 ? 'sobres' : 'sobre'} de cartas`, ...detallesDe(r).map(d => AMISTAD.regalos[d][0].toLowerCase()), r.feliz && `hora feliz ${iconoT('confeti')}`, r.mueble && MUEBLES[r.mueble].nombre.toLowerCase()].filter(Boolean).join(' · ');
// v3.29 (Majo: «feos esos carteles de más 25»): lo que tiene contador arriba (energía, monedas, diamantes) vuela desde rect con su «+N»
// (recursoVuela). Devuelve el texto de lo demás (gotas, cofres, hora feliz) para el aviso, '' si no queda nada. Sin rect, todo en texto
function premioVuela(r, rect) {
  if (!rect) return textoPremio(r);
  for (const t in RECURSO) recursoVuela(t, r[t], rect);
  return textoPremio({ ...r, energia: 0, monedas: 0, diamantes: 0 });
}
// v3.62: el cartel de un premio: cada cosa dibujada en grande con su nombre debajo. Si volo (lo que tiene contador ya salió volando), solo lo demás
function avisoPremio(titulo, r, volo, nota = '') {
  const q = volo ? { ...r, energia: 0, monedas: 0, diamantes: 0 } : r, tipos = tiposPremio(q);
  const dice = { regalo: () => q.comida ? datos({ t: 'obj', ...q.comida }).nombre : ESPECIALES[q.id].nombre, sobre: () => q.carta ? '1 carta para el álbum' : `${q.sobre} ${q.sobre > 1 ? 'sobres' : 'sobre'}`, gotas: () => `${q.gotas} ${q.gotas > 1 ? 'gotas' : 'gota'}`, feliz: () => 'Hora feliz', det: k => AMISTAD.regalos[detallesDe(q)[k - tipos.indexOf('det')]][0], mueble: () => MUEBLES[q.mueble].nombre };
  aviso(titulo + (nota && '<br>' + nota), picsPremio(q).map(([h, n], k) => `<span style="--k:${k}">${h}<small>${dice[tipos[k]] ? dice[tipos[k]](k) : n}</small></span>`).join(''));
}
// Un aviso que espera a que se vaya el que está en pantalla (t: el texto, o una función que lo saca)
const avisoLuego = (t, son) => setTimeout(() => { typeof t === 'function' ? t() : aviso(t); son && son(); }, Math.max(0, avisoHasta - Date.now()) + 150);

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
// Suma a una meta (servir, unir, generar, monedas, caritas, cofres)
function contar(t, n = 1) {
  contarSemana(t, n);   // los retos de la semana cuentan lo mismo (js/retos.js)
  const x = metasDeHoy().lista.find(y => y.t === t);
  if (!x || x.n >= x.meta || !(n > 0)) return;
  x.n = Math.min(x.meta, x.n + n);
  if (x.n >= x.meta) pagarMetas();
}
// La lista de hoy muestra el avance. Cada meta se paga sola al cumplirse: baja su letrerito y el premio
// vuela a su contador; con las 5 llegan el cofre (a la caja de regalos) y la hora feliz
function pagarMetas() {
  const m = metasDeHoy(); let hubo = false;
  for (const x of m.lista) if (x.n >= x.meta && !x.cobrada) {
    const d = METAS[x.t]; x.cobrada = hubo = true; darPremio(d.premio);
    letreroLogro(d.txt(x.meta), d.premio, '¡Meta del día!', d.pic === 'xp' ? xpIco() : pic(...d.pic));
  }
  if (!m.cofre && m.lista.every(x => x.cobrada)) {
    m.cofre = hubo = true; darPremio(COFRE_METAS);
    letreroLogro(`${ESPECIALES[COFRE_METAS.id].nombre} en tus regalos y ${FELIZ_MINUTOS} min de hora feliz`, 0, '¡Las 5 metas del día!', pic(COFRE_METAS.id, '🧰'));
  }
  if (hubo) setTimeout(dibujar);   // quien contó puede estar a mitad de una jugada: los contadores se ponen al día después
}

// Consultar el progreso nunca entrega premios.
function abrirMetas() {
  const m = metasDeHoy(), n = m.lista.filter(x => x.cobrada).length;
  const filas = m.lista.map(x => {
    const d = METAS[x.t], [ico, cantidad] = picsPremio(d.premio)[0];
    return `<div class="metaHoy${x.cobrada ? ' hecha' : ''}">
      ${d.pic === 'xp' ? xpIco() : pic(...d.pic)}
      <div><b>${d.txt(x.meta)}</b><div class="rielHoy"><i style="width:${100 * x.n / x.meta}%"></i><span>${x.n}/${x.meta}</span></div></div>
      <span class="premioHoy">${ico}<b>${cantidad}</b></span></div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja invitada metasHoy" role="dialog" aria-label="Metas de hoy">
    <button class="cerrar" aria-label="Cerrar">✕</button>
    <strong>Metas de hoy</strong><div class="cofreHoy">${pic(COFRE_METAS.id, '🎁')}<div><b>${m.cofre ? '¡Cofre en tus regalos!' : 'Cofre dorado · ' + n + '/5'}</b><br>${FELIZ_MINUTOS} min de hora feliz</div></div>
    ${filas}<p>Recibes cada premio al completar su meta.</p>
    <button class="aceptarP">${S.nivel >= SEMANA_DESDE ? 'Retos de la semana' : 'Entendido'}</button></div>`;
  $('panel').classList.add('ver');
  $('panel').querySelector('.aceptarP').onclick = () => { SON.toc(); if (S.nivel >= SEMANA_DESDE) abrirSemana(); else $('panel').classList.remove('ver'); };
}

// Regalo por entrar cada día seguido
function revisarRacha() {
  if (S.tuto >= 0) return;   // con la guía de la primera vez, el regalo llega al terminar (js/guia.js)
  const hoy = claveDia();
  if (S.logros && S.logros.dia !== hoy) { S.logros.dia = hoy; sumarLogro('dias'); }
  if (S.racha && S.racha.dia === hoy) return;
  // Si tiene una ventana abierta (minijuego, tienda, premio…), está construyendo o Majo le está enseñando algo, el regalo espera
  if (consejo || enObra() || $('panel').classList.contains('ver') || $('premio').classList.contains('ver')) { clearTimeout(revisarRacha.t); revisarRacha.t = setTimeout(revisarRacha, 1500); return; }
  const dias = S.racha && S.racha.dia === claveAyer() ? S.racha.dias % RACHA.length + 1 : 1;
  S.racha = { dia: hoy, dias };
  darPremio(RACHA[dias - 1]);
  const caja = cajaTotal(S.logros.dias); if (caja) darPremio(caja.premio);
  dibujar(); abrirRacha();
}
// La caja de los días en total que toca hoy (DIAS_TOTAL), si toca: la cuenta no se pierde por faltar un día y vuelve a empezar después de la última
const VUELTA_DIAS = DIAS_TOTAL[DIAS_TOTAL.length - 1].dia, cajaTotal = n => DIAS_TOTAL.find(x => x.dia === (n - 1) % VUELTA_DIAS + 1);
const gpsPremio = r => { const t = tiposPremio(r); return picsPremio(r).map(([h, n], k) => `<span class="gp" data-t="${t[k]}" style="--k:${k}">${h}${n ? `<b>${n}</b>` : ''}</span>`).join(''); };
// La ventana del regalo diario (v3.60, como la foto del dueño; css/regalo.css): un mueble de casilleros en la playa con una puerta por día.
// Los días pasados ya están abiertos, la puerta de hoy brilla y se abre tocándola, y las demás dicen qué traen. Arriba, el calendario
// de los días en total con sus cajas. Sale sola una vez al día; todo ya está sumado desde que se abre: cerrar antes no pierde nada
function abrirRacha() {
  const d = S.racha.dias, n = Math.max(1, S.logros.dias || d), base = Math.floor((n - 1) / VUELTA_DIAS) * VUELTA_DIAS, pos = n - base, pct = k => Math.round(1000 * k / VUELTA_DIAS) / 10;
  const listo = `<span class="pic rgListo">${icono('tarea_lista')}</span>`;
  const huecos = RACHA.map((r, k) => `<div class="rgHueco d${k + 1}${k + 1 < d ? ' ya' : ''}${k + 1 === d ? ' hoy' : ''}">${k + 1 <= d ? `<div class="rgPremio">${gpsPremio(r)}</div>${k + 1 < d ? listo : ''}` : ''}
    <button class="rgPuerta" data-puerta="${k + 1}" aria-label="Día ${k + 1}">${k + 1 < 7 ? `<i><b>Día ${k + 1}</b></i>` : '<i><b>Día</b></i><i class="der"><b>7</b></i>'}</button></div>`).join('');
  const cajas = DIAS_TOTAL.map((x, k) => `<button class="rgCaja${x.dia < pos ? ' ya' : ''}${x.dia === pos ? ' hoy' : ''}" data-cajad="${k}" style="left:${pct(x.dia)}%">${pic(x.pic, '🎁')}${x.dia < pos ? listo : ''}<b>${base + x.dia}</b>
    ${x.dia === pos ? `<span class="rgPremio">${gpsPremio(x.premio)}</span>` : ''}</button>`).join('');
  $('panel').innerHTML = `<div class="caja mini regaloV">
    <div class="rgPlaya"><i class="sol"></i><i class="nube"></i><i class="nube dos"></i><i class="gaviota"></i><i class="mar"></i><i class="arena"></i></div>
    <i class="rgPalma"></i><i class="rgPalma der"></i>
    <div class="rgMueble"><h2 class="rgTitulo"><span>Regalo del día</span></h2><button class="cerrar" title="Cerrar">✕</button>
      <div class="rgHojas"><small>Días</small><b>${n}</b>${n > 1 ? `<span class="vieja"><small>Días</small><b>${n - 1}</b></span>` : ''}</div>
      <div class="rgTotal"><div class="barraR"><i style="width:${pct(pos - 1)}%"></i></div>${cajas}</div>
      ${huecos}
      <div class="rgAbajo"><span class="rgDice">${n === 1 ? `Primera caja en ${DIAS_TOTAL[0].dia - 1} días más<br>` : d > 1 ? `¡${d} días seguidos! ${iconoT('llamita')}<br>` : ''}Toca la puerta que brilla</span><button class="recogerR" data-racha="1">¡Recoger!</button></div></div>
    <i class="rgFlotador"></i><i class="rgConcha"></i></div>`;
  $('panel').classList.add('ver'); ajustarRegalo(); SON.nivel();
  // El mueble cae en la arena, las puertas de los días pasados se abren una tras otra y el calendario suelta la hoja de ayer
  const p = $('panel'), hoja = p.querySelector('.vieja');
  animaP(p.querySelector('.rgMueble'), [{ translate: '0 -108%', scale: '1 1' }, { translate: '0 0', scale: '1.03 .965', offset: .58, easing: 'ease-out' }, { translate: '0 -1.6%', scale: '.99 1.012', offset: .78, easing: 'ease-in' }, { translate: '0 0', scale: '1 1' }], 620, { easing: 'cubic-bezier(.5,0,.9,.6)' });
  p.querySelectorAll('.rgHueco.ya i').forEach((i, k) => animaP(i, [0, 92, 80].map(g => ({ transform: `rotateY(${i.className ? g : -g}deg)` })), 520, { delay: 620 + k * 90, fill: 'backwards' }));
  if (hoja) { const a = animaP(hoja, [{ transform: 'none' }, { transform: 'rotate(-7deg) translate(-4%,3%)', offset: .25 }, { transform: 'rotate(34deg) translate(70%,210%)', opacity: 0 }], 760, { delay: 900, easing: 'ease-in', fill: 'backwards' }); if (a) a.finished.then(() => hoja.remove(), () => {}); else hoja.remove(); }
  setTimeout(() => { const b = p.querySelector('.rgTotal .barraR i'); if (b) b.style.width = pct(pos) + '%'; }, 1150);
}
// El mueble llena la pantalla sin deslizarse: --u es 1/100 de su ancho (mide 160 de alto, y el cartel y la arena piden un poco más)
function ajustarRegalo() {
  const p = $('panel'), c = p.querySelector('.regaloV'); if (!c) return;
  const e = getComputedStyle(c), al = c.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom);
  const u = Math.min((c.clientWidth - 8) / 100, al / 164);
  c.style.setProperty('--u', u.toFixed(3) + 'px'); c.style.setProperty('--aire', Math.max(0, al - u * 164).toFixed(1) + 'px');
}
// Lo que dice la tabla de abajo, con un saltito
function diceRegalo(t) {
  const s = $('panel').querySelector('.rgDice'); if (!s) return;
  s.innerHTML = t; animaP(s, [{ scale: '.8', opacity: .3 }, { scale: '1.05', opacity: 1, offset: .6 }, { scale: '1' }], 260);
}
// Tocar una puerta: la de hoy se abre de par en par y el premio salta con confeti; las que faltan se sacuden (están con llave) y dicen qué traen
function tocarPuerta(b) {
  const v = b.closest('.regaloV'), h = b.closest('.rgHueco'), k = +b.dataset.puerta, d = S.racha.dias;
  if (k !== d || h.classList.contains('abierta')) {
    SON.toc(); if (v.classList.contains('lista')) return;
    if (k > d) animaP(b, [{ rotate: '0deg' }, { rotate: '-1.6deg' }, { rotate: '1.6deg' }, { rotate: '-1deg' }, { rotate: '0deg' }], 260);
    return diceRegalo(k < d ? 'Este ya lo recogiste' : `Día ${k}: ${textoPremio(RACHA[k - 1])}`);
  }
  const r = b.getBoundingClientRect(), [x, y] = centro(r), caja = v.querySelector('.rgCaja.hoy');
  h.classList.add('abierta'); SON.cofre(); chispas(-1, r);
  const e = document.createElement('div'); e.className = 'estallido'; e.style.left = x + 'px'; e.style.top = y + 'px'; document.body.appendChild(e); setTimeout(() => e.remove(), 650);
  v.insertAdjacentHTML('beforeend', `<div class="rgConfeti">${Array.from({ length: 26 }, (_, k) => `<i style="left:${(k * 37 + 7) % 100}%;--c:${['#ff6b8b', '#ffc93c', '#4cc3ff', '#7bd15a', '#b57cff'][k % 5]};--r:${(k * 53) % 360}deg;--t:${(k % 7) * .09}s;--d:${1.5 + (k % 5) * .2}s"></i>`).join('')}</div>`);
  if (caja) setTimeout(() => { caja.classList.add('abierta'); SON.nivel(); chispas(-1, caja.getBoundingClientRect()); }, 650);
  setTimeout(() => v.classList.add('lista'), caja ? 1150 : 550);
}
// Al recoger, cada cosa del regalo de hoy vuela adonde va: energía, monedas y diamantes a su contador (ya están sumados desde que se abrió
// la ventana: aquí solo se ven llegar), lo demás a la caja de regalos (o al batidor, en la cafetería)
function recogerRacha() {
  const gps = [...$('panel').querySelectorAll('.hoy .gp')].map(x => ({ t: x.dataset.t, r: x.getBoundingClientRect(), html: x.querySelector('.pic')?.outerHTML || '' }));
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
// v3.29: también lo usa la partida que se puso al día al abrir (letreroPartida, sin diamantes): ico es lo que va en el círculo.
// v3.60: y las metas del día: en vez de diamantes puede llevar un premio ({ energia, monedas, diamantes }) y cada cosa vuela a su contador
// v3.87: con una ventana abierta (o un cuento, un sobre) espera a que se cierre: tapaba su título y su ✕. Si se abre una con el letrero ya puesto, queda detrás (css/vida.css)
const filaLogros = [], tapaLetrero = () => $('panel').classList.contains('ver') || $('premio').classList.contains('ver') || !!$('sobreCapa') || enCuento();
function letreroLogro(texto, premio, titulo = '¡Logro cumplido!', ico = icono('copa')) {
  filaLogros.push({ texto, premio: typeof premio === 'object' ? premio : { diamantes: premio }, titulo, ico });
  if (filaLogros.length === 1) siguienteLogro();
}
function siguienteLogro() {
  const x = filaLogros[0]; if (!x) return;
  if (tapaLetrero() || Object.keys(saliendo).length || Date.now() < avisoHasta) return setTimeout(siguienteLogro, 400);
  const el = document.createElement('div'); el.className = 'logro';
  el.innerHTML = `<span class="copa">${x.ico}</span><span class="tx"><small>${x.titulo}</small>${x.texto}</span>${Object.keys(RECURSO).filter(t => x.premio[t]).map(t => `<span class="dm ${t}" data-t="${t}">+${x.premio[t]}${pic(...RECURSO[t])}</span>`).join('')}`;
  $('app').appendChild(el); SON.une();
  setTimeout(() => {
    if (!tapaLetrero()) el.querySelectorAll('.dm').forEach(x => { const ico = $(RECURSO[x.dataset.t][2]), dm = x.querySelector('.pic');
      if (ico.getBoundingClientRect().width) vuela(dm.outerHTML, dm.getBoundingClientRect(), ico.getBoundingClientRect(), { dur: 600, arco: 60, tam: 30 }).then(() => saltaPill(ico)); });
  }, 900);
  setTimeout(() => { el.remove(); filaLogros.shift(); siguienteLogro(); }, 3300);
}
// Lo que quedó ganado y sin cobrar al terminar un pase o una semana se paga solo, con su letrero (v3.61; antes se perdía).
// Espera a que se vea el juego: quien pregunta por el pase puede estar todavía en la portada
function pagarOlvidados(premios, titulo, ico) {
  const r = {}; let cosas = 0;
  for (const p of premios) { darPremio(p); if (p.id || p.comida || p.sobre || p.carta || p.gotas || p.det) cosas++; for (const k of Object.keys(RECURSO)) if (p[k]) r[k] = (r[k] || 0) + p[k]; }
  const espera = () => $('carga') ? setTimeout(espera, 1000) : (letreroLogro(cosas ? '¡Recibiste los premios pendientes! 🎁' : 'Te di lo que faltaba por cobrar', r, titulo, ico), dibujar(), guardar());
  if (premios.length) setTimeout(espera, 1500);
}
// Al abrir: los logros que ya se habían cumplido antes de que existieran (se dieron al leer la partida), en un solo letrero
function logrosAtrasados() {
  const A = S.album && S.album.pago; if (A) { delete S.album.pago; guardar(); letreroLogro('Tu álbum de antes, pagado', A, '¡Ahora son cartas!', sobreP()); }   // v3.88
  const a = S.logros && S.logros.atrasados; if (!a) return;
  delete S.logros.atrasados; guardar();
  letreroLogro(`Ya cumpliste ${a.n} ${a.n === 1 ? 'logro' : 'logros'} jugando`, a.d, '¡Logros!');
}

// Turbo de los generadores: x1 → x2 (desde TURBO_DESDE) → x4 (desde TURBO4_DESDE)
const turbosAbiertos = () => TURBOS.filter(t => t === 1 || S.nivel >= (t === 2 ? TURBO_DESDE : TURBO4_DESDE));
const turboActual = () => turbosAbiertos().filter(t => t <= (S.turbo || 1)).pop();
function explicarTurbo(t) {
  const nivel = t === 2 ? TURBO_DESDE : TURBO4_DESDE, abierto = S.nivel >= nivel, sube = t === 2 ? 1 : 2;
  const ejemplo = l => `<div>${pic('cafe_' + l, '☕')}<b>Nv. ${l}</b></div>`;
  const panel = $('panel');
  panel.innerHTML = `<div class="caja invitada turboV" role="dialog" aria-label="Turbo x${t}">
    <button class="cerrar" aria-label="Cerrar">✕</button><strong>Turbo x${t}</strong>
    <div class="demoTurbo">${ejemplo(1)}${pic('icono_energia', '⚡')}${ejemplo(1 + sube)}</div>
    <h3>${abierto ? '¡Turbo desbloqueado!' : 'Se abre en el nivel ' + nivel}</h3>
    <p>Con el x${t}, cada toque al generador gasta <b>${t} de energía</b> y la comida sale ${sube === 1 ? 'un nivel' : 'dos niveles'} más alta.</p>
    <div class="detalleP">${abierto ? `Toca el botón x${turboActual()} de arriba para cambiar de potencia. Vuelve a x1 para ahorrar energía.` : 'Sigue sirviendo pedidos para desbloquear el turbo.'}</div>
    <button class="aceptarP">${abierto ? '¡Genial!' : 'Entendido'}</button></div>`;
  panel.classList.add('ver');
  if (abierto) { S.turboVisto = Math.max(S.turboVisto || 1, t); guardar(); }
  panel.querySelector('.aceptarP').onclick = () => { SON.toc(); panel.classList.remove('ver'); if (abierto) animaP($('turboBtn'), [{ scale: '1' }, { scale: '1.3' }, { scale: '1' }], 420); };
}
$('turboBtn').addEventListener('click', () => {
  if (S.nivel < TURBO_DESDE) { SON.toc(); return explicarTurbo(2); }
  const ab = turbosAbiertos(); S.turbo = ab[(ab.indexOf(turboActual()) + 1) % ab.length];
  SON.toc(); dibujar();
  aviso(S.turbo === 1 ? 'Turbo apagado<br>Cada toque gasta 1 ⚡' : `Turbo x${S.turbo} ⚡<br>Cada toque gasta ${S.turbo} ⚡ y saca cosas<br>${S.turbo === 2 ? '1 nivel' : '2 niveles'} más alto${S.turbo === 2 && S.nivel < TURBO4_DESDE ? `<br>El x4 llega en el nivel ${TURBO4_DESDE}` : ''}`);
});

// Lo que se puede hacer sin energía mientras vuelve (v3.67): hasta 3 botones, con lo que de verdad hay para hacer ahora
function mientrasVuelve() {
  const l = [];
  if (sobresDisponibles() && S.nivel >= ALBUM.desde && temporadaDe().hay) l.push(['sobre', icono('libro'), `Abrir ${sobresDisponibles() === 1 ? 'tu sobre' : 'tus sobres'}`]);
  if (estadoTarea()) l.push(['tarea', pic('icono_tareas', '📋'), estadoTarea() === 'cobrar' ? 'Cobrar tu tarea' : 'Hacer una tarea']);
  if (S.mascota) l.push(['perro', pic('nani_sentada', '🐶'), `Cuidar a ${S.mascota.nombre}`]);
  l.push(['cafe', pic('icono_cafeteria', '🏠'), 'Ver tu cafetería']);
  return l.slice(0, 3).map(x => `<button data-mientras="${x[0]}">${x[1]}<span>${x[2]}</span></button>`).join('');
}
// Sin energía: cuánto falta para que se llene y la energía de la tienda a la mano
function abrirSinEnergia(falta = 1) {
  actualizarEnergia();
  const sg = Math.max(0, SEGUNDOS_POR_ENERGIA - Math.floor((Date.now() - S.recarga) / 1000));
  // v3.43: con la barra llena (o más) decía «se llena en -20 min»
  const llena = S.energia >= ENERGIA_MAX ? null : textoDuracion(Math.ceil(((ENERGIA_MAX - S.energia - 1) * SEGUNDOS_POR_ENERGIA + sg) / 60));
  const arts = [0, 1].map(i => {
    const a = precioTienda(i), [n, ico] = precioDe(a), alcanza = a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes;
    return `<div class="art">${pz('energia_' + (i + 2))}<small>+${a.energia} de energía</small><button class="compra${alcanza ? '' : ' no'}" data-i="${i}">${n} ${ico}</button></div>`;
  }).join('');
  // v3.89: un rincón de descanso, con Majo en la hamaca (dibujos del dueño, css/lugares.css)
  abrirLugar('energia', 'grandeV sinEV', ['energia_1', S.energia < 1 ? '¡Sin energía!' : llena ? 'Falta energía' : 'Tu energía'], `<div class="sub"><span>${falta > 1 ? `El turbo x${falta} gasta ${falta} ${rayoT()} y tienes ${S.energia}<br>` : ''}${llena ? `+1 ${rayoT()} en ${Math.floor(sg / 60)}:${String(sg % 60).padStart(2, '0')} · se llena en ${llena}` : '¡Está llena!'}</span></div>
    <div class="sinE">${arts}</div>
    ${falta > 1 ? '<button class="ajuste" data-sinturbo="1">Apagar el turbo</button>' : ''}
    <div class="nota">${llena ? 'Mientras vuelve, puedes:' : 'También puedes:'}</div><div class="mientras">${mientrasVuelve()}</div>`,
    `<div class="enHam">${pz('hamaca_1')}${pz('hamaca_2', 'oj')}<i>z</i><i>z</i><i>z</i></div><span class="enReloj">${pz('energia_5')}</span>`);
}

// Botones de las ventanas nuevas
$('panel').addEventListener('click', e => {
  if (e.target.closest('[data-puerta]')) return tocarPuerta(e.target.closest('[data-puerta]'));
  const q = e.target.closest('[data-cajad]');
  if (q) { const x = DIAS_TOTAL[+q.dataset.cajad]; SON.toc(); return diceRegalo(`Día ${q.querySelector('b').textContent}: ${textoPremio(x.premio)}`); }
  if (e.target.closest('.regaloV [data-racha]')) return recogerRacha();   // (la llamita de la perrita también es data-racha)
  const mt = e.target.closest('[data-mientras]');
  if (mt) { const q = mt.dataset.mientras; SON.toc(); $('panel').classList.remove('ver'); return q === 'sobre' ? abrirAlbum() : q === 'tarea' ? abrirMisiones() : q === 'perro' ? abrirPerro() : enCafe() ? 0 : cambiarModo(); }
  if (e.target.closest('[data-sinturbo]')) { S.turbo = 1; $('panel').classList.remove('ver'); SON.toc(); dibujar(); return aviso('Turbo apagado<br>Cada toque gasta 1 ⚡'); }
});

// ¡Combo! Unir una vez tras otra sin parar (cada 5 seguidas, +2 de energía)
const combo = { n: 0, hasta: 0 };
function unio(i) {
  FEST.unir();
  contar('unir'); sumarEvento('unir', 1); if (S.b[i] && S.b[i].t === 'obj') contarHistoria(S.b[i].c, S.b[i].l);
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
