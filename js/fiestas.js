// La Cafetería · la guagua, la fiesta sorpresa y la noche de faroles como lugares (v3.89, dibujos del dueño, css/fiestas.css). Los premios y las cuentas siguen en js/eventos.js.
//   La guagua: llega rodando, frena y Odilio saluda por la ventana; cada merienda va en su caja, que se cierra y sube a la guagua.
//   La fiesta: Mary escondida detrás de la mesa; cada bandeja se tapa con su campana, cada ronda enciende una velita y al final, ¡sorpresa!
//   Los faroles: cuelgan de dos sogas con su premio en el platito; al cobrarlo, Sasha lo enciende y alumbra el agua.
const FIESTA = {
  guagua: { cartel: 'guagua_3', caja: ['guagua_5', 'guagua_4'] }, cumple: { cartel: 'cumple_1', caja: ['cumple_8', 'cumple_7'] }, faroles: { cartel: 'faroles_1' },
};
const esFiesta = ev => !!FIESTA[ev.id];
function abrirFiesta(M) {
  const ev = M.ev, id = ev.id, cajas = '<div class="evCajas"></div><p class="evDice"></p>';
  const escena = { guagua: () => `<div class="evFig guFig"><div class="guCarro">${pz('guagua_1', 'guCuerpo')}<span class="guChofer">${pz('odilio_1', 'cu')}${pz('odilio_3', 'oj')}</span>${pz('odilio_2', 'guBrazo')}<i class="guRueda a">${pz('guagua_2')}</i><i class="guRueda b">${pz('guagua_2')}</i></div></div><i class="guSombra"></i>
      <span class="guHumo"><i></i><i></i><i></i></span>`,
    cumple: () => `${[2, 3, 4, 3, 2, 4].map((n, k) => `<i class="cuBomba g${k + 1}" style="--k:${k}">${pz('cumple_' + n)}</i>`).join('')}<i class="cuPin">${pz('cumple_6')}</i>
      <div class="cuTras"><div class="cuMary">${pz('mary_1', 'cu')}${pz('mary_2', 'oj')}${pz('mary_4', 'ce')}</div></div><i class="cuManos"></i><div class="evFig cuBiz"><div>${pz('cumple_5')}<i class="cuVela v1"></i><i class="cuVela v2"></i><i class="cuVela v3"></i></div></div>`,
    faroles: () => `<i class="faReflejo"></i><i class="faReflejo dos"></i><i class="faEstrella"></i><i class="faEstrella"></i><i class="faEstrella"></i><i class="faEstrella"></i><div class="evCielo"></div><i class="faBarco">${pz('faroles_2')}</i>${personaE('sasha')}` }[id]();
  const v = abrirLugar(id, `eventoV fiestaV m_${ev.molde}`, [FIESTA[id].cartel, ev.nombre], `<span class="esReloj">${iconoT('cronometro')} ${tiempoCorto(M.fin - Date.now())}</span>
    <div class="evEfecto">${pic(...ev.efecto.ico)}<span>${ev.efecto.dice}</span></div><div class="evPie"></div>${id==='faroles' && S.nivel>=FESTIVAL.isla ? '<button data-ft="recarga" class="faRecarga">'+pic('fest_rayo','⚡')+'Recarga del faro ›</button>' : ''}${ev.molde === 'entrega' ? cajas : ''}`, escena);
  pintarVentanaEvento(); entraFiesta(v, id);
}
// Lo que cambia además de las cajas y los premios: las velitas, el brazo de Sasha
function pintarFiesta(v, M) {
  const fin = acaboEvento(M), id = M.ev.id; v.classList.toggle('fin', fin);
  if (id === 'cumple') { v.querySelectorAll('.cuVela').forEach((x, k) => x.classList.toggle('si', M.E.n > k)); v.querySelector('.cuMary').classList.toggle('feliz', fin); }
  if (id === 'faroles') { v.querySelector('.esG').classList.toggle('busca', porCobrarEvento(M).length > 0); if (fin) v.querySelector('.esG').classList.add('feliz'); }
}
// Cada farol: apagado y, encima, encendido; su premio va en el platito
const htmlFaroles = M => { const P = pasosEvento(M.ev, M.E), hay = porCobrarEvento(M);
  return premiosEvento(M.ev).map((p, k) => { const ya = M.E.cob.includes(k), lista = hay.includes(k);
    return `<button class="evCosa c${k + 1}${ya ? ' ya' : ''}${lista ? ' lista' : ''}${M.E.n < P[k] ? ' falta' : ''}" data-evcob="${k}" style="--k:${k}"><span class="evCol"><i class="faLuz"></i>${pz(`farola_${k + 1}`, 'ap')}${pz(`farol_${k + 1}`, 'en')}<span class="evPremio">${premioHtml(p)}${ya ? palomita : ''}</span><span class="faMeta">${ya ? '✓' : lista ? '¡Listo!' : P[k]}</span></span></button>`; }); };
