// La Cafetería · perfil de jugador, ajustes y ventana de la sesión.
// ---------- Perfil de jugadora (al tocar la foto): nombre, ID, nivel, foto y marco ----------
let borrador = null;  // borrador: lo elegido que aún no se guarda
const fotoDe = (k, viva) => { const a = personaDe(k); return (viva ? picViva : pic)(a.id, a.emo); };
// Fotos para elegir: el ELENCO (config.js) en su orden. data-av sigue siendo su lugar en AVATARES (así se guarda en la partida)
const ordenFotos = () => ELENCO.map(id => AVATARES.findIndex(a => a.id === id));
// Carita que se ríe a carcajadas (ronda de reseñas llena): ojitos cerrados y boca abierta
const caritaRieSVG = `<svg viewBox="0 0 100 100"><defs><radialGradient id="rieG" cx="40%" cy="32%" r="70%"><stop offset="0" stop-color="#fff27a"/><stop offset=".55" stop-color="#ffd21f"/><stop offset="1" stop-color="#f39a00"/></radialGradient></defs>
<circle cx="50" cy="50" r="46" fill="url(#rieG)" stroke="#e08a00" stroke-width="2"/><ellipse cx="36" cy="22" rx="17" ry="9" fill="#fff" opacity=".55" transform="rotate(-20 36 22)"/>
<ellipse cx="22" cy="58" rx="9" ry="6" fill="#ff7b6b" opacity=".45"/><ellipse cx="78" cy="58" rx="9" ry="6" fill="#ff7b6b" opacity=".45"/>
<path d="M24 40 L38 46 L24 52" fill="none" stroke="#5a2a0c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M76 40 L62 46 L76 52" fill="none" stroke="#5a2a0c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M27 58 Q50 60 73 58 Q71 86 50 87 Q29 86 27 58 Z" fill="#8a1f12"/><path d="M36 77 Q50 70 64 77 Q58 86 50 86 Q42 86 36 77 Z" fill="#ff6f6f"/><path d="M29 58 Q50 61 71 58 L70 63 Q50 66 30 63 Z" fill="#fff"/></svg>`;
const caritaRie = () => `<span class="pic rie">${caritaRieSVG}</span>`;
const estrellaSVG = `<svg viewBox="0 0 50 50"><polygon points="25.0,3.0 32.6,15.5 46.9,18.9 37.4,30.0 38.5,44.6 25.0,39.0 11.5,44.6 12.6,30.0 3.1,18.9 17.4,15.5" fill="url(#azulNivel)" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>`;
function pintarAvatar() {
  $('avatar').innerHTML = fotoDe(S.perfil.avatar, true) + `<span id="estrellaNivel"><svg viewBox="0 0 50 50"><defs><linearGradient id="azulNivel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb3ff"/><stop offset="1" stop-color="#2468d6"/></linearGradient></defs><polygon points="25.0,3.0 32.6,15.5 46.9,18.9 37.4,30.0 38.5,44.6 25.0,39.0 11.5,44.6 12.6,30.0 3.1,18.9 17.4,15.5" fill="url(#azulNivel)" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg><b id="nivel">${S.nivel}</b></span>`;
  const mc = MARCOS[S.perfil.marco] || MARCOS[0];
  $('avatar').style.setProperty('--marco', mc.fondo); $('avatar').style.setProperty('--marcoF', mc.filtro);
}
// Foto redonda con el aro dibujado, igual que la de arriba (cada marco es el aro en otro color)
const fotoConMarco = (av, mc, viva) => { const m = MARCOS[mc] || MARCOS[0]; return `<span class="fotoM" style="--marco:${m.fondo};--marcoF:${m.filtro}">${fotoDe(av, viva)}</span>`; };
// El engranaje abre su propia ventana. Los interruptores se actualizan sin perder el foco ni reiniciar la entrada.
const interruptor = (p, nombre, si, ico) => `<button class="ajOpcion" data-p="${p}" aria-pressed="${si}">${icono(ico)}<span>${nombre}</span><i aria-hidden="true"></i></button>`;
function abrirAjustes() {
  const cuenta = nube && nube.token;
  $('panel').innerHTML = `<div class="caja ajustesV" role="dialog" aria-labelledby="tituloAj">
    <button class="cerrar" aria-label="Cerrar ajustes">✕</button><h2 id="tituloAj">Ajustes</h2>
    <div class="ajOpciones">
      ${NUBE_URL ? `<button class="ajCuenta" data-p="sesion">${icono('nube')}<span>${cuenta ? 'Mi cuenta' : 'Iniciar sesión'}</span><b aria-hidden="true">›</b></button>` : ''}
      ${interruptor('sonido', 'Sonido', !mudo, mudo ? 'mudo' : 'sonido')}
      ${interruptor('musica', 'Música', MUSICA.quiere(), 'musica')}
      ${interruptor('vibrar', 'Vibración', !sinVibrar, 'vibrar')}
    </div>
    <div class="ajAtajos"><button data-p="hoy">${pic(COFRE_METAS.id, '🎁')}Metas de hoy</button><button data-p="valorar">${pic('bahia_estrella', '⭐')}Valóranos</button></div>
    <div class="ajPie"><button class="borrarP" data-p="borrar">Empezar de cero</button><small>Versión ${VERSION}</small></div>
  </div>`;
  $('panel').classList.add('ver');
}
$('ajustesBtn').addEventListener('click', () => { SON.toc(); abrirAjustes(); });
function abrirPerfil() {
  const b = borrador = borrador || { ...S.perfil, tab: 'avatar', globo: false };
  const m = xpNecesaria(), pct = Math.min(100, Math.round(100 * S.xp / m));
  const premios = [pic('icono_energia', '⚡'), pic('icono_diamante', '💎'), ...regalosDeNivel(S.nivel + 1).map(picDe)].join('');
  const opciones = b.tab === 'avatar'
    ? ordenFotos().map(k => `<button class="${personaDe(b.avatar) === AVATARES[k] ? 'on' : ''}" data-av="${k}">${fotoDe(k)}${pz('casa_6')}</button>`).join('')
    : MARCOS.map((_, k) => `<button class="mc${k === b.marco ? ' on' : ''}" data-mc="${k}">${fotoConMarco(b.avatar, k)}</button>`).join('');
  // En la repisa quedan el camino de niveles y la versión.
  abrirLugar('perfil', 'perfilV', null, `<div class="perfil"><div class="foto">${fotoConMarco(b.avatar, b.marco, true)}</div>
      <div class="datos"><label class="campo"><input id="nombreP" maxlength="16" value="${b.nombre.replace(/"/g, '&quot;')}"><button data-p="editar" title="Cambiar nombre">${icono('lapiz')}</button></label>
      <div class="campo"><span>ID: ${S.perfil.id}</span><button data-p="copiar" title="Copiar ID">${icono('copiar')}</button></div></div></div>
    <div class="nivelP"><span class="est">${estrellaSVG}<b>${S.nivel}</b></span>
      <div class="barraR"><i style="width:${pct}%"></i><b>${S.xp}/${m}</b></div>
      <button class="regaloN" data-p="globo" title="Recompensas">${pic('caja_sorpresa', '🎁')}<i class="info">!</i></button>
      ${b.globo ? `<div class="globoR"><b class="t">Recompensas del nivel ${S.nivel + 1}</b>${premios}<button class="verCamino" data-p="camino">Ver camino de niveles ›</button></div>` : ''}</div>
    <div class="tabs"><button data-p="avatar" class="${b.tab === 'avatar' ? 'on' : ''}">Foto</button><button data-p="marco" class="${b.tab === 'marco' ? 'on' : ''}">Marco</button></div>
    <div class="avs${b.tab === 'avatar' ? '' : ' marcos'}">${opciones}</div>
    <button class="guardar" data-p="guardar">Guardar</button>
    <button class="ajuste rutaPerfil" data-p="camino">${xpIco()} Camino de niveles ›</button>
    <div class="pieP">Versión ${VERSION}</div>`);
}
// Empezar de cero: una ventana aparte con su maleta (v3.89). Hasta v3.88 era un segundo toque en el mismo botoncito
function abrirDeCero() {
  $('panel').innerHTML = `<div class="caja grandeV deCeroV"><button class="cerrar" title="Cerrar">✕</button><h2>¿Desde cero?</h2><span class="sueltaV maleta">${pz('suelta_8')}</span>
    <p class="nota">Se borra la partida de este aparato y no se puede recuperar.</p><button class="guardar" data-p="ajustes">No, me quedo</button><button class="borrarP" data-p="borrarSi">Sí, borrar todo</button></div>`;
  $('panel').classList.add('ver');
}
// Ventana de la sesión (desde Ajustes): entrar o crear cuenta, o ver que ya está iniciada y cerrarla
function abrirSesion() {
  $('panel').innerHTML = `<div class="caja grandeV sesionV"><button class="cerrar" title="Volver">✕</button><h2>${nube && nube.token ? 'Sesión iniciada' : 'Iniciar sesión'}</h2><span class="sueltaV nubeT">${pz('suelta_5')}</span>${seccionNube()}</div>`;
  $('panel').classList.add('ver');
}
$('avatar').addEventListener('click', () => { borrador = null; abrirPerfil(); });
$('panel').addEventListener('input', e => { if (e.target.id === 'nombreP' && borrador) borrador.nombre = e.target.value; });
$('panel').addEventListener('click', e => {
  const c = e.target.closest('.compra'); if (c) return c.dataset.o != null ? comprarOferta(+c.dataset.o) : comprar(+c.dataset.i, c.getBoundingClientRect());
  if (!$('panel').querySelector('.perfil, .ajustesV, .sesionV, .deCeroV')) return;
  if (e.target.closest('.sesionV .cerrar')) return volverSesion();  // la ✕ de la sesión vuelve a Ajustes (o al principio, js/historia.js)
  const av = e.target.closest('[data-av]'), mc = e.target.closest('[data-mc]'), pulsado = e.target.closest('[data-p]'), a = pulsado?.dataset.p;
  if (av) { borrador.avatar = +av.dataset.av; SON.toc(); return abrirPerfil(); }
  if (mc) { borrador.marco = +mc.dataset.mc; SON.toc(); return abrirPerfil(); }
  if (a === 'avatar' || a === 'marco') { borrador.tab = a; return abrirPerfil(); }
  if (a === 'globo') { borrador.globo = !borrador.globo; return abrirPerfil(); }
  if (a === 'hoy') { SON.toc(); return abrirMetas(); }
  if (a === 'valorar') { SON.toc(); return abrirValoracion(); }
  if (a === 'camino') { SON.toc(); return abrirCamino(); }
  if (a === 'editar') { e.preventDefault(); const i = $('nombreP'); i.focus(); i.select(); return; }
  if (a === 'copiar') { try { navigator.clipboard.writeText(S.perfil.id).then(() => aviso('ID copiado'), () => aviso(`Tu ID: ${S.perfil.id}`)); } catch (er) { aviso(`Tu ID: ${S.perfil.id}`); } return; }
  if (a === 'sonido') { mudo = !mudo; localStorage.setItem('cafeteria_mudo', mudo ? '1' : '0'); if (!mudo) SON.toc(); MUSICA.revisar(); aviso(mudo ? 'Sonido apagado' : 'Sonido encendido'); pulsado.setAttribute('aria-pressed', !mudo); pulsado.querySelector('.pic').outerHTML = icono(mudo ? 'mudo' : 'sonido'); return; }
  if (a === 'musica') { const si = MUSICA.cambiar(); SON.toc(); aviso(si ? (mudo ? 'Música encendida<br>(suena cuando prendas el sonido)' : 'Música encendida') : 'Música apagada'); pulsado.setAttribute('aria-pressed', si); return; }
  if (a === 'vibrar') { sinVibrar = !sinVibrar; localStorage.setItem('cafeteria_vibrar', sinVibrar ? '0' : '1'); vibrar(30); SON.toc(); aviso(sinVibrar ? 'Vibración apagada' : 'Vibración encendida'); pulsado.setAttribute('aria-pressed', !sinVibrar); return; }
  if (a === 'sesion') { SON.toc(); return abrirSesion(); }
  if (a === 'nubeCrear' || a === 'nubeEntrar') return entrarNube(a === 'nubeCrear');
  if (a === 'nubeSalir') { if (Date.now() > salirHasta) { salirHasta = Date.now() + 3000; abrirSesion(); return setTimeout(() => { if (ventanaAbierta('.sesionV')) abrirSesion(); }, 3100); }
    salirHasta = 0; nube = null; guardarNube(); abrirAjustes(); return aviso('Cerraste la sesión<br>Tu partida sigue guardada en la nube'); }
  if (a === 'borrar') { SON.toc(); return abrirDeCero(); }
  if (a === 'ajustes') { SON.toc(); return abrirAjustes(); }
  if (a === 'borrarSi') { try { localStorage.removeItem(GUARDADO + '_respaldo'); localStorage.removeItem(GUARDADO + '_rescate'); } catch (er) {} nube = null; guardarNube(); borrador = null; $('panel').classList.remove('ver'); S = nuevoEstado(); llenarPedidos(); dibujarDeco(); pintarAvatar(); dibujar(); return aviso('Partida nueva'); }
  if (a === 'guardar') {
    S.perfil.nombre = borrador.nombre.trim() || S.perfil.nombre; S.perfil.avatar = borrador.avatar; S.perfil.marco = borrador.marco;
    soltarEncargado();   // la de la foto pasa a atender: si estaba en la fila, la cambia otro cliente
    borrador = null; $('panel').classList.remove('ver'); pintarAvatar(); dibujar(); SON.une(); guardar(); aviso('¡Perfil guardado!');
  }
});

