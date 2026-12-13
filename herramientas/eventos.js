// El calendario de la fábrica de eventos y una revisión de cada uno (v3.69).
// Uso: node herramientas/eventos.js [semanas]   ·  sale con error si a un evento le falta un dibujo, su recuerdo o un dato (lo revisa p_eventos)
const fs = require('fs'), vm = require('vm'), path = require('path'), raiz = path.join(__dirname, '..'), lee = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const c = { console, screen: { width: 390, height: 844 }, document: { documentElement: { classList: { toggle() {} } } }, navigator: {}, localStorage: { getItem() {} }, location: { search: '' } };
c.window = c; vm.createContext(c);
const J = lee('js/eventos.js'), dia = /const INICIO_EVENTOS = .*?;/.exec(lee('js/minijuego.js'))[0], a = J.indexOf('function eventoDel('), z = J.indexOf('\n}', a) + 2;
vm.runInContext(`${lee('dibujos.js')}\n${lee('muebles3d.js')}\n${lee('config.js')}\n${dia}\n${J.slice(a, z)}\nglobalThis.X = { EVENTO, MUEBLES, FOTOS, DIBUJOS, LUCES, eventoDel };`, c);
const { EVENTO, MUEBLES, FOTOS, DIBUJOS, eventoDel } = c.X, mal = [];
for (const e of EVENTO.lista) {
  const di = t => mal.push(`${e.id}: ${t}`);
  for (const k of ['nombre', 'gracias', 'ficha', 'fondo', 'figuras', 'recuerdo', 'efecto', 'frases']) if (!e[k]) di(`le falta «${k}»`);
  if (!EVENTO[e.molde]) di(`su molde «${e.molde}» no existe`);
  if (e.mesa && e.mesa.length !== e.figuras.length) di('su mesa no cuadra con sus figuras');
  if (e.molde === 'carrera' && !EVENTO.carrera.meta[e.cuenta]) di(`no hay meta para «${e.cuenta}»`);
  if (!e.hueco && !e.cada && !(e.desde && e.hasta)) di('no tiene hueco ni fechas: nunca saldría');
  for (const d of [e.ficha, e.fondo, ...(e.figuras || []), 'tarjeta_ev_' + e.id]) if (d && !DIBUJOS[d]) di(`falta el dibujo ${d}`);
  for (const [p, color] of [...(e.mundo || []), ...(e.vuelan || []).map(x => ['evento', 'cometa_' + x[0]])]) if (!FOTOS[p] || !FOTOS[p].colores.includes(color)) di(`falta la pieza 3D ${p}_${color}`);
  if (!MUEBLES[e.recuerdo] || MUEBLES[e.recuerdo].recuerdo !== e.id) di(`su recuerdo «${e.recuerdo}» no está en MUEBLES con recuerdo: '${e.id}'`);
}
for (const c of EVENTO.arma.cosas) if (!MUEBLES[c.mueble] || MUEBLES[c.mueble].recuerdo !== 'arma' || !DIBUJOS['recuerdo_' + c.mueble] || c.lleva.some(l => !DIBUJOS['arreglo_' + l])) mal.push(`arma: a «${c.mueble}» le falta algo`);
for (const q of EVENTO.cava.playas) for (const t of q.t) if (!EVENTO.cava.tesoros[t] || !DIBUJOS['cava_' + t]) mal.push(`cava: el tesoro ${t} no existe`);
const semanas = +process.argv[2] || 8, d = new Date(), dos = n => String(n).padStart(2, '0'); d.setHours(0, 0, 0, 0); let antes = '';
for (let k = 0; k < semanas * 7; k++, d.setDate(d.getDate() + 1)) {
  const A = eventoDel(d); if (!A || A.clave === antes) continue; antes = A.clave;
  const fin = new Date(A.fin - 1); console.log(`${dos(d.getDate())}/${dos(d.getMonth() + 1)} al ${dos(fin.getDate())}/${dos(fin.getMonth() + 1)}  ${A.ev.nombre.padEnd(22)} ${A.ev.molde.padEnd(8)} ?dia=${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`);
}
if (mal.length) { console.error('\nMAL\n' + mal.join('\n')); process.exit(1); }
