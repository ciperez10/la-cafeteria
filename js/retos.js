// La Cafetería · retos de la semana, concurso de cocina y regalo de nivel (v3.45).
// ---------- Botones redondos de estos tres eventos (#retosFila) ----------
// En el tablero van arriba a la izquierda, sobre las tarjetas de eventos; en la cafetería, debajo de la perrita.
// Cada uno lleva su relojito o su cuenta debajo y un «!» cuando hay algo para cobrar.

// ---------- Retos de la semana ----------
// La semana empieza el lunes (periodo(7)). Cada día se abre un grupo de 5 retos (SEMANA_RETOS); lo que se cuenta es de
// toda la semana (S.semana.c), así que un reto de un día que todavía no se abre puede estar ya cumplido: se cobra al abrirse.
// Cada reto da sus puntos (llenan la barra de premios, SEMANA_PREMIOS) y unas monedas.
function semanaActual() {
  const P = periodo(7);
  if (!S.semana || S.semana.id !== P.id) S.semana = { id: P.id, c: {}, hechos: [], pts: 0, cob: [], hoy: '' };
  const W = S.semana, hoy = claveDia();
  if (W.hoy !== hoy) { W.hoy = hoy; W.c.dias = (W.c.dias || 0) + 1; }   // «Entra N días»: cuenta una vez por día
  return W;
}
// Qué día de la semana es (0 = lunes … 6 = domingo): hasta ahí están abiertos
const diaSemana = () => 6 - Math.floor((periodo(7).fin - Date.now()) / 864e5);
// Suma a los retos (los mismos nombres que las metas del día, más 'resenas' y 'tareas')
function contarSemana(t, n = 1) {
  if (S.nivel < SEMANA_DESDE || !(n > 0)) return;
  const W = semanaActual(), antes = retosListos(); W.c[t] = (W.c[t] || 0) + n;
  if (retosListos() > antes) pintarRetos();
}
const retoHecho = (W, d, k) => W.hechos.includes(d * 10 + k);
const retoCumplido = (W, d, k) => { const [t, m] = SEMANA_RETOS[d][k]; return (W.c[t] || 0) >= m; };
// Cuántos retos abiertos se pueden cobrar ya, y cuántos premios de la barra
function retosListos() {
  if (S.nivel < SEMANA_DESDE) return 0;
  const W = semanaActual(), hasta = diaSemana(); let n = 0;
  for (let d = 0; d <= hasta; d++) SEMANA_RETOS[d].forEach((_, k) => { if (!retoHecho(W, d, k) && retoCumplido(W, d, k)) n++; });
  return n + SEMANA_PREMIOS.filter((p, k) => W.pts >= p.pts && !W.cob.includes(k)).length;
}
let diaVisto = -1;   // el día que se está mirando en la ventana (al abrir, hoy)
function abrirSemana(d = diaSemana(), desdePts) {
  const W = semanaActual(), hoy = diaSemana(), fin = SEMANA_PREMIOS[SEMANA_PREMIOS.length - 1].pts; diaVisto = d;
  const premios = SEMANA_PREMIOS.map((p, k) => { const ya = W.cob.includes(k), puede = W.pts >= p.pts && !ya;
    return `<button class="sPremio${ya ? ' ya' : ''}${puede ? ' puede' : ''}" data-sp="${k}" style="left:${(p.pts / fin * 100).toFixed(1)}%">${picsPremio(p.premio).slice(0, 1).map(([h]) => h).join('')}<b>${p.pts}</b></button>`; }).join('');
  // v3.46 (video del original): las cobradas bajan al final
  const orden = SEMANA_RETOS[d].map((_, k) => k).sort((a, b) => retoHecho(W, d, a) - retoHecho(W, d, b) || a - b);
  const filas = orden.map(k => { const [t, m, pts] = SEMANA_RETOS[d][k];
    const n = Math.min(m, W.c[t] || 0), hecho = retoHecho(W, d, k), listo = !hecho && n >= m && d <= hoy;
    return `<div class="sReto${hecho ? ' hecho' : ''}${listo ? ' listo' : ''}${d > hoy ? ' cerrado' : ''}" data-rk="${k}"><span class="sIco">${picReto(t)}</span>
      <div class="sTxt"><b>${SEMANA_TXT[t](m)}</b><span class="barraR"><i style="width:${Math.round(n / m * 100)}%"></i><b>${n}/${m}</b></span></div>
      ${hecho ? `<span class="sOk">${icono('tarea_lista')}</span>` : listo ? `<button class="cobrar" data-sr="${k}">${icono('medalla')}+${pts}</button>`
        : `<span class="sPts">${d > hoy ? icono('candado') : ''}${icono('medalla')}<b>+${pts}</b></span>`}</div>`; }).join('');
  const dias = SEMANA_RETOS.map((_, k) => { const hay = k <= hoy && SEMANA_RETOS[k].some((x, j) => !retoHecho(W, k, j) && retoCumplido(W, k, j));
    return `<button class="sDia${k === d ? ' on' : ''}${k > hoy ? ' cerrado' : ''}" data-sd="${k}">Día<b>${k + 1}</b>${k > hoy ? icono('candado') : hay ? '<i>!</i>' : ''}</button>`; }).join('');
  $('panel').innerHTML = `<div class="caja semanaV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('semana', 'Retos de la semana')}${arteV('semana')}
    <div class="sReloj">${iconoT('cronometro')} ${tiempoCorto(periodo(7).fin - Date.now())}</div>
    <div class="sBarra"><span class="sPts0">${icono('medalla')}<b>${desdePts ?? W.pts}</b></span><div class="sTubo"><i style="width:${Math.min(100, (desdePts ?? W.pts) / fin * 100).toFixed(1)}%"></i>${premios}</div></div>
    <div class="sRetos">${filas}</div><div class="sDias">${dias}</div></div>`;
  $('panel').classList.add('ver');
  // Desde los puntos de antes: la barra se llena despacito y el número cuenta hasta los de ahora
  if (desdePts != null && desdePts !== W.pts) {
    const tubo = $('panel').querySelector('.sTubo>i'), num = $('panel').querySelector('.sPts0 b'), t0 = performance.now();
    requestAnimationFrame(() => { tubo.style.width = Math.min(100, W.pts / fin * 100).toFixed(1) + '%'; });
    const paso = t => { const u = Math.min(1, (t - t0) / 650); num.textContent = Math.round(desdePts + (W.pts - desdePts) * u); if (u < 1 && num.isConnected) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  }
}
// Dónde está cada fila (para moverlas suave al reordenar)
const filasSemana = () => new Map([...$('panel').querySelectorAll('.sReto[data-rk]')].map(f => [f.dataset.rk, f.getBoundingClientRect().top]));
// La recién cobrada (cobrada = su clave) no cruza por encima de las otras: aparece abajo creciendo cuando las demás ya subieron
function moverFilas(antes, cobrada) {
  $('panel').querySelectorAll('.sReto[data-rk]').forEach(f => {
    if (f.dataset.rk === String(cobrada)) return f.animate([{ opacity: 0, scale: '.9 .3' }, { opacity: 1, scale: '1.03 1.05', offset: .7 }, { opacity: 1, scale: '1 1' }], { duration: 380, delay: 260, easing: 'ease-out', fill: 'backwards' });
    const t0 = antes.get(f.dataset.rk); if (t0 == null) return;
    const dy = t0 - f.getBoundingClientRect().top;
    if (Math.abs(dy) > 1) f.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 460, easing: 'cubic-bezier(.3,.8,.3,1)' });
  });
}
// Dibujo de cada tipo de reto
const picReto = t => t === 'dias' ? icono('llamita') : t === 'sobres' ? sobreP() : t === 'cromos' ? pic('icono_libro', '📖') : t === 'resenas' ? pic('icono_carita', '😊') : t === 'tareas' ? icono('tarea_lista')
  : t === 'caritas' ? xpIco() : pic(...METAS[t].pic);
