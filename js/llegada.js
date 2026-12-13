// La Cafetería · la llegada de Nani (v3.84, el dueño: «que no esté desde el principio» y «haz esta animación cuando aparece por primera vez»).
// Ella no se ve en ningún lado hasta su misión de la historia («Alguien rasca la puerta de atrás»). Entonces su botón es una canasta tapada que se
// mueve sola, y al ir a ver sale esta escena en la pantalla del cuento (#cuento): se toca la canasta 3 veces (se aplasta, vuela el lazo, vuela la
// manta), Nani se asoma, salta, pide cariño y se le pone nombre. No se guarda nada hasta adoptarla: si se cierra a la mitad, espera ahí.
// Quien ya la tenía (v3.86) la vive igual cuando la historia llega a esa parte, como un recuerdo: sin pedir nombre, y Nani sale como llegó, sin ropa. S.historia.llego = ya la vio
const llegadaEsRecuerdo = () => !!S.mascota;
const LLEGA_POSES = ['boca', 'saltar', 'girar', 'feliz', 'mimos'], LLEGA_CAPAS = ['fondo', 'canasta_atras', 'canasta', 'manta', 'lazo'];
// ¿Ya se sabe de ella? Sin la historia (o con la partida a medias de antes) se puede adoptar como siempre
const llegoNani = () => !!S.mascota || !HISTORIA.activa || !!S.historia && S.historia.m >= MISIONES.findIndex(m => m.pide.perrita);
// Las capas se bajan una vez y se montan esas mismas imágenes: así nunca falta una al abrir, y la que falla se vuelve a pedir sola (insiste())
const CAPA_L = {}; let bajadaL = null;
const bajaCapa = c => new Promise(f => { const i = CAPA_L[c] = new Image(); i.className = 'll_' + c; i.alt = ''; i.draggable = false; i.onload = () => f(); i.onerror = () => insiste(i); i.src = archivoDe('llega_' + c); });
const bajarLlegada = () => bajadaL || (bajadaL = Promise.all([...LLEGA_CAPAS.map(bajaCapa), ...hojasNani(LLEGA_POSES, ['base']).map(u => llega(u))]));

let escenaL = null;   // { paso, toques, frote, c: su cuerpo, v: su pose de vuelta } mientras se ve
const enL = sel => $('cuento').querySelector(sel);
async function abrirLlegada() {
  if (escenaL) return; const L = escenaL = { paso: '', toques: 0, frote: 0 };
  await Promise.race([bajarLlegada(), espera(8000)]);
  await olaCuento(montarLlegada); if (escenaL === L) L.paso = L.paso || 'canasta';
}
function montarLlegada() {
  const capa = c => `<i data-capa="${c}"></i>`, mari = (c, k) => `<span class="llMari${k}">${pic(`m3d_mariposa_${c}_abierta_g0`, '🦋')}</span>`;
  $('panel').classList.remove('ver'); $('cuento').className = 'ver llegaN';
  $('cuento').innerHTML = `<div class="llTodo"><div class="llEsc">${capa('fondo')}<i class="llSol"></i>${mari('amarilla', 1)}${mari('azul', 2)}<i class="llRayos"></i>
    <div class="llCan"><div class="llBulto">${capa('canasta_atras')}<div class="llHueco"><i class="llSombra"></i><div class="llNani"></div></div>${capa('canasta')}${capa('manta')}${capa('lazo')}</div></div>
    <b class="llRas">ras, ras…</b><b class="llRas otro">ras…</b><div class="llMano">${MANO_SVG}</div></div>
    <h2 class="llTit">${llegadaEsRecuerdo() ? '¿Te acuerdas de ese día?' : '¿Quién está ahí?'}</h2><span class="cuSigue">Toca la canasta</span><button class="cuSalta" title="Saltar">⏭</button></div>`;
  for (const h of $('cuento').querySelectorAll('[data-capa]')) { const i = CAPA_L[h.dataset.capa]; i.getAnimations().forEach(a => a.cancel()); h.replaceWith(i); }
  escenaL.c = cuerpoNani(enL('.llNani'), true); escenaL.c.poner('boca');
  const t = enL('.llTodo'); let ant = null;
  enL('.llBulto').addEventListener('animationiteration', e => { if (e.animationName === 'rascaL' && !document.hidden) SON.cepilla(); });
  t.addEventListener('pointerdown', e => {
    if (!escenaL || e.target.closest('button,input,.llPapel')) return;
    if (escenaL.paso === 'canasta') tocaCanasta(); else { ant = [e.clientX, e.clientY]; mimaL(e.clientX, e.clientY, 45); }
  });
  t.addEventListener('pointermove', e => { if (!ant || !escenaL || !e.buttons) return; mimaL(e.clientX, e.clientY, Math.hypot(e.clientX - ant[0], e.clientY - ant[1])); ant = [e.clientX, e.clientY]; });
  t.addEventListener('click', e => {
    if (!escenaL) return;
    if (e.target.closest('.cuSalta')) pideNombre(); else if (e.target.closest('.llSigue')) sigueRecuerdo(); else if (e.target.closest('.llAdopta')) adoptar(); else if (e.target.closest('.llLuego')) { soltarLlegada(); cerrarCuento(); }
  });
  t.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nombrePerro') adoptar(); });
}
// Su cuerpo se suelta cuando la ola ya tapó la escena
function soltarLlegada() { const { c } = escenaL; escenaL = null; setTimeout(() => c.quitar(), 900); }

