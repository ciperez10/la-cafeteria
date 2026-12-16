// La Cafetería · retos de la semana y concurso de cocina (v3.45; v3.88: el concurso es el ranking de la semana por puntos).
// ---------- Retos de la semana ----------
// La semana empieza el lunes (periodo(7)). Cada día se abre un grupo de 5 retos (SEMANA_RETOS); lo que se cuenta es de
// toda la semana (S.semana.c), así que un reto de un día que todavía no se abre puede estar ya cumplido: se cobra al abrirse.
// Los números de las misiones cobradas también sirven de recibos para las flores, incluida la semana ya empezada.
const floresSemana = W => (W.floresPrevias || 0) + W.hechos.length - (W.cofres || 0) * COFRE_TEMPORADA.flores;
const cofresSemana = W => Math.floor(floresSemana(W) / COFRE_TEMPORADA.flores);
function tomarCofreSemana(W) {
  if (W !== semanaActual() || cofresSemana(W) < 1) return false;
  W.cofres = (W.cofres || 0) + 1;
  W.pts += COFRE_TEMPORADA.puntos;
  darPremio(COFRE_TEMPORADA.premio);
  guardar();
  return true;
}
function semanaActual() {
  const P = periodo(7);
  if (S.semana?.pts != null && S.semana.cofres == null) {
    S.semana.pts *= ESCALA_TEMPORADA;
    S.semana.cofres = 0;
  }
  const antes = S.semana, ahora = Date.now(), finAnterior = antes?.fin;
  if (antes && antes.id === P.id && !antes.fin) antes.fin = ahora + HORAS_TEMPORADA * 36e5;
  if (!antes || antes.id !== P.id || ahora >= antes.fin) {
    const nueva = {id:P.id, c:{}, hechos:[], pts:0, cofres:0, cob:[], hoy:'', nv:S.nivel, fin:ahora + HORAS_TEMPORADA * 36e5};
    S.semana = nueva;
    if (antes?.pts != null) {
      // El lunes renueva misiones. La temporada conserva sus puntos, flores y recibos durante las 417 horas.
      const sigue = antes.fin > ahora;
      const hasta = antes.fin ? Math.min(6, Math.floor((Math.min(ahora,antes.fin)-1 - inicioSemana(antes.id)) / 864e5)) : 6;
      SEMANA_RETOS.forEach((dia,d) => {
        if (d <= hasta) dia.forEach((_,k) => tomarReto(antes,d,k,hasta));
      });
      if (sigue) {
        Object.assign(nueva, {fin:antes.fin, pts:antes.pts, cob:antes.cob, floresPrevias:floresSemana(antes)});
      } else {
        // Si el cambio cae a media semana, no volver a pagar las misiones ya recogidas.
        if (antes.id === P.id) Object.assign(nueva, {c:antes.c, hoy:antes.hoy, nv:antes.nv, hechos:antes.hechos, floresPrevias:-antes.hechos.length});
        semanaOlvidada(antes);
      }
    }
  }
  const W = S.semana, hoy = claveDia();
  if (W.hoy !== hoy) { W.hoy = hoy; W.c.dias = (W.c.dias || 0) + 1; }   // «Entra N días»: cuenta una vez por día
  if (finAnterior !== W.fin || antes !== W) guardar();
  return W;
}
function inicioSemana(id) {
  const lunes = new Date(INICIO_EVENTOS);
  return lunes.setDate(lunes.getDate() + id*7);
}
// Se pagan una sola vez los cofres completos y los niveles conseguidos que quedaron por recoger.
function semanaOlvidada(W) {
  const cofres = cofresSemana(W), pts = W.pts + cofres * COFRE_TEMPORADA.puntos;
  const premios = RUTA_TEMPORADA.filter((p,k) => (W.fin || HITOS_ANTERIORES.includes(k+1)) && pts >= p.pts && !W.cob.includes(k)).map(p => p.premio);
  pagarOlvidados(premios.concat(Array(cofres).fill(COFRE_TEMPORADA.premio)), '¡Terminó la temporada!', icono('copa'));
}
// Qué día de la semana es (0 = lunes … 6 = domingo): hasta ahí están abiertos
const diaSemana = () => 6 - Math.floor((periodo(7).fin - Date.now()) / 864e5);
// Suma a los retos (los mismos nombres que las metas del día, más 'resenas' y 'tareas')
function contarSemana(t, n = 1) {
  contarHistoria(t, n);   // la misión de la historia (js/historia.js)
  if (S.nivel < SEMANA_DESDE || !(n > 0)) return;
  const W = semanaActual(), antes = retosListos(); W.c[t] = (W.c[t] || 0) + n;
  if (retosListos() > antes) pintarRetos();
}
// El reto k del día d: [qué, cuánto, puntos]. Lo de jugar pide más según el nivel con que empezó la semana (W.nv, v3.66); una semana de antes no lo trae
const retoDe = (W, d, k) => { const [t, m, pts] = SEMANA_RETOS[d][k], v = SEMANA_CRECE(t, W.nv || 1), n = m * v, r = n < 30 ? 1 : n < 200 ? 5 : 50; return [t, v !== 1 ? Math.round(n / r) * r : m, pts]; };
const retoHecho = (W, d, k) => W.hechos.includes(d * 10 + k);
const retoCumplido = (W, d, k) => { const [t, m] = retoDe(W, d, k); return (W.c[t] || 0) >= m; };
// Cuántos retos abiertos se pueden cobrar ya, y cuántos premios de la barra
function retosListos() {
  if (S.nivel < SEMANA_DESDE) return 0;
  const W = semanaActual(), hasta = diaSemana(); let n = 0;
  for (let d = 0; d <= hasta; d++) SEMANA_RETOS[d].forEach((_, k) => { if (!retoHecho(W, d, k) && retoCumplido(W, d, k)) n++; });
  return n + RUTA_TEMPORADA.filter((p, k) => W.pts >= p.pts && !W.cob.includes(k)).length;
}
// Lo que dice Christian (v3.55): si hay retos para cobrar, lo avisa; si no, SEMANA_DICE
function listosSemana(W, hoy) {
  let n = 0; for (let d = 0; d <= hoy; d++) SEMANA_RETOS[d].forEach((_, k) => { if (!retoHecho(W, d, k) && retoCumplido(W, d, k)) n++; });
  return n === 1 ? '¡Tienes un reto listo para cobrar!' : n > 1 ? `¡Tienes ${n} retos listos para cobrar!` : '';
}
// Cambia lo que dice en su globo (solo si es otra cosa), con un saltito
function diceSemana(dice) {
  const g = $('panel').querySelector('.smGlobo'); if (!g || g._dice === dice) return; g._dice = dice; g.innerHTML = dice;
  animaP(g, [{ transform: 'scale(.7)' }, { transform: 'scale(1.06)', offset: .6 }, { transform: 'none' }], 320);
}
let diaVisto = -1;   // el día que se está mirando en la ventana (al abrir, hoy)
// Dónde va cada premio sobre el tubo (0 a 1; el último, la campana, es el final): así el jugo llega justo debajo del platillo al alcanzar sus puntos
const SITIO_PREMIO = [.1, .3, .5, .7, .9, 1];
// El quiosco tiene seis huecos. Siempre incluye el primer premio que queda por recoger.
function tramoQuiosco(W) {
  const k = RUTA_TEMPORADA.findIndex((_,i) => !W.cob.includes(i));
  const inicio = Math.min(RUTA_TEMPORADA.length-6, k<0 ? RUTA_TEMPORADA.length : Math.floor(k/6)*6);
  return RUTA_TEMPORADA.slice(inicio,inicio+6);
}
function jugoSemana(pts, tramo = tramoQuiosco(S.semana)) {
  let x0 = 0, p0 = RUTA_TEMPORADA[RUTA_TEMPORADA.indexOf(tramo[0])-1]?.pts || 0;
  for (const [k, p] of tramo.entries()) { if (pts < p.pts) return x0 + (SITIO_PREMIO[k] - x0) * (pts - p0) / (p.pts - p0); x0 = SITIO_PREMIO[k]; p0 = p.pts; }
  return 1;
}
// v3.59 (dibujos del dueño, css/semana.css): el quiosco de Christian por capas. La ventana se arma una sola vez y después solo cambia lo que cambió
// (parchar), así al cobrar o mirar otro día Christian y los faroles siguen en lo suyo. desdePts = los puntos de antes: el jugo sube desde ahí
function abrirSemana(d = diaSemana(), desdePts) {
  const W = semanaActual(), hoy = diaSemana(), p = $('panel'), otro = d !== diaVisto; diaVisto = d;
  const tramo = tramoQuiosco(W);
  const nueva = !p.classList.contains('ver') || !p.querySelector('.semanaV');
  if (nueva) {
    p.innerHTML = `<div class="caja mini semanaV"><span class="smFondo"><i class="smLuz"></i></span><span class="smMarco"></span>
      <div class="smEscena"><div class="smPlaya"><span class="smSol"></span><span class="smBrillo"></span><span class="smOla"></span><span class="smGaviota"></span><span class="smPalma"></span><span class="smPalma der"></span></div></div>
      <div class="smChris"><span><i class="mano"></i><i class="cuerpo"></i><i class="ojos"></i></span></div><div class="smMonton"><i></i><i></i><i></i><i></i></div>
      <h2 class="smTitulo"><b>Objetivos del restaurante</b></h2><span class="smPlaca">${icono('cronometro')}<b>${tiempoCorto(periodo(7).fin - Date.now())}</b></span><div class="smGlobo"></div>
      <button class="cerrar" title="Cerrar">✕</button>
      <div class="smBarra"><span class="sPts0"><b>${desdePts ?? W.pts}</b></span><div class="smTubo"><span class="smVidrio"><i style="--pct:${jugoSemana(desdePts ?? W.pts).toFixed(3)}"></i></span></div>
        <div class="smNums"></div><div id="smPremios"></div></div>
      <div class="smFaroles" id="smDias"></div><div class="sRetos" id="smRetos"></div>
      <div class="smEstante"><button class="verMetas" data-hoy>Metas de hoy · ${metasDeHoy().lista.filter(x => x.cobrada).length}/5</button><i class="cafe"><s></s><s></s><s></s></i><i class="fruta"></i></div></div>`;
    p.classList.add('ver');
  }
  diceSemana(d > hoy ? `¡Estos retos se abren ${d - hoy === 1 ? 'mañana' : `en ${d - hoy} días`}!` : listosSemana(W, hoy) || SEMANA_DICE);
  parchar(p.querySelector('.smNums'), tramo.slice(0,-1).map((x,k) => `<b style="left:${xPremio(k)}">${x.pts}</b>`));
  parchar($('smPremios'), tramo.map((x, k) => { const indice = RUTA_TEMPORADA.indexOf(x), ya = W.cob.includes(indice), puede = W.pts >= x.pts && !ya, grande = k === tramo.length - 1;
    return `<button class="sPremio${grande ? ' grande' : ''}${ya ? ' ya' : ''}${puede ? ' puede' : ''}" data-sp="${indice}" style="--x:${xPremio(k)}">${vistaPremio(x.premio)}${ya ? `<span class="pic hecho">${icono('tarea_lista')}</span>` : ''}${grande ? `<b>${x.pts}</b>` : ''}</button>`; }));
  const luz = p.querySelector('.smLuz'); luz.className = `smLuz${d === hoy ? ' hoy' : d > hoy ? ' cerrado' : ''}`; luz.style.setProperty('--xl', xDia(d));
  parchar($('smDias'), SEMANA_RETOS.map((_, k) => { const hay = k <= hoy && SEMANA_RETOS[k].some((x, j) => !retoHecho(W, k, j) && retoCumplido(W, k, j)), x = (k - 3) / 3;
    return `<button class="sDia${k === hoy ? ' hoy' : ''}${k === d ? ' on' : ''}${k > hoy ? ' cerrado' : ''}" data-sd="${k}" aria-label="Día ${k + 1}" style="--x:${xDia(k)}%;--y:calc(var(--u)*${(1.5 - x * x * 1.5).toFixed(2)})"><span><b>${k + 1}</b></span>${k > hoy ? icono('candado') : ''}${hay ? '<i>!</i>' : ''}</button>`; }));
  // v3.46 (video del original): los cobrados bajan al final
  const orden = SEMANA_RETOS[d].map((_, k) => k).sort((a, b) => retoHecho(W, d, a) - retoHecho(W, d, b) || a - b);
  parchar($('smRetos'), orden.map(k => { const [t, m, pts] = retoDe(W, d, k), n = Math.min(m, W.c[t] || 0), hecho = retoHecho(W, d, k), listo = !hecho && n >= m && d <= hoy;
    return `<div class="sReto${hecho ? ' hecho' : ''}${listo ? ' listo' : ''}${d > hoy ? ' cerrado' : ''}" data-rk="${k}"><span class="sIco">${picReto(t)}</span>
      <div class="sTxt"><b>${SEMANA_TXT[t](m)}</b><span class="smRiel"><i style="width:${Math.round(n / m * 100)}%"></i><b>${n}/${m}</b></span></div>
      ${hecho ? '<span class="smSello"></span>' : listo ? `<button class="cobrar" data-sr="${k}" aria-label="Cobrar ${pts} puntos y una flor">Cobrar</button>`
        : `<span class="smBotin"><span class="sPts"><b>${pts}</b></span><span class="sPts">${pic('temporada_flor','🌺')}<b>1</b></span></span>`}</div>`; }));
  if (nueva) ajustarSemana();
  // Los boletos del día caen de su pinza uno tras otro y se quedan meciendo
  if (nueva || otro) [...$('smRetos').children].forEach((f, k) => animaP(f, [{ opacity: 0, translate: '0 -14px', rotate: '-2.2deg' }, { opacity: 1, translate: '0 3px', rotate: '1.4deg', offset: .5 }, { translate: '0 0', rotate: '-.7deg', offset: .78 }, { opacity: 1, translate: '0 0', rotate: '0deg' }], 520, { delay: (nueva ? 160 : 0) + k * 55, fill: 'backwards' }));
  // Desde los puntos de antes: el jugo sube despacito y el número cuenta hasta los de ahora
  const jugo = p.querySelector('.smVidrio>i'), num = p.querySelector('.sPts0 b'), t0 = performance.now(), de = desdePts ?? W.pts, pct = jugoSemana(W.pts).toFixed(3);
  if (de !== W.pts && nueva) requestAnimationFrame(() => jugo.style.setProperty('--pct', pct)); else jugo.style.setProperty('--pct', pct);
  const paso = t => { const u = Math.max(0, Math.min(1, (t - t0) / 650)); num.textContent = Math.round(de + (W.pts - de) * u); if (u < 1 && num.isConnected) requestAnimationFrame(paso); };
  if (de !== W.pts) requestAnimationFrame(paso); else num.textContent = W.pts;
}
// En el platillo se ve lo más especial que trae (un objeto, un sobre, diamantes…); todo lo que trae lo dice Christian al tocarlo
const vistaPremio = r => { const t = tiposPremio(r), k = ['regalo', 'diamantes', 'sobre', 'monedas', 'energia'].map(x => t.indexOf(x)).find(i => i >= 0); return picsPremio(r)[k][0]; };
// Centro de cada farol, en % de la cuerda
const xDia = k => (50 + (k - 3) / 3 * 42.5).toFixed(1);
// Centro de cada platillo, en --u desde la izquierda de la barra (el tubo va de 17.6 a 76.6 y el vidrio empieza a 6.4 % de cada punta)
const xPremio = k => `calc(var(--u)*${(21.4 + 51.4 * SITIO_PREMIO[k]).toFixed(1)})`;
// Reparte el alto de la pantalla entre la playa (--E), los faroles (--F), los boletos (--h) y el estante (--P), así la ventana llena cualquier pantalla sin deslizarse
function ajustarSemana() {
  const p = $('panel'), c = p.querySelector('.semanaV'); if (!c) return;
  const e = getComputedStyle(p), an = p.clientWidth - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight), al = p.clientHeight - parseFloat(e.paddingTop) - parseFloat(e.paddingBottom);
  const u = Math.min(an, al / (TABLETA ? 1.92 : 1.77)) / 100, lim = (a, x, b) => Math.max(a, Math.min(b, x));
  const libre = al / u - 17 - 23.8, mas = libre - 136.2, F = lim(16.6, 16.6 + mas * .08, 19), h = lim(12.2, 12.2 + mas * .05, 15), P = lim(13.5, 13.5 + mas * .36, 30), E = Math.min(78, libre - F - h * 5 - P);
  Object.entries({ u: u.toFixed(3) + 'px', E: E.toFixed(2), h: h.toFixed(2), P: P.toFixed(2), F: F.toFixed(2), c: lim(.7, (E - 7) / 47.5, 1).toFixed(3) }).forEach(([k, v]) => c.style.setProperty('--' + k, v));
}
// Dónde está cada fila (para moverlas suave al reordenar)
const filasSemana = () => new Map([...$('panel').querySelectorAll('.sReto[data-rk]')].map(f => [f.dataset.rk, f.getBoundingClientRect().top]));
// La recién cobrada (cobrada = su clave) no cruza por encima de las otras: aparece abajo creciendo cuando las demás ya subieron
function moverFilas(antes, cobrada) {
  $('panel').querySelectorAll('.sReto[data-rk]').forEach(f => {
    if (f.dataset.rk === String(cobrada)) return f.animate([{ opacity: 0, scale: '.9 .3' }, { opacity: 1, scale: '1.03 1.05', offset: .7 }, { opacity: 1, scale: '1 1' }], { duration: 380, delay: 260, easing: 'ease-out', fill: 'backwards' });
    const t0 = antes.get(f.dataset.rk); if (t0 == null) return;
    const dy = (t0 - f.getBoundingClientRect().top) / ESC;
    if (Math.abs(dy) > 1) f.animate([{ translate: `0 ${dy}px` }, { translate: '0 0' }], { duration: 460, easing: 'cubic-bezier(.3,.8,.3,1)' });
  });
}
// Dibujo de cada tipo de reto
const picReto = t => t === 'dias' ? icono('llamita') : t === 'sobres' ? sobreP() : t === 'cromos' ? pic('carta_dorso', '🃏') : t === 'resenas' ? pic('icono_carita', '😊') : t === 'tareas' ? icono('tarea_lista')
  : t === 'caritas' ? xpIco() : pic(...METAS[t].pic);
