// La Cafetería · retos de la semana y concurso de cocina (v3.45; v3.49: el concurso es el ranking de las cuentas por nivel y ya no hay regalo de nivel).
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
// Lo que dice el anfitrión de la semana (v3.55): si hay retos para cobrar, lo avisa; si no, su frase de HEROES
function listosSemana(W, hoy) {
  let n = 0; for (let d = 0; d <= hoy; d++) SEMANA_RETOS[d].forEach((_, k) => { if (!retoHecho(W, d, k) && retoCumplido(W, d, k)) n++; });
  return n === 1 ? '¡Tienes un reto listo para cobrar!' : n > 1 ? `¡Tienes ${n} retos listos para cobrar!` : '';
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
  $('panel').innerHTML = `<div class="caja semanaV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('semana', 'Retos de la semana')}${heroeV('semana', listosSemana(W, hoy))}
    <div class="sReloj">${iconoT('cronometro')} ${tiempoCorto(periodo(7).fin - Date.now())}</div>
    <div class="sBarra"><span class="sPts0">${icono('medalla')}<b>${desdePts ?? W.pts}</b></span><div class="sTubo"><i style="width:${Math.min(100, (desdePts ?? W.pts) / fin * 100).toFixed(1)}%"></i>${premios}</div></div>
    <div class="sRetos deslizaH">${filas}</div><div class="sDias">${dias}</div></div>`;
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

// ---------- Concurso de cocina (v3.49: ranking de las cuentas por nivel) ----------
// Pedido del dueño: «básicamente será un ranking … según cada cuenta que tengamos registro, los lugares se medirán por el nivel».
// La lista sale de la nube (GET /ranking: nombre, foto y nivel del perfil de cada cuenta, nunca el correo). Tu fila va con tu nivel
// de este aparato (la nube puede ir atrás); sin cuenta o sin internet sales tú solita con un aviso.
let rankingNube = null, pidiendoRanking = false;   // { t, filas: [{ id, nom, foto, nv }] }
function pedirRanking(luego) {
  if (!NUBE_URL || pidiendoRanking || (rankingNube && Date.now() - rankingNube.t < 120000)) return;
  pidiendoRanking = true;
  fetch(NUBE_URL + '/ranking', { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject())
    .then(d => { rankingNube = { t: Date.now(), filas: Array.isArray(d.filas) ? d.filas : [] }; pintarRetos(); if (luego) luego(); })
    .catch(() => {}).finally(() => { pidiendoRanking = false; });
}
const conCuenta = () => !!(nube && nube.token);
// La tabla: las cuentas de la nube con la tuya al día, de más nivel a menos; lugar = el tuyo
function tablaConcurso() {
  const yo = { yo: true, id: S.perfil.id, nom: S.perfil.nombre || 'Tú', foto: S.perfil.avatar, nv: S.nivel };
  const filas = (rankingNube ? rankingNube.filas : []).filter(f => !(conCuenta() && f.id === S.perfil.id)).map(f => ({ ...f }));
  filas.push(yo); filas.sort((a, b) => b.nv - a.nv || (a.yo ? -1 : b.yo ? 1 : 0));
  return { filas, lugar: filas.indexOf(yo) + 1 };
}
const lugarTxt = n => `${n}.º`;
const fotoRanking = f => pic((AVATARES[f.foto] || JUGADORA).id, '🙂');
function abrirConcurso() {
  if (S.concurso && S.concurso.fin && !S.concurso.cob) return resultadoConcurso();   // un premio del concurso de antes sin cobrar
  const tb = tablaConcurso(), filas = tb.filas.map((f, k) => `<div class="cFila${f.yo ? ' yo' : ''}"><span class="cLugar l${Math.min(k + 1, 4)}">${k + 1}</span>
    <span class="cFoto">${fotoRanking(f)}</span><b class="cNom">${String(f.nom).replace(/</g, '&lt;')}${f.yo ? ' <small>(tú)</small>' : ''}</b><span class="cNv">Nv <b>${f.nv}</b></span></div>`).join('');
  const nota = !NUBE_URL ? '' : !conCuenta() ? 'Entra con tu cuenta (Perfil › Ajustes) para salir en el ranking.' : !rankingNube ? 'Sin internet: no se ven las demás.' : `Vas de ${lugarTxt(tb.lugar)}. ¡Sube de nivel para pasar adelante!`;
  $('panel').innerHTML = `<div class="caja concursoV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('concurso', 'Concurso de cocina')}${arteV('concurso')}
    <div class="sub">Gana quien tenga más nivel ${iconoT('copa')}</div>
    <div class="cTabla">${filas}</div><div class="nota">${nota}</div></div>`;
  $('panel').classList.add('ver');
}
// Partidas de antes (v3.45–3.48) con un premio del concurso viejo sin cobrar: se cobra una vez y listo
function resultadoConcurso() {
  const C = S.concurso, p = CONCURSO_VIEJO[C.fin - 1] || CONCURSO_VIEJO[4];
  $('panel').innerHTML = `<div class="caja concursoV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('concurso', '¡Terminó el concurso!')}${arteV('concurso')}
    <div class="cFinal"><span class="cCopa l${Math.min(C.fin, 4)}">${icono('copa')}<b>${lugarTxt(C.fin)}</b></span>
    <div>${C.fin === 1 ? '¡Ganaste! Tu comida fue la más rica.' : `Quedaste de ${lugarTxt(C.fin)}.`}</div></div>
    <div class="regalos">${picsPremio(p).map(([h, q]) => `<div class="nvPremio">${h}<b>${q || '×1'}</b></div>`).join('')}</div>
    <button class="ajuste" data-cc="1">Cobrar</button></div>`;
  $('panel').classList.add('ver');
}
function cobrarConcurso(el) {
  const C = S.concurso; if (!C || !C.fin || C.cob) return;
  const p = CONCURSO_VIEJO[C.fin - 1] || CONCURSO_VIEJO[4]; C.cob = true; darPremio(p);
  const queda = premioVuela(p, el.getBoundingClientRect());
  $('panel').classList.remove('ver'); SON.nivel(); guardar(); dibujar(); pintarRetos();
  if (queda) aviso(`¡Premio del concurso!<br>${queda}`);
}

// ---------- Los botones de la izquierda (solo en la cafetería, v3.49) ----------
// En la cafetería, a la izquierda: la perrita, retos de la semana, Tesoros de la marea y el concurso; a la derecha Metas y Pase.
// La tarjeta de Tesoros se muda entre las tarjetas del tablero (#eventos) y esta columna según la vista.
function ubicarTesoros() {
  const t = $('tarjMini'), cafe = enCafe();
  if (cafe && t.parentNode !== $('retosFila')) $('retosFila').insertBefore(t, $('concursoBtn'));
  else if (!cafe && t.parentNode !== $('eventos')) $('eventos').insertBefore(t, $('tarjPase'));
}
function pintarRetos() {
  const f = $('retosFila'); if (!f) return;
  pintarAlbum(); ubicarTesoros(); pintarPaquete();
  if (!f.dataset.listo) { f.dataset.listo = 1; $('concursoBtn').querySelector('.ico').innerHTML = icono('copa'); }
  // Retos de la semana
  const sb = $('semanaBtn'), sOk = S.nivel >= SEMANA_DESDE;
  sb.hidden = !sOk;
  if (sOk) { const n = retosListos(); sb.classList.toggle('alerta', n > 0);
    poner('semanaBtnT', n ? '¡Cobra!' : tiempoCorto(periodo(7).fin - Date.now())); poner('semanaBtnD', String(diaSemana() + 1)); }
  // Concurso: tu lugar en el ranking
  const cb = $('concursoBtn'), cOk = S.nivel >= CONCURSO.desde;
  cb.hidden = !cOk;
  if (cOk) { const cobra = !!(S.concurso && S.concurso.fin && !S.concurso.cob); cb.classList.toggle('alerta', cobra);
    poner('concursoBtnT', cobra ? '¡Cobra!' : lugarTxt(tablaConcurso().lugar)); poner('concursoBtnN', '');
    pedirRanking(); }
}
$('retosFila').addEventListener('click', e => {
  const b = e.target.closest('.retoB'); if (!b) return;
  SON.toc();
  if (b.id === 'semanaBtn') abrirSemana(); else if (b.id === 'concursoBtn') { abrirConcurso(); rankingNube && (rankingNube.t = 0); pedirRanking(() => $('panel').querySelector('.concursoV') && abrirConcurso()); }
  else if (b.id === 'paqueteBtn') abrirPaquete();
});
$('albumBtn').addEventListener('click', () => { SON.toc(); if (S.album.sobres) abrirSobre(() => abrirAlbum()); else abrirAlbum(); });
$('panel').addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-sd]')) { SON.toc(); abrirSemana(+t.closest('[data-sd]').dataset.sd); }
  else if (t.closest('[data-sr]')) cobrarReto(+t.closest('[data-sr]').dataset.sr, t.closest('[data-sr]'));
  else if (t.closest('[data-sp]')) cobrarPremioSemana(+t.closest('[data-sp]').dataset.sp, t.closest('[data-sp]'));
  else if (t.closest('[data-cc]')) cobrarConcurso(t.closest('[data-cc]'));
});
