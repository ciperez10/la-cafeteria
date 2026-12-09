// La Cafetería · el perrito (v3.13): se cría como un Tamagotchi (números en MASCOTA, config.js).
// S.mascota = { nombre, nace, t, pancita, carino, xp, etapa, dia: { k, n, ya } } (null hasta que se adopta).
// Pancita y cariño bajan solos con las horas (se calcula al mirar, con S.mascota.t). Comer y acariciar gastan energía.
// Su botón (#perroBtn) va en la cafetería, debajo del de paredes; el perrito pasea por la cafetería (js/cafeteria.js).
// Sus dibujos 2D (v3.16): feliz, triste y, un ratito después de comer o de un mimo, lamiéndose u ojitos cerrados
let posePerro = null;   // { id: 'come' | 'mimo', hasta }
function perroId() {
  if (posePerro && Date.now() < posePerro.hasta) return 'perro_' + posePerro.id;
  return S.mascota && humorPerro() === 'triste' ? 'perro_triste' : 'perro_feliz';
}
const perroPic = (cls = '') => { const id = perroId(); return pic(id, id === 'perro_triste' ? '🥺' : '🐶', cls); };
// Lo que pasó desde la última vez: baja pancita y cariño, y crece solo las horas que estuvo sano
function horasPerro() {
  const m = S.mascota; if (!m) return;
  const ahora = Date.now(), h = Math.max(0, (ahora - m.t) / 3600e3); m.t = ahora;
  if (!h) return;
  const sanas = Math.max(0, Math.min(h, (m.pancita - MASCOTA.sano) / MASCOTA.pancitaHora, (m.carino - MASCOTA.sano) / MASCOTA.carinoHora));
  m.pancita = Math.max(0, m.pancita - MASCOTA.pancitaHora * h); m.carino = Math.max(0, m.carino - MASCOTA.carinoHora * h);
  m.xp += sanas * MASCOTA.xpHoraSano; crecePerro();
}
const humorPerro = () => { const m = S.mascota; if (!m) return 'feliz';
  return Math.min(m.pancita, m.carino) < MASCOTA.triste ? 'triste' : Math.min(m.pancita, m.carino) >= 60 ? 'feliz' : 'normal'; };
const diasPerro = () => S.mascota ? (Date.now() - S.mascota.nace) / 864e5 : 0;
// Sube de etapa cuando tiene la crianza y los días; con su premio y una fiesta (si su ventana está abierta, ahí mismo)
function crecePerro() {
  const m = S.mascota, sig = MASCOTA.etapas[m.etapa + 1];
  if (!sig || m.xp < sig.xp || diasPerro() < sig.dias) return;
  m.etapa++; darPremio(sig.premio); guardar(); dibujarBarra();
  avisoLuego(`¡${m.nombre} creció! Ahora es ${sig.nombre.toLowerCase()}<br>${textoPremio(sig.premio)}`, () => SON.nivel());
  OBRA.pedir && OBRA.pedir();
}
// Huesitos del día: cada cuidado suma; al llegar a cada meta llega su premio solo
function huesosPerro(n) {
  const m = S.mascota, hoy = claveDia();
  if (!m.dia || m.dia.k !== hoy) m.dia = { k: hoy, n: 0, ya: 0 };
  m.dia.n += n;
  while (m.dia.ya < MASCOTA.huesitos.length && m.dia.n >= MASCOTA.huesitos[m.dia.ya].n) {
    const p = MASCOTA.huesitos[m.dia.ya++].premio; darPremio(p);
    avisoLuego(`¡Premio por cuidar a ${m.nombre}!<br>${textoPremio(p)}`, () => SON.cofre());
  }
}
const huesosHoy = () => { const m = S.mascota; return m && m.dia && m.dia.k === claveDia() ? m.dia : { n: 0, ya: 0 }; };

