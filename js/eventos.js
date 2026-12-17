// La Cafetería · la fábrica de eventos (v3.69): qué evento toca hoy, su ventana (los dos moldes), sus premios y lo que cambia en la cafetería.
// Todo sale de EVENTO (config.js): para sumar un evento se agrega su renglón ahí; aquí no hay nada de uno solo. Calendario: node herramientas/eventos.js
// ---------- Qué evento toca ----------
// El evento de un día { ev, clave, fin } o null. Los que traen fechas (desde/hasta) van primero; los demás se turnan por semanas en su hueco
function eventoDel(fecha) {
  const hoy = new Date(fecha); hoy.setHours(0, 0, 0, 0);
  const dia = (hoy.getDay() + 6) % 7, mas = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return +x; };
  const f = EVENTO.lista.find(e => e.desde && hoy >= new Date(e.desde + 'T00:00') && hoy <= new Date(e.hasta + 'T00:00'));
  if (f) return { ev: f, clave: f.id + f.desde, fin: mas(new Date(f.hasta + 'T00:00'), 1) };
  // Las fechas de cada año (v3.88)
  const anual = d => EVENTO.lista.find(e => { const q = e.cada && e.cada(d.getFullYear()); return q && d >= q[0] && d <= q[1]; }), an = anual(hoy);
  if (an) return { ev: an, clave: an.id + hoy.getFullYear(), fin: mas(an.cada(hoy.getFullYear())[1], 1) };
  const h = Object.keys(EVENTO.huecos).find(k => dia >= EVENTO.huecos[k][0] && dia < EVENTO.huecos[k][1]); if (!h) return null;
  for (let d = EVENTO.huecos[h][0]; d < EVENTO.huecos[h][1]; d++) if (anual(new Date(mas(hoy, d - dia)))) return null;   // uno de siempre no empieza si una fecha especial lo va a cortar a la mitad
  const l = EVENTO.lista.filter(e => e.hueco === h), sem = Math.floor(Math.round((hoy - INICIO_EVENTOS) / 864e5) / 7), ev = l[sem % l.length];
  return ev ? { ev, clave: ev.id + sem, fin: mas(hoy, EVENTO.huecos[h][1] - dia) } : null;
}
const eventoAhora = () => EVENTOS_EXTRA.calendario && S && S.nivel >= EVENTO.desde && S.tuto < 0 ? eventoDel(Date.now()) : null;
// Lo que el evento cambia en la cafetería: { caja, propina, sucesos } (por cuánto se multiplica)
const efectoEvento = k => { const A = eventoAhora(); return A && A.ev.efecto[k] || 1; };
// S.evento (se arma solo, no cambia el formato): k = cuál es; nv = nivel con que empezó; n = rondas hechas o puntos; cajas = las 3 de esta ronda
// ({ items, monedas, ya }); cob = premios cobrados. Devuelve { ev, clave, fin, E } o null
function miEvento() {
  if (!EVENTOS_EXTRA.calendario || !S) return null;   // todavía se está leyendo la partida
  const A = eventoAhora(), v = S.evento;
  if (v && (!A || v.k !== A.clave)) { S.evento = null; pagarFaltaba(v); }
  if (!A) return null;
  if (!S.evento) { S.evento = { k: A.clave, id: A.ev.id, nv: S.nivel, n: 0, cob: [] }; const E = S.evento; if (A.ev.molde === 'entrega') rondaEvento(); else if (A.ev.molde === 'cava') Object.assign(E, { palas: EVENTO.cava.palas, playa: nuevaPlaya(0) }); else if (A.ev.molde === 'arma') E.n = armaS().p.filter(Boolean).length; else E.meta = EVENTO.carrera.meta[A.ev.cuenta](S.nivel) * (A.ev.dura || 1); }
  return { ...A, E: S.evento };
}
const moldeDe = ev => EVENTO[ev.molde];
const recuerdoDe = ev => ev.molde === 'arma' ? cosaArma().mueble : ev.recuerdo;   // en «Los recuerdos de la casa» toca uno distinto cada vez
// Lo ganado en una carrera que se quedó sin cobrar, cuando el evento ya se fue
function pagarFaltaba(v) {
  const ev = EVENTO.lista.find(e => e.id === v.id); if (!ev || ev.molde !== 'carrera') return;
  pagarOlvidados(premiosEvento(ev).filter((_, k) => v.n >= pasosEvento(ev, v)[k] && !v.cob.includes(k)), ev.nombre, pic(ev.ficha, '🎈'));
}
// Los premios de un evento: los de su molde, y el último trae además su recuerdo
const premiosEvento = ev => moldeDe(ev).premios.map((p, k, l) => k === l.length - 1 ? { ...p, mueble: recuerdoDe(ev) } : p.det ? { ...p, det: DETALLES[(EVENTO.lista.indexOf(ev) + k) % DETALLES.length] } : p);   // det: cada evento trae su regalo para un amigo
// La meta se fija al empezar (v.meta, v3.78): si cambian los números, a nadie se le mueve un evento a medias. Uno empezado antes de v3.78 no la trae: sigue con la suya
const metaEvento = (ev, v) => v.meta || (ev.cuenta === 'servir' ? v.nv < 20 ? 64 : v.nv < 30 ? 46 : 38 : EVENTO.carrera.meta[ev.cuenta](v.nv));
const pasosEvento = (ev, v) => EVENTO.carrera.pasos.map(x => Math.round(x * metaEvento(ev, v)));
const porCobrarEvento = M => M.ev.molde === 'carrera' ? pasosEvento(M.ev, M.E).map((x, k) => k).filter(k => M.E.n >= pasosEvento(M.ev, M.E)[k] && !M.E.cob.includes(k)) : [];
const cajaLista = c => !c.ya && asignar(c).every(i => i >= 0);
const acaboEvento = M => M.ev.molde === 'carrera' ? M.E.cob.length >= EVENTO.carrera.premios.length : M.E.n >= moldeDe(M.ev).premios.length;
const avisaEvento = M => !acaboEvento(M) && (M.ev.molde === 'carrera' ? porCobrarEvento(M).length > 0 : M.ev.molde === 'cava' ? M.E.palas > 0 : M.ev.molde === 'arma' ? avisaArma() : M.E.cajas.some(cajaLista));
// Cuándo llega el próximo: «El miércoles: Fiesta sorpresa»
function proximoEvento(clave) {
  for (let d = 1; d < 9; d++) { const x = new Date(); x.setDate(x.getDate() + d); const A = eventoDel(x);
    if (A && A.clave !== clave) return `${d === 1 ? 'Mañana' : 'El ' + x.toLocaleDateString('es-DO', { weekday: 'long' })}: <b>${A.ev.nombre}</b>`; }
  return '';
}

