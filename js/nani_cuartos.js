// La Cafetería · los cuartos de Nani (v3.82, ocho fondos del dueño): cuál se ve, probarlo sin pagar, comprarlo y cambiarlo. Nombres y precios: NANI_CUARTOS (config.js).
// Guardado: S.mascota.cuartos = los que compró (para siempre) y S.mascota.cuarto = el que tiene puesto. Cambiar de cuarto solo cambia el fondo.
// Las medidas son las de la guía del dueño: un cuadrado de 480 × 480, centrado y sin deformar (css/mascota.css, .escenaN); lo que sobre a los lados es el mismo dibujo en espejo.
const CUARTO_INICIAL = Object.keys(NANI_CUARTOS).find(id => !NANI_CUARTOS[id].precio);
const tieneCuarto = id => !!NANI_CUARTOS[id] && (!NANI_CUARTOS[id].precio || (S.mascota.cuartos || []).includes(id));
// El elegido; si fuera uno que esta versión no conoce, se ve el incluido (sin tocar lo guardado)
const cuartoPuesto = () => tieneCuarto(S.mascota.cuarto) ? S.mascota.cuarto : CUARTO_INICIAL;
// El que se está probando: { id, precio, seguro } (seguro = desde cuándo pregunta «¿Comprar?»). Nunca se guarda: al cerrar, cambiar de pestaña o cancelar vuelve el suyo
let pruebaCuarto = null;
const cuartoVisto = () => pruebaCuarto ? pruebaCuarto.id : cuartoPuesto();
const enEscena = ([x, y, w, h]) => `--cx:${x};--cy:${y};--cw:${w};--ch:${h}`;
// Dónde va cada cosa [x, y, ancho, alto] en el cuadrado de 480
const SITIO_N = { camita: [13, 279.3, 142, 142], favorito: [350, 301, 70, 70], comida: [304, 371, 79, 79], agua: [380, 361, 76, 76], regalo: [404, 226, 62, 62], sueno: [194, 113, 114, 114],
  juguetes: [[418, 300, 50, 50], [22, 294, 52, 52], [108, 290, 46, 46], [66, 284, 46, 46]], popos: [[150, 414, 58, 58], [232, 418, 58, 58], [74, 416, 58, 58]] };
// Su sombra en el piso: la de la guía para cada cosa; para un juguete, según su tamaño
const SOMBRA_N = { camita: [7, 366, 149, 56], comida: [303, 414, 78, 34], agua: [381, 403, 76, 34] };
const sombraJug = ([x, y, w]) => [x - w * .04, y + w * .73, w * 1.09, w * .34];
const sombraN = r => `<i class="escenaN sombraN" style="${enEscena(r)}"><img src="${urlNani('cuartos/tienda/sombra')}" draggable="false"></i>`;

// Pone el fondo del cuarto que toca. El nuevo entra fundiéndose cuando ya está listo y el de antes se suelta: nunca hay más de dos en memoria.
// Si no llega (sin internet), mientras tanto se ve el incluido y se vuelve a pedir
function ponCuarto() {
  const f = cuartoP() && cuartoP().querySelector('.fondoC'), id = cuartoVisto(); if (!f || f.dataset.c === id) return;
  f.dataset.c = id;
  const trae = (c, plan) => {
    const C = NANI_CUARTOS[c], u = urlNani('cuartos/fondos/' + C.fondo), im = new Image(), sigue = () => f.isConnected && f.dataset.c === id;
    im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(() => {
      if (!sigue()) return;
      const capa = document.createElement('i'), img = x => `<span class="escenaN${x ? ' espejoN' : ''}" style="${enEscena([x, 0, 480, 480])}"><img src="${im.src}" draggable="false"></span>`; capa.className = 'capaF'; capa.dataset.c = c;
      capa.style.setProperty('--tn', C.tono);
      capa.innerHTML = img(-479) + img(479) + '<i class="ladoN"></i><i class="ladoN der"></i>' + img(0) + C.ventanas.map(v => `<i class="escenaN ventanaC" style="${enEscena(v)}"></i><i class="escenaN estrellasC" style="${enEscena(v)}"></i>`).join('');
      const viejas = [...f.querySelectorAll('.capaF')]; f.insertBefore(capa, f.querySelector('.cuadroC'));
      const fuera = () => viejas.forEach(v => v.remove()), a = viejas.length && animaP(capa, [{ opacity: 0 }, { opacity: 1 }], 320); if (a) a.onfinish = a.oncancel = fuera; else fuera();
    });
    im.onerror = () => { if (!sigue()) return; if (plan && c !== CUARTO_INICIAL && !f.querySelector('.capaF')) trae(CUARTO_INICIAL); if (plan) insiste(im); };
    im.src = u;
  };
  trae(id, true);
}

