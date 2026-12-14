// La Cafetería · temas de eventos (v3.47, línea gráfica). Un tema cambia solo lo que trae: los dibujos que hay en
// imagenes/temas/<id>/ (con el mismo nombre que el de siempre) y los colores de `colores`. Lo demás queda igual.
// Los temas y sus fechas están en TEMAS (config.js); la guía, en taller/linea_grafica/LINEA_GRAFICA.md
let temaPuesto = '';
// El tema de hoy: el primero de TEMAS cuyas fechas incluyen hoy y que ya tiene sus dibujos (v3.56: sin ellos no cambia nada). Para verlo antes de tiempo: ?tema=<id> en la dirección
function temaDeHoy() {
  const pedido = new URLSearchParams(location.search).get('tema');
  if (pedido != null) return TEMAS.some(t => t.id === pedido) || DIBUJOS_TEMA[pedido] ? pedido : '';
  const d = new Date(), hoy = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');   // la fecha de aquí (toISOString da la de Londres: el evento acababa 4 horas antes)
  return (TEMAS.find(t => DIBUJOS_TEMA[t.id] && t.desde <= hoy && hoy < t.hasta) || {}).id || '';
}
function ponerTema(id) {
  if (id === temaPuesto) return;
  const raiz = document.documentElement.style, antes = TEMAS.find(t => t.id === temaPuesto);
  // Quita lo del tema de antes
  for (const k of Object.keys(TEMA_PIEZAS)) raiz.removeProperty('--ui-' + k);
  raiz.removeProperty('--g-caja'); raiz.removeProperty('--g-patron');
  if (antes) for (const k of Object.keys(antes.colores || {})) raiz.removeProperty(k);
  TEMA_PIEZAS = { ...(DIBUJOS_TEMA[id] || {}) };
  temaPuesto = id;
  document.documentElement.dataset.tema = id;
  // Las piezas de los css (--ui-…) y lo que se dibuja con pic() (archivoDe ya mira TEMA_PIEZAS)
  for (const k of Object.keys(TEMA_PIEZAS)) raiz.setProperty('--ui-' + k, `url("${new URL(archivoDe(k), location.href).href}")`);
  // v3.56: el patrón del kit va detrás de las listas (v3.59: y en la pizarra de la semana)
  if (TEMA_PIEZAS.patron) for (const k of ['--g-caja', '--g-patron']) raiz.setProperty(k, `url("${new URL(archivoDe('patron'), location.href).href}") 0 0/128px`);
  const t = TEMAS.find(x => x.id === id);
  if (t) for (const [k, v] of Object.entries(t.colores || {})) raiz.setProperty(k, v);
  // v3.56: la portada son <img> de index.html (se cambian mientras se ve la dedicatoria; desde v3.89 va por capas: portada_fondo, portada_letrero…)
  const P = document.querySelector('#carga .arteP picture');
  if (P) { P.querySelector('source').srcset = archivoDe('portada_fondo_ipad'); document.querySelectorAll('#carga .arteP img').forEach(i => { const u = archivoDe(i.dataset.p = i.dataset.p || i.src.split('/').pop().replace(/\.\w+$/, '')); if (!i.src.endsWith(u)) i.src = u; }); }
}
// v3.48 (capturas del original que mandó el dueño): cada ventana de evento puede tener su propio cartel de título (cartel_<v>)
// y su dibujo grande arriba (arte_<v>), y un tema puede cambiarlos como cualquier dibujo. Sin el dibujo: la cinta de siempre y nada
function tituloV(v, t) {
  // v3.56: un evento con su cinta la pone en todas las ventanas (menos en las que traiga su propio cartel)
  const cinta = TEMA_PIEZAS.cinta && !TEMA_PIEZAS['cartel_' + v], f = archivoDe(cinta ? 'cinta' : 'cartel_' + v);
  // La ruta va completa: una variable con url() se leería desde la carpeta css/
  // v3.53: el título va centrado en la tablita lisa de ese cartel (CAJA_CARTEL, medida en cada dibujo; un tema sin la suya usa la del molde)
  const c = cinta ? [18, 20, 82, 70] : (!TEMA_PIEZAS['cartel_' + v] && typeof CAJA_CARTEL !== 'undefined' && CAJA_CARTEL[v]) || [19, 23, 81, 83];
  const caja = `left:${c[0]}%;top:${c[1]}%;right:${100 - c[2]}%;bottom:${100 - c[3]}%`;
  if (f) requestAnimationFrame(encajarTitulo);
  return f ? `<h2 class="cartelV${cinta ? ' cintaV' : ''}" style="background-image:url('${new URL(f, location.href).href}')"><span style="${caja}">${t}</span></h2>` : `<h2>${t}</h2>`;
}
function arteV(v) {
  const f = archivoDe('arte_' + v); if (!f) return '';
  requestAnimationFrame(encajarArte);   // ya en pantalla, antes de pintarla
  return `<div class="arteV"><img src="${f}" alt=""></div>`;
}
// El dibujo grande se achica (o se esconde) lo justo para que la ventana quepa sin deslizar (iPhone SE)
function encajarArte() {
  const p = $('panel'), a = p.querySelector('.arteV'); if (!a) return;
  a.style.height = ''; a.style.display = '';
  let h = a.offsetHeight;
  while (p.scrollHeight > p.clientHeight + 2 && h > 64) { h -= 8; a.style.height = h + 'px'; }
  if (p.scrollHeight > p.clientHeight + 2) a.style.display = 'none';
}
// Medida del cartel (v3.53, el dueño midió el juego original): con sus adornos, como mucho el 95 % del ancho de la ventana, y su
// tablita, como mucho el 74 % (el cartel más largo del original). El título va en un solo renglón dentro de la tablita: si no cabe,
// la letra se achica lo justo (hasta 12 px)
function encajarTitulo() {
  const s = $('panel').querySelector('h2.cartelV>span'); if (!s) return;
  const h = s.parentNode, caja = h.closest('.caja'), W = caja.offsetWidth;   // offsetWidth: la ventana entra con rebote (escalada)
  const c = s.style, tab = (100 - parseFloat(c.left) - parseFloat(c.right)) / 100;
  if (!caja.classList.contains('mini')) {
    const w = Math.round(Math.min(W * .95, W * .74 / tab, 420));
    h.style.width = w + 'px'; h.style.marginTop = -Math.round(w * (h.classList.contains('cintaV') ? 206 : 260) / 900 * .73) + 'px';
    // La ✕ baja a la esquina, justo debajo del cartel (como en el original), para no tapar sus adornos
    const x = caja.querySelector(':scope>.cerrar');
    if (x) { x.style.top = (h.offsetTop + h.offsetHeight - 14) + 'px'; x.style.right = '-24px'; }
  }
  s.style.fontSize = '';
  let t = parseFloat(getComputedStyle(s).fontSize);
  while (s.scrollWidth > s.clientWidth + 1 && t > 12) { t -= 1; s.style.fontSize = t + 'px'; }
}
ponerTema(temaDeHoy());   // antes de dibujar nada (solo usa config.js, dibujos.js y base.js)