// La comida que hay en el tablero, por tipo (lo envuelto o en caja no)
function platosPerro() {
  const hay = new Map();
  S.b.forEach((o, i) => {
    if (!o || o.t !== 'obj' || o.bloq || o.atr || !MASCOTA.comida.includes(o.c)) return;
    const k = o.c + '_' + o.l; if (!hay.has(k)) hay.set(k, { c: o.c, l: o.l, n: 0, i }); hay.get(k).n++;
  });
  return [...hay.values()].sort((a, b) => b.l - a.l || a.c.localeCompare(b.c));
}
function gasta(e) {
  actualizarEnergia();
  if (S.energia < e) { SON.error(); aviso('Te falta energía ⚡<br>Se llena sola: 1 por minuto'); return false; }
  S.energia -= e; dibujarBarra(); return true;
}
function darDeComer(c, l, el) {
  horasPerro(); const m = S.mascota;
  if (m.pancita >= 99) { SON.toc(); return aviso(`${m.nombre} está lleno 🐶`); }
  const i = S.b.findIndex(o => o && o.t === 'obj' && !o.bloq && !o.atr && o.c === c && o.l === l);
  if (i < 0 || !gasta(MASCOTA.comerEnergia)) return;
  const o = S.b[i]; S.b[i] = null; if (S.sel === i) S.sel = -1;
  const pant = $('panel').querySelector('.tamaPant');
  if (el && pant) vuela(picDe(o), el.getBoundingClientRect(), pant.getBoundingClientRect(), { tam: 40, grande: 1.2, chico: .5, dur: 420 });
  m.pancita = Math.min(100, m.pancita + MASCOTA.llena(l)); m.xp += MASCOTA.xpComer(l);
  huesosPerro(MASCOTA.huesoComer(l)); crecePerro(); SON.une();
  guardar(); dibujar(); refrescarPerro('come');
}
function acariciar() {
  horasPerro(); const m = S.mascota;
  if (m.carino >= 99) { SON.toc(); return aviso(`¡${m.nombre} ya está feliz!<br>Vuelve más tarde`); }
  if (!gasta(MASCOTA.carinoEnergia)) return;
  m.carino = Math.min(100, m.carino + MASCOTA.carinoSube); m.xp += MASCOTA.xpCarino;
  huesosPerro(MASCOTA.huesoCarino); crecePerro(); SON.toc();
  guardar(); refrescarPerro('mimo');
}

