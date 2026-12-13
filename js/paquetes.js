// La Cafetería · paquetes de oferta (v3.50): un paquete a la vez con su reloj, pagado con diamantes o monedas (nunca dinero real).
// Los datos están en PAQUETES de config.js; lo comprado y visto, en S.paq
const paqNuevo = () => ({ franja: -1, bienv: 0, bienvB: false, visto: '' });
const HORA = 3600e3;
// El paquete de ahora: { p, fin, clave, comprado } o null. Primero el de bienvenida (una sola vez); si no, el de la franja
function paqueteAhora() {
  if (S.nivel < PAQUETES.desde) return null;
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

// La ventana del paquete: rayos, el dibujo grande, la cinta con la rebaja, lo que trae, el reloj y el botón con el precio
let paqMostrado = '';   // el de la ventana: si ya salió otro, primero se enseña (v3.61)
function abrirPaquete() {
  const A = paqueteAhora(); if (!A) return;
  paqMostrado = A.clave;
  const { p } = A, [n, ico] = precioPaq(p), alcanza = p.monedas ? S.monedas >= p.monedas : S.diamantes >= p.diamantes;
  const trae = picsPremio(p.trae).map(([h, q], k) => `<div class="pqCosa" style="--k:${k}">${h}<b>${q || '×1'}</b></div>`).join('');
  $('panel').innerHTML = `<div class="caja paqV${A.clave === 'bienvenida' ? ' bienv' : ''}"><button class="cerrar" title="Cerrar">✕</button>${tituloV('paquete', p.nombre)}
    <div class="pqReloj">${iconoT('cronometro')} Termina en ${tiempoCorto(A.fin - Date.now())}</div>
    <div class="pqEscena"${fondoPaq()}><i class="pqRayos"></i>${artePaq(p)}<span class="pqRebaja">-${rebajaPaq(p)}%</span></div>
    <div class="pqTrae">${trae}</div>
    ${A.comprado ? `<p class="nota">¡Ya lo compraste! El próximo sale en ${tiempoCorto(A.fin - Date.now())}</p>`
      : `<button class="ajuste pqComprar${alcanza ? '' : ' no'}" data-pq="1">${n} ${ico}</button>`}</div>`;
  $('panel').classList.add('ver');
}
// Línea gráfica: con el dibujo arte_paquete (o el de un tema) la escena lo lleva de fondo, detrás de los rayos y lo que trae
const fondoPaq = () => { const f = archivoDe('arte_paquete'); return f ? ` style="background:url('${new URL(f, location.href).href}') center/cover"` : ''; };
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
const nadaAbierto = () => !($('panel').classList.contains('ver') || $('premio').classList.contains('ver') || $('guia').classList.contains('ver') || $('sobreCapa') || enCuento() || $('app').classList.contains('obra') || S.tuto >= 0);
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
  b.hidden = !A || A.comprado;
  if (b.hidden) return;
  poner('paqueteBtnR', `-${rebajaPaq(A.p)}%`); poner('paqueteBtnT', tiempoCorto(A.fin - Date.now()));
}
$('paqueteBtn').addEventListener('click', () => { SON.toc(); abrirPaquete(); });

$('panel').addEventListener('click', e => {
  const t = e.target.closest('[data-pq],[data-verpq]'); if (!t) return;
  if (t.dataset.verpq != null) { SON.toc(); abrirPaquete(); } else comprarPaquete(t);
});
