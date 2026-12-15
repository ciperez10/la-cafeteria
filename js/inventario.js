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
  // Mostrar solo el armario del dibujo original, sin el marco azul. El botón conserva toda su zona de arrastre.
  const armario = archivoDe('boton_inventario');
  g.innerHTML = (armario ? `<svg class="invIco" viewBox="195 155 863 735" aria-hidden="true">
    <clipPath id="siluetaInv"><path d="M199 358 Q199 288 323 354 L323 340 C285 333 289 282 325 277 C393 273 362 183 511 210 C563 137 694 147 756 210 C899 185 866 267 932 279 C971 287 965 337 926 344 L926 355 Q1055 287 1055 351 V805 Q1055 855 944 802 L940 804 Q940 835 918 836 Q918 886 879 886 H862 Q823 886 822 836 H418 Q417 886 380 886 H358 Q324 886 323 836 Q302 835 302 804 Q199 855 199 805 Z"/></clipPath>
    <image href="${armario}" x="112" y="62" width="1030" height="1130" clip-path="url(#siluetaInv)"/></svg>` : invSVG) +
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
let confirmaEspacio = 0, invPag = 0;
// v3.89 (dibujos del dueño, css/inventario.css): una alacena de tres repisas con 4 puestos cada una; al abrirla se abren sus puertas. Con más de 12 espacios, las gavetas pasan de página
function abrirInventario() {
  const casillas = [], estaba = ventanaAbierta('.inventarioV');
  for (let k = 0; k < S.invEsp; k++) { const o = S.inv[k];
    casillas.push(o ? `<button class="invC lleno" data-inv="${k}" title="${datos(o).nombre}: toca para sacarlo al tablero">${picDe(o)}</button>` : '<div class="invC vacia"></div>'); }
  if (S.invEsp < INV_MAX) { const p = precioEspacio(), seguro = Date.now() < confirmaEspacio;
    casillas.push(`<div class="invC nuevo">${pz('casa_2')}<button class="compraEsp${seguro ? ' seguro' : ''}" data-espacio="1">${seguro ? '¿Sí?' : ''}${pic('icono_diamante', '💎')}<b>${p}</b></button></div>`); }
  const pags = Math.ceil(casillas.length / 12); invPag = estaba ? Math.min(invPag, pags - 1) : 0;
  const de = casillas.slice(invPag * 12, invPag * 12 + 12), fl = (d, t) => `<button class="inFl${d > 0 ? ' der' : ''}" data-invpag="${d}" title="${t}"${invPag + d < 0 || invPag + d >= pags ? ' disabled' : ''}>${d > 0 ? '›' : '‹'}</button>`;
  const v = abrirLugar('inventario', 'inventarioV', ['amigo_letrero', `Inventario<small>${S.inv.length}/${S.invEsp}</small>`], `${[0, 1, 2].map(f => `<div class="estante f${f}">${de.slice(f * 4, f * 4 + 4).join('')}</div>`).join('')}
    ${pags > 1 ? fl(-1, 'Anterior') + fl(1, 'Siguiente') : ''}<p class="inPista">${S.inv.length ? 'Toca algo para sacarlo' : 'Arrastra algo del tablero a su botón'}</p>`,
    ['', 'der', 'ab', 'der ab'].map(c => `<span class="inPuerta ${c}">${pz('casa_1')}</span>`).join(''));
  if (!estaba) v.querySelectorAll('.inPuerta .pz').forEach((x, k) => animaP(x, [{ opacity: 1, transform: 'perspective(900px) rotateY(0deg)' }, { opacity: 1, transform: 'perspective(900px) rotateY(-100deg)', offset: .85 }, { opacity: 0, transform: 'perspective(900px) rotateY(-118deg)' }], 720, { delay: 240 + k * 60, fill: 'backwards', easing: 'cubic-bezier(.5,0,.4,1)' }));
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
  if (Date.now() > confirmaEspacio) { confirmaEspacio = Date.now() + 3000; SON.toc(); abrirInventario(); return setTimeout(() => { if (ventanaAbierta('.compraEsp.seguro')) abrirInventario(); }, 3050); }
  confirmaEspacio = 0; S.diamantes -= p; S.invEsp++;
  SON.cofre(); dibujar(); invPag = Math.floor((S.invEsp - 1) / 12); abrirInventario();
  const nueva = $('panel').querySelectorAll('.invC')[(S.invEsp - 1) % 12]; if (nueva) chispas(-1, nueva.getBoundingClientRect());
  aviso('¡Espacio nuevo en el inventario!');
}
$('inventario').addEventListener('click', () => {
  if (!invAbierto()) { SON.error(); return aviso(`El inventario se abre en el nivel ${INVENTARIO_DESDE}`); }
  SON.toc(); abrirInventario();
});
$('panel').addEventListener('click', e => {
  const c = e.target.closest('[data-inv]'); if (c) return sacarInv(+c.dataset.inv);
  if (e.target.closest('[data-espacio]')) comprarEspacio();
  const g = e.target.closest('[data-invpag]'); if (g) { invPag += +g.dataset.invpag; SON.toc(); abrirInventario(); }
});