// ---------- La ventana del Tamagotchi ----------
function abrirPerro() {
  if (!S.mascota) return abrirAdopcion();
  horasPerro(); guardar();
  $('panel').innerHTML = `<div class="caja perroV"><button class="cerrar" title="Cerrar">✕</button>
    <h2 class="perroNom"><span></span><button class="editar" title="Cambiar el nombre">${icono('lapiz')}</button></h2>
    <div class="tama"><div class="tamaPant" title="Acarícialo"><div class="perroFig"></div></div><div class="tamaBotones"><i></i><i></i><i></i></div></div>
    <p class="pista">Toca la pantalla para acariciarlo · ${MASCOTA.carinoEnergia} ${pic('icono_energia', '⚡', 'enTexto')} cada caricia</p>
    <div class="pronto">${PRONTO_PERRO.map(([id, emo, nom]) => `<button data-pronto="${nom}">${pic(id, emo)}<b>${nom}</b><i>Pronto</i></button>`).join('')}</div>
    <div class="barrasP">
      <div class="barraP pancita"><span class="ico">${pic('icono_pancita', '🍖')}</span><b>Pancita</b><span class="tubo"><i></i></span><small></small></div>
      <div class="barraP carino"><span class="ico">${pic('icono_carino', '❤️')}</span><b>Cariño</b><span class="tubo"><i></i></span><small></small></div>
      <div class="barraP crece"><span class="ico">⭐</span><b class="etapa"></b><span class="tubo"><i></i></span><small></small></div>
    </div>
    <h3>Dale de comer <small>· ${MASCOTA.comerEnergia} ${pic('icono_energia', '⚡', 'enTexto')} cada comida</small></h3>
    <div class="platos"></div>
    <h3>Premios de hoy por cuidarlo <small class="huesosN"></small></h3>
    <div class="huesos"></div></div>`;
  $('panel').classList.add('ver'); refrescarPerro();
}
// Cambia solo lo que cambió (sin parpadeos): barras, dibujo, comida y premios
function refrescarPerro(anim) {
  const v = $('panel').querySelector('.perroV'); if (!v) return;
  const m = S.mascota, et = MASCOTA.etapas[m.etapa], sig = MASCOTA.etapas[m.etapa + 1], humor = humorPerro();
  const nom = v.querySelector('.perroNom span'); if (nom) nom.textContent = m.nombre;
  if (anim) { posePerro = { id: anim, hasta: Date.now() + (anim === 'come' ? 1800 : 1300) }; setTimeout(() => refrescarPerro(), anim === 'come' ? 1850 : 1350); pintarPerroBtn(); }
  const fig = v.querySelector('.perroFig'), html = perroPic();
  if (fig._h !== html) { fig.innerHTML = html; fig._h = html; }
  fig.className = 'perroFig ' + humor + ' e' + m.etapa;
  if (anim) { fig.classList.remove('come', 'mimo'); void fig.offsetWidth; fig.classList.add(anim); if (anim === 'mimo') corazon(v.querySelector('.tamaPant')); }
  const barra = (cl, x, txt) => { const b = v.querySelector('.barraP.' + cl); b.querySelector('i').style.width = Math.round(x) + '%'; b.querySelector('small').textContent = txt; b.classList.toggle('bajo', x < MASCOTA.triste); };
  barra('pancita', m.pancita, Math.round(m.pancita) + '%'); barra('carino', m.carino, Math.round(m.carino) + '%');
  v.querySelector('.etapa').textContent = et.nombre;
  if (sig) {
    const faltaDia = Math.ceil(sig.dias - diasPerro());
    barra('crece', Math.min(100, (m.xp - et.xp) / (sig.xp - et.xp) * 100), faltaDia > 0 && m.xp >= sig.xp ? `en ${faltaDia} día${faltaDia > 1 ? 's' : ''}` : `${Math.floor(m.xp)}/${sig.xp}`);
  } else barra('crece', 100, '¡Grande!');
  v.querySelector('.barraP.crece').classList.remove('bajo');
  const ps = platosPerro();
  parchar(v.querySelector('.platos'), ps.length ? ps.map(p => `<button class="plato" data-c="${p.c}" data-l="${p.l}">${pic(p.c + '_' + p.l, CADENAS[p.c].niveles[p.l - 1][1])}<b>+${MASCOTA.llena(p.l)}</b>${p.n > 1 ? `<i>×${p.n}</i>` : ''}</button>`)
    : [`<p class="vacio">No hay comida para ${m.nombre} en el tablero: une pan, papas, repostería o mariscos. Lo más complejo lo llena más.</p>`]);
  const hs = huesosHoy();
  v.querySelector('.huesosN').innerHTML = `· ${pic('icono_huesito', '🦴', 'enTexto')} ${hs.n}`;
  parchar(v.querySelector('.huesos'), MASCOTA.huesitos.map((x, k) => `<div class="hueso${k < hs.ya ? ' ya' : ''}"><span class="tubo"><i style="width:${Math.min(100, hs.n / x.n * 100)}%"></i></span>
    <span class="pr">${picsPremio(x.premio).map(([h, n]) => h + (n ? `<b>${n}</b>` : '')).join('')}</span><small>${k < hs.ya ? '✓' : pic('icono_huesito', '🦴', 'enTexto') + ' ' + x.n}</small></div>`));
  pintarPerroBtn();
}
function corazon(pant) {
  const h = document.createElement('i'); h.className = 'corazonP'; h.textContent = '❤'; h.style.left = (30 + Math.random() * 40) + '%';
  pant.appendChild(h); setTimeout(() => h.remove(), 900);
}
function abrirAdopcion() {
  $('panel').innerHTML = `<div class="caja perroV adopta"><button class="cerrar" title="Cerrar">✕</button><h2>¡Llegó un perrito!</h2>
    <div class="tama"><div class="tamaPant"><div class="perroFig feliz e0">${pic('perro_feliz', '🐶')}</div></div><div class="tamaBotones"><i></i><i></i><i></i></div></div>
    <p>Se quiere quedar en tu cafetería. Dale de comer y cariño para que crezca feliz.<br>¿Cómo se va a llamar?</p>
    <input id="nombrePerro" maxlength="16" placeholder="Su nombre" autocomplete="off">
    <button class="adoptar">Adoptar</button></div>`;
  $('panel').classList.add('ver');
}
function adoptar() {
  const n = ($('nombrePerro')?.value || '').trim();
  if (!n) { SON.error(); $('nombrePerro')?.focus(); return aviso('Ponle un nombre'); }
  S.mascota = { nombre: n, nace: Date.now(), t: Date.now(), pancita: 70, carino: 70, xp: 0, etapa: 0, dia: null };
  guardar(); SON.nivel(); abrirPerro(); pintarPerroBtn(); OBRA.pedir && OBRA.pedir();
}
function cambiarNombrePerro() {
  const h = $('panel').querySelector('.perroNom'); if (!h || h.querySelector('input')) return;
  h.innerHTML = `<input id="nombrePerro" maxlength="16" value=""><button class="listoNom" title="Listo">✓</button>`;
  const i = $('nombrePerro'); i.value = S.mascota.nombre; i.focus(); i.select();
}
function guardarNombrePerro() {
  const n = ($('nombrePerro')?.value || '').trim(); if (n) S.mascota.nombre = n;
  guardar(); const h = $('panel').querySelector('.perroNom');
  h.innerHTML = `<span></span><button class="editar" title="Cambiar el nombre">${icono('lapiz')}</button>`; refrescarPerro();
}
// El botón del Tamagotchi en la cafetería: el perrito en su pantallita; «!» si está triste
function pintarPerroBtn() {
  const b = $('perroBtn'); if (!b) return;
  horasPerro();
  const m = S.mascota, triste = m && humorPerro() === 'triste';
  const html = `<span class="tamaPant">${perroPic()}</span><span class="tamaBotones"><i></i><i></i><i></i></span><b class="nom">${m ? m.nombre : '¡Nuevo!'}</b>${!m || triste ? '<i class="cuenta">!</i>' : ''}`;
  if (b._h !== html) { b.innerHTML = html; b._h = html; }
  b.classList.toggle('alerta', !m || triste);
}

