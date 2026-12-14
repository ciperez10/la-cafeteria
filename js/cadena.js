// La Cafetería · ventana de una cadena y ficha de un objeto.
// ---------- Panel de cadena ----------
const cuantos = id => S.b.filter(o => o && o.bloq !== 'caja' && (o.t === 'obj' ? `${o.c}_${o.l}` : o.id) === id).length;
const burbuja = id => { const n = cuantos(id); return n ? `<b class="cuantos" data-id="${id}" title="Ver dónde están">${n}</b>` : ''; };
let resalto = null, tResalto;
function resaltar(id) {
  $('panel').classList.remove('ver');
  resalto = { id, hasta: Date.now() + 1500 };
  SON.toc(); dibujar();
  clearTimeout(tResalto); tResalto = setTimeout(() => { resalto = null; dibujar(); }, 1500);
}
// falta = se abrió tocando algo que le falta a un pedido: con «Tenerlo ya» se paga con diamantes y sale en el tablero (v3.67)
function abrirCadena(c, actual = 0, falta = false) {
  guia('receta');   // ya sabe que tocando la comida se ve cómo se hace (js/guia.js)
  const cad = CADENAS[c];
  const pasos = cad.niveles.map(([nombre, emo], k) => {
    const l = k + 1, id = `${c}_${l}`;
    if (!S.vistos[id]) return pasoTapado();
    return `<div class="paso ${l === actual ? 'actual' : ''}">${pic(id, emo)}<div class="n">${nombre}</div>${burbuja(id)}</div>`;
  }).join('');
  const da = id => (GENERADORES[id].produce || []).some(x => x.c === c);
  const gens = Object.entries(GENERADORES).filter(([id]) => da(id) && !Object.keys(GENERADORES).some(k => GENERADORES[k].une === id && da(k)))
    .map(([id, g]) => `<span class="gen" title="${g.nombre}">${pic(id, g.emo)}</span>`).join(' ');
  const titulo = actual ? cad.niveles[actual - 1][0] : `Cadena de ${cad.nombre}`;
  abrirReceta(titulo, actual ? `Nivel ${actual} de ${cad.niveles.length}` : `${cad.niveles.length} niveles`, `<div class="grilla">${pasos}</div>${actual && cad.niveles.length < 9 ? reGrande(pic(`${c}_${actual}`, '🍽️'), 'chica') : ''}
    <div class="origen${falta ? ' conYa' : ''}"><div>Producido por:<br>${gens}</div>${falta ? `<div><span class="yaT">o tenerlo ya:</span><br><button class="yaB" data-ya="${c}_${actual}">${pic(`${c}_${actual}`, '🍽️')}<b>${PRECIO_YA(actual)}</b>${pic('icono_diamante', '💎')}</button></div>` : ''}</div>`);
}
// v3.89 (dibujos del dueño, css/lugares.css): la ficha es una página del recetario. Cada cosa en su azulejo; lo que no se ha descubierto va tapado con su servilleta
const reGrande = (dib, cls = '') => `<div class="reGrande ${cls}">${dib}<i></i><i></i><i></i></div>`;   // grande en la página, flotando en su luz: algo sin familia o de una cadena corta
const pasoTapado = () => `<div class="paso oculto"><span class="pic">?</span>${pz('casa_4', 'reServ')}</div>`;
function abrirReceta(titulo, sub, cuerpo, cls = '') {
  const v = abrirLugar('receta', `cadenaV ${cls}`, null, `<div class="reHoja"><h2 style="font-size:${Math.min(27, 27 * 19 / titulo.length).toFixed(1)}px">${titulo}</h2>${sub ? `<div class="sub">${sub}</div>` : ''}${cuerpo}</div>`);
  cabeE(v, '.reHoja');
}
// Tenerlo ya: pide un segundo toque antes de gastar diamantes; la comida cae cerca del centro (o en la caja de regalos, si no cabe)
function tenerloYa(b) {
  const [c, l] = b.dataset.ya.split('_'), p = PRECIO_YA(+l);
  if (S.diamantes < p) { $('panel').classList.remove('ver'); SON.error(); return abrirTienda('ayudas'); }
  if (!b.classList.contains('segura')) { SON.toc(); b.classList.add('segura'); b.parentNode.querySelector('.yaT').textContent = '¡Toca otra vez!'; return; }
  const r = b.querySelector('.pic').getBoundingClientRect(), o = { t: 'obj', c, l: +l }, i = vecinaLibre(rc(Math.floor(FILAS / 2), Math.floor(COLS / 2)));
  S.diamantes -= p; $('panel').classList.remove('ver');
  if (i < 0) { S.regalos.push(o); SON.une(); guardar(); dibujar(); return aviso('Está en tu caja de regalos<br>El tablero está lleno'); }
  S.b[i] = o; enVuelo.add(i); guardar(); dibujar(); SON.sale();
  vuela(picDe(o), r, celdaEl(i).getBoundingClientRect(), { tam: 48, arco: 60, dur: 520 }).then(() => { enVuelo.delete(i); SON.une(+l); dibujar(i); chispas(i); });
}
$('panel').addEventListener('click', e => { const b = e.target.closest('[data-ya]'), t = e.target.closest('.e-receta .paso.oculto'); if (b) tenerloYa(b);
  if (t) { SON.toc(); animaP(t.querySelector('.reServ'), [{ transform: 'none' }, { transform: 'rotate(-24deg) translateY(-34%)', offset: .3 }, { transform: 'rotate(-20deg) translateY(-30%)', offset: .7 }, { transform: 'none' }], 1100); } });   // la servilleta se asoma y vuelve a tapar
