// La Cafetería · perfil de jugador y ventana de la sesión.
// ---------- Perfil de jugadora (al tocar la foto): nombre, ID, nivel, foto, marco y ajustes ----------
let borrarHasta = 0, borrador = null;  // borrador: lo elegido que aún no se guarda
const fotoDe = k => { const a = AVATARES[k] || AVATARES[0]; return a.id ? pic(a.id, a.emo) : `<span class="pic"><span class="emo">${a.emo}</span></span>`; };
// Fotos para elegir (v3.18): primero el ELENCO (config.js) en su orden; los demás van después en gris porque les faltan sus poses.
// data-av sigue siendo su lugar en AVATARES (así se guarda en la partida), aunque se vean en otro orden
const sePuede = k => ELENCO.includes((AVATARES[k] || {}).id);
const ordenFotos = () => { const e = ELENCO.map(id => AVATARES.findIndex(a => a.id === id)).filter(k => k >= 0); return [...e, ...AVATARES.map((_, k) => k).filter(k => !e.includes(k))]; };
// Carita que se ríe a carcajadas (ronda de reseñas llena): ojitos cerrados y boca abierta
const caritaRieSVG = `<svg viewBox="0 0 100 100"><defs><radialGradient id="rieG" cx="40%" cy="32%" r="70%"><stop offset="0" stop-color="#fff27a"/><stop offset=".55" stop-color="#ffd21f"/><stop offset="1" stop-color="#f39a00"/></radialGradient></defs>
<circle cx="50" cy="50" r="46" fill="url(#rieG)" stroke="#e08a00" stroke-width="2"/><ellipse cx="36" cy="22" rx="17" ry="9" fill="#fff" opacity=".55" transform="rotate(-20 36 22)"/>
<ellipse cx="22" cy="58" rx="9" ry="6" fill="#ff7b6b" opacity=".45"/><ellipse cx="78" cy="58" rx="9" ry="6" fill="#ff7b6b" opacity=".45"/>
<path d="M24 40 L38 46 L24 52" fill="none" stroke="#5a2a0c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M76 40 L62 46 L76 52" fill="none" stroke="#5a2a0c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M27 58 Q50 60 73 58 Q71 86 50 87 Q29 86 27 58 Z" fill="#8a1f12"/><path d="M36 77 Q50 70 64 77 Q58 86 50 86 Q42 86 36 77 Z" fill="#ff6f6f"/><path d="M29 58 Q50 61 71 58 L70 63 Q50 66 30 63 Z" fill="#fff"/></svg>`;
const caritaRie = () => `<span class="pic rie">${caritaRieSVG}</span>`;
const estrellaSVG = `<svg viewBox="0 0 50 50"><polygon points="25.0,3.0 32.6,15.5 46.9,18.9 37.4,30.0 38.5,44.6 25.0,39.0 11.5,44.6 12.6,30.0 3.1,18.9 17.4,15.5" fill="url(#azulNivel)" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>`;
function pintarAvatar() {
  $('avatar').innerHTML = fotoDe(S.perfil.avatar) + `<span id="estrellaNivel"><svg viewBox="0 0 50 50"><defs><linearGradient id="azulNivel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb3ff"/><stop offset="1" stop-color="#2468d6"/></linearGradient></defs><polygon points="25.0,3.0 32.6,15.5 46.9,18.9 37.4,30.0 38.5,44.6 25.0,39.0 11.5,44.6 12.6,30.0 3.1,18.9 17.4,15.5" fill="url(#azulNivel)" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg><b id="nivel">${S.nivel}</b></span>`;
  const mc = MARCOS[S.perfil.marco] || MARCOS[0];
  $('avatar').style.setProperty('--marco', mc.fondo); $('avatar').style.setProperty('--marcoF', mc.filtro);
}
// Foto redonda con el aro dibujado, igual que la de arriba (cada marco es el aro en otro color)
const fotoConMarco = (av, mc) => { const m = MARCOS[mc] || MARCOS[0]; return `<span class="fotoM" style="--marco:${m.fondo};--marcoF:${m.filtro}">${fotoDe(av)}</span>`; };
// Ajustes (v3.22): sonido, música y vibración son botones cuadrados con su dibujo; apagados se ven grises (música y vibración, tachados)
const interruptor = (p, nombre, si, ico) => `<button class="ajuste interr${si ? '' : ' apagado'}" data-p="${p}" title="${nombre}" aria-label="${nombre}" aria-pressed="${si}">${ico}</button>`;
// Botón de la sesión en Ajustes: «Iniciar sesión» o «Sesión iniciada» (la sesión queda guardada en el aparato)
const botonSesion = () => !NUBE_URL ? '' : nube && nube.token
  ? `<button class="ajuste verde" data-p="sesion">${iconoT('tarea_lista')} Sesión iniciada</button>` : `<button class="ajuste" data-p="sesion">${iconoT('nube')} Iniciar sesión</button>`;