// Lo que viene (se ve desde ya; al tocarlo, «¡Muy pronto!»): [dibujo, emoji mientras no esté, nombre]
const PRONTO_PERRO = [['perro_ropa', '👕', 'Ropa'], ['perro_juguetes', '🧸', 'Juguetes'], ['perro_camita', '🛏️', 'Camita']];
$('perroBtn').addEventListener('click', () => { SON.toc(); abrirPerro(); });
$('panel').addEventListener('click', e => {
  if (!$('panel').querySelector('.perroV')) return;
  if (e.target.closest('.adoptar')) return adoptar();
  const pr = e.target.closest('[data-pronto]'); if (pr) { SON.toc(); pr.classList.remove('toca'); void pr.offsetWidth; pr.classList.add('toca'); return aviso(`¡Muy pronto! ${pr.dataset.pronto} para tu perrito 🐾`); }
  if (e.target.closest('.perroNom .editar')) return cambiarNombrePerro();
  if (e.target.closest('.perroNom .listoNom')) return guardarNombrePerro();
  const p = e.target.closest('.plato'); if (p) return darDeComer(p.dataset.c, +p.dataset.l, p);
  if (e.target.closest('.perroV:not(.adopta) .tamaPant')) return acariciar();
});
$('panel').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nombrePerro') { if ($('panel').querySelector('.adopta')) adoptar(); else guardarNombrePerro(); } });