// Estrellas (o corazones) que saltan de un punto de la escena (en %): suben, caen y giran
function estrellasL(x, y, n, lejos = 1, cls = '') {
  if (pocoMovimiento.matches) return; const esc = enL('.llEsc'), w = esc.offsetWidth / 100;
  for (let k = 0; k < n; k++) {
    const i = document.createElement('i'), a = -Math.PI / 2 + (k / Math.max(1, n - 1) - .5) * 4.6 + (Math.random() - .5) * .4, r = (16 + Math.random() * 20) * lejos * w, dx = Math.cos(a) * r, dy = Math.sin(a) * r, g = (Math.random() - .5) * 420;
    i.className = `llEst ${cls || 'e' + k % 5}`; i.style.cssText = `left:${x}%;top:${y}%;--t:${(cls ? 5 : 3 + Math.random() * 3.6).toFixed(1)}cqw`; esc.appendChild(i);
    i.animate([{ transform: 'translate(0,0) scale(.2)', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: `translate(${dx}px,${dy}px) rotate(${g * .7}deg) scale(1)`, opacity: 1, offset: .55, easing: 'ease-in' },
      { transform: `translate(${dx * 1.12}px,${dy + 13 * w}px) rotate(${g}deg) scale(.3)`, opacity: 0 }], { duration: 750 + Math.random() * 450 }).onfinish = () => i.remove();
  }
}
// Deja una pieza volando hacia afuera y la quita
function vuelaL(sel, dx, dy, giro, ms) {
  const el = enL(sel); if (!el) return; const a = animaP(el, [{ transform: 'none' }, { transform: `translate(${dx * .55}%,${dy}%) rotate(${giro * .5}deg) scale(1.08)`, offset: .5, easing: 'ease-in' }, { transform: `translate(${dx}%,${dy * .5}%) rotate(${giro}deg) scale(.9)`, opacity: 0 }], ms, { fill: 'forwards' });
  if (a) a.onfinish = () => el.remove(); else el.remove();
}
function tocaCanasta() {
  const L = escenaL, n = ++L.toques, f = .06 + n * .05; $('cuento').classList.add('tocada');
  SON.boing(); estrellasL(50, 58, 5 + n * 5, .7 + n * .2);
  animaP(enL('.llCan'), [{ transform: 'none' }, { transform: `scale(${1 + f},${1 - f})`, offset: .2 }, { transform: `scale(${1 - f * .6},${1 + f * .8}) rotate(${n % 2 ? 2 : -2}deg)`, offset: .48 }, { transform: `scale(${1 + f * .3},${1 - f * .3})`, offset: .75 }, { transform: 'none' }], 460);
  if (n === 1) { enL('.llTit').textContent = '¡Algo se mueve!'; setTimeout(() => escenaL === L && SON.guau(1), 380); }
  if (n === 2) { SON.brota(); vuelaL('.ll_lazo', 190, -260, 300, 900); enL('.llTit').textContent = '¡Otra vez!'; }
  if (n === 3) saleNani();
}
// Espera a que ya se vea haciendo eso (su hoja puede tardar un momento)
async function poseL(L, pose) { L.c.poner(pose); for (let k = 0; k < 40 && L.c.pose !== pose; k++) await espera(50); }
async function saleNani() {
  const L = escenaL, sigue = () => escenaL === L && L.paso === 'sale', nani = enL('.llNani'), hueco = enL('.llHueco'); L.paso = 'sale';
  $('cuento').classList.add('abierta'); enL('.llTit').textContent = ''; SON.sorpresa(); vuelaL('.ll_manta', -120, -105, -75, 1000);
  await espera(150); if (!sigue()) return;
  // Se asoma
  estrellasL(50, 56, 24, 1.25); nani.style.transform = 'none';
  animaP(nani, [{ transform: 'translateY(64%)' }, { transform: 'translateY(-7%) scale(.96,1.05)', offset: .6 }, { transform: 'translateY(2%) scale(1.02,.98)', offset: .82 }, { transform: 'none' }], 620);
  await espera(420); if (!sigue()) return; SON.guau(1); await espera(900); if (!sigue()) return;
  // Salta afuera: el salto de su dibujo se agacha, sube y cae; aquí se lleva su cuadro por encima del borde
  await poseL(L, 'saltar'); if (!sigue()) return; await espera(pocoMovimiento.matches ? 0 : 430); if (!sigue()) return;
  SON.boing(); nani.classList.add('afuera'); const fin = getComputedStyle(nani).transform;
  animaP(nani, [{ transform: 'none', easing: 'cubic-bezier(.2,.6,.5,1)' }, { transform: 'translateY(-26%) scale(1.08)', offset: .46, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: fin }], 620);
  await espera(pocoMovimiento.matches ? 0 : 270); if (!sigue()) return; hueco.classList.add('fuera'); await espera(pocoMovimiento.matches ? 0 : 350); if (!sigue()) return;
  // Cae
  caeL(); animaP(nani, [{ transform: fin }, { transform: fin + ' scale(1.09,.88)', offset: .3 }, { transform: fin + ' scale(.97,1.04)', offset: .65 }, { transform: fin }], 420);
  SON.golpe(); SON.nivel(); estrellasL(50, 74, 26, 1.5);
  await espera(650); if (!sigue()) return; await poseL(L, 'girar'); await espera(msNani('girar') - 150); if (!sigue()) return;
  SON.guau(2); L.c.poner('feliz'); pideCarino();
}
const caeL = () => { $('cuento').classList.add('cayo'); const t = enL('.llTit'); t.textContent = '¡Una perrita!'; animaP(t, [{ scale: '.3', opacity: 0 }, { scale: '1.15', opacity: 1, offset: .6 }, { scale: '1' }], 480); };
// Pide cariño: se frota (o se toca) hasta llenar los tres corazones
const MIMOS_L = 6;
function pideCarino() {
  escenaL.paso = 'carino'; enL('.llTit').textContent = '';
  enL('.llEsc').insertAdjacentHTML('beforeend', `<div class="llNube"><b>¿Me haces cariño?</b><span><i></i><i></i><i></i></span></div><div class="llMima">${objN('accesorios/mano', '🖐️')}</div>`);
  SON.globito(); animaP(enL('.llNube'), [{ scale: '.2', opacity: 0 }, { scale: '1.08', opacity: 1, offset: .65 }, { scale: '1' }], 380);
}
function mimaL(x, y, px) {
  const L = escenaL, r = enL('.llNani').getBoundingClientRect(); if (L.paso !== 'carino' || x < r.left || x > r.right || y < r.top + r.height * .15 || y > r.bottom) return;
  const de = Math.floor(L.frote / 80); L.frote += Math.min(px, 60); const a = Math.floor(L.frote / 80); $('cuento').classList.add('mimada');
  L.c.poner('mimos'); clearTimeout(L.v); L.v = setTimeout(() => L.paso === 'carino' && L.c.poner('feliz'), 900);
  if (a === de) return; const e = enL('.llEsc').getBoundingClientRect();
  SON.mimo(a); estrellasL((x - e.left) / e.width * 100, (y - e.top) / e.height * 100, 2, .5, 'cora');
  enL('.llNube').querySelectorAll('i').forEach((c, k) => { if (k < a / 2 && !c.classList.contains('on') && a >= (k + 1) * 2) { c.classList.add('on'); animaP(c, [{ scale: '1' }, { scale: '1.6', offset: .4 }, { scale: '1' }], 320); } });
  if (a >= MIMOS_L) { L.paso = 'contenta'; clearTimeout(L.v); SON.guau(2); L.c.poner('feliz'); estrellasL(50, 62, 16, 1.2, 'cora'); setTimeout(() => escenaL === L && pideNombre(), 900); }
}
// Su nombre (a «⏭» también llega aquí: ella ya está afuera)
function pideNombre() {
  const L = escenaL; if (L.paso === 'nombre') return; L.paso = 'nombre'; clearTimeout(L.v);
  for (const s of ['.ll_manta', '.ll_lazo', '.llNube', '.llMima', '.cuSalta']) enL(s)?.remove();
  enL('.llTit').textContent = ''; $('cuento').classList.add('tocada', 'abierta', 'cayo'); enL('.llHueco').classList.add('fuera'); enL('.llNani').classList.add('afuera'); enL('.llNani').style.transform = ''; L.c.poner('feliz');
  if (llegadaEsRecuerdo()) enL('.llTodo').insertAdjacentHTML('beforeend', `<div class="llPapel"><h3>Así llegó ${sinHtml(S.mascota.nombre)}</h3><p>Y ya nunca se fue.</p><div class="cuBotones"><button class="cuBoton llSigue">Seguir la historia</button></div></div>`);
  else enL('.llTodo').insertAdjacentHTML('beforeend', `<div class="llPapel"><h3>¡Quiere quedarse contigo!</h3><p>¿Cómo se va a llamar?</p><label class="crNombre"><input id="nombrePerro" maxlength="16" placeholder="Su nombre" autocomplete="off" enterkeyhint="done"></label>
    <div class="cuBotones"><button class="cuBoton llAdopta">Adoptar</button><button class="cuLuego llLuego">Luego</button></div></div>`);
  SON.globito(); animaP(enL('.llPapel'), [{ translate: '-50% -120%' }, { translate: '-50% 4%', offset: .7 }, { translate: '-50% 0' }], 520);
}
function sigueRecuerdo() {
  if (escenaL.paso !== 'nombre') return; escenaL.paso = 'suya'; SON.guau(2); S.historia.llego = 1; guardar(); soltarLlegada(); contarMision();
}
async function adoptar() {
  const L = escenaL, i = $('nombrePerro'), n = i.value.trim(); if (L.paso !== 'nombre') return;
  if (!n) { SON.error(); i.focus(); return void animaP(i, [0, -7, 7, -5, 5, 0].map(x => ({ translate: x + 'px' })), 320); }
  L.paso = 'suya'; i.blur(); S.mascota = perritaNueva(n); if (S.historia) S.historia.llego = 1; guardar(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir(); pestanaP = 'comida';
  const p = enL('.llPapel'); p.innerHTML = '<h3 class="llHola"></h3>'; p.firstChild.textContent = `¡Hola, ${n}!`; animaP(p.firstChild, [{ scale: '.4' }, { scale: '1.12', offset: .6 }, { scale: '1' }], 420);
  SON.nivel(); L.c.poner('saltar'); estrellasL(50, 62, 26, 1.5); setTimeout(() => SON.guau(2), 450); setTimeout(() => escenaL === L && estrellasL(50, 60, 10, 1.1, 'cora'), 600);
  await espera(2100); if (escenaL !== L) return; soltarLlegada();
  if (hayHistoria() && misionLista()) contarMision(); else cerrarCuento(abrirPerro);   // la ola la lleva derecho a su pedacito de la historia
}
