// La Cafetería · visitar la cafetería de otra jugadora y cuántas horas ha jugado cada una (v3.91).
// Pedido del dueño: «que se pueda ver los negocios de otros visitándolos y ver cuántas horas tienen jugando en total».
// Desde el concurso: se toca a alguien, sale su ficha (fichaJug) y de ahí se entra a su cafetería (irDeVisita).
// ---------- Horas jugadas ----------
// S.jugado = segundos con el juego a la vista y tocándolo (tras JUGADO.pausa sin un toque deja de contar). Se arma solo, no cambia el formato.
// Antes de v3.91 no se contaba: esas partidas empiezan con un cálculo de lo que ya habían hecho. El servidor hace la misma cuenta para quien no ha vuelto a entrar
const jugadoYa = () => { const g = miS(); return g.jugado ?? Math.max((nube && nube.rev || 0) * JUGADO.guardado, Math.round(g.logros.pedidos * JUGADO.pedido + g.logros.dias * JUGADO.dia)); };
function contarJugado() { if (!document.hidden && !$('carga') && Date.now() - ultimoToque < JUGADO.pausa * 1000) miS().jugado = jugadoYa() + 1; }   // (lo guarda el próximo guardar())
const horasT = s => s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.round(s / 3600)} h`;

// ---------- La ficha de una jugadora (desde el concurso) ----------
// La casita junto a cada quien en el concurso: avisa que se puede visitar
const casaV = f => f.yo ? '' : '<i class="vjCasa"><svg viewBox="0 0 24 24"><path d="M12 3.6 2.8 11.4h2.6v8.4h5v-5.6h3.2v5.6h5v-8.4h2.6z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></i>';
let fichaDe = null;   // la fila del concurso que se tocó
const cafeDe = f => String(f.cafe || '').slice(0, CAFE.largo) || `Café ${String(f.nom).split(' ')[0]}`.slice(0, CAFE.largo);
function fichaJug(f) {
  if (!f) return; fichaDe = f;
  const jug = f.yo ? jugadoYa() : f.jug, lugar = tablaConcurso().filas.findIndex(x => x.id === f.id) + 1, r = personaDe(f.foto).id, rincon = r === 'jugadora' ? 'majo' : r;
  $('panel').innerHTML = `<div class="caja grandeV vjFicha"><button class="cerrar" title="Cerrar">✕</button><h2>${sinHtml(String(f.nom))}</h2>
    <div class="vjEsc">${pic('rincon_' + rincon, '')}<button class="amVolver" data-vj="atras" title="Al concurso">‹</button></div>
    <div class="vjCara">${fotoConMarco(f.foto, f.yo ? S.perfil.marco : 0, true)}${nivelFoto(f)}</div>
    ${letreroCafe(f.yo ? nombreCafe() : cafeDe(f), f.yo ? 'Tu cafetería' : 'Su cafetería')}
    <div class="vjDatos">${[[icono('cronometro'), jug ? horasT(jug) : '—', 'jugando'], [icono('copa'), lugarTxt(lugar), 'puesto'], [icono('estrella'), f.pts, 'puntos']].map(([d, n, t], k) => `<div style="--k:${k}">${d}<b>${n}</b><small>${t}</small></div>`).join('')}</div>
    ${f.yo ? '' : `<button class="vjIr" data-vj="ir">Visitar su cafetería</button>`}</div>`;
  $('panel').classList.add('ver');
}

// ---------- La visita ----------
// Mientras se visita, S es la partida de la otra (solo lo que se ve) y la tuya espera en VISITA.mia: no se guarda nada (guardar() mira VISITA),
// los relojes no corren y tocar solo mueve el mapa. Si el juego se va a otra app, la visita se acaba en el acto, antes que nada (abajo)
function partidaVisita(d) {   // lo que llega es de otra persona: solo pasa lo que el juego conoce
  const O = d.obra || {}, conNani = llegoNani(), num = n => Number.isInteger(n),   // conNani: quien todavía no la conoce tampoco la ve de visita
    buenas = o => Object.entries(o || {}).filter(([k]) => /^-?\d+,-?\d+(,[ab])?$/.test(k));
  const cosas = (Array.isArray(O.cosas) ? O.cosas : []).filter(k => k && Object.hasOwn(MUEBLES, k.id) && (conNani || !MUEBLES[k.id].nani) && num(k.n) && num(k.u) && num(k.v)).map(k => ({ n: k.n, id: k.id, u: k.u, v: k.v, g: (k.g | 0) & 3, e: k.e | 0, p: 0 }));
  const obra = { parcelas: (Array.isArray(O.parcelas) ? O.parcelas : []).filter(x => /^\d+,\d+$/.test(x)), compras: 0, sig: 1e6, intro: 1, cosas,
    paredes: Object.fromEntries(buenas(O.paredes).map(([k, w]) => [k, { c: String(w && w.c), ...(w && w.a && (w.a === 'puerta' || Object.hasOwn(VENTANAS, w.a)) ? { a: w.a } : {}), ...(w && w.e ? { e: w.e | 0 } : {}) }])),
    pisos: Object.fromEntries(buenas(O.pisos).map(([k, p]) => [k, String(p)])) };
  if (!obra.parcelas.length) return null;
  const quien = S.perfil.avatar, yo = personaDe(quien).id, ella = personaDe(d.foto).id, M = conNani && d.mascota && d.mascota.nombre ? d.mascota : null, txt = o => Object.fromEntries(Object.entries(o || {}).filter(([k, x]) => k in ESTILO_NANI && typeof x === 'string'));
  return { ...nuevoEstado(), tuto: -1, consejos: undefined, nivel: d.nv || 1, obra, cafe: cafeDe(d), historia: { m: d.hist | 0, n: 0 }, logros: logrosNuevos(),
    perfil: { nombre: d.nom, id: d.id, avatar: d.foto, marco: 0 },
    // Tú estás allá de visita, esperando como una clienta más (si no son la misma persona)
    pedidos: yo === ella ? [] : [{ items: [], monedas: 0, xp: 0, q: CLIENTES.findIndex(c => c.id === (yo === 'jugadora' ? 'majo' : yo)) }],
    // Su perrita se ve bien cuidada: no se cuenta cómo la tiene
    mascota: M && { ...perritaNueva(String(M.nombre), 90, 90), higiene: 100, tiene: (Array.isArray(M.tiene) ? M.tiene : []).filter(x => typeof x === 'string'), ropa: String(M.ropa || ''), estilo: { ...ESTILO_NANI, ...txt(M.estilo) } },
    vivo: { limpio: Date.now(), limpiezas: 0, ayuda: 0, sucesos: 0, estrellas: d.estrellas | 0, suc: null, ult: '', sigue: Infinity, camino: d.camino | 0 } };
}
async function irDeVisita(f, boton) {
  if (VISITA || cambiando || !f || f.yo) return;
  SON.toc(); if (boton) { boton.disabled = true; boton.textContent = 'Abriendo…'; }
  let suya = null;
  try { const r = await fetch(`${NUBE_URL}/visita?id=${encodeURIComponent(f.id)}`, { cache: 'no-store' }); if (r.ok) suya = partidaVisita(await r.json()); } catch (e) {}
  if (!suya) { SON.error(); if (boton && boton.isConnected) { boton.disabled = false; boton.textContent = 'Visitar su cafetería'; } return aviso('No se pudo entrar<br>Revisa tu internet y toca otra vez'); }
  if (!ventanaAbierta('.vjFicha') || document.hidden || recargando || cambiando) return;   // la cerró mientras llegaba
  return conTelon(suya.cafe, 'Bienvenidos a', async () => {
    if (document.hidden) return;
    guardar(); VISITA = { mia: S, cafe: nombreCafe(), jug: f.jug }; S = suya;
    $('panel').classList.remove('ver'); $('app').classList.add('visita'); pintarLetreroV();
    OBRA.otra(); dibujarCafe(); OBRA.centrar();
    for (let k = 0; k < 60; k++) { await espera(100); if (!VISITA || OBRA.listo()) break; }   // el telón espera a que estén sus muebles (6 s como mucho)
  }, 'cafeVista');
}
// Arriba, de quién es la cafetería; abajo, el botón para volver
function pintarLetreroV() {
  const n = S.obra.cosas.length;
  $('visitaV').innerHTML = `<div class="vjLetrero"><div class="vjCara">${fotoDe(S.perfil.avatar, true)}${nivelFoto({ nv: S.nivel })}</div><div class="vjDe"><small>De visita donde ${sinHtml(S.perfil.nombre)}</small><b>${sinHtml(S.cafe)}</b>
      <div>${VISITA.jug ? `<span>${icono('cronometro')}${horasT(VISITA.jug)} jugando</span>` : ''}<span>${icono('sofa')}${n} ${n === 1 ? 'mueble' : 'muebles'}</span></div></div></div>
    <button class="vjVolver" data-vj="volver">Volver a mi cafetería</button>`;
}
function dejarVisita() {   // de una vez: tu partida vuelve a ser la del juego
  if (!VISITA) return;
  S = VISITA.mia; VISITA = null; $('app').classList.remove('visita'); $('visitaV').innerHTML = ''; OBRA.otra(); dibujarCafe(); OBRA.centrar(); dibujar();
}
function volverVisita() { if (!VISITA) return; SON.toc(); return conTelon(VISITA.cafe, 'Bienvenidos a', dejarVisita, 'cafeVista').then(() => { if (nadaAbierto()) abrirConcurso(); }); }
// Al salir del juego (otra app, pantalla apagada) va primero que los demás avisos, que ya miran tu partida (por eso en window y con captura)
addEventListener('visibilitychange', () => { if (document.hidden) dejarVisita(); }, true);
addEventListener('pagehide', dejarVisita, true);

addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-jug],[data-vj]'); if (!t) return;
  if (t.dataset.jug) { SON.toc(); return fichaJug(tablaConcurso().filas[t.dataset.jug]); }
  const q = t.dataset.vj; if (q === 'ir') irDeVisita(fichaDe, t); else if (q === 'volver') volverVisita(); else if (q === 'atras') { SON.toc(); abrirConcurso(); }
});