// Ficha de cualquier cosa del tablero: su cadena y lo que produce o trae
const clave = x => x.id || x.gen || `${x.c}_${x.obj[0]}`;
function fichaTabla(x) {
  let ico, nombre;
  if (x.id || x.gen) { const id = x.id || x.gen, d = datos({ t: x.gen ? 'gen' : 'esp', id }); ico = pic(id, d.emo); nombre = d.nombre; }
  else if (x.c) {
    const id = `${x.c}_${x.obj[0]}`, [n, emo] = CADENAS[x.c].niveles[x.obj[0] - 1];
    ico = pic(id, emo); nombre = n;  // lo que produce se ve siempre (la cadena sí guarda sus «?»)
  }
  else { ico = '<span class="pic"><span class="emo">🍽️</span></span>'; nombre = `Comida nivel ${x.obj[0]} a ${x.obj[1]}`; }
  return `<div class="paso prod${ico.includes('>?<') ? ' oculto' : ''}">${ico}<div class="n">${nombre}</div>${x.nuevo ? '<span class="nuevo">¡Nuevo!</span>' : ''}</div>`;
}
const seccion = (t, html) => `<div class="seccion">${t}</div><div class="grilla">${html}</div>`;
// Cadena de un especial o de un generador, del primero al último
function familia(id, dic = ESPECIALES) {
  let a = id;
  for (let p; (p = Object.keys(dic).find(k => dic[k].une === a)); ) a = p;
  const f = [a];
  while (dic[f[f.length - 1]].une) f.push(dic[f[f.length - 1]].une);
  return f;
}
const grillaFamilia = (fam, actual, dic) => `<div class="grilla">${fam.map(id => S.vistos[id] || id === actual
  ? `<div class="paso ${id === actual ? 'actual' : ''}">${pic(id, dic[id].emo)}<div class="n">${dic[id].nombre}</div>${burbuja(id)}</div>`
  : pasoTapado()).join('')}</div>`;
