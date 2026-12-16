// La Cafetería · paquetes de oferta (v3.50): un paquete a la vez con su reloj, pagado con diamantes o monedas (nunca dinero real).
// Los datos están en PAQUETES de config.js; lo comprado y visto, en S.paq
const paqNuevo = () => ({ franja: -1, bienv: 0, bienvB: false, visto: '' });
const HORA = 3600e3;
// El paquete de ahora: { p, fin, clave, comprado } o null. Primero el de bienvenida (una sola vez); si no, el de la franja
function paqueteAhora() {
  if (!EVENTOS_EXTRA.ofertas || S.nivel < PAQUETES.desde) return null;
  const B = PAQUETES.bienvenida, ahora = Date.now();
  if (S.nivel >= B.nivel && !S.paq.bienvB) {
    if (!S.paq.bienv) S.paq.bienv = ahora;
    const fin = S.paq.bienv + B.dura * HORA;
    if (ahora < fin) return { p: B, fin, clave: 'bienvenida', comprado: false };
  }
  const franja = Math.floor((ahora - INICIO_EVENTOS) / (PAQUETES.cada * HORA));
  const p = PAQUETES.lista[Math.floor(azarFijo(franja + 7) * PAQUETES.lista.length)];
  return { p, fin: INICIO_EVENTOS.getTime() + (franja + 1) * PAQUETES.cada * HORA, clave: 'f' + franja, franja, comprado: S.paq.franja === franja };
}
// Un número «al azar» que es el mismo para todos con la misma semilla (así todas ven el mismo paquete en la misma franja)
const azarFijo = n => { const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const precioPaq = p => p.monedas ? [p.monedas, pic('icono_moneda', '🪙')] : [p.diamantes, pic('icono_diamante', '💎')];
const rebajaPaq = p => Math.round((1 - (p.monedas || p.diamantes) / p.valor) * 100);

// La ventana del paquete (v3.89, dibujos del dueño, css/paquetes.css): el macuto en la estera, la etiqueta con la rebaja, lo que trae en sus platitos y el botón con el precio
let paqMostrado = '';   // el de la ventana: si ya salió otro, primero se enseña (v3.61)
function abrirPaquete() {
  const A = paqueteAhora(); if (!A) return;
  paqMostrado = A.clave;
  const { p } = A, [n, ico] = precioPaq(p), alcanza = p.monedas ? S.monedas >= p.monedas : S.diamantes >= p.diamantes;
  const trae = picsPremio(p.trae).map(([h, q]) => `<div class="pqCosa">${pz('paquete_6', 'pqPlato')}${h}<b>${q || '×1'}</b></div>`).join('');
  const inicio = A.clave === 'bienvenida', invierno = FEST.traje();
  const titulo = inicio ? 'Pack de inicio' : invierno ? 'Especial de Navidad' : p.nombre;
  const estaba = ventanaAbierta('.e-paquete'), v = abrirLugar('paquete', `paqV ${inicio?'bienv':''}`, ['paquete_1', titulo], `
    ${invierno ? `<div class="pqInvierno" style="background-image:url('${archivoDe('fest_taller_n')}')"></div>` : ''}
    <div class="esReloj pqReloj">${iconoT('cronometro')} Termina en <span id="pqCuenta">${tiempoCorto(A.fin-Date.now())}</span></div>
    <i class="pqRayos"></i>${pic('es_fiorella_4', '', 'pqFiorella')}<div class="pqCan">${pz('paquete_3')}${artePaq(p)}${pz('paquete_2', 'pqCerrado')}${pz('paquete_4', 'pqTapa')}</div>
    <span class="pqRebaja">${pz('paquete_5')}<b>-${rebajaPaq(p)}%</b></span>
    <div class="pqTrae">${trae}</div>
    ${A.comprado ? `<p class="pqYa">¡Ya lo compraste!<br>El próximo sale en ${tiempoCorto(A.fin - Date.now())}</p>`
      : `<button class="pqComprar${alcanza ? '' : ' no'}" data-pq="1">Comprar · ${n} ${ico}</button>`}`);
  if (!estaba) destapaPaquete(v);
}
// v3.89: el macuto tiembla, salta la tapa y cada cosa sale volando hasta su platito
function destapaPaquete(v) {
  const $v = s => v.querySelector(s), can = $v('.pqCan'), R = can.getBoundingClientRect(), z = R.width / can.offsetWidth || 1;
  animaP(can, [{ translate: '0 -150px', opacity: 0 }, { translate: '0 0', opacity: 1, offset: .34 }, { scale: '1.07 .9', offset: .42 }, { scale: '1', offset: .5 }, { rotate: '-4deg', offset: .58 }, { rotate: '4deg', offset: .66 }, { rotate: '-5deg', offset: .74 }, { rotate: '5deg', offset: .82 }, { rotate: '0deg', scale: '1.06 .92', offset: .92 }, { scale: '1' }], 1150, { fill: 'backwards' });
  animaP($v('.pqCerrado'), [{ opacity: 1 }, { opacity: 1, offset: .99 }, { opacity: 0 }], 1150, { fill: 'backwards' });
  animaP($v('.pqTapa'), [{ opacity: 1, translate: '0 0' }, { opacity: 1, translate: '46px -120px', rotate: '50deg', offset: .55 }, { opacity: 0, translate: '120px 40px', rotate: '150deg' }], 760, { delay: 1150 });
  for (const s of ['.pqArte', '.pqRebaja', '.pqComprar']) animaP($v(s), [{ scale: '0' }, { scale: '1.15', offset: .7 }, { scale: '1' }], 420, { delay: s === '.pqArte' ? 1180 : 1750, fill: 'backwards' });
  v.querySelectorAll('.pqCosa').forEach((x, k) => {
    const r = x.getBoundingClientRect(), dx = (R.left + R.width / 2 - r.left - r.width / 2) / z, dy = (R.top + R.height * .25 - r.top - r.height * .4) / z;
    animaP(x.querySelector(':scope>.pic'), [{ translate: `${dx}px ${dy}px`, scale: '.2', opacity: 0 }, { translate: `${dx * .6}px ${dy - 70}px`, scale: '1.3', opacity: 1, offset: .45 }, { translate: '0 0', scale: '1' }], 620, { delay: 1200 + k * 110, fill: 'backwards', easing: 'ease-in-out' });
    animaP(x.querySelector('b'), [{ scale: '0' }, { scale: '1' }], 220, { delay: 1780 + k * 110, fill: 'backwards' });
  });
}
// El dibujo grande: lo más valioso que trae
const artePaq = p => `<span class="pqArte">${p.trae.id ? picDe({ t: 'esp', id: p.trae.id }) : p.trae.sobre ? sobreP() : p.trae.energia ? pic('icono_energia', '⚡') : pic('icono_moneda', '🪙')}</span>`;

function comprarPaquete(el) {
  const A = paqueteAhora(); if (!A || A.comprado || A.clave !== paqMostrado) return abrirPaquete();
  const { p } = A;
  if (p.monedas ? S.monedas < p.monedas : S.diamantes < p.diamantes) {
    SON.error(); return aviso(p.monedas ? 'Te faltan monedas<br>Las ganas sirviendo pedidos' : 'Te faltan diamantes<br>Sirve pedidos de nivel alto 💎');
  }
  if (p.monedas) S.monedas -= p.monedas; else S.diamantes -= p.diamantes;
  if (A.clave === 'bienvenida') S.paq.bienvB = true; else S.paq.franja = A.franja;
  darPremio(p.trae);
  // Lo que trae sale volando de su casilla: lo que tiene contador, a su contador; lo demás, a la caja de regalos o al álbum
  const casillas = [...$('panel').querySelectorAll('.pqCosa')].map(x => x.getBoundingClientRect());
  tiposPremio(p.trae).forEach((t, k) => { const r = casillas[k]; if (!r) return;
    if (RECURSO[t]) recursoVuela(t, p.trae[t], r);
    else { const dest = t === 'sobre' ? $('albumBtn') : [$('regalos'), $('batidorBtn')].find(x => x.getBoundingClientRect().width);
      if (dest && dest.getBoundingClientRect().width) vuela(picsPremio(p.trae)[k][0], r, dest.getBoundingClientRect(), { dur: 650, arco: 80, tam: 40, retraso: 120 + k * 90 }); } });
  chispas(-1, el.getBoundingClientRect()); SON.nivel(); vibrar(30);
  $('panel').classList.remove('ver'); guardar(); dibujar();
  const resto = textoPremio({ ...p.trae, energia: 0, monedas: 0, diamantes: 0 });
  if (resto) avisoLuego(() => avisoPremio('¡Comprado!', p.trae, true));
}

// Sale sola una vez por paquete nuevo, solo al entrar o al volver al juego (entre 6 s y 90 s después, nunca a mitad de una jugada)
// y cuando no hay nada más en pantalla. El reloj de inicio.js la llama cada segundo; al volver al juego, inicio.js pone paqDesde
let paqDesde = Date.now();
const nadaAbierto = () => !(VISITA || $('panel').classList.contains('ver') || $('premio').classList.contains('ver') || $('guia').classList.contains('ver') || $('sobreCapa') || enCuento() || $('app').classList.contains('obra') || S.tuto >= 0);
function ofrecerPaquete() {
  const A = paqueteAhora();
  const t = Date.now() - paqDesde;
  if (!A || A.comprado || S.paq.visto === A.clave || t < 6000 || t > 90000 || document.hidden) return;
  if (!nadaAbierto()) return;
  S.paq.visto = A.clave; guardar(); abrirPaquete();
}

// Su tarjeta (v3.62, pedido del dueño: a la derecha con las del Pase y Tesoros, solo en la cafetería): la rebaja en la esquina y el reloj abajo
function pintarPaquete() {
  const b = $('paqueteBtn'); if (!b) return;
  const A = paqueteAhora();
  if ($('pqCuenta') && ventanaAbierta('.e-paquete')) {
    if (A && A.clave === paqMostrado) poner('pqCuenta', tiempoCorto(A.fin - Date.now()));
    else if (A) abrirPaquete();
  }
  b.hidden = !A || A.comprado;
  if (b.hidden) return;
  poner('paqueteBtnR', `-${rebajaPaq(A.p)}%`); poner('paqueteBtnT', tiempoCorto(A.fin - Date.now()));
}
$('paqueteBtn').addEventListener('click', () => { SON.toc(); abrirPaquete(); });

$('panel').addEventListener('click', e => {
  const t = e.target.closest('[data-pq],[data-verpq]'); if (!t) return;
  if (t.dataset.verpq != null) { SON.toc(); abrirPaquete(); } else comprarPaquete(t);
});
