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
// v3.89 (dibujos del dueño, css/lugares.css): cada reseña es una notica en el corcho; las que faltan están en blanco. Llena: del buzón salta todo lo que trae
function abrirResenas() {
  const R = S.res, m = RESENA_META(R.r), llena = R.n >= m, n = Math.min(R.n, m), estaba = ventanaAbierta('.resenas.llena');
  const sup = superActiva() ? `¡Súper! ${tiempoCorto(R.sup - Date.now())} · +60 %` : R.supOk ? '¡A tiempo! +60 %' : '';
  const notas = Array.from({ length: m }, (_, k) => `<span class="rsNota" style="--g:${(k * 47 % 9) - 4}deg;--t:${k * -.7}s">${pz(k < n ? 'resena_1' : 'resena_2')}</span>`).join('');
  if (llena) premioVisto = cosasParaPedidos(premioRonda());
  const trae = llena ? premioVisto.length : premioRonda();
  const v = abrirLugar('resenas', `resenas${llena ? ' llena' : ''}`, ['resena_6', llena ? '¡Reseñas completas!' : 'Reseñas'], `<div class="rsCorcho" style="--n:${Math.ceil(m / 2)}">${notas}</div>${sup ? `<span class="esReloj rsSup">${icono('cronometro')}${sup}</span>` : ''}
    ${llena ? `<div class="rsTrae" style="--w:${trae > 12 ? 33 : trae > 8 ? 42 : 48}px">${premioVisto.map((o, k) => `<span class="salta" style="--t:${k * -.4}s">${picDe(o)}</span>`).join('')}</div><span class="rsRie">${caritaRie()}</span><button class="cobrar" data-res="1">¡Cobrar!</button>`
      : `<div class="rsPared"><b class="rsCuenta">${pic('icono_carita', '😊')}${n}/${m}</b><p>Sirve pedidos con ${caritaT()}</p></div><span class="rsRegalo">${pic('regalo_1', '🎁')}</span><p class="rsPremio">Premio: <b>${trae} cosas</b> de lo que te pidan</p>`}`,
    `<span class="rsBuzon">${pz('resena_3')}</span>`);
  if (llena && !estaba) saleDelBuzon(v);
}
// Cada cosa sale del buzón y cae en su sitio en la pared
function saleDelBuzon(v) {
  const R = v.querySelector('.rsBuzon').getBoundingClientRect(), z = R.width / v.querySelector('.rsBuzon').offsetWidth || 1;
  v.querySelectorAll('.salta').forEach((x, k) => { const r = x.getBoundingClientRect(), dx = (R.left + R.width * .52 - r.left - r.width / 2) / z, dy = (R.top + R.height * .6 - r.top - r.height / 2) / z;
    animaP(x, [{ translate: `${dx}px ${dy}px`, scale: '.15', opacity: 0 }, { translate: `${dx * .55}px ${dy * .35 - 50}px`, scale: '1.25', opacity: 1, offset: .5 }, { translate: '0 0', scale: '1' }], 620, { delay: 520 + k * 90, fill: 'backwards', easing: 'ease-in-out' }); });
  animaP(v.querySelector('.rsBuzon'), [{ rotate: '0deg' }, { rotate: '-4deg' }, { rotate: '4deg' }, { rotate: '-3deg' }, { rotate: '3deg' }, { rotate: '0deg' }], 900, { delay: 420 });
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