// Al entregar, la caja ya cerrada sube a la guagua (o la bandeja va a la mesa)
function llevaCaja(id, carta) {
  const de = carta.querySelector('.evTapa').getBoundingClientRect(), a = $('panel').querySelector(id === 'guagua' ? '.guFig' : '.cuBiz').getBoundingClientRect();
  const dest = id === 'guagua' ? { left: a.left + a.width * .3, top: a.top + a.height * .02, width: a.width * .16, height: a.width * .14 } : { left: a.left + a.width * .2, top: a.top + a.height * .55, width: a.width * .6, height: a.width * .4 };
  return vuela(pic('es_' + FIESTA[id].caja[1], '🎁'), de, dest, { tam: 78, grande: 1.15, chico: .5, arco: 90, dur: 620, retraso: 380 });
}
function entraFiesta(v, id) {
  const el = s => v.querySelector(s), reb = 'cubic-bezier(.3,1.35,.5,1)', en = (s, c, ms, d = 0, e = reb) => v.querySelectorAll(s).forEach((x, k) => animaP(x, c, ms, { delay: d + k * 70, fill: 'backwards', easing: e }));
  en('.evRonda', [{ scale: '0' }, { scale: '1' }], 340, 520); en('.evCaja', [{ translate: '0 70px', opacity: 0 }, { translate: '0 0', opacity: 1 }], 420, 300);
  if (id === 'guagua') {   // entra rodando, frena con un brinquito y después el chofer saluda
    en('.guFig,.guSombra', [{ translate: '-440px 0', easing: 'cubic-bezier(.15,.75,.35,1)' }, { translate: '9px 0', offset: .84 }, { translate: '0 0' }], 1500, 0, 'linear');
    en('.guRueda', [{ rotate: '-1180deg', easing: 'cubic-bezier(.15,.75,.35,1)' }, { rotate: '24deg', offset: .84 }, { rotate: '0deg' }], 1500, 0, 'linear');
    en('.guCarro', [{ rotate: '0deg' }, { rotate: '0deg', offset: .78 }, { rotate: '1.5deg', offset: .86 }, { rotate: '-.7deg', offset: .94 }, { rotate: '0deg' }], 1500, 0, 'linear');
    SON.telonSube(); setTimeout(() => { if (el('.guHumo')) SON.boing && SON.boing(); }, 1280);
  } else if (id === 'cumple') {
    en('.cuBomba', [{ translate: '0 420px' }, { translate: '0 0' }], 1100, 100, 'cubic-bezier(.2,.8,.3,1)'); en('.cuPin', [{ translate: '0 -260px' }, { translate: '0 0' }], 700, 250);
    en('.cuMary', [{ translate: '0 96%' }, { translate: '0 96%', offset: .4 }, { translate: '0 62%', offset: .52 }, { translate: '0 62%', offset: .8 }, { translate: '0 0' }], 2100, 0, 'ease-in-out');
  } else { en('.evCosa', [{ translate: '0 -60px', opacity: 0 }, { translate: '0 0', opacity: 1 }], 480, 180); en('.esG', [{ translate: '-190px 0' }, { translate: '0 0' }], 620, 120); }
}