function abrirFicha(o) {
  if (!o) return;
  if (o.t === 'obj') return abrirCadena(o.c, o.l);
  let titulo, sub = '', cuerpo = '';
  if (o.t === 'gen') {
    const g = GENERADORES[o.id], fam = familia(o.id, GENERADORES);
    titulo = g.nombre;
    if (fam.length > 1) { sub = `Nivel ${fam.indexOf(o.id) + 1} de ${fam.length}`; cuerpo = grillaFamilia(fam, o.id, GENERADORES); }
    if (!produce(o.id)) {
      const primero = fam.find(produce);
      cuerpo += `<div class="nota">Une 2 iguales para que crezca.</div>`;
      if (primero) cuerpo += seccion(`Desde el nivel ${fam.indexOf(primero) + 1} produce:`, tablaGenerador(primero).map(x => ({ ...x, nuevo: true })).map(fichaTabla).join(''));
    } else {
      const tabla = tablaGenerador(o.id);
      cuerpo += seccion('Produce:', tabla.map(fichaTabla).join(''));
      if (g.une) {
        const ya = new Set(tabla.map(clave));
        const nuevos = tablaGenerador(g.une).filter(x => !ya.has(clave(x))).map(x => ({ ...x, nuevo: true }));
        if (nuevos.length) cuerpo += seccion('En el siguiente nivel produce:', nuevos.map(fichaTabla).join(''));
        cuerpo += '<div class="nota">Une 2 iguales para que crezca</div>';
      } else if (fam.length > 1) cuerpo += '<div class="nota">¡Nivel máximo!</div>';
    }
  } else {
    const e = ESPECIALES[o.id], fam = familia(o.id);
    titulo = e.nombre;
    if (fam.length > 1) { sub = `Nivel ${fam.indexOf(o.id) + 1} de ${fam.length}`; cuerpo = grillaFamilia(fam, o.id, ESPECIALES); }
    else cuerpo = reGrande(picDe(o));
    if (COFRE_TRAE[o.id]) {
      const t = COFRE_TRAE[o.id];
      cuerpo += seccion(`Trae ${t.cant} regalos (tarda ${duracion(e.segundos)}):`, t.tabla.map(fichaTabla).join(''));
      if (e.une) { const t2 = COFRE_TRAE[e.une]; cuerpo += seccion(`Si unes dos, el ${ESPECIALES[e.une].nombre.toLowerCase()} trae ${t2.cant}:`, t2.tabla.map(fichaTabla).join('')); }
    } else if (o.id === 'caja_sorpresa') cuerpo += seccion('Trae:', fichaTabla({ obj: [2, 4] }));
    else if (o.id === 'caja_elige') cuerpo += '<div class="nota">Ábrela y elige 1 de 3 premios: algo que te piden los clientes, algo crecido de lo tuyo o una ayuda. Si la cierras sin elegir, no se gasta.</div>';
    else if (e.adivino) {
      cuerpo += `<div class="nota">Saca cosas de lo que te piden ahora los clientes, sin gastar energía. Le quedan ${o.usos ?? e.adivino.usos} usos.${e.une ? ' Une 2 para el plateado, que saca cosas mejores.' : ''}</div>`;
      cuerpo += seccion('Produce ahora:', tablaAdivino(o.id).map(fichaTabla).join(''));
    }
    else if (e.suelta) {
      cuerpo += seccion(`Trae ${e.suelta.usos} cosas (le quedan ${o.usos ?? e.suelta.usos}), sin gastar energía:`, e.suelta.tabla.map(fichaTabla).join(''));
      if (e.une) cuerpo += seccion(`Si unes dos, el siguiente trae ${ESPECIALES[e.une].suelta.usos}:`, ESPECIALES[e.une].suelta.tabla.map(fichaTabla).join(''));
    }
    else if (o.id === 'gema_arcoiris') cuerpo += `<div class="nota">Ponla encima de un objeto y sube un nivel al instante. No sirve con generadores.</div>`;
    else if (o.id === 'tijeras') cuerpo += `<div class="nota">Ponlas encima de un objeto de nivel 2 o más y lo parten en dos del nivel de abajo. Sirve para completar un pedido que pide uno más chico. No sirven con generadores.</div>`;
    else if (e.trae) cuerpo += seccion('Trae:', [['icono_energia', '⚡', e.trae.energia], ['icono_moneda', '🪙', e.trae.monedas], ['icono_diamante', '💎', e.trae.diamantes]].map(([id, em, n]) => `<div class="paso prod">${pic(id, em)}<b class="pct">${n}x</b></div>`).join(''));
    else cuerpo += `<div class="nota">Toca para recoger ${e.energia ? e.energia + ' ⚡' : e.monedas ? e.monedas + ' ' + monedaT() : e.diamantes + ' 💎'}</div>`;
  }
  abrirReceta(titulo, sub, cuerpo, 'fichaV');
}