// El quiosco y la temporada comparten una única lista de cobros.
function tomarReto(W, d, k, hasta = diaSemana()) {
  if (retoHecho(W, d, k) || !retoCumplido(W, d, k) || d > hasta) return false;
  const pts = SEMANA_RETOS[d][k][2];
  W.hechos.push(d * 10 + k); W.pts += pts;
  return true;
}
function cobrarReto(k, el) {
  const W = semanaActual(), d = diaVisto;
  const antesPts = W.pts;
  if (!tomarReto(W, d, k)) return;
  const fila = el.closest('.sReto'), r = el.getBoundingClientRect();
  chispas(-1, r);
  SON.une(); guardar(); pintarRetos();
  // v3.46 (video del original): la medalla vuela a los puntos y después el boleto baja al final. v3.59: antes, el sello cae y lo marca
  const meta = $('panel').querySelector('.sPts0'), sello = document.createElement('span');
  sello.className = 'smSello'; el.replaceWith(sello); fila.classList.remove('listo'); fila.classList.add('hecho', 'cobrando');
  animaP(sello, [{ opacity: 0, scale: '2.8' }, { opacity: 1, scale: '.86', offset: .55 }, { opacity: 1, scale: '1.08', offset: .75 }, { scale: '1' }], 300);
  animaP(fila, [{ translate: '0 0' }, { translate: '0 3px', offset: .45 }, { translate: '0 -1px', offset: .7 }, { translate: '0 0' }], 300, { delay: 120 });
  animaP($('panel').querySelector('.smChris'), [{ translate: '0 0' }, { translate: '0 -2.2%', offset: .35 }, { translate: '0 .4%', offset: .7 }, { translate: '0 0' }], 460);
  if (meta) vuela(`<span class="smMedallaV"></span>`, r, meta.getBoundingClientRect(), { dur: 480, arco: 50, tam: 30 });
  setTimeout(() => {
    if (!ventanaAbierta('.semanaV') || diaVisto !== d) return;
    const antes = filasSemana(); abrirSemana(d, antesPts); moverFilas(antes, k);
    animaP($('panel').querySelector('.sPts0'), [{ scale: '1' }, { scale: '1.3' }, { scale: '1' }], 320);
  }, 640);
}
function tomarPremioSemana(W,k) {
  const p = RUTA_TEMPORADA[k];
  if (!p || W.cob.includes(k) || W.pts < p.pts) return false;
  W.cob.push(k); darPremio(p.premio);
  return true;
}
function cobrarPremioSemana(k, el) {
  const W = semanaActual(), p = RUTA_TEMPORADA[k];
  if (!p || W.cob.includes(k)) return;
  if (W.pts < p.pts) return diceSemana(`Con ${p.pts} puntos:<small>${textoPremio(p.premio).split(' · ').map(x => `<span>${x}</span>`).join('<span>&nbsp;·</span> ')}</small>`);
  if (!tomarPremioSemana(W,k)) return;
  const queda = premioVuela(p.premio, el.getBoundingClientRect());
  chispas(-1, el.getBoundingClientRect()); SON.nivel(); guardar(); dibujar(); abrirSemana(diaVisto); pintarRetos();
  if (queda) avisoPremio('¡Premio de la semana!', p.premio, true);
}