// Tocar uno en la Tienda: el suyo se pone gratis; el que no tiene, se prueba (sin cobrar ni guardar nada)
function tocaCuarto(id) {
  const C = NANI_CUARTOS[id]; if (!C) return; SON.toc();
  if (!tieneCuarto(id)) pruebaCuarto = { id, precio: C.precio, seguro: 0 };
  else { pruebaCuarto = null; if (cuartoPuesto() !== id) { S.mascota.cuarto = id; guardar(); } }
  refrescarPerro();
}
function cancelaCuarto() { if (!pruebaCuarto) return; pruebaCuarto = null; SON.toc(); refrescarPerro(); }
// «Comprar» pregunta con su nombre y su precio; «Sí, comprar» cobra. Antes de cobrar se revisa todo otra vez, y un doble toque rápido no cuenta como el sí
function compraCuarto() {
  const p = pruebaCuarto, m = S.mascota, C = p && NANI_CUARTOS[p.id]; if (!C) return;
  if (tieneCuarto(p.id)) { pruebaCuarto = null; return refrescarPerro(); }   // ya es suyo: no se cobra otra vez
  if (S.monedas < C.precio) { SON.error(); p.seguro = 0; aviso(`Te faltan ${C.precio - S.monedas} ${monedaT()}`); return refrescarPerro(); }
  if (!p.seguro || p.precio !== C.precio) { p.seguro = Date.now(); p.precio = C.precio; SON.toc(); return refrescarPerro(); }
  if (Date.now() - p.seguro < 450) return;
  pruebaCuarto = null; S.monedas -= C.precio; m.cuartos = [...(m.cuartos || []), p.id]; m.cuarto = p.id;
  guardar(); dibujarBarra(); SON.monedas(); refrescarPerro(); aviso(`¡${C.nombre} es de ${m.nombre}! 🐾<br>Cámbialo cuando quieras, gratis`);
  if (!durmiendo() && m.banio == null) { posar('feliz', 2000); refrescarPerro(); festeja(300); }
}
// Lo que sale en la pestaña Cuarto de su Tienda: las miniaturas y, si se está probando uno, la barrita para comprarlo o dejarlo
function cuerpoCuartos() {
  const p = pruebaCuarto, visto = cuartoVisto(), ico = r => objN('cuartos/tienda/' + r, r === 'candado' ? '🔒' : '✅', 'marcaC');
  const L = Object.entries(NANI_CUARTOS).map(([id, C]) => {
    const suyo = tieneCuarto(id), uso = suyo && cuartoPuesto() === id;
    return `<div class="artP cuartoT${uso ? ' on' : ''}${p && visto === id ? ' prueba' : ''}" data-cuarto="${id}"><span class="miniC">${objN('cuartos/miniaturas/' + C.fondo, '🏠')}${uso ? ico('equipado') : suyo ? '' : ico('candado')}</span><b>${C.nombre}</b><small>${suyo ? uso ? 'En uso' : 'Elegir' : C.precio + ' ' + monedaT()}</small></div>`;
  });
  if (!p) return [L, 'Tócalo y pruébalo gratis: se ve al momento'];
  const C = NANI_CUARTOS[p.id], falta = C.precio - S.monedas;
  return [L, `<div class="pruebaC"><span>${p.seguro ? `¿Comprar <b>${C.nombre}</b> por ${C.precio} ${monedaT()}?` : `Probando <b>${C.nombre}</b>${falta > 0 ? `<br>Te faltan ${falta} ${monedaT()}` : ''}`}</span>
    <button class="noC" data-cancelac="1">${p.seguro ? 'No' : 'Cancelar'}</button><button class="compraP" data-comprac="1"${falta > 0 ? ' disabled' : ''}>${p.seguro ? 'Sí, comprar' : `${C.precio} ${monedaT()}`}</button></div>`];
}
