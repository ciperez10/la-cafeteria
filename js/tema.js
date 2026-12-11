// La Cafetería · temas de eventos (v3.47, línea gráfica). Un tema cambia solo lo que trae: los dibujos que hay en
// imagenes/temas/<id>/ (con el mismo nombre que el de siempre) y los colores de `colores`. Lo demás queda igual.
// Los temas y sus fechas están en TEMAS (config.js); la guía, en taller/linea_grafica/LINEA_GRAFICA.md
let temaPuesto = '';
// El tema de hoy: el primero de TEMAS cuyas fechas incluyen hoy. Para verlo antes de tiempo: ?tema=<id> en la dirección
function temaDeHoy() {
  const pedido = new URLSearchParams(location.search).get('tema');
  if (pedido != null) return TEMAS.some(t => t.id === pedido) || DIBUJOS_TEMA[pedido] ? pedido : '';
  const hoy = new Date().toISOString().slice(0, 10);
  return (TEMAS.find(t => t.desde <= hoy && hoy < t.hasta) || {}).id || '';
}
function ponerTema(id) {
  if (id === temaPuesto) return;
  const raiz = document.documentElement.style, antes = TEMAS.find(t => t.id === temaPuesto);
  // Quita lo del tema de antes
  for (const k of Object.keys(TEMA_PIEZAS)) raiz.removeProperty('--ui-' + k);
  if (antes) for (const k of Object.keys(antes.colores || {})) raiz.removeProperty(k);
  TEMA_PIEZAS = { ...(DIBUJOS_TEMA[id] || {}) };
  temaPuesto = id;
  document.documentElement.dataset.tema = id;
  // Las piezas de los css (--ui-…) y lo que se dibuja con pic() (archivoDe ya mira TEMA_PIEZAS)
  for (const k of Object.keys(TEMA_PIEZAS)) raiz.setProperty('--ui-' + k, `url("${new URL(archivoDe(k), location.href).href}")`);
  const t = TEMAS.find(x => x.id === id);
  if (t) for (const [k, v] of Object.entries(t.colores || {})) raiz.setProperty(k, v);
}
// v3.48 (capturas del original que mandó el dueño): cada ventana de evento puede tener su propio cartel de título (cartel_<v>)
// y su dibujo grande arriba (arte_<v>), y un tema puede cambiarlos como cualquier dibujo. Sin el dibujo: la cinta de siempre y nada
function tituloV(v, t) {
  const f = archivoDe('cartel_' + v);
  // La ruta va completa: una variable con url() se leería desde la carpeta css/
  return f ? `<h2 class="cartelV" style="background-image:url('${new URL(f, location.href).href}')"><span>${t}</span></h2>` : `<h2>${t}</h2>`;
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
ponerTema(temaDeHoy());   // antes de dibujar nada (solo usa config.js, dibujos.js y base.js)