// ---------- Concurso de cocina (v3.88: ranking de la semana por puntos; antes, por nivel) ----------
// Pedido del dueño: «empieza de cero cada lunes y es por puntos: suma cuántos clientes se atendieron, cuántos eventos se lograron y construcciones en el local».
// S.puntos = { sem, cl, ev, base, ob, t, antes }: se arma solo. base = cuántas cosas había en la cafetería al empezar la semana; ob = cuántas hay de más ahora
// (comprar y vender lo mismo no suma); t = el total, que es lo que lee la nube; antes = { pts, lugar } de la semana pasada.
// La lista sale de la nube (GET /ranking: nombre, foto, nivel y puntos de cada cuenta, nunca el correo). Tu fila va con los puntos de este aparato.
const cosasHechas = () => { const O = S.obra; return O ? O.cosas.length + O.parcelas.length + Object.values(O.paredes).filter(w => w.a).length : 0; };
function puntosSemana() {
  const id = periodo(7).id, hay = cosasHechas(); let P = S.puntos;
  if (!P || P.sem !== id) P = S.puntos = { sem: id, cl: 0, ev: 0, base: hay, ob: 0, t: 0, ...(P && P.t ? { antes: { pts: P.t, lugar: P.lugar || 0 } } : {}) };
  P.ob = Math.max(0, hay - P.base); P.t = P.cl * CONCURSO.puntos.cl + P.ev * CONCURSO.puntos.ev + P.ob * CONCURSO.puntos.ob;
  return P;
}
const sumarPuntos = k => { puntosSemana()[k]++; puntosSemana(); };   // 'cl' (servir) o 'ev' (un premio de evento)
let rankingNube = null, pidiendoRanking = false, rankingT = 0;   // { filas: [{ id, nom, foto, nv, sem, pts }] }; rankingT: cuándo se pidió
function pedirRanking(luego) {
  if (!NUBE_URL || pidiendoRanking || Date.now() - rankingT < 120000) return;   // (v3.61: cuenta el intento aunque falle; sin internet lo pedía cada segundo)
  pidiendoRanking = true; rankingT = Date.now();
  fetch(NUBE_URL + '/ranking', { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject())
    .then(d => { rankingNube = { filas: Array.isArray(d.filas) ? d.filas : [] }; if (conCuenta()) puntosSemana().lugar = tablaConcurso().lugar; pintarRetos(); if (luego) luego(); })
    .catch(() => {}).finally(() => { pidiendoRanking = false; });
}
const conCuenta = () => !!(nube && nube.token);
// La tabla: las cuentas de la nube con la tuya al día, de más puntos a menos (si empatan, el nivel); lugar = el tuyo. Quien no ha jugado esta semana va con 0
function tablaConcurso() {
  const P = puntosSemana(), yo = { yo: true, id: S.perfil.id, nom: S.perfil.nombre || 'Tú', foto: S.perfil.avatar, nv: S.nivel, pts: P.t };
  const filas = (rankingNube ? rankingNube.filas : []).filter(f => !(conCuenta() && f.id === S.perfil.id)).map(f => ({ ...f, pts: f.sem === P.sem ? +f.pts || 0 : 0 }));
  filas.push(yo); filas.sort((a, b) => b.pts - a.pts || b.nv - a.nv || (a.yo ? -1 : b.yo ? 1 : 0));
  return { filas, lugar: filas.indexOf(yo) + 1 };
}
// Al empezar la semana nueva: regalos para los amigos según cómo quedó la pasada (AMISTAD.semana). Solo con cuenta: sin ella no hay con quién competir. Lo llama el reloj de inicio.js
const regalosLugar = n => AMISTAD.semana[n ? Math.min(n, AMISTAD.semana.length) - 1 : AMISTAD.semana.length - 1];
function pagarConcurso() {
  if (S.nivel < CONCURSO.desde || !conCuenta() || !nadaAbierto()) return;
  const a = puntosSemana().antes; if (!a || a.ya || !a.pts) return;
  a.ya = 1; const r = { det: varios(regalosLugar(a.lugar)) }; darPremio(r); guardar(); SON.nivel();
  avisoPremio(a.lugar ? `¡Quedaste ${lugarTxt(a.lugar)} en el concurso!` : '¡Terminó el concurso!', r, false, 'Regalos para tus amigos');
}
const lugarTxt = n => `${n}.º`;
const fotoRanking = f => pic(personaDe(f.foto).id, '🙂');
const nivelFoto = f => `<span class="cEst">${estrellaSVG}<b>${+f.nv || 1}</b></span>`;   // su nivel en la estrella, junto a la foto, como en la de arriba (v3.90, el dueño)
function abrirConcurso() {
  if (S.concurso && S.concurso.fin && !S.concurso.cob) return resultadoConcurso();   // un premio del concurso de antes sin cobrar
  const P = puntosSemana(), V = CONCURSO.puntos, tb = tablaConcurso(), arriba = tb.filas[tb.lugar - 2];
  const nomT = f => String(f.nom).replace(/</g, '&lt;');
  // v3.89: la feria de cocina de noche (dibujos del dueño, css/lugares.css): los tres primeros en el podio, con su medalla y el gorro en el primero; los demás, en el tablero
  const podio = tb.filas.slice(0, 3).map((f, k) => `<div data-jug="${k}" class="cFila coPod p${k + 1}${f.yo ? ' yo' : ''}"><span class="cFoto">${pz('concurso_' + (k + 2))}<i>${fotoRanking(f)}</i>${k ? '' : pz('concurso_5', 'gorro')}${nivelFoto(f)}</span><b class="cNom">${nomT(f)}</b><span class="cNv"><b>${f.pts}</b></span>${casaV(f)}</div>`).join('');
  const filas = tb.filas.slice(3).map((f, k) => `<div data-jug="${k + 3}" class="cFila${f.yo ? ' yo' : ''}"><span class="cLugar">${k + 4}</span><span class="cCara"><span class="cFoto">${fotoRanking(f)}</span>${nivelFoto(f)}</span><b class="cNom">${nomT(f)}</b><span class="cNv"><b>${f.pts}</b></span>${casaV(f)}</div>`).join('');
  // v3.93: con poca gente, los puestos que siguen se ven libres (el dueño: se veía vacío). Los que no caben sin deslizar se quitan abajo
  const libres = Array.from({ length: Math.max(0, 7 - Math.max(3, tb.filas.length)) }, (_, k) => `<div class="cFila libre"><span class="cLugar">${Math.max(3, tb.filas.length) + k + 1}</span><span class="cCara">${pz('concurso_5')}</span><b class="cNom">Puesto libre</b><small>¿Quién sigue?</small></div>`).join('');
  const de = [['cl', pic('cafe_3', '☕'), 'Clientes'], ['ev', icono('copa'), 'Eventos'], ['ob', icono('martillo'), 'Construir']].map(([k, d, n]) => `<div>${d}<b>${P[k]}</b><small>${n}<br>${V[k]} c/u</small></div>`).join('');
  const nota = !NUBE_URL ? '' : !conCuenta() ? 'Entra con tu cuenta (Ajustes) para salir en el ranking.' : !rankingNube ? 'Sin internet: no se ven las demás.' : arriba ? `Te faltan <b>${arriba.pts - P.t + 1}</b> puntos para pasar a ${nomT(arriba)}.` : P.t ? `¡Vas de primer lugar!${tb.filas[1] ? `<br>Le llevas <b>${P.t - tb.filas[1].pts}</b> a ${nomT(tb.filas[1])}.` : ''}` : 'La semana empieza de cero. ¡Sirve tu primer pedido!';
  abrirLugar('concurso', 'concursoV', ['concurso_1', 'Concurso<br>de cocina'], `${podio}<div class="coTermina">${pz('concurso_9')}Termina en ${tiempoCorto(periodo(7).fin - Date.now())}</div>
    <div class="coTabla"><div class="nota">${nota || 'Gana puntos toda la semana.'}</div><div class="cDe">${de}</div></div><div class="cTabla coLista">${filas}${libres}</div>
    <div class="cGana">${hayAmigos() ? AMISTAD.semana.map((n, k, l) => `<span>${k < l.length - 1 ? lugarTxt(k + 1) : 'Los demás'} ${picDetalle(DETALLES[k % 4])}<b>×${n}</b></span>`).join('') : '¡Que gane la mejor sazón!'}</div>`,
    `<div class="coLuces">${'<i></i>'.repeat(8)}</div><div class="coConf">${'<i></i>'.repeat(7)}</div>${personaE('mayer', 'feliz')}`);   // Mayer prueba la comida detrás del mostrador de los premios: de medio cuerpo, flotando, se le veía el corte
  const L = $('panel').querySelector('.coLista'), sobran = [...L.querySelectorAll('.libre')].filter(f => f.offsetTop + f.offsetHeight > L.offsetHeight + 1); sobran.forEach(f => f.remove());
  L.classList.toggle('justa', L.scrollHeight <= L.clientHeight + 13);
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
  if (queda) avisoPremio('¡Premio del concurso!', p, true);
}

// ---------- Los botones de la cafetería ----------
// A la izquierda (v3.62, pedido del dueño): solo la perrita y el concurso (la copa con tu lugar). A la derecha, las tarjetas de #eventos:
// el Pase, Tesoros de la marea y la oferta. Los retos de la semana van en su tarjeta, solo al unir (#tarjSemana, la pinta dibujarFilaNivel()).
function pintarRetos() {
  const f = $('retosFila'); if (!f) return;
  pintarAlbum(); pintarPaquete(); pintarAmigosBtn(); FEST.pintar();
  if (!f.dataset.listo) { f.dataset.listo = 1; $('concursoBtn').querySelector('.ico').innerHTML = icono('copa'); }
  // Concurso: tu lugar en el ranking
  const cb = $('concursoBtn'), cOk = S.nivel >= CONCURSO.desde;
  cb.hidden = !cOk;
  if (cOk) { const cobra = !!(S.concurso && S.concurso.fin && !S.concurso.cob); cb.classList.toggle('alerta', cobra);
    poner('concursoBtnT', cobra ? '¡Cobra!' : lugarTxt(tablaConcurso().lugar));
    if (enCafe()) pedirRanking(); }   // (en el tablero ese botón no se ve)
}
$('concursoBtn').addEventListener('click', () => {
  SON.toc(); abrirConcurso(); rankingT = 0; pedirRanking(() => ventanaAbierta('.concursoV') && abrirConcurso());
});
$('tarjSemana').addEventListener('click', () => {
  if (S.nivel < SEMANA_DESDE) { SON.toc(); return abrirMetas(); }
  SON.toc(); abrirSemana();
});
$('albumBtn').addEventListener('click', () => {
  SON.toc(); guia('cartas'); revisarCartas();
  const t = temporadaDe();
  if (t.hay && S.album.vista !== t.clave) return guiaAlbum();
  if (sobresDisponibles()) abrirSobre(() => abrirAlbum()); else abrirAlbum();
});
$('panel').addEventListener('click', e => {
  const t = e.target;
  if (t.closest('[data-hoy]')) { SON.toc(); return abrirMetas(); }
  if (t.closest('[data-sd]')) { SON.toc(); abrirSemana(+t.closest('[data-sd]').dataset.sd); }
  else if (t.closest('[data-sr]')) cobrarReto(+t.closest('[data-sr]').dataset.sr, t.closest('[data-sr]'));
  else if (t.closest('[data-sp]')) cobrarPremioSemana(+t.closest('[data-sp]').dataset.sp, t.closest('[data-sp]'));
  else if (t.closest('[data-cc]')) cobrarConcurso(t.closest('[data-cc]'));
});
