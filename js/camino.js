// La Cafetería · línea de nivel y camino de niveles.
// ---------- Línea de nivel y camino de niveles ----------
// Lo nuevo que llega con un nivel (además de los regalos)
// Lo nuevo que trae un nivel: etiqueta, título, texto y dibujo (la ventana de nivel los muestra en recuadros; el camino, en una línea)
function avisosDeNivel(nv) {
  const t = [], k = Object.keys(GEN_DESDE).find(x => GEN_DESDE[x] === nv && nv > 1);
  if (k) { const g = GENERADORES[k + '_4'], que = cadenasDe(k).map(c => CADENAS[c].nombre).join(' y ');
    t.push({ etq: 'Generador nuevo', tit: g.nombre, txt: `Te pedirán ${que}.`, ico: pic(k + '_4', g.emo), linea: `¡Generador nuevo: ${g.nombre}! Te pedirán ${que}.` }); }
  if (nv > 1 && FILA_POR_NIVEL.some(x => x.desde === nv)) t.push({ etq: 'Novedad', tit: '¡Un cliente más!', txt: 'Llega un cliente más a la fila.', ico: pic('mary', '🧑'), linea: '¡Llega un cliente más a la fila!' });
  // v3.78: cada nivel trae su gran encargo (ENCARGO); si el de antes sigue esperando, el nuevo llega al terminarlo
  const enc = encargoDeNivel(nv).map(i => datos({ t: 'obj', ...i }).nombre);
  if (enc.length) { const espera = nv === S.nivel && S.encargo < nv && S.pedidos.some(p => p && p.extra === 'encargo'), i = encargoDeNivel(nv)[0];
    t.push({ etq: 'Gran encargo', tit: enc.join(' y '), txt: espera ? 'Llega cuando termines el de ahora.' : 'Sin reloj: hazlo poco a poco.', ico: picDe({ t: 'obj', ...i }), linea: `Gran encargo: ${enc.join(' y ')}` }); }
  if (nv === ANTOJO.desde) t.push({ etq: 'Novedad', tit: 'Antojos', txt: 'Une una comida hasta la última y llegará alguien a comprarla.', ico: pic('icono_carita', '😋'), linea: 'Antojos: haz la última comida de una cadena y llegará alguien por ella' });
  if (nv === ESPECIAL_DESDE) t.push({ etq: 'Novedad', tit: 'Pedidos especiales', txt: 'Algunos clientes pagan con diamantes.', ico: pic('icono_diamante', '💎'), linea: 'Pedidos especiales que pagan 💎' });
  if (nv === MINI_DESDE) t.push({ etq: 'Minijuego', tit: 'Tesoros de la marea', txt: 'Gana gotas al servir y úsalas para unir piezas.', ico: pic('aviso_minijuego', '🐚'), linea: `¡Minijuego: Tesoros de la marea! 🐚 Une con las gotas ${iconoT('gota')} que ganas sirviendo` });
  if (nv === RESENA_DESDE) t.push({ etq: 'Novedad', tit: 'Reseñas', txt: 'Algunos clientes dejan reseñas. Llena la carita y gana cosas.', ico: pic('icono_carita', '😊'), linea: 'Reseñas 😊: llena la carita y gana cosas' });
  if (nv === AMISTAD.desde) t.push({ etq: 'Novedad', tit: 'La gente de la bahía', txt: 'Visítalos, hazles regalos y abre sus momentos.', ico: pic('amigos_boton', '💞'), linea: 'La gente de la bahía 💞: regalos, premios y momentos con cada quien' });
  if (nv === TURBO_DESDE) t.push({ etq: 'Novedad', tit: 'Turbo x2', txt: 'Los generadores sacan cosas 1 nivel más alto.', ico: pic('icono_energia', '⚡'), linea: 'Turbo x2 para los generadores ⚡' });
  if (nv === EVENTO.desde) t.push({ etq: 'Novedad', tit: 'Eventos', txt: 'Llegan visitas con premios y un recuerdo para tu cafetería.', ico: pic('ev_guagua', '🚌'), linea: 'Eventos: cada semana llegan visitas con premios 🎈' });
  if (nv === PRISA_DESDE) t.push({ etq: 'Novedad', tit: 'Clientes con prisa', txt: 'Pagan más, pero si tardas se van.', ico: icono('prisa'), linea: `Clientes con prisa ${iconoT('prisa')}: pagan más, pero si tardas se van` });
  if (MUEBLES_NIVEL[nv]) { const n = MUEBLES_NIVEL[nv].map(id => MUEBLES[id].nombre), que = n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1];   // v3.42
    t.push({ etq: 'Muebles nuevos', tit: '¡Muebles nuevos!', txt: `Ya puedes comprar ${que}.`, ico: icono('sofa'), linea: `¡Muebles nuevos! ${que}` }); }
  if (nv === TURBO4_DESDE) t.push({ etq: 'Novedad', tit: 'Turbo x4', txt: 'Los generadores sacan cosas 2 niveles más alto.', ico: pic('icono_energia', '⚡'), linea: 'Turbo x4 para los generadores ⚡⚡' });
  return t;
}
const novedadesDeNivel = nv => avisosDeNivel(nv).map(a => a.linea);
function dibujarFilaNivel() {
  pintarRetos();   // los botones de la semana y el concurso (js/retos.js)
  // Botón de la carita: la ronda de reseñas (el nivel se ve en el perfil)
  // Retos de la semana (v3.60, solo al unir): cuánto le queda a la semana y «!» si hay algo por cobrar
  const sem = $('tarjSemana'), sinSem = S.nivel < SEMANA_DESDE, hay = !sinSem && retosListos() > 0;
  sem.classList.toggle('bloq', sinSem); sem.classList.toggle('alerta', hay);
  poner('tarjSemanaT', sinSem ? `Nv ${SEMANA_DESDE}` : tiempoCorto(periodo(7).fin - Date.now())); poner('tarjSemanaN', hay ? '!' : '');
  const tb = $('turboBtn'), t = turboActual();
  tb.classList.toggle('bloq', S.nivel < TURBO_DESDE); tb.classList.toggle('x2', t === 2); tb.classList.toggle('x4', t === 4);
  poner('turboBtn', `x${t}`);  // apagado o bloqueado dice x1
  // Minijuego: reloj del evento y las gotas que tienes
  const bloq = S.nivel < MINI_DESDE; $('tarjMini').classList.toggle('bloq', bloq);
  if (bloq) { poner('tarjMiniT', `Nv ${MINI_DESDE}`); poner('tarjMiniN', ''); }
  else { const M = miniActual(), g = S.gotas || 0; poner('tarjMiniT', tiempoCorto(periodo(MINI_DIAS).fin - Date.now()));
    poner('tarjMiniN', M.fase > MINI_FASES.length || !g ? '' : g > 99 ? '99+' : g); }
  pintarEvento();   // el evento de ahora (js/eventos.js)
  // Pase de temporada: reloj y «!» si hay premios por cobrar
  const cobrarPase = porCobrarPase().length > 0;
  poner('tarjPaseT', tiempoCorto(periodo(PASE_DIAS).fin - Date.now()));
  poner('tarjPaseN', cobrarPase ? '!' : ''); $('tarjPase').classList.toggle('alerta', cobrarPase);
  // Ronda de reseñas en la carita: cuántas lleva; «súper» brilla mientras le queda tiempo; llena, avisa para cobrar
  const rb = $('nivelBtn'), R = S.res, abierta = S.nivel >= RESENA_DESDE;
  rb.classList.toggle('bloq', !abierta);
  if (!abierta) poner('nivelXP', `Nv ${RESENA_DESDE}`);
  else { const m = RESENA_META(R.r), llena = R.n >= m;
    rb.classList.toggle('super', superActiva() || (llena && !!R.supOk)); rb.classList.toggle('alerta', llena);
    rb.style.setProperty('--p', Math.min(100, Math.round(100 * R.n / m)) + '%');
    poner('nivelXP', `${Math.min(R.n, m)}/${m}`); }
  // Llena: la carita se ríe (se cambia solo cuando cambia, así no parpadea)
  const rie = abierta && R.n >= RESENA_META(R.r);
  if (rb.dataset.rie !== String(rie)) { rb.dataset.rie = rie; $('icoCarita').innerHTML = rie ? caritaRie() : pic('icono_carita', '😊'); }
  const fz = $('felizChip'), quedan = Math.ceil(((S.feliz || 0) - Date.now()) / 1000);
  fz.classList.toggle('ver', quedan > 0);
  if (quedan > 0) poner('felizT', `${Math.floor(quedan / 60)}:${String(quedan % 60).padStart(2, '0')}`);
}
// Camino de niveles: lo que trae cada uno de los próximos niveles
function abrirCamino() {
  const m = xpNecesaria(), pct = Math.min(100, Math.round(100 * S.xp / m));
  const filas = Array.from({ length: 8 }, (_, k) => S.nivel + 1 + k).map((nv, k) => {
    const regs = [[pic('icono_energia', '⚡'), '+' + ENERGIA_POR_NIVEL], [pic('icono_diamante', '💎'), '+' + DIAMANTES_POR_NIVEL], ...regalosDeNivel(nv).map(o => [picDe(o), ''])]
      .map(([h, n]) => `<span>${h}${n ? `<small>${n}</small>` : ''}</span>`).join('');
    const nov = novedadesDeNivel(nv).map(x => `<span class="nov">${x}</span>`).join('');
    return `<div class="paradaN${k ? '' : ' prox'}"><span class="est">${estrellaSVG}<b>${nv}</b></span><div class="regs">${k ? '' : `<div class="barraR"><i style="width:${pct}%"></i><b>${S.xp}/${m}</b></div>`}${regs}${nov}</div></div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>Camino de niveles</h2>
    <div class="sub">Nivel ${S.nivel} · faltan ${m - S.xp} ${xpT()} para el ${S.nivel + 1}</div>
    <div class="camino">${filas}</div>
    <div class="nota">La experiencia ${xpT()} se gana sirviendo pedidos y arreglando la cafetería.</div></div>`;
  $('panel').classList.add('ver');
  // v3.42: si no cabe (iPhone SE), se quitan niveles de abajo hasta que la ventana entre entera sin deslizar (quedan al menos 4)
  const p = $('panel'), cm = p.querySelector('.camino');
  while (p.scrollHeight > p.clientHeight && cm.children.length > 4) cm.lastElementChild.remove();
}
$('nivelBtn').addEventListener('click', () => { SON.toc(); if (S.nivel < RESENA_DESDE) return aviso(`Las reseñas 😊 llegan en el nivel ${RESENA_DESDE}`); abrirResenas(); });
