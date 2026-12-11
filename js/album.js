// La Cafetería · Álbum de recuerdos (v3.47): cromos que salen en sobres, la ventana del álbum y la animación de abrir un sobre.
// Los datos (grupos, cromos, estrellas, premios) están en ALBUM de config.js; lo que tiene la jugadora, en S.album
const cromoDe = id => { for (const g of ALBUM.grupos) for (const c of g.cromos) if (c.id === id) return { ...c, grupo: g }; return null; };
const todosCromos = () => ALBUM.grupos.flatMap(g => g.cromos);
const tengoCromo = id => (S.album.c[id] || 0) > 0;
const cuantosDe = g => g.cromos.filter(c => tengoCromo(c.id)).length;
const albumAbierto = () => S.nivel >= ALBUM.desde;
const albumNuevo = () => ({ c: {}, sobres: 0, hechos: [] });

// El dibujo de un cromo: un cliente (su busto), la perrita o un objeto de una cadena ('cafe_14')
function artCromo(c) {
  if (c.quien) return pic(c.quien, '🙂');
  if (c.perro) return pic('perro_feliz', '🐶');
  const [cad, l] = [c.obj.replace(/_\d+$/, ''), +c.obj.match(/\d+$/)[0]];
  return picDe({ t: 'obj', c: cad, l });
}
const nombreCromo = c => c.nombre || (c.perro ? S.mascota?.nombre || 'Nani' : c.quien ? CLIENTES.find(k => k.id === c.quien)?.nombre
  : CADENAS[c.obj.replace(/_\d+$/, '')].niveles[+c.obj.match(/\d+$/)[0] - 1][0]);
const estrellasT = n => '<span class="cEst">' + '★'.repeat(n) + '</span>';
// Un cromo dibujado (también la parte de atrás para el sobre)
const htmlCromo = (c, extra = '') => `<div class="cromo e${c.est}${extra}" data-cr="${c.id}">${estrellasT(c.est)}<div class="cArte">${artCromo(c)}</div><b class="cNom">${nombreCromo(c)}</b></div>`;

// Saca un cromo al azar: primero las estrellas (ALBUM.suerte), después uno de esas estrellas
function cromoAlAzar() {
  const tot = ALBUM.suerte.reduce((a, b) => a + b, 0);
  let r = Math.random() * tot, est = 1;
  for (let i = 0; i < ALBUM.suerte.length; i++) { r -= ALBUM.suerte[i]; if (r < 0) { est = i + 1; break; } }
  let lista = todosCromos().filter(c => c.est === est);
  if (!lista.length) lista = todosCromos();
  return lista[Math.floor(Math.random() * lista.length)];
}
// Abre un sobre: suma los cromos (los repetidos dan monedas) y devuelve qué salió
function sacarSobre() {
  S.album.sobres--;
  const sale = [];
  for (let i = 0; i < ALBUM.porSobre; i++) {
    const c = cromoAlAzar(), nuevo = !tengoCromo(c.id);
    S.album.c[c.id] = (S.album.c[c.id] || 0) + 1;
    const mon = nuevo ? 0 : ALBUM.repetida * c.est;
    S.monedas += mon;
    sale.push({ c, nuevo, mon });
  }
  contarSemana('sobres'); contarSemana('cromos', ALBUM.porSobre);
  guardar();
  return sale;
}

