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
  if (nv === FESTIVAL.horno) t.push({ etq: 'Festival', tit: 'Horno de Majo', txt: 'Sirve pedidos y usa los guantes para hornear.', ico: pic('fest_guante','🧤'), linea: 'Horno de Majo y retos del festival' });
  if (nv === FESTIVAL.rio) t.push({ etq: 'Festival', tit: 'Río de los faroles', txt: 'Reúne barquitos y gana boletos para la ruleta.', ico: pic('fest_cauce','⛵'), linea: 'Río de los faroles y ruleta' });
  if (nv === FESTIVAL.isla) t.push({ etq: 'Festival', tit: 'Camino al faro', txt: 'Los rayos de la isla se recargan cada 3 minutos.', ico: pic('fest_mapa','🗺️'), linea: 'Camino al faro y mochila' });
  if (nv === PRISA_DESDE) t.push({ etq: 'Novedad', tit: 'Clientes con prisa', txt: 'Pagan más, pero si tardas se van.', ico: icono('prisa'), linea: `Clientes con prisa ${iconoT('prisa')}: pagan más, pero si tardas se van` });
  if (MUEBLES_NIVEL[nv]) { const n = MUEBLES_NIVEL[nv].map(id => MUEBLES[id].nombre), que = n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1];   // v3.42
    t.push({ etq: 'Muebles nuevos', arriba: 'Ya los puedes comprar', tit: '¡Muebles nuevos!', txt: `${que}.`, ico: icono('sofa'), linea: `¡Muebles nuevos! ${que}` }); }
  if (nv === TURBO4_DESDE) t.push({ etq: 'Novedad', tit: 'Turbo x4', txt: 'Los generadores sacan cosas 2 niveles más alto.', ico: pic('icono_energia', '⚡'), linea: 'Turbo x4 para los generadores ⚡⚡' });
  return t;
}
const novedadesDeNivel = nv => avisosDeNivel(nv).map(a => a.linea);
// Dibujo compartido entre el mapa y Unir. Solo la tarjetita del tablero enseña la barra de avance.
function tarjetaBahia(b, dibujo, dato, avance = 0, ficha = '') {
  if (b.dataset.dibujo !== dibujo) {
    b.dataset.dibujo = dibujo;
    b.querySelector(':scope > .pic')?.remove();
    b.querySelector('.saldoU')?.remove();
    b.insertAdjacentHTML('afterbegin', pic('icono_bahia_' + dibujo, '✨') + `<span class="saldoU">${ficha}<b id="${b.id}Dato"></b></span>`);
  }
  poner(b.id + 'Dato', dato);
  const valor = Math.min(100, Math.round(avance * 100)) + '%';
  if (b.style.getPropertyValue('--avance') !== valor) b.style.setProperty('--avance', valor);
}
function dibujarFilaNivel() {
  pintarPrestigio();
  pintarRetos();   // los botones de la semana y el concurso (js/retos.js)
  // Botón de la carita: la ronda de reseñas (el nivel se ve en el perfil)
  // Retos de la semana (v3.60, solo al unir): cuánto le queda a la semana y «!» si hay algo por cobrar
  const sem = $('tarjSemana'), sinSem = S.nivel < SEMANA_DESDE, hay = !sinSem && retosListos() > 0;
  sem.classList.toggle('bloq', sinSem); sem.classList.toggle('alerta', hay);
  poner('tarjSemanaT', sinSem ? `Nv ${SEMANA_DESDE}` : tiempoCorto(periodo(7).fin - Date.now())); poner('tarjSemanaN', hay ? '!' : '');
  const pts = sinSem ? 0 : S.semana.pts, prox = SEMANA_PREMIOS.find(x => x.pts > pts)?.pts;
  tarjetaBahia(sem, 'semana', sinSem ? 'Metas' : prox ? pts + '/' + prox : '✓', sinSem ? 0 : prox ? pts / prox : 1);
  const tb = $('turboBtn'), t = turboActual();
  tb.classList.toggle('bloq', S.nivel < TURBO_DESDE); tb.classList.toggle('x2', t === 2); tb.classList.toggle('x4', t === 4);
  poner('turboBtn', `x${t}`);  // apagado o bloqueado dice x1
  // Minijuego: reloj del evento y las gotas que tienes
  const bloq = S.nivel < MINI_DESDE; $('tarjMini').classList.toggle('bloq', bloq);
  if (bloq) { poner('tarjMiniT', `Nv ${MINI_DESDE}`); poner('tarjMiniN', ''); }
  else { const M = miniActual(), g = S.gotas || 0; poner('tarjMiniT', tiempoCorto(periodo(MINI_DIAS).fin - Date.now()));
    poner('tarjMiniN', M.fase > MINI_FASES.length || !g ? '' : g > 99 ? '99+' : g); }
  tarjetaBahia($('tarjMini'), !bloq && S.mini && temaMarea() === 'mar_n' ? 'mar_n8' : 'mini', bloq ? 'Gotas' : '×' + (S.gotas || 0), 0, icono('gota'));
  pintarEvento();   // el evento de ahora (js/eventos.js)
  // Pase de temporada: reloj y «!» si hay premios por cobrar
  const cobrarPase = porCobrarPase().length > 0;
  const nvP = escalonPase(), ptsP = paseActual().pts % costoPase();
  tarjetaBahia($('tarjPase'), 'pase' + FEST.traje(), nvP === PASE.length ? '✓' : ptsP + '/' + costoPase(), nvP === PASE.length ? 1 : ptsP / costoPase());
  if (!$('paqueteBtn').hidden) tarjetaBahia($('paqueteBtn'), 'oferta' + FEST.traje(), '');
  poner('tarjPaseT', tiempoCorto(periodo(PASE_DIAS).fin - Date.now()));
  poner('tarjPaseN', cobrarPase ? '!' : ''); $('tarjPase').classList.toggle('alerta', cobrarPase);
  // Ronda de reseñas en la carita: cuántas lleva; «súper» brilla mientras le queda tiempo; llena, avisa para cobrar
  const rb = $('nivelBtn'), R = S.res, abierta = S.nivel >= RESENA_DESDE;
  rb.classList.toggle('bloq', !abierta);
  if (!abierta) rb.title = `Reseñas desde el nivel ${RESENA_DESDE}`;
  else { const m = RESENA_META(R.r), llena = R.n >= m;
    rb.classList.toggle('super', superActiva() || (llena && !!R.supOk)); rb.classList.toggle('alerta', llena);
    rb.style.setProperty('--p', Math.min(100, Math.round(100 * R.n / m)) + '%');
    rb.title = llena ? 'Reseñas completas. Toca para cobrar' : `Reseñas · ${R.n} de ${m}`; }
  rb.setAttribute('aria-label', rb.title);
  // Llena: la carita se ríe (se cambia solo cuando cambia, así no parpadea)
  const rie = abierta && R.n >= RESENA_META(R.r);
  if (rb.dataset.rie !== String(rie)) { rb.dataset.rie = rie; $('icoCarita').innerHTML = rie ? caritaRie() : pic('icono_carita', '😊'); }
  const fz = $('felizChip'), quedan = Math.ceil(((S.feliz || 0) - Date.now()) / 1000);
  fz.classList.toggle('ver', quedan > 0);
  if (quedan > 0) poner('felizT', `${Math.floor(quedan / 60)}:${String(quedan % 60).padStart(2, '0')}`);
}
// Camino de niveles (v3.89, dibujos del dueño, css/camino.css): el caminito de piedras sube hasta el faro. Cada claro es un nivel de los que vienen, con lo que trae;
// tu carita va saltando por las piedras hasta donde llevas la experiencia
const CA_PIEDRAS = [[.43, .915], [.4, .872], [.35, .833], [.285, .79]];   // del nivel de ahora al que sigue, en partes del dibujo
function abrirCamino() {
  const m = xpNecesaria(), pct = Math.min(100, Math.round(100 * S.xp / m)), nv0 = S.nivel + 1;
  const claro = nv => {
    const avisos = avisosDeNivel(nv), dib = h => h.match(/src="([^"]+)/)?.[1] || h, vistos = new Set(), unaVez = h => !vistos.has(dib(h)) && vistos.add(dib(h));   // el mismo dibujo sale una sola vez
    const regs = regalosDeNivel(nv).map(o => picDe(o)).filter(unaVez).map(h => `<span>${h}</span>`).join('');
    if (nv === nv0) return `<div class="barraR"><i style="width:${pct}%"></i><b>${nv <= FIN_BIENVENIDA ? '<span class="caCofre">' + regaloBahia() + '</span>' : ''}${S.xp}/${m}</b></div><div class="regs"><span>${pic('icono_energia', '⚡')}<b>+${ENERGIA_POR_NIVEL}</b></span><span>${pic('icono_diamante', '💎')}<b>+${DIAMANTES_POR_NIVEL}</b></span>${regs}</div>
      ${avisos.slice(0, 2).map(a => `<div class="nov">${a.ico}<b>${a.tit}</b></div>`).join('')}`;
    return `<div class="regs">${regs}${avisos.filter(a => unaVez(a.ico)).map(a => `<span>${a.ico}</span>`).join('')}</div>${avisos.length ? `<div class="nov"><b>${avisos[0].tit}</b></div>` : ''}`;
  };
  const v = abrirLugar('camino', 'caminoV', ['camino_1', 'Camino de niveles'], `<div class="caVista">` + Array.from({ length: 5 }, (_, k) => nv0 + k).map((nv, k) =>
    `<div class="caClaro c${k + 1}">${claro(nv)}</div><span class="caPie p${k + 1}${k ? '' : ' prox'}">${pz(k ? 'camino_3' : 'camino_2')}<b>${nv}</b></span>`).join('') +
    `<div class="caBase">${pz('camino_5')}<div><span>Faltan <b>${m - S.xp}</b> ${xpT()}<br>para el nivel ${nv0}</span></div></div></div>`,
    `<div class="caVista"><i class="caFaro"></i><i class="caFaro b"></i>${pz('camino_6', 'caNube n1')}${pz('camino_6', 'caNube n2')}</div><span class="caPie p0">${pz('camino_4')}<b>${S.nivel}</b></span><span class="caYo">${fotoRanking({ foto: S.perfil.avatar })}</span>`);
  // La carita sube de piedra en piedra hasta donde va la experiencia
  const yo = v.querySelector('.caYo'), al = ESC_AN * LUGAR.camino.al / 864, fin = pct / 100 * (CA_PIEDRAS.length - 1) * .6, hasta = Math.floor(fin), P = CA_PIEDRAS.slice(0, hasta + 1), a = CA_PIEDRAS[hasta], b = CA_PIEDRAS[hasta + 1];
  if (b && fin > hasta) P.push([a[0] + (b[0] - a[0]) * (fin - hasta), a[1] + (b[1] - a[1]) * (fin - hasta)]);
  const [x, y] = P.at(-1); yo.style.left = x * ESC_AN + 'px'; yo.style.top = y * al + 'px';
  if (P.length > 1) animaP(yo, P.flatMap(([px, py], k) => { const q = [(px - x) * ESC_AN, (py - y) * al], s = P[k + 1]; return [{ translate: `${q[0]}px ${q[1]}px` }, ...(s ? [{ translate: `${(q[0] + (s[0] - x) * ESC_AN) / 2}px ${(q[1] + (s[1] - y) * al) / 2 - 26}px` }] : [])]; }), 420 * (P.length - 1), { delay: 620, fill: 'backwards', easing: 'ease-in-out' });
}
$('nivelBtn').addEventListener('click', () => { SON.toc(); if (S.nivel < RESENA_DESDE) return aviso(`Las reseñas 😊 llegan en el nivel ${RESENA_DESDE}`); abrirResenas(); });
