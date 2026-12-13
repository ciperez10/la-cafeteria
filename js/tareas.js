// La Cafetería · tareas: lo que piden los clientes para la cafetería que se construye (v2.68). Se cumplen solas y se cobran aquí.
// ---------- Tareas ----------
const NOMBRE_PIDE = { mesas: 'Mesas', asientos: 'Asientos', encanto: 'Encanto ✨', pintada: 'Pared pintada (m)', ventanas: 'Ventanas', piso: 'Piso (m²)', terrenos: 'Terrenos',
  luces: 'Luces', plantas: 'Plantas', pared: 'Cosas en la pared', banos: 'Baños', limpiezas: 'Baño limpiado', sucesos: 'Imprevistos atendidos', estrellas: 'Estrellas' };   // v3.41: deseos por tipo
// Cuánto lleva de cada cosa que pide la tarea: partes [[nombre, hay, falta]], hay/total (para «1/2») y si ya está lista
function progresoTarea(t) {
  const partes = Object.entries(t.pide).map(([k, n]) => [MUEBLES[k] ? MUEBLES[k].nombre : NOMBRE_PIDE[k], Math.min(n, OBRA.cuanto(k)), n]);
  return { partes, hay: partes.reduce((s, p) => s + p[1], 0), total: partes.reduce((s, p) => s + p[2], 0), lista: partes.every(p => p[1] >= p[2]) };
}
// 'cobrar': ya está lista; 'alcanza': tiene las monedas para hacerla (se avisa con el «!»); '': nada
function estadoTarea() {
  const t = tareaActual(); if (!t) return '';
  return progresoTarea(t).lista ? 'cobrar' : t.cuesta && S.monedas >= t.cuesta ? 'alcanza' : '';
}
// Con qué herramienta se empieza a construir lo que pide la tarea
function herrDeTarea(t) {
  const k = t ? Object.keys(t.pide)[0] : '';
  return { pintada: 'pintar', ventanas: 'puertas', piso: 'piso', terrenos: 'mirar' }[k] || 'muebles';
}
const premiosTarea = t => `<span>${xpIco()}<b>+${t.xp}</b></span><span>${pic('icono_diamante', '💎')}<b>+${t.diamantes || 2}</b></span>${t.premios.map(id => `<span>${pic(id, ESPECIALES[id].emo)}</span>`).join('')}`;
// Lo que se ve en la ventana de misiones (abrirMisiones(), js/historia.js) cuando toca una tarea de construir. camino = el capítulo y sus pasos
function htmlTareas(t, camino) {
  let cuerpo;
  if (!t) cuerpo = `<div class="nota">¡Hiciste todas las tareas! ${iconoT('confeti')}<br>Sigue construyendo tu cafetería a tu gusto.</div>`;
  else {
    const cl = t.quien === encargado() ? JUGADORA : CLIENTES.find(c => c.id === t.quien), p = progresoTarea(t), abre = (t.abre || []).map(id => MUEBLES[id].nombre).join(', ');
    cuerpo = `<div class="pide"><div class="retrato">${picViva(cl.id, cl.emo)}</div><div class="globo">${t.dice}</div></div>
      <div class="lleva">${p.partes.map(([n, hay, falta]) => `<div class="${hay >= falta ? 'ok' : ''}"><i class="caja">${hay >= falta ? icono('tarea_lista') : ''}</i><span>${n}</span><b>${hay}/${falta}</b></div>`).join('')}</div>
      <div class="hiPremio"><small>Premio</small>${premiosTarea(t)}</div>
      ${abre ? `<div class="abreT">${icono('abierto')}<span>Se abre en Muebles: <b>${abre}</b></span></div>` : ''}
      ${p.lista ? '<button class="hacer">¡Listo! Cobrar</button>' : `<button class="hacer construir">${t.cuesta ? iconoT('martillo') + ' Construir' : 'Ir a la cafetería'}</button>
        ${t.cuesta ? monedasTarea(t.cuesta) : ''}`}`;
  }
  const barra = Array.from({ length: TAREAS_POR_DIA }, (_, k) => `<i class="${k < S.diaProg ? 'lleno' : ''}"></i>`).join('');
  return `<div class="caja tareasV"><button class="cerrar" title="Cerrar">✕</button>
    <h2>${camino ? 'Misiones' : 'Tareas'}</h2>${camino || `<div class="sub">${t ? `Construye tu cafetería · ${S.tarea} de ${TAREAS.length}` : '¡Cafetería completa!'}</div>`}${cuerpo}
    <div class="dia"><div class="cal">Día<b>${S.dia}</b></div><div class="barraDia">${barra}</div><div class="premioDia">${pic('cofre_dorado', '🧰')}</div></div></div>`;
}
// v3.43: las monedas que tienes y las que cuesta la tarea, en una barrita que se llena (se ve de un vistazo cuánto falta)
const monedasTarea = c => `<div class="monTarea${S.monedas >= c ? ' llena' : ''}"><i style="width:${Math.min(100, Math.round(S.monedas / c * 100))}%"></i>${monedaT()}<b>${Math.min(S.monedas, c)}/${c}</b></div>`;
// El botón de la tarea: si ya está lista, se cobra; si no, a construir (desde el tablero, primero se va a la cafetería)
function hacerTarea() {
  const t = tareaActual(); if (!t) return;
  if (!progresoTarea(t).lista) {
    $('panel').classList.remove('ver');
    if (!t.cuesta) { const abre = () => t.pide.estrellas ? abrirEstrellas() : t.pide.limpiezas ? OBRA.bano() ? abrirBano() : aviso('Primero pon un baño') : vivo().suc || aviso('Todo tranquilo por ahora<br>Cada pocas horas pasa algo'); return enCafe() ? abre() : cambiarModo().then(abre); }   // v3.68
    if (!enCafe()) { if (!cambiando) { cambiarModo(); setTimeout(() => OBRA.entrar(herrDeTarea(t)), 1150); } return; }
    return OBRA.entrar(herrDeTarea(t));
  }
  const r = $('panel').querySelector('.hacer').getBoundingClientRect();
  const k = S.tarea++, cuenta = enFila() && CUENTO_TAREA[k + 1]; S.diamantes += t.diamantes || 2; revisarLogros(S); contarSemana('tareas');
  t.premios.forEach(id => S.regalos.push({ t: 'esp', id }));
  let extra = '';
  if (++S.diaProg >= TAREAS_POR_DIA) { S.diaProg = 0; S.dia++; S.regalos.push({ t: 'esp', id: 'cofre_dorado' }); extra = '<br>¡Completaste el día! +1 cofre dorado'; }
  const abre = (t.abre || []).map(id => MUEBLES[id].nombre).join(', ');
  $('panel').classList.remove('ver');
  if (cuenta) { SON.nivel(); sumarXP(t.xp); guardar(); return contarTarea(k, () => { dibujar(); if (enCafe()) dibujarCafe(); if (extra || abre) aviso(`Tus premios están en la caja 🎁${extra}${abre ? `<br>${iconoT('abierto')} Nuevo en Muebles: ${abre}` : ''}`); }); }   // v3.88: primero su cuento
  chispas(-1, r); xpVuela(r); SON.nivel(); sumarXP(t.xp); guardar(); dibujar(); dibujarCafe();
  aviso(`¡${t.que}: listo! ✨${extra}${abre ? `<br>${iconoT('abierto')} Nuevo en Muebles: ${abre}` : ''}<br>Tus premios están en la caja 🎁`);
}
