// La Cafetería · inventario.
// ---------- Inventario (abajo a la izquierda) ----------
// Se arrastra algo del tablero encima del botón para guardarlo; se toca en la ventana para sacarlo.
// Trae INV_GRATIS espacios y se compran más con diamantes (INV_PRECIOS, cada uno más caro), hasta INV_MAX
const invSVG = `<svg class="invIco" viewBox="0 0 64 64"><defs><linearGradient id="invG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fe6d8"/><stop offset="1" stop-color="#17a294"/></linearGradient><linearGradient id="invV" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2fdff"/><stop offset="1" stop-color="#a9ddeb"/></linearGradient></defs>
  <path d="M9 21Q9 9 32 9t23 12v34q0 5-5 5H14q-5 0-5-5z" fill="url(#invG)" stroke="#0b6a62" stroke-width="2.6"/>
  <rect x="15.5" y="19" width="33" height="35" rx="4" fill="url(#invV)" stroke="#0b6a62" stroke-width="2.2"/>
  <path d="M15.5 37h33" stroke="#c98b4f" stroke-width="3.2"/><path d="M15.5 53.5h33" stroke="#c98b4f" stroke-width="2"/>
  <circle cx="24" cy="30.5" r="4.6" fill="#ff8a72" stroke="#b9472f" stroke-width="1.4"/><rect x="31" y="25.5" width="10" height="9.5" rx="2" fill="#ffd25a" stroke="#b77d10" stroke-width="1.4"/>
  <path d="M21 50q5-8 11 0z" fill="#f5a623" stroke="#a0560f" stroke-width="1.4"/><circle cx="40" cy="47.5" r="4.3" fill="#7fd8ff" stroke="#2a7fb0" stroke-width="1.4"/>
  <path d="M18 21.5h7l-9 12z" fill="#fff" opacity=".7"/>
  <path d="M25 10.5q7-9 14 0" fill="#ffc2d1" stroke="#0b6a62" stroke-width="2.2"/><path d="M29 9l3-5 3 5" fill="none" stroke="#0b6a62" stroke-width="1.6"/></svg>`;
