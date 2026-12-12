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
function abrirCadena(c, actual = 0) {
  const cad = CADENAS[c];
  const pasos = cad.niveles.map(([nombre, emo], k) => {
    const l = k + 1, id = `${c}_${l}`;
    if (!S.vistos[id]) return `<div class="paso oculto"><span class="pic">?</span><div class="n">Nivel ${l}</div></div>`;
    return `<div class="paso ${l === actual ? 'actual' : ''}">${pic(id, emo)}<div class="n">${nombre}</div>${burbuja(id)}</div>`;
  }).join('');
  const da = id => GENERADORES[id].cadena === c || (GENERADORES[id].produce || []).some(x => x.c === c);
  const gens = Object.entries(GENERADORES).filter(([id]) => da(id) && !Object.keys(GENERADORES).some(k => GENERADORES[k].une === id && da(k)))
    .map(([id, g]) => `<span class="gen" title="${g.nombre}">${pic(id, g.emo)}</span>`).join(' ');
  const titulo = actual ? cad.niveles[actual - 1][0] : `Cadena de ${cad.nombre}`;
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button>
    <h2>${titulo}</h2><div class="sub">${actual ? `Nivel ${actual} de ${cad.niveles.length}` : `${cad.niveles.length} niveles`}</div>
    <div class="grilla">${pasos}</div>
    <div class="origen">Producido por:<br>${gens}</div></div>`;
  $('panel').classList.add('ver');
}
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
  : '<div class="paso oculto"><span class="pic">?</span><div class="n">Por descubrir</div></div>').join('')}</div>`;
function abrirFicha(o) {
  if (!o) return;
  if (o.t === 'obj') return abrirCadena(o.c, o.l);
  let titulo, sub = '', cuerpo = '';
  if (o.t === 'gen') {
    const g = GENERADORES[o.id], n = o.n || 1, fam = familia(o.id, GENERADORES);
    titulo = g.nombre;
    if (fam.length > 1) { sub = `Nivel ${fam.indexOf(o.id) + 1} de ${fam.length}`; cuerpo = grillaFamilia(fam, o.id, GENERADORES); }
    if (!produce(o.id)) {
      const primero = fam.find(produce);
      cuerpo += `<div class="nota">Une 2 iguales para que crezca.</div>`;
      if (primero) cuerpo += seccion(`Desde el nivel ${fam.indexOf(primero) + 1} produce:`, tablaGenerador(primero).map(x => ({ ...x, nuevo: true })).map(fichaTabla).join(''));
    } else {
      const tabla = tablaGenerador(o.id, n);
      cuerpo += seccion('Produce:', tabla.map(fichaTabla).join(''));
      if (g.cadena) {
        sub = `Nivel ${n} de ${GEN_NIVEL_MAX}`;
        if (n < GEN_NIVEL_MAX) {
          const sig = tablaGenerador(o.id, n + 1), ya = new Set(tabla.map(clave));
          const nuevos = sig.filter(x => !ya.has(clave(x))).map(x => ({ ...x, nuevo: true }));
          cuerpo += seccion(`En el nivel ${n + 1} produce:`, (nuevos.length ? nuevos : sig).map(fichaTabla).join(''));
          cuerpo += `<div class="nota">Sube de nivel en ${GEN_TOQUES[n] - (o.p || 0)} toques</div>`;
        } else cuerpo += '<div class="nota">¡Nivel máximo!</div>';
      } else if (g.une) {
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
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button>
    <h2>${titulo}</h2><div class="sub">${sub}</div>${cuerpo}</div>`;
  $('panel').classList.add('ver');
}