// ---------- La ventana del álbum ----------
let grupoAlbum = 0;
function abrirAlbum(g = grupoAlbum) {
  grupoAlbum = g;
  const G = ALBUM.grupos[g], n = cuantosDe(G), lleno = n === G.cromos.length, cobrado = S.album.hechos.includes(G.id);
  const tabs = ALBUM.grupos.map((x, i) => `<button class="aTab${i === g ? ' on' : ''}${cuantosDe(x) === x.cromos.length && !S.album.hechos.includes(x.id) ? ' alerta' : ''}" data-ag="${i}">${artCromo(x.cromos[x.cromos.length - 1])}<small>${cuantosDe(x)}/${x.cromos.length}</small></button>`).join('');
  const cromos = G.cromos.map(c => tengoCromo(c.id) ? htmlCromo(c, S.album.c[c.id] > 1 ? `" data-rep="×${S.album.c[c.id]}` : '')
    : `<div class="cromo falta e${c.est}">${estrellasT(c.est)}<div class="cArte">${artCromo(c)}</div><b class="cNom">?</b></div>`).join('');
  const premio = picsPremio(G.premio).map(([h, q]) => `<span class="aP">${h}<b>${q}</b></span>`).join('');
  const boton = lleno && !cobrado ? `<button class="ajuste" data-acob="${g}">¡Cobrar premio!</button>`
    : S.album.sobres ? `<button class="ajuste" data-asob>Abrir sobre (${S.album.sobres})</button>` : `<p class="nota">Ganas sobres al subir de nivel y en los retos</p>`;
  $('panel').innerHTML = `<div class="caja albumV grandeV"><button class="cerrar" title="Cerrar">✕</button>${tituloV('album', 'Mi álbum')}${arteV('album')}
    <div class="aTabs">${tabs}</div>
    <div class="aCab"><b>${G.nombre}</b><div class="aBarra"><i style="width:${Math.round(n / G.cromos.length * 100)}%"></i><span>${n}/${G.cromos.length}</span></div><div class="aPremio${cobrado ? ' hecho' : ''}">${cobrado ? icono('tarea_lista') : premio}</div></div>
    <div class="aCromos n${G.cromos.length}">${cromos}</div>${boton}</div>`;
  $('panel').classList.add('ver');
}
function cobrarAlbum(g, el) {
  const G = ALBUM.grupos[g];
  if (S.album.hechos.includes(G.id) || cuantosDe(G) < G.cromos.length) return;
  S.album.hechos.push(G.id);
  darPremio(G.premio); guardar(); SON.nivel();
  const resto = premioVuela(G.premio, el.getBoundingClientRect());
  if (resto) aviso(`¡Álbum completo!<br>${resto}`);
  chispas(-1, el.getBoundingClientRect());
  abrirAlbum(g); dibujar();
}