function abrirPerfil() {
  const b = borrador = borrador || { ...S.perfil, tab: 'avatar', globo: false };
  // Si se vuelve a dibujar la misma pestaña, la lista de fotos/marcos se queda donde estaba
  const antes = $('panel').querySelector('.perfilV .avs'), scrollAntes = antes && antes.dataset.tab === b.tab ? antes.scrollTop : null;
  const m = xpNecesaria(), pct = Math.min(100, Math.round(100 * S.xp / m));
  const premios = [pic('icono_energia', '⚡'), pic('icono_diamante', '💎'), ...regalosDeNivel(S.nivel + 1).map(picDe)].join('');
  const opciones = b.tab === 'avatar'
    ? ordenFotos().map(k => `<button class="${k === b.avatar ? 'on' : ''}${sePuede(k) ? '' : ' gris'}" data-${sePuede(k) ? 'av' : 'gris'}="${k}">${fotoDe(k)}</button>`).join('')
    : MARCOS.map((_, k) => `<button class="mc${k === b.marco ? ' on' : ''}" data-mc="${k}">${fotoConMarco(b.avatar, k)}</button>`).join('');
  $('panel').innerHTML = `<div class="caja grandeV perfilV"><button class="cerrar" title="Cerrar">✕</button><h2>Perfil de jugador</h2>
    <div class="perfil"><div class="foto">${fotoConMarco(b.avatar, b.marco)}</div>
      <div class="datos"><label class="campo"><input id="nombreP" maxlength="16" value="${b.nombre.replace(/"/g, '&quot;')}"><button data-p="editar" title="Cambiar nombre">${icono('lapiz')}</button></label>
      <div class="campo"><span>ID: ${S.perfil.id}</span><button data-p="copiar" title="Copiar ID">${icono('copiar')}</button></div></div></div>
    <div class="nivelP"><span class="est">${estrellaSVG}<b>${S.nivel}</b></span>
      <div class="barraR"><i style="width:${pct}%"></i><b>${S.xp}/${m}</b></div>
      <button class="regaloN" data-p="globo" title="Recompensas">${pic('caja_sorpresa', '🎁')}<i class="info">!</i></button>
      ${b.globo ? `<div class="globoR"><b class="t">Recompensas del nivel ${S.nivel + 1}</b>${premios}<button class="verCamino" data-p="camino">Ver camino de niveles ›</button></div>` : ''}</div>
    <div class="tabs"><button data-p="avatar" class="${b.tab === 'avatar' ? 'on' : ''}">Foto</button><button data-p="marco" class="${b.tab === 'marco' ? 'on' : ''}">Marco</button></div>
    <div class="avs" data-tab="${b.tab}">${opciones}</div>
    <div class="seccion">Ajustes</div>
    <div class="filaAj">${interruptor('sonido', 'Sonido', !mudo, icono(mudo ? 'mudo' : 'sonido'))}${interruptor('musica', 'Música', MUSICA.quiere(), icono('musica'))}${interruptor('vibrar', 'Vibración', !sinVibrar, icono('vibrar'))}${botonSesion()}</div>
    <button class="guardar" data-p="guardar">Guardar</button>
    <div class="pieP"><button class="borrarP" data-p="borrar">${Date.now() < borrarHasta ? '¿Segura? Toca otra vez' : 'Empezar de cero'}</button><span class="version">Versión ${VERSION}</span></div></div>`;
  $('panel').classList.add('ver');
  // La lista mide siempre 2 filas (8 fotos), también en Marco (4): la ventana no cambia de alto al cambiar de pestaña.
  // Las demás fotos se ven deslizando solo esa parte, no toda la ventana
  const avs = $('panel').querySelector('.avs'), cs = getComputedStyle(avs), px = k => parseFloat(cs[k]) || 0;
  avs.style.height = 2 * parseFloat(cs.gridTemplateRows) + px('rowGap') + px('paddingTop') + px('paddingBottom') + px('borderTopWidth') + px('borderBottomWidth') + 'px';
  const on = avs.querySelector('.on');
  avs.scrollTop = scrollAntes ?? (on ? Math.max(0, on.offsetTop - avs.firstElementChild.offsetTop) : 0);
}
// Ventana de la sesión (desde Ajustes): entrar o crear cuenta, o ver que ya está iniciada y cerrarla
function abrirSesion() {
  $('panel').innerHTML = `<div class="caja grandeV sesionV"><button class="cerrar" title="Volver">✕</button><h2>${nube && nube.token ? 'Sesión iniciada' : 'Iniciar sesión'}</h2>${seccionNube()}</div>`;
  $('panel').classList.add('ver');
}
$('avatar').addEventListener('click', () => { borrador = null; abrirPerfil(); });
$('panel').addEventListener('input', e => { if (e.target.id === 'nombreP' && borrador) borrador.nombre = e.target.value; });
$('panel').addEventListener('click', e => {
  const c = e.target.closest('.compra'); if (c) return c.dataset.o != null ? comprarOferta(+c.dataset.o) : comprar(+c.dataset.i, c.getBoundingClientRect());
  if (!borrador || !$('panel').querySelector('.perfil, .sesionV')) return;
  if (e.target.closest('.sesionV .cerrar')) return abrirPerfil();  // la ✕ de la sesión vuelve al perfil
  const av = e.target.closest('[data-av]'), mc = e.target.closest('[data-mc]'), a = e.target.closest('[data-p]')?.dataset.p;
  if (av) { borrador.avatar = +av.dataset.av; SON.toc(); return abrirPerfil(); }
  const gris = e.target.closest('[data-gris]'); if (gris) return aviso(`A ${AVATARES[+gris.dataset.gris].nombre} le faltan sus poses: muy pronto`);
  if (mc) { borrador.marco = +mc.dataset.mc; SON.toc(); return abrirPerfil(); }
  if (a === 'avatar' || a === 'marco') { borrador.tab = a; return abrirPerfil(); }
  if (a === 'globo') { borrador.globo = !borrador.globo; return abrirPerfil(); }
  if (a === 'camino') { SON.toc(); return abrirCamino(); }
  if (a === 'editar') { e.preventDefault(); const i = $('nombreP'); i.focus(); i.select(); return; }
  if (a === 'copiar') { try { navigator.clipboard.writeText(S.perfil.id).then(() => aviso('ID copiado'), () => aviso(`Tu ID: ${S.perfil.id}`)); } catch (er) { aviso(`Tu ID: ${S.perfil.id}`); } return; }
  if (a === 'sonido') { mudo = !mudo; localStorage.setItem('cafeteria_mudo', mudo ? '1' : '0'); if (!mudo) SON.toc(); MUSICA.revisar(); aviso(mudo ? 'Sonido apagado' : 'Sonido encendido'); return abrirPerfil(); }
  if (a === 'musica') { const si = MUSICA.cambiar(); SON.toc(); aviso(si ? (mudo ? 'Música encendida<br>(suena cuando prendas el sonido)' : 'Música encendida') : 'Música apagada'); return abrirPerfil(); }
  if (a === 'vibrar') { sinVibrar = !sinVibrar; localStorage.setItem('cafeteria_vibrar', sinVibrar ? '0' : '1'); vibrar(30); SON.toc(); aviso(sinVibrar ? 'Vibración apagada' : 'Vibración encendida'); return abrirPerfil(); }
  if (a === 'sesion') { SON.toc(); return abrirSesion(); }
  if (a === 'nubeCrear' || a === 'nubeEntrar') return entrarNube(a === 'nubeCrear');
  if (a === 'nubeSalir') { if (Date.now() > salirHasta) { salirHasta = Date.now() + 3000; abrirSesion(); return setTimeout(() => { if ($('panel').querySelector('.sesionV')) abrirSesion(); }, 3100); }
    salirHasta = 0; nube = null; guardarNube(); abrirPerfil(); return aviso('Cerraste la sesión<br>Tu partida sigue guardada en la nube'); }
  if (a === 'borrar') {
    if (Date.now() < borrarHasta) { try { localStorage.removeItem(GUARDADO + '_respaldo'); localStorage.removeItem(GUARDADO + '_rescate'); } catch (er) {} borrarHasta = 0; nube = null; guardarNube(); borrador = null; $('panel').classList.remove('ver'); S = nuevoEstado(); llenarPedidos(); dibujarDeco(); pintarAvatar(); dibujar(); return aviso('Partida nueva'); }
    borrarHasta = Date.now() + 3000; abrirPerfil();
    return setTimeout(() => { if ($('panel').querySelector('.perfil')) abrirPerfil(); }, 3100);
  }
  if (a === 'guardar') {
    S.perfil.nombre = borrador.nombre.trim() || S.perfil.nombre; S.perfil.avatar = borrador.avatar; S.perfil.marco = borrador.marco;
    soltarEncargado();   // la de la foto pasa a atender: si estaba en la fila, la cambia otro cliente
    borrador = null; $('panel').classList.remove('ver'); pintarAvatar(); dibujar(); SON.une(); guardar(); aviso('¡Perfil guardado!');
  }
});