function cobrarReto(k, el) {
  const W = semanaActual(), d = diaVisto, [, , pts] = SEMANA_RETOS[d][k];
  if (retoHecho(W, d, k) || !retoCumplido(W, d, k) || d > diaSemana()) return;
  const antesPts = W.pts; W.hechos.push(d * 10 + k); W.pts += pts;
  const r = el.getBoundingClientRect(), mon = pts * 2; S.monedas += mon;
  chispas(-1, r); recursoVuela('monedas', mon, r); SON.une(); guardar(); pintarRetos();
  // v3.46 (video del original): la fila se pone verde, la medalla vuela a los puntos y después la fila baja al final
  el.disabled = true; el.closest('.sReto')?.classList.add('cobrando');
  const meta = $('panel').querySelector('.sPts0');
  if (meta) vuela(icono('medalla'), r, meta.getBoundingClientRect(), { dur: 480, arco: 50, tam: 30 });
  setTimeout(() => {
    if (!$('panel').classList.contains('ver') || !$('panel').querySelector('.semanaV') || diaVisto !== d) return;
    const antes = filasSemana(); abrirSemana(d, antesPts); moverFilas(antes, k);
    $('panel').querySelector('.sPts0')?.animate([{ scale: '1' }, { scale: '1.3' }, { scale: '1' }], { duration: 320, easing: 'ease-out' });
  }, 480);
}
function cobrarPremioSemana(k, el) {
  const W = semanaActual(), p = SEMANA_PREMIOS[k];
  if (!p || W.pts < p.pts || W.cob.includes(k)) return;
  W.cob.push(k); darPremio(p.premio);
  const queda = premioVuela(p.premio, el.getBoundingClientRect());
  chispas(-1, el.getBoundingClientRect()); SON.nivel(); guardar(); dibujar(); abrirSemana(diaVisto); pintarRetos();
  if (queda) aviso(`¡Premio de la semana!<br>${queda}`);
}

