// La Cafetería · tareas para arreglar la cafetería y elegir el color.
// ---------- Tareas para arreglar la cafetería ----------
function abrirTareas() {
  const t = tareaActual();
  let cuerpo;
  if (!t) cuerpo = '<div class="nota">¡Arreglaste toda la cafetería! 🎉<br>Pronto habrá más tareas.</div>';
  else {
    const cl = CLIENTES.find(c => c.id === t.quien), alcanza = S.monedas >= t.cuesta;
    cuerpo = `<div class="pide"><div class="retrato">${pic(cl.id, cl.emo)}</div><div class="globo">${t.dice}</div></div>
      <div class="seccion">${t.que} · Premios:</div>
      <div class="grilla"><div class="paso prod">${xpIco()}<b class="pct">+${t.xp}</b></div><div class="paso prod">${pic('icono_diamante', '💎')}<b class="pct">+${t.diamantes || 2}</b></div>${t.premios.map(id => `<div class="paso prod">${pic(id, ESPECIALES[id].emo)}<div class="n">${ESPECIALES[id].nombre}</div></div>`).join('')}</div>
      <button class="hacer${alcanza ? '' : ' falta'}">Hacer ${pic('icono_moneda', '🪙')} ${t.cuesta}</button>
      ${alcanza ? '' : `<div class="nota">Te faltan ${t.cuesta - S.monedas} ${monedaT()}. Gánalas sirviendo pedidos.</div>`}`;
  }
  const barra = Array.from({ length: TAREAS_POR_DIA }, (_, k) => `<i class="${k < S.diaProg ? 'lleno' : ''}"></i>`).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button>
    <h2>Tareas</h2><div class="sub">${subTareas()}</div>${cuerpo}
    <div class="dia"><div class="cal">Día<b>${S.dia}</b></div><div class="barraDia">${barra}</div><div class="premioDia">${pic('cofre_dorado', '🧰')}</div></div></div>`;
  $('panel').classList.add('ver');
}
// Debajo del título: cuánto va de la zona que se está arreglando (el salón o una zona nueva)
function subTareas() {
  if (S.tarea >= TAREAS.length) return `¡Cafetería completa! Renovaciones: ${S.renov}`;
  const zona = TAREAS[S.tarea].zona, de = TAREAS.filter(t => t.zona === zona), hechas = TAREAS.slice(0, S.tarea).filter(t => t.zona === zona).length;
  const nombre = zona ? ZONAS.find(z => z.id === zona).nombre : 'Tu cafetería';
  return `Arregla ${nombre.charAt(0).toLowerCase() + nombre.slice(1)} · ${hechas} de ${de.length}`;
}
function hacerTarea() {
  const t = tareaActual();
  if (S.monedas < t.cuesta) { SON.error(); return aviso(`Te faltan ${t.cuesta - S.monedas} 🪙<br>Gánalas sirviendo pedidos`); }
  // Desde el tablero: primero se va a la cafetería y ahí se hace la tarea (así se ve el adorno nuevo)
  if (!enCafe()) { if (!cambiando) { cambiarModo(); setTimeout(hacerTarea, 1150); } return; }
  S.monedas -= t.cuesta; if (t.renovar) S.renov++; else S.tarea++; S.diamantes += t.diamantes || 2;
  t.premios.forEach(id => S.regalos.push({ t: 'esp', id }));
  let extra = '';
  if (++S.diaProg >= TAREAS_POR_DIA) { S.diaProg = 0; S.dia++; S.regalos.push({ t: 'esp', id: 'cofre_dorado' }); extra = '<br>¡Completaste el día! +1 cofre dorado'; }
  $('panel').classList.remove('ver');
  // Primero se elige el color; el premio de nivel (si sube) espera a que se confirme
  elegirEstilo(t, extra);
  SON.nivel(); dibujarDeco(); sumarXP(t.xp); dibujar();
  aparecerDeco(t.deco);
}
const TONOS = [0, 110, 220];  // los 3 colores para elegir (giro de tono)
// El adorno nuevo aparece creciendo con destellos (el mostrador, que ya estaba, solo brilla)
// En la cafetería grande cada adorno lleva data-d con su nombre
const enCafe = () => $('app').classList.contains('cafe');
const elsDeco = x => enCafe() ? [...document.querySelectorAll(`#cafeVista [data-d="${x}"]`)] : [];
const rectsDeco = x => elsDeco(x).map(el => el.getBoundingClientRect());
function polvo(r) {
  const x = r.left + r.width / 2, y = r.bottom - 4;
  for (let k = 0; k < 8; k++) {
    const p = document.createElement('i'), a = Math.PI * (k / 7), d = (18 + Math.random() * 16) * ESC;
    p.className = 'polvo'; p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.width = p.style.height = (8 + Math.random() * 8) * ESC + 'px';
    p.style.setProperty('--dx', Math.cos(a) * d * 1.6 * (k % 2 ? 1 : -1) + 'px'); p.style.setProperty('--dy', -Math.sin(a) * d * .5 + 'px');
    document.body.appendChild(p); setTimeout(() => p.remove(), 750);
  }
}
function aparecerDeco(x) {
  // El piso nuevo de una zona no cae ni parpadea: solo brilla
  if (PIEZAS[x]?.fondo) return elsDeco(x).forEach(el => setTimeout(() => chispas(-1, el.getBoundingClientRect()), 200));
  if (enCafe() && !['mostrador', 'toldo', 'luces', 'banderitas', 'pizarra', 'salvavidas'].includes(x)) return elsDeco(x).forEach((el, n) => {
    el.animate([{ transform: 'translateY(-140px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1, offset: .55 }, { transform: 'translateY(-18px)', offset: .75 }, { transform: 'translateY(0)' }],
      { duration: 750, delay: n * 150, easing: 'ease-in', fill: 'backwards' });
    setTimeout(() => { const r = el.getBoundingClientRect(); polvo(r); chispas(-1, r); }, n * 150 + 420);
  });
  elsDeco(x).forEach((el, n) => {
    if (x === 'mostrador' || x === 'toldo') el.animate([{ opacity: 1 }, { opacity: .35, offset: .3 }, { opacity: 1 }], { duration: 600 });
    else el.animate([{ scale: '0', opacity: 0 }, { scale: '1.25', opacity: 1, offset: .6 }, { scale: '1' }], { duration: 550, delay: n * 120, easing: 'ease-out', fill: 'backwards' });
    setTimeout(() => chispas(-1, el.getBoundingClientRect()), n * 120 + 250);
  });
}
let estiloPendiente = null;
// Las piezas que ya tienen sus 3 dibujos se eligen entre ellos; las demás, entre 3 colores. El piso de una zona no se elige
const versiones = x => [0, 1, 2].map(n => `mundo_${x}_${n}`).filter(id => DIBUJOS[id]);
function elegirEstilo(t, extra) {
  estiloPendiente = { t, extra };
  if (PIEZAS[t.deco]?.fondo) return setTimeout(listoEstilo, 900);
  const actual = S.estilos[t.deco] || 0, dib = versiones(t.deco);
  $('estilo').innerHTML = `<b>${dib.length ? 'Elige cuál te gusta' : 'Elige el color'}</b><small>${t.que}</small>
    <div class="ops">${(dib.length ? dib : TONOS).map((x, n) => `<button class="op${dib.length ? ' foto' : ''}${n === actual ? ' sel' : ''}" data-n="${n}"${dib.length ? `><img src="${archivoDe(x)}" alt="">` : ` style="--h:${x}deg"><i></i>`}</button>`).join('')}</div>
    <button class="listo">✓</button>`;
  $('estilo').classList.add('ver');
}
function listoEstilo() {
  const { t, extra } = estiloPendiente;
  estiloPendiente = null; $('estilo').classList.remove('ver');
  const r = rectsDeco(t.deco)[0];
  if (r) { chispas(-1, r); xpVuela(r); }
  SON.une();
  aviso(`¡${t.que}: listo! ✨${extra}<br>Tus premios están en la caja 🎁`);
  setTimeout(mostrarPremio, 900);
}
$('estilo').addEventListener('click', e => {
  if (!estiloPendiente) return;
  const { t } = estiloPendiente;
  const op = e.target.closest('.op');
  if (op) {
    // Se ve el cambio en la escena al momento
    S.estilos[t.deco] = +op.dataset.n; guardar(); dibujarDeco(); SON.toc();
    document.querySelectorAll('#estilo .op').forEach(b => b.classList.toggle('sel', b === op));
    rectsDeco(t.deco).forEach(r => chispas(-1, r));
    return;
  }
  if (e.target.closest('.listo')) listoEstilo();
});
// Adornos que ya se ganaron con las tareas
// Los adornos de las tareas se ven solo en la cafetería grande: la pantalla del tablero no cambia
function dibujarDeco() { dibujarCafe(); }