// ---------- Molde «entrega»: 4 rondas de 3 cajas, cada una con lo que pide ----------
function rondaEvento() {
  const E = S.evento, tipos = EVENTO.entrega.rondas[E.n]; if (!tipos) return (E.cajas = []);
  const ya = new Set(S.pedidos.filter(Boolean).flatMap(p => p.items.map(i => `${i.c}_${i.l}`)));
  E.cajas = tipos.map(t => { const items = armarComidas(t, ya); items.forEach(i => ya.add(`${i.c}_${i.l}`)); return { items, monedas: Math.round(monedasDe(items)), ya: false }; });
}
// Lo que piden las cajas de ahora (el tablero lo marca como lo que piden los clientes)
const pideEvento = () => { const E = S && S.evento; return E && E.cajas && eventoAhora() ? E.cajas.filter(c => !c.ya).flatMap(c => c.items) : []; };
let pasandoRonda = false;   // mientras se celebra una ronda no se entrega otra
function entregarCaja(k) {
  const M = miEvento(), c = M && !pasandoRonda && M.E.cajas && M.E.cajas[k]; if (!c || c.ya) return;
  const idx = asignar(c); if (idx.some(i => i < 0)) return SON.error();
  const carta = $('panel').querySelectorAll('.evCaja')[k], fig = $('panel').querySelector('.evFig'), a = fig.getBoundingClientRect(), dest = { left: a.left + a.width * .42, top: a.top + a.height * .5, width: a.width * .16, height: a.width * .16 };
  carta.querySelectorAll('.evPide .pic').forEach((x, n) => vuela(x.outerHTML, x.getBoundingClientRect(), dest, { tam: 46, grande: 1.25, chico: .5, arco: 70, dur: 520, retraso: n * 90 }));
  idx.forEach(i => { S.b[i] = null; if (S.sel === i) S.sel = -1; });
  c.ya = true; S.monedas += c.monedas; SON.sirve(); recursoVuela('monedas', c.monedas, carta.getBoundingClientRect());
  const gusta = () => { animaP(fig.firstChild, [{ transform: 'none' }, { transform: 'scale(1.06,.93)', offset: .3 }, { transform: 'translateY(-7%) scale(.97,1.05)', offset: .6 }, { transform: 'none' }], 460); const [x, y] = centro(dest); chispasP(x, y, 7, 'corazon', '❤️', 70); };
  if (M.E.cajas.every(x => x.ya)) finRonda(M);
  guardar(); dibujar(); pintarVentanaEvento();
  if (esFiesta(M.ev)) llevaCaja(M.ev.id, carta).then(gusta); else setTimeout(gusta, 640);
}
function finRonda(M) {
  const k = M.E.n, p = premiosEvento(M.ev)[k]; M.E.n++; darPremio(p); sumarPuntos('ev'); rondaEvento(); pasandoRonda = true;
  setTimeout(() => {
    const r = $('panel').querySelectorAll('.evRonda')[k], rect = r && ventanaAbierta('.eventoV') ? r.getBoundingClientRect() : null;
    SON.nivel(); premioVuela(p, rect); pasandoRonda = false; dibujar();
    if (rect) { chispas(-1, rect); pintarVentanaEvento(); $('panel').querySelectorAll('.evCaja').forEach((x, n) => animaP(x, [{ translate: '60px 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], 380, { delay: n * 90, fill: 'backwards', easing: 'cubic-bezier(.3,1.5,.5,1)' })); }
    avisoRecuerdo(p);
  }, 1250);
}
// ---------- Molde «carrera»: puntos por servir o unir; cada premio cuelga de algo del cielo ----------
// Lo llaman servir() y unio(). de: de dónde sale el dibujito que vuela a la tarjeta
// Las bandejas y la entrega comparten el mismo cálculo de fichas por pedido.
const cantidadEvento = p => Math.min(15, p.gotas || 1);
function fichaAlServir(M) {
  if (!M || acaboEvento(M)) return null;
  const ev = M.ev;
  if (ev.molde === 'cava') return { id: 'cava_pala', nombre: 'Palas' };
  if (ev.cuenta === 'servir') return { id: ev.ficha, nombre: ev.id === 'amor' ? 'Cartas de amor' : 'Cometas' };
  return null;
}
function fichaBandeja(f, p) {
  if (!f) return '';
  const n = cantidadEvento(p);
  return `<button class="fichaB" aria-label="${f.nombre} al servir, ${n}. Ver evento">${pic(f.id, '🎁')}<b>${n}</b></button>`;
}
function sumarEvento(t, n, de) {
  const M = miEvento(); if (!M || acaboEvento(M)) return;
  if (M.ev.molde === 'cava' && t === 'servir') { M.E.palas += n; const b = $('tarjEvento'), r = destinoTarjeta(b); if (de && r.width) vuela(pic('cava_pala', '⛏️'), de, r, { tam: 30, grande: 1.4, chico: .8, arco: 40, dur: 620, retraso: 820 }).then(() => animaP(b, [{ scale: '1' }, { scale: '1.12' }, { scale: '1' }], 300)); return; }   // cada pedido trae palas
  if (M.ev.cuenta !== t) return;
  const P = pasosEvento(M.ev, M.E), pasados = () => P.filter(x => M.E.n >= x).length, antes = pasados(); M.E.n += n;
  const b = $('tarjEvento'), sube = () => animaP(b, [{ scale: '1' }, { scale: '1.12' }, { scale: '1' }], 300), r = destinoTarjeta(b);
  if (de && r.width) vuela(pic(M.ev.ficha, '🎈'), de, r, { tam: 30, grande: 1.4, chico: .8, arco: 40, dur: 620, retraso: 820 }).then(sube); else sube();
  if (pasados() > antes) setTimeout(() => letreroLogro('Tócalo en la tarjeta del evento', 0, '¡Premio listo!', pic(M.ev.ficha, '🎈')), 1500);
}
function cobrarEvento(k) {
  const M = miEvento(); if (!M || !porCobrarEvento(M).includes(k)) return;
  const p = premiosEvento(M.ev)[k]; M.E.cob.push(k); darPremio(p); sumarPuntos('ev');
  if (ventanaAbierta('.feriaV')) { guardar(); dibujar(); return ganaFeria(M, k, p); }
  const el = $('panel').querySelectorAll('.evCosa')[k], r = el.querySelector('.evPremio').getBoundingClientRect(); SON.une(6); premioVuela(p, r); chispas(-1, r);
  animaP(el.querySelector('.evCol'), [{ scale: '1' }, { scale: '1.14' }, { scale: '1' }], 420);
  guardar(); dibujar(); pintarVentanaEvento(); celebraE(el.closest('.escV'), 1800); avisoRecuerdo(p);
}
// Un recuerdo (o un cofre, un sobre…) se enseña en grande
const avisoRecuerdo = p => { const q = { id: p.id, sobre: p.sobre, mueble: p.mueble }; if (p.id || p.sobre || p.mueble) avisoLuego(() => avisoPremio(p.mueble ? '¡Un recuerdo!' : '¡Ganaste!', q, true, p.mueble ? 'Ponlo en Construir › Recuerdos' : '')); };

// ---------- La ventana ----------
const fondoEv = ev => { const f = archivoDe(ev.fondo); return f ? `background-image:url('${new URL(f, location.href).href}')` : ''; };
const premioHtml = p => picsPremio(p).slice(-1).map(([h, n]) => `${h}<b>${n}</b>`).join('');   // el último que trae es el que más vale
const palomita = `<span class="evYa">${icono('tarea_lista')}</span>`;
function htmlCajas(M) {
  return M.E.cajas.map((c, k) => { const lista = cajaLista(c), idx = c.ya ? [] : asignar(c);
    return `<div class="evCaja${c.ya ? ' ya' : ''}${lista ? ' lista' : ''}">${esFiesta(M.ev) ? ['evFon', 'evFren'].map(q => pz(FIESTA[M.ev.id].caja[0], q)).join('') + pz(FIESTA[M.ev.id].caja[1], 'evTapa') : ''}<div class="evPide n${c.items.length}">${c.items.map((i, n) => `<button class="evCom${c.ya || idx[n] >= 0 ? ' ok' : ''}" data-evcom="${i.c}_${i.l}">${picDe({ t: 'obj', ...i })}</button>`).join('')}</div>
      ${c.ya ? `<span class="evHecha">${icono('tarea_lista')}¡Lista!</span>` : `<button class="ajuste evDar" data-evdar="${k}"${lista ? '' : ' disabled'}>${lista ? '¡Entregar!' : `${c.monedas} ${monedaT()}`}</button>`}</div>`; });
}
function htmlCielo(M) {
  if (M.ev.id === 'faroles') return htmlFaroles(M);
  const P = pasosEvento(M.ev, M.E), hay = porCobrarEvento(M);
  return premiosEvento(M.ev).map((p, k) => { const ya = M.E.cob.includes(k), lista = hay.includes(k);
    return `<button class="evCosa c${k + 1}${ya ? ' ya' : ''}${lista ? ' lista' : ''}${M.E.n < P[k] ? ' falta' : ''}" data-evcob="${k}" style="--k:${k}"><span class="evCol">${pic(M.ev.figuras[k % M.ev.figuras.length], '🪁')}</span><span class="evPremio">${premioHtml(p)}${ya ? palomita : ''}</span></button>`; });
}
function htmlPieEvento(M) {
  const fin = acaboEvento(M), prox = fin ? proximoEvento(M.clave) : '';
  if (fin) return [`<div class="evFin"><b>${M.ev.gracias}</b>${prox ? `<span>${prox}</span>` : ''}</div>`];
  if (M.ev.molde !== 'carrera') return [`<div class="evRondas">${premiosEvento(M.ev).map((p, k) => `<span class="evRonda${k < M.E.n ? ' ya' : ''}${k === M.E.n ? ' hoy' : ''}">${premioHtml(p)}${k < M.E.n ? palomita : ''}</span>`).join('<i></i>')}</div>`];
  const P = pasosEvento(M.ev, M.E), k = P.findIndex(x => M.E.n < x), de = k > 0 && M.ev.id !== 'faroles' ? P[k - 1] : 0, a = k < 0 ? 1 : (M.E.n - de) / (P[k] - de);
  return [`<div class="barraR"><i style="width:${Math.round(a * 100)}%"></i><b>${k < 0 ? '¡Completo!' : `${M.E.n - de}/${P[k] - de}`}</b></div>`,
    `<p>${M.ev.como}</p>`];
}
function abrirEvento() {
  const M = miEvento(); if (!M) return;
  if (M.ev.id === 'cometas') return abrirFeria(M);   // tiene su ventana por capas (js/feria.js)
  if (esFiesta(M.ev)) return abrirFiesta(M);   // la guagua, la fiesta y los faroles: js/fiestas.js (v3.89)
  if (M.ev.molde === 'cava') return abrirCava(M); if (M.ev.molde === 'arma') return abrirArma(M);   // js/cava.js y js/arma.js (v3.88)
  const ev = M.ev, entrega = ev.molde === 'entrega';
  $('panel').innerHTML = `<div class="caja grandeV eventoV kitV kit_${ev.id} m_${ev.molde} ${ev.clase || ''}"><button class="cerrar" title="Cerrar">✕</button>${kitE(ev)}
    <div class="evEsc" style="${fondoEv(ev)}">${relojKit(ev, M.fin - Date.now())}
      ${ev.vida ? `<div class="fsVida">${'<i></i>'.repeat(ev.vida)}</div>` : ''}${ev.mesa ? '<div class="evFig evMesa"><div></div></div>' : entrega ? `<div class="evFig">${pic(ev.figuras[0], '🚌')}</div><i class="evSombra"></i>` : '<div class="evCielo"></div>'}</div>
    <div class="evEfecto">${pic(...ev.efecto.ico)}<span>${ev.efecto.dice}</span></div>
    <div class="evPie"></div>${entrega ? '<div class="evCajas"></div><p class="evDice"></p>' : ''}</div>`;
  $('panel').classList.add('ver'); encajaCartel($('panel')); pintarVentanaEvento();
  if (entrega && !ev.mesa) animaP($('panel').querySelector('.evFig'), ev.entra === 'rodando' ? [{ translate: '-130% 0' }, { translate: '3% 0', rotate: '.6deg', offset: .78 }, { translate: '0 0' }] : [{ translate: '0 30%', scale: '.6', opacity: 0 }, { translate: '0 -3%', scale: '1.04', opacity: 1, offset: .7 }, { translate: '0 0', scale: '1' }], 900, { easing: 'cubic-bezier(.2,.8,.3,1)' });
}
function pintarVentanaEvento() {
  const v = $('panel').querySelector('.eventoV'), M = v && miEvento(); if (!M) return;
  if (v.matches('.feriaV')) return pintarFeria(M); if (v.matches('.cavaV')) return pintarCava(M); if (v.matches('.armaV')) return pintarArma(M);
  parchar(v.querySelector('.evPie'), htmlPieEvento(M)); const fin = acaboEvento(M);
  if (M.ev.mesa) pintarMesaF(v, M); if (esFiesta(M.ev)) pintarFiesta(v, M);
  if (M.ev.molde === 'entrega') { parchar(v.querySelector('.evCajas'), htmlCajas(M)); v.querySelector('.evDice').textContent = fin ? '' : M.ev.dice; v.classList.toggle('fin', fin); }
  else parchar(v.querySelector('.evCielo'), htmlCielo(M));
}
// La mesa de mamá (v3.88): cada ronda completa pone algo en la mesa; lo que falta se ve en sombra
function pintarMesaF(v, M) {
  const m = v.querySelector('.evMesa>div'), antes = new Set([...m.querySelectorAll('.ya')].map(x => x.dataset.f)), n = m.childElementCount;
  parchar(m, M.ev.figuras.map((f, k) => `<span class="mT t${k + 1}${M.E.n >= M.ev.mesa[k] ? ' ya' : ''}" data-f="${k}">${pic(f, '💐')}</span>`));
  if (n) m.querySelectorAll('.ya').forEach((x, k) => { if (!antes.has(x.dataset.f)) animaP(x, [{ scale: '.4', translate: '0 -60%', opacity: 0 }, { scale: '1.12', translate: '0 4%', opacity: 1, offset: .65 }, { scale: '1', translate: '0 0' }], 620, { delay: k % 2 * 140, fill: 'backwards' }); });
}
$('panel').addEventListener('click', e => {
  const t = e.target.closest('[data-evdar],[data-evcob],[data-evcom]'); if (!t) return;
  if (t.dataset.evdar) return entregarCaja(+t.dataset.evdar);
  if (t.dataset.evcob) { const k = +t.dataset.evcob, M = miEvento(); if (!M) return;
    if (porCobrarEvento(M).includes(k)) return cobrarEvento(k);
    if (M.E.n < pasosEvento(M.ev, M.E)[k]) { if (t.closest('.feriaV')) return faltaFeria(M, k); SON.toc(); animaP(t.querySelector('.evPremio'), [0, -7, 7, -4, 0].map(g => ({ rotate: g + 'deg' })), 360); } return; }
  if (!t.classList.contains('ok')) { const [c, l] = t.dataset.evcom.split('_'); SON.toc(); abrirCadena(c, +l, true); }   // de dónde sale, y «Tenerlo ya»
});

// ---------- Su tarjeta, y que se abra sola una vez ----------
// En Unir solo se anuncian los eventos que avanzan sirviendo pedidos.
function pintarEvento() {
  const M = miEvento(), b = $('tarjEvento'), ver = !!M && !acaboEvento(M), man = ver ? null : visperaEvento(), hay = ver || !!man, ev = ver ? M.ev : man;
  const ficha = fichaAlServir(M);
  if (b.dataset.ficha !== (ficha?.id || '')) {
    b.dataset.ficha = ficha?.id || '';
    // También se actualizan las bandejas si el evento cambia con el tablero abierto.
    for (const [k, el] of [...$('clientes').children].entries()) {
      el.querySelector('.fichaB')?.remove();
      if (ficha && S.pedidos[k]) el.querySelector('.bandeja')?.insertAdjacentHTML('beforeend', fichaBandeja(ficha, S.pedidos[k]));
    }
  }
  if (b.hidden === hay) b.hidden = !hay;
  b.classList.toggle('porPedido', !!ficha || ver && ev.molde === 'entrega');
  b.classList.toggle('juegoPropio', !!ev && ev.molde !== 'carrera');
  situarJuegos();
  $('app').classList.toggle('conEvento', ver); b.classList.toggle('manana', !!man);
  if (!hay) return; if (ver && ev.molde === 'arma' && ventanaAbierta('.armaV')) pintarArma(M);   // el reloj de su caja
  b.title = ev.nombre;
  const meta = !ver || ev.molde === 'cava' ? 0 : ev.molde === 'carrera' ? metaEvento(ev, M.E) : moldeDe(ev).premios.length;
  const cantidad = ver ? (meta ? M.E.n : M.E.palas) : 0;
  tarjetaBahia(b, ev.id, meta ? cantidad + '/' + meta : '×' + cantidad, meta ? cantidad / meta : 0);
  const a = ver && avisaEvento(M); b.classList.toggle('alerta', a); poner('tarjEventoT', ver ? tiempoCorto(M.fin - Date.now()) : 'Mañana'); poner('tarjEventoN', a ? '!' : '');
}
$('tarjEvento').addEventListener('click', () => { SON.toc(); const man = $('tarjEvento').classList.contains('manana') && visperaEvento(); man ? abrirVispera(man) : abrirEvento(); });
// ---------- La víspera (v3.78) ----------
// El día antes de un evento su tarjeta ya sale en la cafetería (en el tablero no: ahí sigue el Pase) y, al tocarla, dice qué llega y qué se gana
function visperaEvento() {
  if (!EVENTOS_EXTRA.calendario || !S || S.nivel < EVENTO.desde || S.tuto >= 0) return null;
  const x = new Date(); x.setDate(x.getDate() + 1); const A = eventoDel(x), hoy = eventoDel(Date.now());
  return A && (!hoy || hoy.clave !== A.clave) ? A.ev : null;
}
function abrirVispera(ev) {
  const m = new Date(); m.setHours(24, 0, 0, 0); const k = ev.ficha;
  $('panel').innerHTML = `<div class="caja grandeV eventoV visperaV"><button class="cerrar" title="Cerrar">✕</button><h2>Mañana llega…</h2>
    <div class="evEsc" style="${fondoEv(ev)}"><span class="evReloj">${iconoT('cronometro')} ${tiempoCorto(m - Date.now())}</span><span class="sueltaV viCal">${pz('suelta_7')}</span><span class="viFig">${pic(k, '🎉')}</span></div>
    <b class="viNom">${ev.nombre}</b><div class="evEfecto">${pic(...ev.efecto.ico)}<span>${ev.efecto.dice}</span></div>
    <div class="viGana">${picMueble(recuerdoDe(ev))}<span>El premio grande:<b>${MUEBLES[recuerdoDe(ev)].nombre}</b></span></div></div>`;
  $('panel').classList.add('ver');
  animaP($('panel').querySelector('.viFig'), [{ translate: '0 40%', scale: '.5', opacity: 0 }, { translate: '0 -4%', scale: '1.08', opacity: 1, offset: .7 }, { translate: '0 0', scale: '1' }], 700, { easing: 'cubic-bezier(.2,.8,.3,1)' });
}
// Como las ofertas: solo al entrar o al volver, con nada más en pantalla. Si se abrió el evento, la oferta espera a la próxima vez
function ofrecerEvento() {
  const M = miEvento(), t = Date.now() - paqDesde;
  if (!M || M.E.visto || FIESTAS.pendiente() || t < 3000 || t > 90000 || document.hidden || !nadaAbierto()) return;
  M.E.visto = 1; paqDesde = 0; guardar(); abrirEvento();
}
// ---------- Lo que se ve en el mundo ----------
const mundoEvento = () => { const A = eventoAhora(); return A && A.ev.mundo || []; };   // [pieza, color, u, v, se toca]
const cielosEvento = () => { const A = eventoAhora(); return A && A.ev.vuelan || []; };   // [color, u, v, alto, fase]