// ---------- Concurso de cocina ----------
// Cada CONCURSO.dias días: los primeros CONCURSO.juega se compite (cada pedido servido suma un punto por cosa) contra 4
// clientes que también cocinan; el último día se descansa («¡Muy pronto!» con su reloj). Los puntos de los rivales no se
// guardan: salen del número del concurso y de la hora (siempre los mismos), así que crecen solos mientras tanto.
function tramoConcurso(id = periodo(CONCURSO.dias).id) {
  const fin = new Date(INICIO_EVENTOS); fin.setDate(fin.getDate() + (id + 1) * CONCURSO.dias);
  const ini = new Date(fin); ini.setDate(ini.getDate() - CONCURSO.dias);
  const cierra = new Date(ini); cierra.setDate(cierra.getDate() + CONCURSO.juega);
  return { id, ini: +ini, cierra: +cierra, fin: +fin };
}
const concursoAbierto = () => { const T = tramoConcurso(), a = Date.now(); return a >= T.ini && a < T.cierra; };
// Azar fijo: el mismo número da siempre lo mismo
const azarFijo = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
// Los puntos de un rival a esta hora: una suma de horas con más o menos ganas (de noche, poquito)
function puntosRival(T, r) {
  const horas = CONCURSO.juega * 24, hecho = Math.max(0, Math.min(horas, (Math.min(Date.now(), T.cierra) - T.ini) / 36e5));
  const meta = CONCURSO.rivales[r].meta * (.85 + azarFijo(T.id * 7 + r) * .3) * Math.min(1.6, .55 + S.nivel / 30);
  let total = 0, va = 0;
  for (let h = 0; h < horas; h++) {
    const hora = (h + 24) % 24, ganas = (hora < 7 ? .15 : 1) * (.4 + azarFijo(T.id * 1000 + r * 100 + h) * 1.2);
    total += ganas; if (h < Math.floor(hecho)) va += ganas; else if (h < hecho) va += ganas * (hecho - h);
  }
  return Math.round(meta * va / total);
}
function concursoDe(T = tramoConcurso()) {
  let C = S.concurso;
  // Terminado (llegó la hora de cerrar, o ya empezó otro): queda fijo tu lugar, para cobrarlo (resultadoConcurso). Sin puntos no hay premio
  if (C && C.pts > 0 && !C.cob && !C.fin && (C.id !== T.id || Date.now() >= T.cierra)) C.fin = tablaConcurso(tramoConcurso(C.id), C.pts).lugar;
  // Uno nuevo empieza cuando el de antes ya se cobró (o no tenía puntos)
  if (!C || (C.id !== T.id && (C.cob || !C.pts))) C = S.concurso = { id: T.id, pts: 0 };
  return C;
}
const concursoPorCobrar = () => { const C = S.nivel >= CONCURSO.desde && concursoDe(); return !!(C && C.fin && !C.cob); };
// Tabla del concurso: tú y los rivales, del primero al último; lugar = el tuyo (1 a 5)
function tablaConcurso(T, pts = S.concurso ? S.concurso.pts : 0) {
  const filas = [{ yo: true, pts, nom: S.perfil.nombre || 'Tú', id: (AVATARES[S.perfil.avatar] || JUGADORA).id },
    ...CONCURSO.rivales.map((x, r) => ({ pts: puntosRival(T, r), nom: CLIENTES.find(c => c.id === x.id).nombre, id: x.id }))];
  filas.sort((a, b) => b.pts - a.pts || (a.yo ? -1 : b.yo ? 1 : 0));
  return { filas, lugar: filas.findIndex(f => f.yo) + 1 };
}
// Al servir un pedido: un punto por cada cosa (los pedidos especiales y con prisa, uno más)
function puntosConcurso(p, band) {
  if (S.nivel < CONCURSO.desde || !concursoAbierto()) return;
  const C = concursoDe(); if (C.fin) return;
  const n = p.items.length + (p.especial || p.prisa ? 1 : 0);
  C.pts += n;
  const b = $('concursoBtn');
  if (band && b.getBoundingClientRect().width) vuela(icono('medalla'), band, b.getBoundingClientRect(), { tam: 22, grande: 1.3, chico: .8, arco: 40, dur: 600, retraso: 500 })
    .then(() => { b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); });
}
const lugarTxt = n => `${n}.º`;
function abrirConcurso() {
  const T = tramoConcurso(), C = concursoDe(T);
  if (concursoPorCobrar()) return resultadoConcurso();
  if (!concursoAbierto()) {
    $('panel').innerHTML = `<div class="caja concursoV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('concurso', 'Concurso de cocina')}${arteV('concurso')}
      <div class="cEscena"><span class="cQuien">${pic(CONCURSO.rivales[0].id, '👵')}</span><div class="globo">¿Quién cocina más rico? ¡Ya viene el concurso!</div></div>
      <div class="cEmpieza">Empieza en <b>${iconoT('cronometro')} ${tiempoCorto(T.fin - Date.now())}</b></div><div class="cPronto">¡Muy pronto!</div></div>`;
    return $('panel').classList.add('ver');
  }
  const tb = tablaConcurso(T), filas = tb.filas.map((f, k) => `<div class="cFila${f.yo ? ' yo' : ''}"><span class="cLugar l${k + 1}">${k + 1}</span>
    <span class="cFoto">${pic(f.id, '🙂')}</span><b class="cNom">${f.nom}</b><span class="cPts">${icono('medalla')}<b>${f.pts}</b></span>
    <span class="cPremio">${picsPremio(CONCURSO.premios[k]).slice(0, 2).map(([h, q]) => `<span>${h}<small>${q}</small></span>`).join('')}</span></div>`).join('');
  $('panel').innerHTML = `<div class="caja concursoV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('concurso', 'Concurso de cocina')}${arteV('concurso')}
    <div class="sub">Sirve pedidos: cada cosa es un punto ${iconoT('medalla')}. ¡Quedan ${tiempoCorto(T.cierra - Date.now())}!</div>
    <div class="cTabla">${filas}</div><div class="nota">Vas de ${lugarTxt(tb.lugar)}. Los premios se cobran al terminar.</div></div>`;
  $('panel').classList.add('ver');
}
// Terminó: tu lugar, tu premio y «Cobrar»
function resultadoConcurso() {
  const C = S.concurso, k = C.fin - 1, p = CONCURSO.premios[k];
  $('panel').innerHTML = `<div class="caja concursoV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('concurso', '¡Terminó el concurso!')}${arteV('concurso')}
    <div class="cFinal"><span class="cCopa l${C.fin}">${icono('copa')}<b>${lugarTxt(C.fin)}</b></span>
    <div>${C.fin === 1 ? '¡Ganaste! Tu comida fue la más rica.' : `Quedaste de ${lugarTxt(C.fin)} con ${C.pts} puntos.`}</div></div>
    <div class="regalos">${picsPremio(p).map(([h, q]) => `<div class="nvPremio">${h}<b>${q || '×1'}</b></div>`).join('')}</div>
    <button class="ajuste" data-cc="1">Cobrar</button></div>`;
  $('panel').classList.add('ver');
}
function cobrarConcurso(el) {
  const C = S.concurso; if (!C || !C.fin || C.cob) return;
  const p = CONCURSO.premios[C.fin - 1]; C.cob = true; darPremio(p);
  const queda = premioVuela(p, el.getBoundingClientRect());
  $('panel').classList.remove('ver'); SON.nivel(); concursoDe(); guardar(); dibujar(); pintarRetos();
  if (queda) aviso(`¡Premio del concurso!<br>${queda}`);
}