function abrirValoracion() {
  const panel = $('panel');
  panel.innerHTML = `<div class="caja invitada valorarV" role="dialog" aria-label="Valóranos">
    <button class="cerrar" aria-label="Cerrar">✕</button>
    <div class="fotoPedido">${pic('rincon_mary', '☕')}${pic('jugadora', '👩🏽', 'anfitrion')}</div>
    <strong>Valóranos</strong><h3>¿Qué tal tu cafetería?</h3>
    <div class="estrellasV">${[1,2,3,4,5].map(n => `<button aria-label="${n} ${n === 1 ? 'estrella' : 'estrellas'}" data-valor="${n}">${pic('bahia_estrella', '⭐')}</button>`).join('')}</div>
    <p aria-live="polite"></p><button class="aceptarP">Guardar</button>
    <button class="otroP" hidden>Compartir opinión</button></div>`;
  const guardarV = panel.querySelector('.aceptarP'), compartir = panel.querySelector('.otroP'), nota = panel.querySelector('p');
  let valor = S.valoracion || 0;
  function marcar(n) {
    valor = n;
    panel.querySelectorAll('[data-valor]').forEach(b => { b.classList.toggle('oro', +b.dataset.valor <= n); b.setAttribute('aria-pressed', +b.dataset.valor === n); });
    const ya = S.valoracion === n;
    guardarV.disabled = !n; guardarV.textContent = ya ? 'Listo' : 'Guardar';
    compartir.hidden = !ya || !(navigator.share || navigator.clipboard?.writeText);
    compartir.textContent = navigator.share ? 'Compartir opinión' : 'Copiar opinión';
    nota.textContent = ya ? '¡Gracias! Tu valoración está guardada en tu partida.' : n ? n + ' de 5 · Se guarda en tu partida.' : 'Elige de una a cinco estrellas.';
  }
  panel.querySelectorAll('[data-valor]').forEach(b => b.onclick = () => { SON.brota(+b.dataset.valor); marcar(+b.dataset.valor); });
  guardarV.onclick = () => {
    SON.toc(); if (S.valoracion === valor) return abrirAjustes();
    S.valoracion = valor; guardar(); marcar(valor);
  };
  compartir.onclick = async () => {
    const text = `Mi valoración de La Cafetería es ${valor} de 5 estrellas.`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); nota.textContent = 'Opinión copiada.'; }
    } catch (e) { if (e.name !== 'AbortError') nota.textContent = text; }
  };
  marcar(valor); panel.classList.add('ver');
}
