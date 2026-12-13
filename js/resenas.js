// La Cafetería · ronda de reseñas y clientes con prisa.
// ---------- Ronda de reseñas 😊 (botón de la carita) y clientes con prisa ⏰ ----------
// S.res = { n: reseñas juntadas, r: rondas cobradas, sup: hora en que se acaba la súper (0 = normal), supOk: se llenó a tiempo }
function nuevaRonda(r) { return { n: 0, r, sup: (r + 1) % RESENA_SUPER.cada === 0 ? Date.now() + RESENA_SUPER.minutos * 60000 : 0 }; }
const superActiva = () => (S.res.sup || 0) > Date.now();
const premioRonda = () => { const R = S.res, c = RESENA_PREMIO(R.r); return R.supOk ? Math.round(c * RESENA_SUPER.extra) : c; };
function sumarResenas(n, r0) {
  const R = S.res, m = RESENA_META(R.r), antes = R.n;
  R.n += n; contarSemana('resenas', n);
  if (antes < m && R.n >= m) { if (superActiva()) R.supOk = true; avisoLuego('¡Ronda de reseñas completa! 😊<br>Toca la carita para cobrarla', SON.nivel); }
  if (r0) caritasVuelan(r0, 560, Math.min(4, n * 2));
}
// (lo del gran encargo no: regalarlo a un paso de terminar le quitaría la gracia)
// Cosas para lo que piden los clientes: primero un nivel menos de cada cosa pedida, luego dos menos, y así
function cosasParaPedidos(cant) {
  const pide = S.pedidos.filter(p => p && !p.extra).flatMap(p => p.items).sort((a, b) => b.l - a.l), cosas = [];
  if (!pide.length) cadenasAbiertas().forEach(c => pide.push({ c, l: 3 }));
  for (let k = 0; k < cant; k++) { const it = pide[k % pide.length]; cosas.push({ t: 'obj', c: it.c, l: Math.max(1, it.l - 1 - Math.floor(k / pide.length)) }); }
  return cosas;
}
// Ventana de la carita. Llena: fiesta con la carita que se ríe y lo que trae el premio saltando alrededor
let premioVisto = null;  // lo que se mostró en la ventana: es lo mismo que se cobra
function abrirResenas() {
  const R = S.res, m = RESENA_META(R.r), llena = R.n >= m, pct = Math.min(100, Math.round(100 * R.n / m));
  const sup = superActiva() ? `<div class="superR">${icono('cronometro')}<div><b>¡Súper reseñas!</b>Llénala en ${tiempoCorto(R.sup - Date.now())} y el premio trae 60 % más.</div></div>`
    : R.supOk ? `<div class="superR">${picEmo('🌟')}<div><b>¡La llenaste a tiempo!</b>Tu premio trae 60 % más.</div></div>` : '';
  const barra = `<div class="barraRes">${llena ? caritaRie() : pic('icono_carita', '😊')}<div class="barraR"><i style="width:${pct}%"></i><b>${Math.min(R.n, m)}/${m}</b></div>${pic('regalo_1', '🎁')}${llena ? '<i class="excl">!</i>' : ''}</div>`;
  let cuerpo;
  if (llena) {
    premioVisto = cosasParaPedidos(premioRonda());
    const n = premioVisto.length, saltan = premioVisto.map((o, k) => { const a = (k / n) * 360 - 90;
      return `<span class="salta" style="--a:${a}deg;--t:${(k * .9 / n).toFixed(2)}s">${picDe(o)}</span>`; }).join('');
    cuerpo = `${barra}${sup}<div class="fiestaR"><span class="rayos"></span>${saltan}<span class="grande">${caritaRie()}</span><i class="ch c1">✦</i><i class="ch c2">✦</i><i class="ch c3">✦</i><i class="ch c4">✦</i></div>
      <div class="premioR">¡A tus clientes les encantó! Tu premio: <b>${n} cosas</b> listas para lo que piden ahora.</div>
      <button class="cobrar" data-res="1">¡Cobrar!</button>`;
  } else cuerpo = `<div class="sub">Sirve pedidos con ${caritaT()} para llenar la ronda.</div>${barra}${sup}
      <div class="premioR">Premio: <b>${premioRonda()} cosas</b> de lo que piden tus clientes. Cóbralo cuando te convenga: trae lo que pidan en ese momento.</div>`;
  $('panel').innerHTML = `<div class="caja grandeV resenas${llena ? ' llena' : ''}"><button class="cerrar" title="Cerrar">✕</button><h2>${llena ? '¡Reseñas completas!' : 'Reseñas'}</h2>${cuerpo}</div>`;
  $('panel').classList.add('ver');
}
// Cobrar: cada cosa sale volando de la carita a una casilla libre (lo que no cabe, a la caja de regalos); luego empieza otra ronda
function cobrarResenas() {
  const R = S.res, m = RESENA_META(R.r); if (R.n < m) return;
  const cosas = premioVisto && premioVisto.length === premioRonda() ? premioVisto : cosasParaPedidos(premioRonda()), sobra = R.n - m;
  premioVisto = null;
  const centroT = rc(Math.floor(FILAS / 2), Math.floor(COLS / 2)), destinos = cosas.map(o => {
    const k = vecinaLibre(centroT); if (k < 0) { S.regalos.push(o); return -1; }
    S.b[k] = o; enVuelo.add(k); return k;
  });
  S.res = nuevaRonda(R.r + 1); S.res.n = Math.min(sobra, RESENA_META(R.r + 1) - 1);
  $('panel').classList.remove('ver'); SON.cofre(); dibujar();
  const r0 = $('icoCarita').getBoundingClientRect(), paso = 170;
  cosas.forEach((o, n) => {
    // En la cafetería el tablero no se ve: vuelan al botón que lleva al tablero
    const k = destinos[n], r1 = enCafe() ? $('modoBtn').getBoundingClientRect() : k < 0 ? $('regalos').getBoundingClientRect() : celdaEl(k).getBoundingClientRect(), op = { dur: 620, arco: 70, grande: 1.6, retraso: n * paso };
    // Estela de luz detrás de cada cosa
    for (let e = 1; e <= 4; e++) vuela('<i class="brillo"></i>', r0, r1, { ...op, tam: 22 - e * 3, cls: 'estela', retraso: op.retraso + e * 30 });
    vuela(picDe(o), r0, r1, { ...op, cls: 'conLuz' }).then(() => {
      if (k < 0) return; enVuelo.delete(k); const c = celdaEl(k); if (!c) return;
      c.classList.remove('llega'); c.classList.add('aterriza'); chispas(k); SON.sale();
    });
  });
  if (destinos.includes(-1)) avisoLuego('No cupo todo en el tablero<br>Lo demás está en la caja de regalos 🎁');
  setTimeout(rondaNuevaAnuncio, cosas.length * paso + 900);
  return cosas;
}
// Anuncio de la ronda nueva: un destello, la carita grande riéndose y luego vuela a su botón
function rondaNuevaAnuncio() {
  const d = document.createElement('div'); d.id = 'rondaNueva';
  d.innerHTML = `<div class="sol"></div><div class="cara">${caritaRie()}</div><div class="tit">¡Nueva ronda de reseñas!</div><i class="ch c1">✦</i><i class="ch c2">✦</i><i class="ch c3">✦</i><i class="ch c4">✦</i>`;
  document.body.appendChild(d); SON.nivel();
  setTimeout(() => {
    const cara = d.querySelector('.cara'), r = cara.getBoundingClientRect(); cara.style.visibility = 'hidden'; d.classList.add('fuera');
    vuela(pic('icono_carita', '😊'), r, $('icoCarita').getBoundingClientRect(), { tam: r.width / ESC, grande: 1, chico: 1, arco: 30, dur: 650, cls: 'conLuz' })
      .then(() => { $('icoCarita').animate([{ scale: '1' }, { scale: '1.35' }, { scale: '1' }], { duration: 320 }); const b = $('nivelBtn'); b.classList.remove('sube'); void b.offsetWidth; b.classList.add('sube'); });
    setTimeout(() => d.remove(), 500);
  }, 1500);
}
$('panel').addEventListener('click', e => { if (e.target.closest('[data-res]')) cobrarResenas(); });
// Reloj de los clientes con prisa (se escribe aparte, así el cliente no se redibuja cada minuto)
function relojesPrisa() {
  document.querySelectorAll('#clientes [data-prisa]').forEach(el => { const p = S.pedidos[+el.dataset.prisa];
    const t = p && p.prisa ? tiempoCorto(p.prisa - Date.now()) : ''; if (el.textContent !== t) el.textContent = t;
    el.parentNode.classList.toggle('poco', !!p && p.prisa - Date.now() < 10 * 60000); });
}
// Si a uno se le acabó el tiempo, se va (sin llevarse nada del tablero) y llega otra persona
function revisarPrisa() {
  S.pedidos.forEach((p, k) => {
    if (!p || !p.prisa || Date.now() < p.prisa) return;
    S.pedidos[k] = null; saliendo[k] = p.q;
    aviso(`${CLIENTES[p.q].nombre} no pudo esperar más y se fue 😢`);
    setTimeout(() => { if (!S.pedidos[k] && k < S.pedidos.length) { S.pedidos[k] = nuevoPedido(); llegada(k); } delete saliendo[k]; dibujar(); }, 1800);
    dibujar();
  });
  relojesPrisa();
}