// ---------- Regalo de nivel ----------
// Un regalo con candado que se abre al llegar al nivel que dice (REGALO_NIVEL). S.regNv = cuántos ya se abrieron.
const regaloNv = () => REGALO_NIVEL[S.regNv || 0];
function abrirRegaloNv() {
  const g = regaloNv(); if (!g) return;
  const listo = S.nivel >= g.nv;
  $('panel').innerHTML = `<div class="caja regaloNvV${listo ? ' listo' : ''}"><button class="cerrar" title="Cerrar">✕</button>${tituloV('regalonv', '¡Regalo de nivel!')}${arteV('regalonv')}
    <div class="rEscena"><div class="rayos"></div>${pic('caja_sorpresa', '🎁')}${listo ? '' : `<span class="rCandado">${icono('candado')}</span><i class="cadena c1"></i><i class="cadena c2"></i>`}</div>
    <div class="regalos">${picsPremio(g.premio).map(([h, q]) => `<div class="nvPremio">${h}<b>${q || '×1'}</b></div>`).join('')}</div>
    <div class="sub">${listo ? '¡Ya llegaste al nivel ' + g.nv + '! Ábrelo.' : `¡Sube al nivel <b>${g.nv}</b> para abrirlo!`}</div>
    <button class="ajuste${listo ? '' : ' gris'}" data-rn="1">${listo ? '¡Abrir!' : 'OK'}</button></div>`;
  $('panel').classList.add('ver');
}
function tomarRegaloNv(el) {
  const g = regaloNv();
  if (!g || S.nivel < g.nv) return $('panel').classList.remove('ver');
  S.regNv = (S.regNv || 0) + 1; darPremio(g.premio);
  const r = $('panel').querySelector('.rEscena').getBoundingClientRect(), queda = premioVuela(g.premio, r);
  const est = document.createElement('div'); est.className = 'estallido'; est.style.left = r.left + r.width / 2 + 'px'; est.style.top = r.top + r.height / 2 + 'px';
  document.body.appendChild(est); setTimeout(() => est.remove(), 600);
  $('panel').classList.remove('ver'); SON.nivel(); guardar(); dibujar(); pintarRetos();
  if (queda) avisoLuego(`¡Regalo de nivel!<br>${queda}<br>Está en tu caja de regalos 🎁`);
}

