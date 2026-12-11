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
ponerTema(temaDeHoy());   // antes de dibujar nada (solo usa config.js, dibujos.js y base.js)