// ---------- Abrir un sobre (pantalla aparte, encima de todo) ----------
// 1) la capa oscura y el sobre que cae y brilla, 2) el sobre se sacude y los cromos salen volando a su sitio dando la vuelta,
// 3) «Toca para recoger», 4) los cromos vuelan al botón del álbum
let sobreEnCurso = false;
function abrirSobre(alTerminar) {
  if (sobreEnCurso || !S.album.sobres) return;
  sobreEnCurso = true;
  $('panel').classList.remove('ver');
  const sale = sacarSobre();
  const capa = document.createElement('div');
  capa.id = 'sobreCapa';
  capa.innerHTML = `<div class="sLuz"></div><div class="sobre">${estrellasSobre()}</div><div class="sCromos">${sale.map((s, i) =>
    `<div class="sSitio p${i}">${htmlCromo(s.c, s.nuevo ? ' nuevo' : '')}${s.mon ? `<span class="sRep">+${s.mon} ${monedaT()}</span>` : ''}</div>`).join('')}</div><p class="sToca">Toca para recoger</p>`;
  $('app').appendChild(capa);
  const sobre = capa.querySelector('.sobre'), sitios = [...capa.querySelectorAll('.sSitio')];
  SON.cofre();
  capa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, fill: 'both' });
  sobre.animate([{ transform: 'translateY(-120%) scale(.6) rotate(-8deg)', opacity: 0 }, { transform: 'translateY(6%) scale(1.06) rotate(2deg)', opacity: 1, offset: .7 },
    { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'both' });
  // Se sacude y revienta en luz
  setTimeout(() => {
    sobre.animate([{ rotate: '0deg' }, { rotate: '-6deg' }, { rotate: '6deg' }, { rotate: '-4deg' }, { rotate: '0deg' }], { duration: 420 });
    capa.querySelector('.sLuz').classList.add('on');
  }, 560);
  setTimeout(() => {
    sobre.classList.add('abierto'); vibrar(30);
    const r0 = sobre.getBoundingClientRect();
    sitios.forEach((s, i) => {
      const cr = s.querySelector('.cromo'), r1 = s.getBoundingClientRect();
      const dx = r0.left + r0.width / 2 - (r1.left + r1.width / 2), dy = r0.top + r0.height * .3 - (r1.top + r1.height / 2);
      // Vuela desde el sobre girando, se voltea (de atrás a la cara) y rebota en su sitio
      s.animate([{ transform: `translate(${dx}px,${dy}px) scale(.3) rotate(${i % 2 ? 25 : -25}deg)`, opacity: 0 },
        { opacity: 1, offset: .2 }, { transform: 'translate(0,0) scale(1.08) rotate(0)', offset: .8 }, { transform: 'none', opacity: 1 }],
        { duration: 620, delay: i * 170, easing: 'cubic-bezier(.25,.8,.35,1)', fill: 'both' });
      cr.animate([{ transform: 'rotateY(180deg)', filter: 'brightness(2.2)' }, { transform: 'rotateY(180deg)', filter: 'brightness(2.2)', offset: .45 },
        { transform: 'rotateY(0)', filter: 'brightness(1.3)', offset: .85 }, { transform: 'none', filter: 'none' }],
        { duration: 780, delay: i * 170, easing: 'ease-out', fill: 'both' });
      setTimeout(() => { SON.brota(i); cr.classList.add('brilla'); }, 520 + i * 170);
    });
    setTimeout(() => capa.classList.add('listo'), 620 + sitios.length * 170);
  }, 1000);
  // Recoger: cada cromo vuela al botón del álbum, uno tras otro
  capa.addEventListener('click', () => {
    if (!capa.classList.contains('listo') || capa.classList.contains('va')) return;
    capa.classList.add('va');
    const btn = $('albumBtn'), rb = btn && !btn.hidden && btn.getBoundingClientRect();
    sitios.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      const dx = rb && rb.width ? rb.left + rb.width / 2 - (r.left + r.width / 2) : 0, dy = rb && rb.width ? rb.top + rb.height / 2 - (r.top + r.height / 2) : 300;
      s.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .15}px,${dy * .15 - 30}px) scale(1.05)`, offset: .25 },
        { transform: `translate(${dx}px,${dy}px) scale(.15)`, opacity: .6 }], { duration: 560, delay: i * 110, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'both' });
    });
    for (const s of sale) if (s.mon) recursoVuela('monedas', s.mon, capa.getBoundingClientRect());
    setTimeout(() => {
      btn?.animate([{ scale: '1' }, { scale: '1.25' }, { scale: '1' }], { duration: 300, easing: 'ease-out' });
      capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'both' }).finished.then(() => {
        capa.remove(); sobreEnCurso = false; dibujar();
        if (alTerminar) alTerminar();
      });
    }, 560 + sitios.length * 110);
  });
}
// Las 3 estrellitas del sobre (dibujadas con CSS)
const estrellasSobre = () => '<i class="sEst a"></i><i class="sEst b"></i><i class="sEst c"></i><i class="sBrillo"></i>';

// El botón redondo (va en #retosFila): cuántos sobres hay; «!» si hay un álbum lleno sin cobrar
function pintarAlbum() {
  const b = $('albumBtn'); if (!b) return;
  b.hidden = !albumAbierto();
  if (b.hidden) return;
  const n = S.album.sobres, lleno = ALBUM.grupos.some(g => cuantosDe(g) === g.cromos.length && !S.album.hechos.includes(g.id));
  b.classList.toggle('alerta', n > 0 || lleno);
  poner('albumBtnT', n ? `${n} ${n === 1 ? 'sobre' : 'sobres'}` : `${todosCromos().filter(c => tengoCromo(c.id)).length}/${todosCromos().length}`);
}

$('panel').addEventListener('click', e => {
  const t = e.target.closest('[data-ag],[data-asob],[data-acob]'); if (!t) return;
  if (t.dataset.ag != null) { SON.toc(); abrirAlbum(+t.dataset.ag); }
  else if (t.dataset.asob != null) abrirSobre(() => abrirAlbum());
  else cobrarAlbum(+t.dataset.acob, t);
});

// Un sobre chiquito (para los premios): azul con una estrella
const sobreP = () => '<span class="pic sobreP"><i></i></span>';