// ---------- Los tres botones ----------
function pintarRetos() {
  const f = $('retosFila'); if (!f) return;
  pintarAlbum();
  // Los dibujos de los botones, una sola vez
  if (!f.dataset.listo) { f.dataset.listo = 1; $('concursoBtn').querySelector('.ico').innerHTML = icono('copa');
    $('regaloNvBtn').querySelector('.ico').innerHTML = pic('caja_sorpresa', '🎁') + icono('candado', 'candado'); }
  // Retos de la semana
  const sb = $('semanaBtn'), sOk = S.nivel >= SEMANA_DESDE;
  sb.hidden = !sOk;
  if (sOk) { const n = retosListos(); sb.classList.toggle('alerta', n > 0);
    poner('semanaBtnT', n ? '¡Cobra!' : tiempoCorto(periodo(7).fin - Date.now())); poner('semanaBtnD', String(diaSemana() + 1)); }
  // Concurso
  const cb = $('concursoBtn'), cOk = S.nivel >= CONCURSO.desde;
  cb.hidden = !cOk;
  if (cOk) { const T = tramoConcurso(), C = concursoDe(T), abierto = concursoAbierto();
    const cobra = concursoPorCobrar(); cb.classList.toggle('alerta', cobra); cb.classList.toggle('pronto', !abierto && !cobra);
    poner('concursoBtnT', cobra ? '¡Cobra!' : abierto ? tiempoCorto(T.cierra - Date.now()) : tiempoCorto(T.fin - Date.now()));
    poner('concursoBtnN', abierto && !cobra ? lugarTxt(tablaConcurso(T).lugar) : ''); }
  // Regalo de nivel
  const rb = $('regaloNvBtn'), g = regaloNv();
  rb.hidden = !g;
  if (g) { rb.classList.toggle('alerta', S.nivel >= g.nv); poner('regaloNvBtnT', S.nivel >= g.nv ? '¡Ábrelo!' : `Nv ${g.nv}`); }
}
$('retosFila').addEventListener('click', e => {
  const b = e.target.closest('.retoB'); if (!b) return;
  SON.toc();
  if (b.id === 'semanaBtn') abrirSemana(); else if (b.id === 'concursoBtn') abrirConcurso();
  else if (b.id === 'albumBtn') { if (S.album.sobres) abrirSobre(() => abrirAlbum()); else abrirAlbum(); }
  else abrirRegaloNv();
});
$('panel').addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-sd]')) { SON.toc(); abrirSemana(+t.closest('[data-sd]').dataset.sd); }
  else if (t.closest('[data-sr]')) cobrarReto(+t.closest('[data-sr]').dataset.sr, t.closest('[data-sr]'));
  else if (t.closest('[data-sp]')) cobrarPremioSemana(+t.closest('[data-sp]').dataset.sp, t.closest('[data-sp]'));
  else if (t.closest('[data-cc]')) cobrarConcurso(t.closest('[data-cc]'));
  else if (t.closest('[data-rn]')) tomarRegaloNv(t.closest('[data-rn]'));
});
