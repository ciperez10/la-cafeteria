// La Cafetería · premio al subir de nivel.
// ---------- Premio al subir de nivel ----------
// Si en este nivel llega un generador nuevo, se avisa en la ventana del premio
// Sale por etapas (v3.22): el telón se abre, la estrella cae con rayos y confeti, lo nuevo, los premios uno a uno en sus tarimitas y Recoger
const regaloBahia = () => pic('bahia_caja', '🎁', 'nvBase') + pic('bahia_lazo', '', 'nvTapa');
function destaparRegalo(caja) {
  if (!caja || caja.disabled) return;
  caja.disabled = true;
  const r = caja.getBoundingClientRect();
  if (!pocoMovimiento.matches) chispasP(r.left + r.width / 2, r.top + r.height / 2, 10, '', '✦', 76);
}
function mostrarPremio() {
  if (!S.premios) return;
  SON.zum();
  // Si subió varios niveles de una vez, se muestran los regalos de todos (los mismos que da «Recoger»)
  const n = S.premios, niveles = Array.from({ length: n }, (_, k) => S.nivel - n + 1 + k), cuenta = new Map();
  niveles.flatMap(nv => regalosDeNivel(nv)).forEach(o => { const id = datos(o).id; cuenta.set(id, { o, n: (cuenta.get(id)?.n || 0) + 1 }); });
  const avisos = niveles.flatMap(avisosDeNivel).map(a => `<div class="nvAviso"><span class="ico">${a.ico}</span><div><small>${a.arriba || a.etq}</small><b>${a.tit}</b>${a.txt}</div></div>`).join('');
  const casilla = (h, q, k) => `<button class="nvPremio" style="--k:${k}">${pz('nivel_3', 'tarima')}${h}<b>${q}</b></button>`;
  const premios = [casilla(pic('icono_energia', '⚡'), '+' + ENERGIA_POR_NIVEL * n, 0), casilla(pic('icono_diamante', '💎'), '+' + DIAMANTES_POR_NIVEL * n, 1),
    ...[...cuenta.values()].map((x, k) => casilla(picDe(x.o), '×' + x.n, k + 2))];
  // v3.46: sobres de cartas (uno por nivel desde ALBUM.desde); vuelan al álbum, no a la caja de regalos
  const sobres = niveles.filter(nv => nv >= ALBUM.desde).length * ALBUM.porNivel;
  if (sobres) premios.push(casilla(sobreP(), '×' + sobres, premios.length).replace('nvPremio', 'nvPremio nvSobre'));
  const np = premios.length, cols = np <= 5 ? np : np === 6 ? 3 : np === 9 || np === 10 ? 5 : 4;   // filas parejas: ninguno queda solo abajo
  // v3.89: el escenario de noche (dibujos del dueño, css/lugares.css): se abre el telón, cae la estrella y los dos cañones disparan el confeti
  const papel = (k, lado) => `<i style="--c:${['#ff6b8b', '#ffc93c', '#4cc3ff', '#7bd15a', '#b57cff'][k % 5]};--r:${(k * 53) % 360}deg;--x:${lado * (40 + (k * 47) % 190)}px;--y:${-150 - (k * 71) % 330}px;--t:${(.72 + (k % 7) * .03).toFixed(2)}s;--d:${(2 + (k % 5) * .22).toFixed(1)}s"></i>`;
  const canon = (c, lado) => `<div class="nvCanon ${c}"><div class="nvTiro">${Array.from({ length: 16 }, (_, k) => papel(k, lado)).join('')}</div>${pz('nivel_4')}</div>`;
  $('premio').classList.remove('ver');   // cada vez se arma de nuevo, con sus etapas desde el principio
  const etiqueta = S.nivel <= FIN_BIENVENIDA ? `Cofre de bienvenida · ${S.nivel - 1}/${FIN_BIENVENIDA - 1}` : '¡Tus premios!';
  const v = abrirLugar('nivel', 'ventanaNv', ['nivel_5', `¡Subiste<br>al nivel ${S.nivel}!`], `<div class="nvMsj">${avisos || '<div class="sub">¡Tus clientes están felices!</div>'}</div>
    <button class="nvCaja" aria-label="Abrir regalo">${regaloBahia()}<b>${etiqueta}</b></button>
    <div class="nvMesa"><div class="regalos c${cols}" style="max-width:${cols * 78}px">${premios.join('')}</div></div>
    <button class="recoger" style="--tb:${(1.05 + premios.length * .09).toFixed(2)}s">Recoger</button>`,
    `<div class="rayosNv"></div>${pz('nivel_2', 'nvTelon iz')}${pz('nivel_2', 'nvTelon de')}${canon('iz', 1)}${canon('de', -1)}<div class="estrella">${DIBUJOS.bahia_estrella ? pic('bahia_estrella', '⭐') : pz('nivel_1')}<span>${S.nivel}</span></div>`, $('premio'));
  cabeE(v, '.nvMsj'); cabeE(v, '.nvMesa');
  // Por etapas (v3.22): cuando la estrella cae suena el nivel y suelta chispas; cada premio suena al salir
  const est = v.querySelector('.estrella'), sigue = () => $('premio').classList.contains('ver') && $('premio').contains(est);
  setTimeout(() => { if (sigue()) { SON.nivel(); chispas(-1, est.getBoundingClientRect()); } }, 620);
  setTimeout(() => { if (sigue()) destaparRegalo(v.querySelector('.nvCaja')); }, pocoMovimiento.matches ? 1 : 870);
  premios.forEach((_, k) => setTimeout(() => sigue() && SON.brota(k), 950 + k * 90));
}
$('premio').addEventListener('click', e => {
  if (!S.premios || !$('premio').classList.contains('ver')) return;
  if (e.target.closest('.nvCaja')) return destaparRegalo(e.target.closest('.nvCaja'));
  const regalo = e.target.closest('.nvPremio');
  if (regalo) {
    const grande = regalo.matches('.nvSobre,:nth-child(2)'), r = regalo.getBoundingClientRect();
    SON.brota(grande ? 3 : 1);
    animaP(regalo.querySelector(':scope>.pic'), grande ? [{ scale: '1' }, { translate: '0 -13px', scale: '1.25', rotate: '12deg' }, { scale: '1' }] : [{ scale: '1' }, { scale: '1.14' }, { scale: '1' }], grande ? 510 : 310);
    if (grande && !pocoMovimiento.matches) chispasP(r.left + r.width / 2, r.top + r.height / 2, 7, '', '✦', 40);
    return;
  }
  if (!e.target.closest('.recoger')) return;
  // Los premios salen volando de la ventana (v2.71): la energía y los diamantes a su contador, lo demás a la caja de regalos
  const sob = $('premio').querySelector('.nvSobre'), rSob = sob?.getBoundingClientRect();
  const casillas = [...$('premio').querySelectorAll('.nvPremio:not(.nvSobre)')].map(x => ({ r: x.getBoundingClientRect(), html: x.querySelector(':scope>.pic')?.outerHTML || '' }));
  const n = S.premios;
  for (let nv = S.nivel - S.premios + 1; S.premios > 0; S.premios--, nv++) {
    S.energia += ENERGIA_POR_NIVEL; S.diamantes += DIAMANTES_POR_NIVEL;
    S.regalos.push(...regalosDeNivel(nv, true));
    if (nv >= ALBUM.desde) S.album.sobres += ALBUM.porNivel;
  }
  $('premio').classList.remove('ver'); SON.une(); dibujar();
  const ab = $('albumBtn');
  if (rSob && ab && ab.getBoundingClientRect().width) vuela(sobreP(), rSob, ab.getBoundingClientRect(), { dur: 650, arco: 80, tam: 40, retraso: 120 })
    .then(() => ab.animate([{ scale: '1' }, { scale: '1.25' }, { scale: '1' }], { duration: 260, easing: 'ease-out' }));
  if (casillas.length >= 2) { recursoVuela('energia', ENERGIA_POR_NIVEL * n, casillas[0].r); recursoVuela('diamantes', DIAMANTES_POR_NIVEL * n, casillas[1].r); }
  // (en la cafetería la caja de regalos no se ve: van al botón que lleva al tablero)
  const destino = [$('regalos'), $('batidorBtn')].find(el => el.getBoundingClientRect().width), caja = destino && destino.getBoundingClientRect();
  if (caja) casillas.slice(2).forEach((x, k) => vuela(x.html, x.r, caja, { dur: 620, arco: 90, tam: 44, retraso: 150 + k * 110 })
    .then(() => destino.animate([{ scale: '1' }, { scale: '1.2' }, { scale: '1' }], { duration: 240, easing: 'ease-out' })));
  const siguiente = S.nivel < FIN_BIENVENIDA ? 'Próximo cofre' : 'Próximo premio';
  const nv = S.nivel, toque = ultimoToque;
  setTimeout(() => {
    if (S.nivel !== nv || ultimoToque !== toque || !nadaAbierto() || Date.now() < avisoHasta) return;
    const turbo = nv >= TURBO4_DESDE ? 4 : nv >= TURBO_DESDE ? 2 : 1;
    if (turbo > (S.turboVisto || 1) && nv - n < (turbo === 4 ? TURBO4_DESDE : TURBO_DESDE)) return explicarTurbo(turbo);
    aviso(`${siguiente} · nivel ${nv + 1}<br>Sirve pedidos · faltan ${xpNecesaria() - S.xp} XP<br>${enCafe() ? 'Toca el batidor para ver tus regalos' : 'Tus regalos están arriba a la izquierda'}`, S.nivel < FIN_BIENVENIDA ? `<span class="nvProximo">${regaloBahia()}<small>${S.xp} / ${xpNecesaria()}</small></span>` : '');
  }, pocoMovimiento.matches ? 1 : 1640);
});
// Cada toque a la caja de regalos pone uno en el tablero
// El atajo baja el mismo objeto aunque la fila se haya corrido hasta el último cliente.
$('regalos').addEventListener('click', bajarRegalo);
$('atajoRegalo').addEventListener('click', bajarRegalo);
function bajarRegalo(e) {
  const origen = e.currentTarget;
  if (!S.regalos.length || origen.hidden || enCafe() || arr?.movido) return;
  if (origen === $('atajoRegalo') && ($('pistaRegalos').hidden || !nadaAbierto() || cambiando)) return;
  const k = vecinaLibre(rc(Math.floor(FILAS / 2), Math.floor(COLS / 2)));
  if (k < 0) { cerrarPistaRegalos(Date.now()); SON.error(); return aviso('Tablero lleno. Tus premios están guardados<br>' + consejoEspacio()); }
  const pedido = esperaRegalos.pedido;
  const i = pedido ? S.regalos.indexOf(pedido.obj) : 0;
  if (i < 0) return dibujarRegalos();
  const r0 = origen.querySelector('.pic').getBoundingClientRect();
  S.b[k] = S.regalos.splice(i, 1)[0]; enVuelo.add(k);
  if (pedido && S.consejos && !pasoGuia() && !S.consejos.includes('regalos')) S.consejos.push('regalos');
  alBajarRegalo(origen);
  SON.sale(); dibujar(); guia('regalo');
  if (!pocoMovimiento.matches) origen.animate([{ scale: '1' }, { scale: '.9' }, { scale: '1.05' }, { scale: '1' }], { duration: 300, easing: 'ease-out' });
  // Sale volando de la caja hasta su casilla y aterriza
  vuela(picDe(S.b[k]), r0, celdaEl(k).getBoundingClientRect(), { dur: 520, arco: 60 }).then(() => {
    enVuelo.delete(k); const c = celdaEl(k); if (!c) return;
    c.classList.remove('llega'); c.classList.add('aterriza'); chispas(k);
  });
}

function medir() {
  const z = $('zona'), w = z.clientWidth - 12, h = z.clientHeight - 13;  // 8 arriba y 5 abajo
  const cell = Math.min((w - 6 - (COLS - 1)) / COLS, (h - 6 - (FILAS - 1)) / FILAS);  // 3 de relleno por lado y 1 de línea
  document.documentElement.style.setProperty('--cell', Math.max(24, cell) + 'px');
  $('mesa').style.top = z.offsetTop - 8 + 'px';   // la mesa de detrás (v3.62) empieza donde termina el mostrador
}
