// La Cafetería · premio al subir de nivel.
// ---------- Premio al subir de nivel ----------
// Si en este nivel llega un generador nuevo, se avisa en la ventana del premio
// Ventana de nivel (diseño propio con marco de mar): estrella con el nivel, lo nuevo en recuadros, premios en casillas y Recoger.
// Desde v3.22 sale por etapas: la ventana, la estrella que cae con rayos y confeti, los textos, los premios uno a uno y Recoger
function mostrarPremio() {
  if (!S.premios) return;
  SON.zum();
  // Si subió varios niveles de una vez, se muestran los regalos de todos (los mismos que da «Recoger»)
  const n = S.premios, niveles = Array.from({ length: n }, (_, k) => S.nivel - n + 1 + k), cuenta = new Map();
  niveles.flatMap(nv => regalosDeNivel(nv)).forEach(o => { const id = datos(o).id; cuenta.set(id, { o, n: (cuenta.get(id)?.n || 0) + 1 }); });
  const avisos = niveles.flatMap(avisosDeNivel).map(a => `<div class="nvAviso"><span class="ico">${a.ico}</span><div><small>${a.etq}</small><b>${a.tit}</b>${a.txt}</div></div>`).join('');
  const casilla = (h, q, k) => `<div class="nvPremio" style="--k:${k}">${h}<b>${q}</b></div>`;
  const premios = [casilla(pic('icono_energia', '⚡'), '+' + ENERGIA_POR_NIVEL * n, 0), casilla(pic('icono_diamante', '💎'), '+' + DIAMANTES_POR_NIVEL * n, 1),
    ...[...cuenta.values()].map((x, k) => casilla(picDe(x.o), '×' + x.n, k + 2))];
  // v3.46: sobres de cromos (uno por nivel desde ALBUM.desde); vuelan al álbum, no a la caja de regalos
  const sobres = niveles.filter(nv => nv >= ALBUM.desde).length * ALBUM.porNivel;
  if (sobres) premios.push(casilla(sobreP(), '×' + sobres, premios.length).replace('nvPremio', 'nvPremio nvSobre'));
  // Confeti que cae cuando llega la estrella (v3.22)
  const confeti = Array.from({ length: 26 }, (_, k) => `<i style="left:${(k * 37 + 11) % 100}%;--c:${['#ff6b8b', '#ffc93c', '#4cc3ff', '#7bd15a', '#b57cff'][k % 5]};--r:${(k * 53) % 360}deg;--t:${(.45 + (k % 9) * .08).toFixed(2)}s;--d:${(1.8 + (k % 5) * .2).toFixed(1)}s"></i>`).join('');
  $('premio').innerHTML = `<div class="confetiNv">${confeti}</div><div class="escalaNv"><div class="caja ventanaNv"><div class="estrella"><span>${S.nivel}</span></div>
    <div class="nvEtq">Subiste al nivel ${S.nivel}</div>
    <h2>¡Muy buenas reseñas!</h2><div class="sub">¡Tus clientes están felices!</div>
    ${avisos}
    <div class="nvTit">Tus recompensas</div>
    <div class="regalos">${premios.join('')}</div>
    <button class="recoger" style="--tb:${(1.05 + premios.length * .09).toFixed(2)}s">Recoger</button></div><div class="rayosNv"></div></div>`;
  $('premio').classList.add('ver');
  ajustarPremio();
  // Por etapas (v3.22, ver css/ventanas.css): cuando la estrella cae suena el nivel y suelta chispas; cada premio suena al salir
  const est = $('premio').querySelector('.estrella'), sigue = () => $('premio').classList.contains('ver') && $('premio').contains(est);
  setTimeout(() => { if (sigue()) { SON.nivel(); chispas(-1, est.getBoundingClientRect()); } }, 480);
  premios.forEach((_, k) => setTimeout(() => sigue() && SON.brota(k), 950 + k * 90));
}
// La ventana mide siempre como el diseño (355 de ancho); si no cabe (iPhone SE, o muchos premios juntos), se achica entera
function ajustarPremio() {
  const w = $('premio').querySelector('.escalaNv'); if (!w) return;
  const caja = w.firstElementChild, P = $('premio');
  const k = Math.min(1, (P.clientWidth - 16) / caja.offsetWidth, (P.clientHeight - 16) / (caja.offsetHeight + 60));
  w.style.transform = k < 1 ? `scale(${k})` : '';
}
addEventListener('resize', ajustarPremio);
$('premio').addEventListener('click', e => {
  if (!e.target.closest('.recoger')) return;
  // Los premios salen volando de la ventana (v2.71): la energía y los diamantes a su contador, lo demás a la caja de regalos
  const sob = $('premio').querySelector('.nvSobre'), rSob = sob?.getBoundingClientRect();
  const casillas = [...$('premio').querySelectorAll('.nvPremio:not(.nvSobre)')].map(x => ({ r: x.getBoundingClientRect(), html: x.querySelector('.pic')?.outerHTML || '' }));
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
  aviso(enCafe() ? 'Tus regalos te esperan en el tablero 🎁<br>Toca el batidor para ir' : 'Tus regalos están arriba a la izquierda 🎁<br>Tócalos para sacarlos');
});
$('guia').addEventListener('click', e => { if (e.target.closest('.ok')) guia('ok'); });
// Cada toque a la caja de regalos pone uno en el tablero
$('regalos').addEventListener('click', () => {
  if (!S.regalos.length) return;
  const k = vecinaLibre(rc(Math.floor(FILAS / 2), Math.floor(COLS / 2)));
  if (k < 0) { SON.error(); return aviso('El tablero está lleno.<br>Une o vende algo'); }
  const r0 = $('regalos').getBoundingClientRect();
  S.b[k] = S.regalos.shift(); enVuelo.add(k);
  SON.sale(); dibujar();
  $('regalos').animate([{ scale: '1' }, { scale: '.8' }, { scale: '1.1' }, { scale: '1' }], { duration: 320, easing: 'ease-out' });
  // Sale volando de la caja hasta su casilla y aterriza
  vuela(picDe(S.b[k]), r0, celdaEl(k).getBoundingClientRect(), { dur: 520, arco: 60 }).then(() => {
    enVuelo.delete(k); const c = celdaEl(k); if (!c) return;
    c.classList.remove('llega'); c.classList.add('aterriza'); chispas(k);
  });
});

function medir() {
  const z = $('zona'), w = z.clientWidth - 12, h = z.clientHeight - 22;  // quita el relleno de #zona (16 arriba, 6 abajo)
  const cell = Math.floor(Math.min((w - 6 - (COLS - 1)) / COLS, (h - 6 - (FILAS - 1)) / FILAS));  // 3 de relleno por lado y 1 de línea
  document.documentElement.style.setProperty('--cell', Math.max(24, cell) + 'px');
  $('mesa').style.top = z.offsetTop - 8 + 'px';   // la mesa de detrás (v3.62) empieza donde termina el mostrador
}
