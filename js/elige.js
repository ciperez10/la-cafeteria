// La Cafetería · la Caja tú eliges (v3.60, pedido del dueño con su cubo rojo): se abre y se escoge 1 de 3 premios (ELIGE en config.js).
// Los 3 premios se deciden la primera vez que se abre y se quedan guardados en la caja (o.op): cerrar la ventana no los cambia ni gasta la caja
function premiosElige() {
  const hay = new Set(S.b.filter(o => o && o.t === 'obj' && !o.bloq).map(o => `${o.c}_${o.l}`)), una = t => t[azar(0, t.length - 1)];
  const alto = c => ({ t: 'obj', c, l: Math.min(maxNivel(c), azar(...ELIGE.niveles)) }), mias = cadenasAbiertas();
  // 1: lo más alto que piden los clientes y no está en el tablero · 2: algo crecido de otra cadena suya · 3: una ayuda
  const pide = S.pedidos.filter(p => p && !p.extra).flatMap(p => p.items).filter(x => x.l <= ELIGE.tope && !hay.has(`${x.c}_${x.l}`)).sort((a, b) => b.l - a.l)[0];
  const uno = pide ? { t: 'obj', c: pide.c, l: pide.l } : alto(una(mias)), otras = mias.filter(c => c !== uno.c);
  return [uno, alto(una(otras.length ? otras : mias)), { t: 'esp', id: una(ELIGE.ayudas) }];
}
let casillaElige = -1, elegido = -1;
function abrirElige(i) {
  const o = S.b[i]; if (!o.op) { o.op = premiosElige(); guardar(); }
  casillaElige = i; elegido = -1;
  const pedidas = new Set(S.pedidos.filter(Boolean).flatMap(p => p.items).map(x => `${x.c}_${x.l}`));
  const cartas = o.op.map((x, k) => { const e = x.t === 'esp' && ESPECIALES[x.id], pista = e ? (e.energia ? `+${e.energia} ${iconoT('energia')}` : '') : pedidas.has(`${x.c}_${x.l}`) ? '¡Te lo piden!' : `Nivel ${x.l}`;
    return `<button class="elCarta" data-elige="${k}" style="--k:${k}"><span class="elPic">${picDe(x)}</span><b>${datos(x).nombre}</b><small class="${pista[0] === '¡' ? 'pide' : ''}">${pista || 'Ayuda'}</small></button>`; }).join('');
  $('panel').innerHTML = `<div class="caja eligeV"><i class="elRayos"></i><button class="cerrar" title="Cerrar">✕</button><h2>¡Elige tu premio!</h2>
    <div class="elCubo"><i></i>${pic('caja_elige', '🎁')}</div><div class="elCartas">${cartas}</div>
    <div class="elPie"><span>Toca el que más te guste</span><button class="elQuiero" data-elquiero="1">¡Quiero este!</button></div></div>`;
  const p = $('panel'); p.classList.add('ver'); SON.sorpresa();
  // El cubo cae, se aplasta, tiembla, salta, y de él salen las tres cartas girando
  const cubo = p.querySelector('.elCubo .pic'), rc = cubo.getBoundingClientRect(), [cx, cy] = centro(rc);
  animaP(cubo, [{ translate: '0 -260%', rotate: '-30deg' }, { translate: '0 0', rotate: '0deg', scale: '1.16 .8', offset: .3, easing: 'ease-out' }, { translate: '0 -14%', scale: '.94 1.08', offset: .42, easing: 'ease-in' }, { translate: '0 0', scale: '1.05 .95', offset: .52 },
    { rotate: '-7deg', scale: '1.06', offset: .6 }, { rotate: '7deg', scale: '1.1', offset: .68 }, { rotate: '-6deg', scale: '1.14', offset: .76 }, { translate: '0 -26%', rotate: '0deg', scale: '1.2', offset: .88, easing: 'ease-in' }, { translate: '0 0', rotate: '0deg', scale: '1' }], 1050);
  p.querySelectorAll('.elCarta').forEach((c, k) => { const [x, y] = centro(c.getBoundingClientRect());
    const dx = (cx - x) / ESC, dy = (cy - y) / ESC;
    animaP(c, [{ translate: `${dx}px ${dy}px`, scale: '.08', rotate: `${(k - 1) * 40 - 180}deg`, opacity: 0 }, { translate: `${dx * .3}px ${dy * .3 - 60}px`, scale: '1.08', rotate: `${(k - 1) * -8}deg`, opacity: 1, offset: .62 }, { translate: '0 0', scale: '1', rotate: '0deg', opacity: 1 }], 560, { delay: 860 + k * 130, fill: 'backwards', easing: 'cubic-bezier(.3,.7,.4,1)' }); });
  if (!quietaP.matches) setTimeout(() => { if (cubo.isConnected) { chispas(-1, cubo.getBoundingClientRect()); SON.cofre(); } }, 900);
}
// Tocar una carta la levanta y apaga las otras; «¡Quiero este!» la deja en la casilla donde estaba la caja
function tomarElige() {
  const i = casillaElige, o = S.b[i], x = o && o.id === 'caja_elige' && o.op && o.op[elegido], carta = $('panel').querySelector('.elCarta.on .elPic');
  if (!x || !carta) return;
  const r = carta.getBoundingClientRect(); S.b[i] = x; S.sel = i;
  $('panel').classList.remove('ver'); SON.cofre(); chispas(-1, r);
  const c0 = celdaEl(i)?.getBoundingClientRect(); if (c0?.width) enVuelo.add(i);
  guardar(); dibujar();
  if (c0?.width) vuela(picDe(x), r, c0, { dur: 620, arco: 70, grande: 1.4, chico: 1 }).then(() => { enVuelo.delete(i); const c = celdaEl(i); if (!c) return; c.classList.remove('llega'); c.classList.add('aterriza'); SON.brota(2); chispas(i); });
}
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-elige]');
  if (c) {
    elegido = +c.dataset.elige; SON.toc(); c.closest('.eligeV').classList.add('lista');
    $('panel').querySelectorAll('.elCarta').forEach(x => { x.classList.toggle('on', x === c); x.classList.toggle('no', x !== c); });
    return animaP(c.querySelector('.elPic'), [{ scale: '1' }, { scale: '1.22 .9', offset: .35 }, { scale: '.95 1.1', offset: .65 }, { scale: '1' }], 340);
  }
  if (e.target.closest('[data-elquiero]')) tomarElige();
});