const invAbierto = () => S.nivel >= INVENTARIO_DESDE;
const precioEspacio = () => S.invEsp < INV_MAX ? INV_PRECIOS[S.invEsp - INV_GRATIS] : 0;
function dibujarInventario() {
  const g = $('inventario'), n = S.inv.length, k = `${invAbierto() ? 1 : 0}|${n}|${S.invEsp}`;
  g.classList.toggle('bloq', !invAbierto());
  g.classList.toggle('lleno', invAbierto() && n >= S.invEsp);
  if (g.dataset.k === k) return;
  g.dataset.k = k;
  g.innerHTML = (archivoDe('boton_inventario') ? `<img class="invIco" src="${archivoDe('boton_inventario')}" alt="">` : invSVG) +   // v3.36: el armario dibujado
     (!invAbierto() ? `<span class="candado">${icono('candado')}<b>Nv. ${INVENTARIO_DESDE}</b></span>` : n ? `<span class="cuenta">${n}</span>` : '');
}
function guardarInv(i) {
  const o = S.b[i];
  if (!libre(o) || enVuelo.has(i)) return dibujar();
  if (!invAbierto()) { SON.error(); dibujar(); return aviso(`El inventario se abre en el nivel ${INVENTARIO_DESDE}`); }
  if (S.inv.length >= S.invEsp) { SON.error(); dibujar(); return aviso('El inventario está lleno<br>Tócalo para sacar algo o comprar espacio'); }
  const r0 = celdaEl(i).getBoundingClientRect();
  S.inv.push(o); S.b[i] = null; if (S.sel === i) S.sel = -1;
  SON.sale(); dibujar();
  vuela(picDe(o), r0, $('inventario').getBoundingClientRect(), { dur: 380, arco: 20, grande: 1.1, chico: 1 })
    .then(() => $('inventario').animate([{ scale: '1' }, { scale: '1.15' }, { scale: '.94' }, { scale: '1' }], { duration: 320, easing: 'ease-out' }));
}
let confirmaEspacio = 0;
function abrirInventario() {
  const casillas = [];
  for (let k = 0; k < S.invEsp; k++) { const o = S.inv[k];
    casillas.push(o ? `<button class="invC lleno" data-inv="${k}" title="${datos(o).nombre}: toca para sacarlo al tablero">${picDe(o)}</button>` : '<div class="invC vacia"></div>'); }
  if (S.invEsp < INV_MAX) { const p = precioEspacio(), seguro = Date.now() < confirmaEspacio;
    casillas.push(`<div class="invC nuevo"><small>${seguro ? '¿Lo compras?' : 'Espacio nuevo'}</small><button class="compraEsp${seguro ? ' seguro' : ''}" data-espacio="1">${pic('icono_diamante', '💎')}<b>${p}</b></button></div>`); }
  while (casillas.length % 4) casillas.push('<div class="invC"></div>');
  const filas = []; for (let k = 0; k < casillas.length; k += 4) filas.push(`<div class="estante">${casillas.slice(k, k + 4).join('')}</div>`);
  $('panel').innerHTML = `<div class="caja grandeV inventarioV"><button class="cerrar" title="Cerrar">✕</button><h2>Inventario</h2>
    <div class="sub">${S.inv.length ? 'Toca algo para sacarlo al tablero.' : 'Arrastra algo del tablero encima del botón para guardarlo.'} <b>${S.inv.length}/${S.invEsp}</b></div>
    <div class="estantes">${filas.join('')}</div></div>`;
  $('panel').classList.add('ver');
}
function sacarInv(k) {
  const o = S.inv[k]; if (!o) return;
  const j = vecinaLibre(rc(Math.floor(FILAS / 2), Math.floor(COLS / 2)));
  if (j < 0) { SON.error(); return aviso('El tablero está lleno.<br>Une o vende algo'); }
  const r0 = $('panel').querySelector(`[data-inv="${k}"]`)?.getBoundingClientRect() || $('inventario').getBoundingClientRect();
  S.inv.splice(k, 1); S.b[j] = o; enVuelo.add(j);
  SON.sale(); dibujar(); abrirInventario();
  vuela(picDe(o), r0, celdaEl(j).getBoundingClientRect(), { dur: 520, arco: 50 }).then(() => {
    enVuelo.delete(j); const c = celdaEl(j); if (!c) return;
    c.classList.remove('llega'); c.classList.add('aterriza'); chispas(j);
  });
}
function comprarEspacio() {
  const p = precioEspacio(); if (!p) return;
  if (S.diamantes < p) { SON.error(); return aviso(`Te faltan ${p - S.diamantes} 💎`); }
  // Dos toques: el primero pregunta (así no se gastan diamantes sin querer)
  if (Date.now() > confirmaEspacio) { confirmaEspacio = Date.now() + 3000; SON.toc(); abrirInventario(); return setTimeout(() => { if ($('panel').querySelector('.compraEsp.seguro')) abrirInventario(); }, 3050); }
  confirmaEspacio = 0; S.diamantes -= p; S.invEsp++;
  SON.cofre(); dibujar(); abrirInventario();
  const nueva = $('panel').querySelectorAll('.invC')[S.invEsp - 1]; if (nueva) chispas(-1, nueva.getBoundingClientRect());
  aviso('¡Espacio nuevo en el inventario!');
}
$('inventario').addEventListener('click', () => {
  if (!invAbierto()) { SON.error(); return aviso(`El inventario se abre en el nivel ${INVENTARIO_DESDE}`); }
  SON.toc(); abrirInventario();
});
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-inv]'); if (c) return sacarInv(+c.dataset.inv);
  if (e.target.closest('[data-espacio]')) comprarEspacio();
});
