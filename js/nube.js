// La Cafetería · nube: entrar, subir y bajar la partida.
// ---------- Nube: entrar, subir y bajar la partida ----------
let salirHasta = 0, subiendo = false, estadoNube = '';
// Cuánto avanzó una partida (para elegir la más avanzada si dos aparatos jugaron a la vez)
const avanceDe = g => g ? (g.nivel || 0) * 1e6 + (g.tarea || 0) * 1e3 + Math.min(999, g.xp || 0) : -1;
function pedirNube(ruta, metodo = 'GET', cuerpo, keepalive = false) {
  if (ENSAYO && metodo !== 'GET' && ruta !== '/entrar') return Promise.reject(new Error('ensayo'));   // en el ensayo nunca se sube ni se crea nada
  const h = { 'Content-Type': 'application/json' }; if (nube && nube.token) h.Authorization = 'Bearer ' + nube.token;
  return fetch(NUBE_URL + ruta, { method: metodo, headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined, keepalive, cache: 'no-store' })
    .then(r => r.json().catch(() => ({})).then(d => ({ status: r.status, d })));
}
function seccionNube() {
  if (!NUBE_URL) return '';
  if (ENSAYO) return `<div class="nubeP"><p>Juegas con una copia de tu partida. Lo que hagas aquí <b>no cambia la de verdad</b>.</p>
    ${nube && nube.token ? `<button class="ajuste" data-p="nubeCopia">Traer mi partida otra vez</button>
      <button class="ajuste chico rojo" data-p="nubeSalir">${Date.now() < salirHasta ? '¿Segura? Toca otra vez' : 'Cerrar sesión'}</button>` : `<input id="nubeCorreo" type="email" autocomplete="email" inputmode="email" placeholder="Tu correo">
      <input id="nubeClave" type="password" autocomplete="current-password" placeholder="Tu clave">
      <div class="filaAj"><button class="ajuste" data-p="nubeEntrar">Traer mi partida</button></div>`}</div>`;
  if (nube && nube.token) {
    const estado = estadoNube || (nube.sucio ? 'Guardando…' : 'Todo guardado ✓');
    return `<div class="nubeP"><div class="nubeYa">${iconoT('nube')} <b>${nube.correo.replace(/</g, '&lt;')}</b><small>${estado}</small></div>
      <p class="nota">Tu partida se guarda sola. En este aparato no tienes que volver a entrar.</p>
      <button class="ajuste chico rojo" data-p="nubeSalir">${Date.now() < salirHasta ? '¿Segura? Toca otra vez' : 'Cerrar sesión'}</button></div>`;
  }
  return `<div class="nubeP"><p>Con tu correo y una clave, tu partida sigue igual en el iPad, en el teléfono o donde juegues.</p>
    <input id="nubeCorreo" type="email" autocomplete="email" inputmode="email" placeholder="Tu correo" value="${(nube && nube.correo || '').replace(/"/g, '&quot;')}">
    <input id="nubeClave" type="password" autocomplete="current-password" placeholder="Una clave (mínimo 4)">
    <div class="filaAj"><button class="ajuste" data-p="nubeEntrar">Entrar</button><button class="ajuste" data-p="nubeCrear">Crear cuenta</button></div>
    <small>¿Ya jugaste en otro aparato? Usa <b>Entrar</b> con el mismo correo: se queda la partida más avanzada.</small></div>`;
}
// Crear cuenta: sube la partida de este aparato. Entrar: baja la de la nube y se queda la más avanzada (la otra queda apartada en «_anterior»)
async function entrarNube(crear) {
  const correo = ($('nubeCorreo')?.value || '').trim().toLowerCase(), clave = $('nubeClave')?.value || '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) { SON.error(); return aviso('Escribe tu correo'); }
  if (clave.length < 4) { SON.error(); return aviso('La clave debe tener al menos 4 letras o números'); }
  aviso(crear ? 'Creando tu cuenta…' : 'Entrando…');
  guardar();
  let r;
  try { r = await pedirNube(crear ? '/crear' : '/entrar', 'POST', { correo, clave, partida: crear ? localStorage.getItem(GUARDADO) : undefined }); }
  catch (e) { SON.error(); return aviso('No hay internet<br>Inténtalo otra vez'); }
  if (r.status !== 200) { SON.error(); return aviso(r.d.error || 'No se pudo. Inténtalo otra vez'); }
  nube = { correo, token: r.d.token, rev: r.d.rev, sucio: false }; guardarNube(); SON.une();
  if (crear) { volverSesion(); return aviso(`¡Listo! Tu partida está en la nube ${iconoT('nube')}`); }
  const g = r.d.partida && leerPartida(r.d.partida);
  if (g && ENSAYO) return usarPartidaNube(r.d, COPIA_LISTA);
  if (g && avanceDe(g) >= avanceDe(S)) return usarPartidaNube(r.d, `¡Hola otra vez!<br>Seguimos donde ibas: nivel ${g.nivel}`);
  // La de este aparato va más avanzada (o la nube está vacía): se sube esta
  nube.sucio = true; guardarNube(); volverSesion(); subirNube();
  aviso(`¡Listo! Tu partida está en la nube ${iconoT('nube')}`);
}
// Ensayo: otra copia de la partida de verdad, como esté en este momento
const COPIA_LISTA = 'Copia lista<br>Aquí no cambia tu partida de verdad';
async function copiarNube() {
  try {
    const r = await pedirNube('/partida');
    if (r.status === 200 && r.d.partida) return usarPartidaNube(r.d, COPIA_LISTA);
    nube.token = null; guardarNube(); abrirSesion(); aviso('Entra otra vez');
  } catch (e) { SON.error(); aviso('No hay internet<br>Inténtalo otra vez'); }
}
// Al entrar a la cuenta (v3.29): el letrerito que baja desde arriba, con la foto del perfil. msg es «título<br>texto».
// v3.30 (el dueño: «es el aviso de la nube, quítalo del juego»): cuando la partida se pone al día sola (al abrir o al volver al
// juego) ya no sale nada; antes salía «Tu partida está al día» y Majo lo leía como «el clima del juego»
function letreroPartida(msg) {
  const [tit, ...tx] = msg.split('<br>');
  letreroLogro(tx.length ? tx.join(' ') : tit, 0, tx.length ? tit : 'Tu partida', `<span class="fotoL">${fotoDe(S.perfil.avatar)}</span>`);
}
// Si hay que recargar con la portada puesta, la de después sigue la barra donde iba y no repite la dedicatoria (index.html, v3.58)
function sigueCarga() { const i = document.querySelector('#carga .barraC i'); try { i && sessionStorage.setItem('cafeteria_sigue', parseFloat(i.style.width) || 1); } catch (e) {} }
// Cambia a la partida de la nube: la de este aparato queda apartada y se recarga el juego
function usarPartidaNube(d, msg) {
  if (!leerPartida(d.partida)) return;
  try { localStorage.setItem(GUARDADO + '_anterior', localStorage.getItem(GUARDADO) || ''); localStorage.setItem(GUARDADO, d.partida); localStorage.setItem(GUARDADO + '_respaldo', d.partida); } catch (e) { return; }
  nube.rev = d.rev; nube.sucio = false; guardarNube();
  recargando = true; sigueCarga();
  try { sessionStorage.setItem('cafeteria_msg', msg || ''); } catch (e) {}
  location.reload();
}
// Sube la partida si hay cambios. Si otro aparato guardó antes (409), se queda la más avanzada
async function subirNube(alSalir = false) {
  if (!NUBE_URL || !nube || !nube.token || !nube.sucio || subiendo || recargando) return;
  subiendo = true;
  const datos = localStorage.getItem(GUARDADO);
  try {
    const r = await pedirNube('/partida', 'PUT', { partida: datos, base: nube.rev }, alSalir);
    if (r.status === 200) { nube.rev = r.d.rev; if (localStorage.getItem(GUARDADO) === datos) nube.sucio = false; estadoNube = ''; }
    else if (r.status === 409) {
      if (avanceDe(leerPartida(r.d.partida)) > avanceDe(S)) { subiendo = false; return usarPartidaNube(r.d); }  // v3.30: sin aviso
      nube.rev = r.d.rev; setTimeout(subirNube, 500);  // esta va más avanzada: se sube encima
    }
    else if (r.status === 401) { nube.token = null; estadoNube = ''; aviso('Inicia sesión otra vez<br>(Perfil › Ajustes)'); }
    else estadoNube = 'Se subirá cuando haya internet';
  } catch (e) { estadoNube = 'Se subirá cuando haya internet'; }
  subiendo = false; guardarNube();
}
// Al abrir y al volver a la app: si otro aparato guardó una más nueva, se usa esa (o la más avanzada si este también cambió)
async function bajarNube() {
  if (ENSAYO || !NUBE_URL || !nube || !nube.token || recargando || !S) return;  // !S: el juego todavía no terminó de arrancar
  try {
    const r = await pedirNube('/partida');
    if (r.status === 401) { nube.token = null; guardarNube(); return aviso('Inicia sesión otra vez<br>(Perfil › Ajustes)'); }
    if (r.status !== 200 || !(r.d.rev > nube.rev)) { subirNube(); return; }
    if (!nube.sucio || avanceDe(leerPartida(r.d.partida)) >= avanceDe(S)) return usarPartidaNube(r.d);  // v3.30: sin aviso
    nube.rev = r.d.rev; guardarNube(); subirNube();
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(tSubir); tSubir = 0; subirNube(true); } else bajarNube(); });
addEventListener('pagehide', () => subirNube(true));
