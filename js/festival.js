// Festival de los faroles. Los dos tableros, la energía de viaje y los premios
// viven en la partida, separados del inventario y de la energía de la cafetería.
const FEST = (() => {
  const accesos = {
    guantes: [FESTIVAL.horno, 'guante', 'Manos al horno'],
    horno: [FESTIVAL.horno, 'guante', 'Horno de Majo'], rio: [FESTIVAL.rio, 'cauce', 'Río de los faroles'],
    ruleta: [FESTIVAL.rio, 'ruleta', 'Ruleta de la bahía'], isla: [FESTIVAL.isla, 'mapa', 'Camino al faro'],
    bolsa: [FESTIVAL.isla, 'bolsa', 'Mochila de viaje'], metas: [FESTIVAL.horno, 'farol', 'Retos del festival'],
    recarga: [FESTIVAL.isla, 'rayo', 'Recarga del faro'], bono: [2, 'cofre_lazo', 'Bonificación de nivel']
  };
  const arte = k => pic(k.includes('_') ? k : 'fest_' + k, '✨');
  // Se toma la fecha de la temporada, no el día del dispositivo al abrir la mochila.
  function traje(p = periodo(PASE_DIAS)) {
    const fin = new Date(p.fin - 1);
    return (fin.getMonth() === 11 && fin.getDate() >= 24 || fin.getMonth() === 0 && fin.getDate() <= 13) ? '_n' : '';
  }
  const soloHorno = () => EVENTOS_EXTRA.horno && !EVENTOS_EXTRA.festival;
  function disponible(k) {
    if (S.nivel < accesos[k][0]) return false;
    if (k === 'bono') return true;
    if (k === 'ruleta' && EVENTOS_EXTRA.ruleta) return true;
    if (k === 'guantes') return soloHorno();
    return EVENTOS_EXTRA.festival || k === 'horno' && soloHorno();
  }
  const giro = v => soloHorno() && EVENTOS_EXTRA.ruleta && (v==='ruleta'||v==='rio');
  const viaje = v => soloHorno() && ['isla','bolsa','recarga'].includes(v);
  const coste = f => soloHorno() ? VIAJE_ROSA.costes[f.paso] : FESTIVAL.paso;
  function feria(v) {
    const t = periodo(PASE_DIAS).id, ahora = Date.now();
    if (soloHorno() && !viaje(v) && !giro(v)) {
      if (S.hornoMajo?.t !== t) S.hornoMajo = FESTIN.nuevo(t);
      return S.hornoMajo;
    }
    const tope = soloHorno() ? VIAJE_ROSA.tope : FESTIVAL.tope;
    if (S.festival?.t !== t) S.festival = { t, guante: 2, barco: 0, boleto: 0, rayo: tope, marca: ahora, paso: 0,
      pedidos: 0, uniones: 0, cobros: [], muelle: 0, piezas: 0, luces: 0, panes: 0, horno: Array(25).fill(0), bolsa: Array(25).fill(0) };
    const f = S.festival;
    if (f.rayo < tope) {
      const n = Math.floor((ahora - f.marca) / FESTIVAL.recarga);
      if (n > 0) { f.rayo = Math.min(tope, f.rayo + n); f.marca += n * FESTIVAL.recarga; }
    }
    return f;
  }
  const dar = (f, k, n) => {
    if (k === 'rayo' && f.rayo >= (soloHorno() ? VIAJE_ROSA.tope : FESTIVAL.tope)) f.marca = Date.now();
    f[k] += n;
  };
  const siguiente = f => FESTIVAL.muelles[f.muelle];
  const conPremio = f => f.barco >= siguiente(f);
  // El cobro 5 de versiones anteriores ya daba los cuatro rayos. El 6 sigue reservado al faro.
  const recogida = (f,n) => f.cobros.includes(5) || f.cobros.includes('rayo'+n);
  const recargas = f => FESTIVAL.paradasRecarga.filter(n => f.paso >= n && !recogida(f,n));
  const desafios = f => [
    ['Sirve pedidos', f.pedidos, 3, 'guante', 3], ['Une productos', f.uniones, 10, 'guante', 5],
    ['Hornea una especialidad', f.panes, 1, 'barco', 4], ['Sirve pedidos', f.pedidos, 8, 'boleto', 2],
    ['Une productos', f.uniones, 25, 'rayo', 5], ['Recarga del faro', f.paso, ruta.length, 'recarga'],
    ['Enciende el faro', f.luces, 1, 'boleto', 5]
  ].filter((a,i) => (i < 4 || disponible('isla')) && disponible(({ guante: 'horno', barco: 'rio', boleto: 'ruleta', rayo: 'isla', recarga: 'isla' })[a[3]]));
  const porRecoger = (f, a, i) => a[3] !== 'recarga' && a[1] >= a[2] && !f.cobros.includes(i);
  function botin(p) {
    if (!disponible('horno')) return [];
    const n = p.gotas || p.items.length, lista = [];
    if (soloHorno()) {
      if (disponible('ruleta')) lista.push(['barco',Math.min(3,Math.max(1,n)),'rio']);
      if (p.extra || n!==1 || p.items.length!==1 || p.q%3!==0) lista.push(['guante',Math.min(8,Math.max(p.extra ? 2 : 1,n)),'horno']);
      return lista;
    }
    if (disponible('rio')) lista.push(['barco', Math.min(3, Math.max(1, n)), 'rio']);
    lista.push(disponible('isla') && (p.q + n) % 3 === 1 && !feria().luces ? ['rayo', 2, 'isla'] : ['guante', p.extra ? 2 : 1, 'horno']);
    return lista;
  }
  function bandeja(p) {
    if (!disponible('horno')) return '';
    const premios = botin(p); if (!premios.length) return '';
    return `<span class="ftBotin">${premios.map(([k,n,v]) => `<button data-ft="${v}" aria-label="${accesos[v][2]} +${n}">${arte(k)}<b>${n}</b></button>`).join('')}</span>`;
  }
  const fichas = { rio: ['uRio','barco'], horno: ['uHorno','guante'], isla: ['uIsla','rayo'] };
  function servir(p, band, entrega) {
    if (!disponible('horno')) return;
    const f = feria(); if (!soloHorno()) f.pedidos++;
    botin(p).forEach(([k,n,v], i) => {
      dar(giro(v) ? feria(v) : f, k, n);
      if (!band?.width) return;
      const r = destinoTarjeta($(giro(v) && enCafe()?'ftruleta':fichas[v][0]));
      if (!r.width) return;
      vuela(arte(k), band, r, { tam: 24, grande: 1.3, chico: .8, dur: 620, lado: i ? 26 : -24, retraso: entrega + i * 115 });
    });
  }
  function pintar() {
    const p = periodo(PASE_DIAS), tiempo = tiempoCorto(p.fin - Date.now());
    const f = disponible('horno') && feria(), tema = traje(p);
    for (const k of Object.keys(accesos)) {
      const b = k === 'bono' ? $('bonoMapa') : $('ft' + k); if (!b) continue;
      b.hidden = !disponible(k); if (b.hidden) continue;
      if (b.dataset.traje !== tema) {
        b.dataset.traje = tema;
        b.firstElementChild.innerHTML = k === 'guantes' ? arte('guante') : k==='horno' && soloHorno() ? arte('festin_27') : pic('icono_bahia_' + k + (k === 'recarga' ? '' : tema),'✨');
      }
      const alerta = k === 'guantes' && pendientesHorno(f).length > 0 || k === 'rio' && conPremio(f) || k === 'metas' && desafios(f).some((a,i) => porRecoger(f,a,i)) || k === 'recarga' && recargas(f).length > 0;
      b.classList.toggle('alerta', alerta);
      if (k === 'horno') b.dataset.cant = f.guante;
      if (k === 'ruleta') {
        const rueda = S.festival?.t === p.id && S.festival;
        if (rueda?.boleto) b.dataset.cant = rueda.boleto; else delete b.dataset.cant;
        b.classList.toggle('alerta',!!rueda && conPremio(rueda));
      }
      if (k !== 'bono') poner(b.id + 'T', tiempo);
    }
    for (const [k,[id,tipo]] of Object.entries(fichas)) {
      const b = $(id);
      const rueda = k==='rio' && giro(k) && disponible('ruleta');
      const datos = rueda ? feria(k) : f;
      b.hidden = (!rueda && !disponible(k)) || k === 'isla' && !!f.luces || k === 'rio' && !siguiente(datos);
      if (b.hidden) continue;
      if (!b.firstChild) b.innerHTML = `<b class="tiempo" id="${id}T"></b><i class="cuenta"></i>`;
      const n = datos[tipo], m = k === 'rio' ? siguiente(datos) : k === 'isla' ? FESTIVAL.tope : 0;
      tarjetaBahia(b, k + tema, m && n <= m ? n + '/' + m : '×' + n, m ? n / m : 0, tipo === 'guante' ? '' : arte(tipo));
      poner(id + 'T', tiempo);
      const listo = k === 'horno' && soloHorno() && pendientesHorno(f).length > 0 || k === 'rio' && conPremio(datos) || k === 'isla' && recargas(f).length > 0;
      b.classList.toggle('alerta', listo);
      const marca = listo ? '!' : '';
      if (b.lastElementChild.textContent !== marca) b.lastElementChild.textContent = marca;
    }
    if (!$('panel').classList.contains('ver')) return;
    const g = $('panel').querySelector('.guantesV');
    if (g && +g.dataset.turno !== p.id) return abrir('guantes');
    if (g) return poner('ftReloj', tiempo);
    if (!$('ftV')) return;
    if (+$('ftV').dataset.t !== p.id) return abrir($('ftV').dataset.v);
    poner('ftReloj', tiempo);
    if ($('ftCarga')) {
      const energia = feria('isla'), maximo = soloHorno() ? VIAJE_ROSA.tope : FESTIVAL.tope;
      const s = Math.max(0, Math.ceil((energia.marca + FESTIVAL.recarga - Date.now()) / 1000));
      poner('ftCarga', energia.rayo + '/' + maximo + (energia.rayo >= maximo ? '' : ' · ' + Math.floor(s/60) + ':' + String(s%60).padStart(2,'0')));
      if ($('ftPaso')) $('ftPaso').disabled = energia.rayo < coste(energia);
    }
  }
  const boton = (v, txt, tipo = '', extra = '') => `<button class="ftBtn ${tipo}" data-ft="${v}" ${extra}>${txt}</button>`;
  const enlace = k => boton(k, arte(accesos[k][1]) + accesos[k][2], 'ftSec');
  const barra = (n, m) => `<div class="ftBarra"><i style="width:${Math.min(100,n*100/m)}%"></i><b>${n} / ${m}</b></div>`;
  const pie = (txt, botones) => `<footer><div>${txt}</div><nav>${botones}</nav></footer>`;
  function rio(f) {
    const m = siguiente(f);
    return `<div class="ftAgua">${FESTIVAL.muelles.map((n,i) => `<button data-ft="cobrar" class="ftMuelle ${i < f.muelle ? 'hecho' : i === f.muelle ? 'cerca' : ''}"
      style="left:${i===6 ? 50 : i%2 ? 67 : 33}%;bottom:${4 + i*11.7}%" ${i !== f.muelle || !conPremio(f) ? 'disabled' : ''}>
      ${arte('boleto')}<b>${i < f.muelle ? '✓' : '×' + FESTIVAL.giros[i]}</b><small>${arte('barco')}${n}</small></button>`).join('')}</div>` +
      pie(m ? `${barra(Math.min(f.barco,m),m)} ${conPremio(f) ? '¡Muelle alcanzado! · ' + f.barco + ' barquitos' : 'Sirve pedidos para reunir barquitos.'}` : '¡Llegaste al último muelle!', (conPremio(f) ? boton('cobrar','Recoger ' + arte('boleto') + ' ×' + FESTIVAL.giros[f.muelle]) : '') + enlace('ruleta'));
  }
  const premios = [['guante',3],['barco',2],['guante',1],['boleto',2],['guante',5],['barco',4],['guante',2],['barco',1]];
  function premio(i) {
    if (disponible('isla') && !feria().luces && (i === 1 || i === 6)) return ['rayo', i === 1 ? 5 : 2];
    return premios[i];
  }
  function ruleta(f) {
    return `<div class="ftCentro"><div class="ftAro"><div id="ftDisco">${premios.map((_,i) => {
      const [k,n] = premio(i);
      return `<span style="rotate:${i*45}deg">${arte(k)}<b>×${n}</b></span>`;
    }).join('')}</div><strong>${arte('farol')}</strong></div>
    <div id="ftGanado" role="status">${f.ultimo ? ganado(f.ultimo) : '¡Prueba tu suerte!'}</div></div>` +
      pie(`${arte('boleto')} ${f.boleto} · Gana boletos en el río`, enlace('rio') + boton('girar', 'Girar · 1 ' + arte('boleto'), '', f.boleto ? '' : 'disabled'));
  }
  const ganado = ([k,n]) => `¡Ganaste ${n} ${arte(k)}!`;
  function girar(f,b) {
    const disco = $('ftDisco'); if (!disco || !f.boleto || b.disabled) return;
    const i = azar(0,7), [k,n] = premio(i);
    b.disabled = true; f.boleto--; f.ultimo = [k,n]; dar(k==='guante' && soloHorno() ? feria() : f,k,n); guardar(); pintar();
    const inicio = +(disco.dataset.angulo || 0), fin = inicio + 1440 - (inicio + i*45) % 360;
    disco.dataset.angulo = fin;
    $('ftGanado').textContent = '…';
    const a = animaP(disco, [{transform:`rotate(${inicio}deg)`},{transform:`rotate(${fin}deg)`}], 2100, { easing:'cubic-bezier(.12,.65,.16,1)',fill:'forwards' });
    const termina = () => {
      if (!disco.isConnected || !$('panel').classList.contains('ver')) return;
      $('ftGanado').innerHTML = ganado(f.ultimo); b.disabled = !f.boleto;
      disco.closest('.festV').querySelector('footer div').innerHTML = `${arte('boleto')} ${f.boleto} · Gana boletos en el río`;
      SON.nivel(); chispas(-1, $('ftGanado').getBoundingClientRect());
    };
    if (a) a.onfinish = termina;
    else { disco.style.transform = `rotate(${fin}deg)`; termina(); }
  }
  // Una concha por parada. Con las ocho se hace la luz que falta en el faro.
  const ruta = [[46,80],[34,69],[65,58],[53,51],[23,44],[56,35],[46,28],[65,22]];
  const relato = [
    'Al caer la noche salen los barquitos. ¡Y el faro se quedó sin luz!',
    'Esa concha brilla como una estrella. Guarda todas las que encontremos.',
    'Qué calor… oigo agua detrás de las palmeras. ¡Ven!',
    'Desde el puente veo la cascada. Hay otra concha en la orilla.',
    '¿Ves esas flores? Aquí mi papá aprendió su primera serenata.',
    'La señora del puesto nos dio una pista. Las conchas brillan más al juntarlas.',
    'Los barquitos ya salen del río. Nos faltan dos conchas.',
    '¡La última curva! Te espero arriba con la linterna.',
    'Ahora abre la mochila y une las conchas iguales hasta formar un farol.',
    '¡Se encendió el faro! Desde aquí se ven todos los barquitos de la bahía.'
  ];
  // Solo hornear gasta un guante. Las entregas y los cobros aumentan el saldo, nunca los usos.
  const pendientesHorno = f => RUTA_HORNO.filter(r => r.meta <= f.usos && !f.cobros.includes(r.meta));
  function guantes(f,p) {
    const hay = pendientesHorno(f).length;
    const filas = RUTA_HORNO.map((r,i) => filaRuta({
      n:i+1, titulo:arte('guante')+'Usa el horno<br>'+r.meta+' veces', pts:f.usos, meta:r.meta, hecho:f.cobros.includes(r.meta),
      prox:f.usos >= (RUTA_HORNO[i-1]?.meta || 0) && f.usos < r.meta,
      regalo:premiosRuta(r.premio), accion:`data-ft="devolver" data-meta="${r.meta}"`,
      vip:premiosRuta(r.vip), ver:'data-ft="verVip"'
    })).join('');
    const frase = hay ? '¡Hay guantes para ti!' : f.usos >= RUTA_HORNO.at(-1).meta ? '¡Qué delicia! Completaste toda la ruta.' :
      !f.guante ? '¡Sirve pedidos con guantes para conseguir más!' : '¡Un uso por guante!';
    const v = abrirLugar('pase','paseV guantesV',null,`<div class="paBocadillo">${frase}</div>
      <span class="paseReloj">${icono('cronometro')}<b id="ftReloj">${tiempoCorto(p.fin-Date.now())}</b></span>
      <div class="paseLista">${filas}</div>
      <div class="paseProx"><button data-ft="horno">Hornear ${arte('guante')} ×${f.guante}</button>
        <button data-ft="devolver" class="paTodo" ${hay?'':'disabled'}>Recoger todo</button>
        <button data-ft="verVip">Ver VIP</button></div>`,
      `${cintaSellos('Manos al horno')}<div class="paNoche" style="background-image:url('${archivoDe('festin_nani')}')"></div><i class="paDestello"></i>`);
    v.dataset.turno = p.id;
    const l = v.querySelector('.paseLista'), fila = l.querySelector('.pFila:has(.listo)') || l.querySelector('.prox') || l.lastElementChild;
    l.scrollTop = (fila.previousElementSibling || fila).offsetTop - 8;
    return v;
  }
  // Los rayos gastados se deducen de las paradas. Regenerar, recibir rayos o abrir el mapa no cuenta.
  function recarga(f,p) {
    const gastados = f.paso * FESTIVAL.paso, hay = recargas(f).length;
    const filas = FESTIVAL.paradasRecarga.map((paso,i) => filaRuta({
      n:i+1, titulo:'Usa '+paso*FESTIVAL.paso+' rayos de viaje', pts:gastados, meta:paso*FESTIVAL.paso, hecho:recogida(f,paso),
      prox:!recogida(f,paso) && paso === FESTIVAL.paradasRecarga.find(n=>n>f.paso),
      regalo:premiosRuta(RAYOS_RUTA.premio), accion:`data-ft="cargar" data-parada="${paso}"`,
      vip:premiosRuta(RAYOS_RUTA.vip), ver:'data-ft="verVip"'
    })).join('');
    const texto = hay ? '¡Recoge tu energía de viaje!' : f.luces ? '¡La bahía vuelve a brillar!' :
      f.paso === ruta.length ? '¡Une las piezas de tu mochila!' : 'Usa rayos en el mapa y recupera energía.';
    const v = abrirLugar('pase','paseV recargaV',null,`<div class="paBocadillo">${texto}</div><button class="paBolsa" data-ft="bolsa" aria-label="Mochila">${arte('bolsa')}</button>
      <span class="paseReloj">${icono('cronometro')}<b id="paTiempo">${tiempoCorto(p.fin-Date.now())}</b></span>
      <div class="paEtq"><b>${arte('rayo')} Viaje</b><b>Gratis</b><b>VIP</b></div>
      <div class="paseLista">${filas}</div>
      <div class="paseProx"><button data-ft="isla">Mapa</button>
        <button data-ft="cargar" class="paTodo" ${hay?'':'disabled'}>${hay ? (hay===1?'Recoger':'Recoger todo ('+hay+')') : '¡Al día!'}</button>
        <button data-ft="verVip">Ver VIP</button></div>`,
      `${cintaSellos('Recarga del faro')}<div class="paNoche" style="background-image:url('${archivoDe('fest_isla'+traje(p))}')"></div>${personaE('sasha')}<i class="paDestello"></i>`);
    v.dataset.turno = p.id;
    const l = v.querySelector('.paseLista');
    if (f.paso >= 5 && !l.querySelector('.pFila:first-child .listo')) l.scrollTop = l.scrollHeight;
    return v;
  }
  function isla(f) {
    const rayo = soloHorno() ? pic('icono_energia','','nv-rosa') : arte('rayo');
    const hecho = f.paso === ruta.length, habla = f.paso % 2 ? 'Christian' : 'Majo';
    const camino = traje() ? [[46,87],[43,75],[34,65],[43,50],[62,46],[54,37],[60,29],[76,27]] : ruta;
    const nodos = camino.map(([x,y],i) => `<button class="ftNodo ${i===f.paso?'cerca':''}" style="left:${x}%;top:${y}%" data-ft="paso" ${i!==f.paso?'disabled':''}>${i<f.paso?'✓':i+1}</button>`).join('');
    return `<div class="ftMapa">${boton('recarga',arte('icono_bahia_recarga')+'Recarga'+((soloHorno()?FIESTAS.listos(f):recargas(f).length)?'<i>!</i>':''),'ftRecarga')}${nodos}${f.luces?'<i class="ftLuz"></i>':''}
      <span class="ftEnergia" title="Energía de viaje">${rayo}<b id="ftCarga"></b></span></div>` +
      pie(`<div class="ftHabla">${pic(habla.toLowerCase(),'☀️')}<span><b>${habla}</b>${(traje() ? cuentoFrio : relato)[f.paso + f.luces]}</span></div>`,
        boton('bolsa',arte('bolsa') + ' Mochila · ' + f.piezas,'ftSec') + (hecho ? enlace(soloHorno()?'recarga':'metas') :
          boton('paso','Avanzar · ' + coste(f) + rayo,'','id="ftPaso"')));
  }
  const potencia = () => !EVENTOS_EXTRA.sellos ? 1 : escalonPase() >= 7 ? 3 : escalonPase() >= 3 ? 2 : 1;
  // Cada temporada usa los mismos niveles guardados, con una receta y una luz propias.
  const objeto = (k,n) => {
    const p = periodo(PASE_DIAS), frio = traje(p);
    if (!frio && p.id % 2) return k === 'horno' ? arte('pan_' + (n+1)) : n === 4 ? arte('farol') : arte('concha_' + n);
    return pic('icono_bahia_' + (k === 'horno' ? 'dulce' : 'luz') + frio + n, '✨');
  };
  const cuentoFrio = [
    '¡Una nevada en la bahía! Los barquitos necesitan la luz del faro.',
    'El primer copo no se derrite. ¿Y si guarda un poquito de luz?',
    'Hay otro junto a las palmeras. ¡Qué raro verlas cubiertas de nieve!',
    'Las huellas de Nani cruzan el puente. Vamos detrás de ella.',
    '¡Aquí está! Trae un copo en la puntita de la nariz.',
    'Mira, al juntar dos copos aparece una bolita de Navidad.',
    'Desde el puerto nos hacen señales. ¡Solo faltan dos copos!',
    'Ya veo la torre. Busca el último copo en la entrada.',
    'Une los copos en la mochila hasta encender el farol rojo.',
    '¡Mira cómo brilla la bahía! Ya pueden volver todos a casa.'
  ];
  function tablero(f,k) {
    const h = k === 'horno', cant = h ? f.guante : f.piezas;
    const celdas = f[k].map((n,i) => `<button data-ftcelda="${i}" aria-label="Casilla ${i+1}, ${n?'nivel '+n:'vacía'}">${n?objeto(k,n):''}</button>`).join('');
    return `<div class="ftJuego"><div class="ftSerie">${accesoSellos()}${[1,2,3,4].map(n=>objeto(k,n)).join('›')}<span>${h?'×'+f.panes:f.paso+'/8'}</span></div>
      <div class="ftCeldas">${celdas}</div></div>` +
      pie(h ? `Horno Nv. ${potencia()} · Une dos iguales. Cada especialidad da ${disponible('rio') ? '3 barquitos' : '2 guantes'}.` :
        f.luces ? '¡Farol listo! Vuelve a la isla para verlo brillar.' : traje() ? 'Saca los copos de la mochila y une dos iguales.' : 'Saca las conchas de la mochila y une dos iguales.',
        enlace(h?'metas':'isla') + boton('sacar',(h?'Hornear ':'Sacar ') + (h ? arte('guante') : objeto('bolsa',1)) + ' ×' + cant,'',cant && f[k].includes(0)?'':'disabled'));
  }
  function metas(f) {
    const lista = desafios(f).map((a,i) => {
      const [txt,n,m,k,q] = a, cob = f.cobros.includes(i);
      if (k==='recarga') return `<div class="ftTarea"><span>${txt}${barra(n*FESTIVAL.paso,m*FESTIVAL.paso)}</span>
        ${boton(k,recargas(f).length?'Recoger':'Ver ›','ftSec')}</div>`;
      return `<div class="ftTarea"><span>${txt}${barra(Math.min(n,m),m)}</span>
        ${boton('meta', cob?'✓':arte(k)+' ×'+q, '', `data-num="${i}" ${porRecoger(f,a,i)?'':'disabled'}`)}</div>`;
    }).join('');
    const nv = potencia();
    return `<div class="ftLista">${lista}</div>` +
      pie(`Horno Nv. ${nv} · ${nv===3?'¡Potencia máxima!':'Mejora en el tramo '+(nv===1?3:7)+' de sellos.'}`,
        boton('pase','Ver sellos','ftSec') + enlace('horno'));
  }
  // Bonificación de nivel. La cinta, la luz y el candado son decorativos. La fila muestra los regalos reales.
  function cintaBono() {
    return `<svg class="bnCinta" viewBox="0 0 400 105" aria-hidden="true">
      <defs>
        <linearGradient id="bnOro" x2="0" y2="1"><stop stop-color="#fff7aa"/><stop offset=".55" stop-color="#ffcb47"/><stop offset="1" stop-color="#ff942e"/></linearGradient>
        <linearGradient id="bnRaso" x2="0" y2="1"><stop stop-color="#ff7070"/><stop offset=".36" stop-color="#ed2458"/><stop offset=".73" stop-color="#bd0f4c"/><stop offset="1" stop-color="#ff3663"/></linearGradient>
        <path id="bnArco" d="M56 66 Q200 13 344 66"/>
        <g id="bnCola" stroke="url(#bnOro)" stroke-linejoin="round" stroke-width="4">
          <path fill="url(#bnRaso)" d="M59 41Q28 54 4 48L17 69 9 95Q32 96 68 82Z"/>
          <path fill="#8d1846" d="M66 82Q34 90 39 71L51 36Z"/>
        </g>
      </defs>
      <use href="#bnCola"/><use href="#bnCola" transform="translate(400) scale(-1 1)"/>
      <path fill="#941349" stroke="#f76876" stroke-width="3" d="M50 47Q200 8 350 47L340 73Q200 94 60 73Z"/>
      <path fill="url(#bnRaso)" stroke="url(#bnOro)" stroke-width="5" stroke-linejoin="round" d="M40 34Q200 -25 360 34Q369 37 367 47L359 78Q358 84 350 79Q200 30 50 79Q42 84 41 78L33 47Q31 37 40 34Z"/>
      <g fill="#ffbd46" font-size="13" text-anchor="middle"><text x="163" y="74">✦</text><text x="200" y="76" font-size="16">★</text><text x="237" y="74">✦</text></g>
      <path fill="none" stroke="#fff6b3" stroke-width="2" stroke-linecap="round" d="M66 29Q179 -7 305 20"/>
      <text text-anchor="middle" fill="#fff16a" stroke="#9c1937" stroke-width="5" stroke-linejoin="round" paint-order="stroke" font-size="32" font-weight="700"><textPath href="#bnArco" startOffset="52%">¡Bono de nivel!</textPath></text>
    </svg>`;
  }
  function cierreBono() {
    const tramo = (x,y,angulo,n) => `<g transform="translate(${x} ${y}) rotate(${angulo})">${Array.from({length:n},(_,i)=>`<use href="#bnEslabon" x="${i*29}"/>`).join('')}</g>`;
    return `<svg class="bnCadena" viewBox="0 0 360 360">
      <defs>
        <linearGradient id="bnMetal" x2="0" y2="1"><stop stop-color="#fffbec"/><stop offset=".5" stop-color="#c6cce2"/><stop offset="1" stop-color="#8684ac"/></linearGradient>
        <g id="bnEslabon" stroke-linecap="round" fill="none">
          <rect width="19" height="12" y="-6" rx="6" stroke="#634b6c" stroke-width="7"/>
          <rect width="19" height="12" y="-6" rx="6" stroke="url(#bnMetal)" stroke-width="5.5"/>
          <path d="M14 0h20" stroke="#634b6c" stroke-width="7.5"/>
          <path d="M14 0h20" stroke="#b8b8d5" stroke-width="5.5"/>
          <path d="M14 -1.6h20" stroke="white" stroke-width="1.6"/>
        </g>
        <g id="bnLado">${tramo(51,138,34,5)}${tramo(63,208,13,4)}</g>
      </defs>
      <use href="#bnLado"/><use href="#bnLado" transform="translate(360) scale(-1 1)"/>
    </svg>${pic('icono_candado','','bnCandado')}`;
  }
  function bono() {
    const nv = S.nivel + 1, regalos = regalosDeNivel(nv);
    return `${cintaBono()}${pic('feria_nani_salta','','bnNani')}
      <div class="bnVitrina" aria-hidden="true">
        <div class="bnRayos"></div><i></i><i></i><i></i>
        <div class="bnBase"><span>★</span><span>★</span><span>★</span><span>★</span><span>★</span></div>
        ${pic('icono_energia','','bnRayo')}${pic('bahia_caja','','bnAzul')}${pic('bahia_lazo','','bnAzul')}
        ${pic('fe_madres_regalo','','bnCoral')}${pic('perro_regalo','','bnRosa')}${pic('moneda_3','','bnBolsa')}${pic('icono_diamante','','bnGema')}
        <div class="bnCierre">${cierreBono()}</div>
        <em></em><em></em><em></em><em></em>
      </div>
      <div class="bnRegalos" role="img" aria-label="Regalos del nivel ${nv}: ${regalos.map(o=>datos(o).nombre).join(', ')}">${regalos.map(picDe).join('')}</div>
      <div class="bnPide">¡Sube al <b>nivel ${nv}</b> para<br>desbloquear tus regalos!</div>
      ${barra(S.xp,xpNecesaria())}${boton('aceptar','OK','bnIr')}`;
  }
  function portadaFestival(v) {
    const p = periodo(PASE_DIAS), f = feria(), frio = traje(p);
    const mensaje = {
      horno: 'Sirve pedidos con <b>guantes</b>. Usa uno para hornear y une dos piezas iguales.',
      rio: 'Los <b>barquitos</b> de los pedidos te llevan de muelle en muelle. Recoge boletos para la ruleta.',
      ruleta: 'Consigue <b>boletos</b> en el río. Cada boleto te da un giro.',
      isla: 'Cada parada usa <b>energía de viaje</b>. Toca Recarga para recuperar rayos y une tus hallazgos en la mochila.'
    }[v];
    if (!mensaje || f.presentados?.includes(v)) return abrir(v);
    (f.presentados ||= []).push(v);
    guardar();
    const fondo = v === 'horno' ? 'taller' + frio : v === 'isla' ? 'isla' + frio : 'rio';
    cartelBahia({ titulo: tituloFestival(v,p), sello: 'Quedan ' + tiempoCorto(p.fin - Date.now()),
      fondo:'fest_' + fondo, quien: ({horno:'majo',isla:'fiorella',rio:'mayer',ruleta:'odilio'})[v],
      objeto: v === 'horno' ? objeto(v,4) : arte(accesos[v][1]), texto: mensaje, accion:'¡Vamos!' }, () => abrir(v));
  }
  function tituloFestival(v,p) {
    const frio = traje(p);
    return (frio ? { horno:'Horno de jengibre', bolsa:'Copos de Navidad', metas:'Fiesta de invierno', rio:'Río de las luces', ruleta:'Ruleta de invierno', isla:'Un faro en la nieve' } : { horno:p.id % 2 ? 'Pan de la bahía' : 'Dulces de la bahía', bolsa:'Conchas de luz' })[v] || accesos[v][2];
  }
  function abrir(v) {
    if (giro(v) ? S.nivel < FESTIVAL.rio : viaje(v) ? S.nivel < FESTIVAL.isla : !disponible(v)) return;
    const p = periodo(PASE_DIAS), f = v === 'bono' ? null : feria(v);
    if (v==='horno' && soloHorno()) return FESTIN.abrir(f,p);
    if (v==='guantes') return guantes(f,p);
    if (v==='recarga') return soloHorno() ? FIESTAS.estacion(f,p) : recarga(f,p);
    const fondo = v==='isla' || v==='bolsa' ? 'isla' : v==='horno' || v==='metas' ? 'taller' : 'rio';
    const cuerpo = v==='horno' || v==='bolsa' ? tablero(f,v) : ({rio,ruleta,isla,metas,bono})[v](f);
    const frio = traje(p), titulo = tituloFestival(v,p);
    const cerrar = '<button class="cerrar" aria-label="Cerrar">✕</button>';
    $('panel').innerHTML = `<div class="caja festV${frio ? ' nevada' : ''}${v==='bono'?' ftBono':''}" id="ftV" data-t="${p.id}" data-v="${v}">
      ${cerrar}${v==='bono' ? cuerpo : `<header>${titulo}<small id="ftReloj"></small></header>
      <section style="background-image:url('${archivoDe('fest_'+fondo+(fondo==='rio'?'':frio))}')">${cuerpo}</section>`}</div>`;
    $('panel').classList.add('ver'); pintar();
  }
  function guardarCambio(v, objetivo = '') {
    guardar(); abrir(v);
    const el = objetivo && $('ftV').querySelector(objetivo);
    if (el) animaP(el,[{scale:'.68'},{scale:'1.16'},{scale:'1'}],320);
  }
  function tocar(b) {
    const a = b.dataset.ft;
    if (accesos[a]) {
      SON.toc();
      if (giro(a) || soloHorno() && (a==='horno' || a==='guantes')) return abrir(a);
      if (disponible(a) && b.closest('#retosFila,#eventos') && a !== 'bono') return portadaFestival(a);
      return abrir(a);
    }
    const rutaHorno = b.closest('.guantesV');
    if (rutaHorno) {
      const p = periodo(PASE_DIAS);
      if (!disponible('guantes') || !$('panel').contains(b)) return;
      if (+rutaHorno.dataset.turno !== p.id) return abrir('guantes');
      if (a==='verVip') return mostrarMuestraVIP(rutaHorno,b);
      if (a!=='devolver') return;
      const f = feria(), premios = pendientesHorno(f).filter(r => !b.dataset.meta || +b.dataset.meta === r.meta);
      if (!premios.length) return;
      const rect = b.getBoundingClientRect(), pos = rutaHorno.querySelector('.paseLista').scrollTop;
      for (const r of premios) { f.cobros.push(r.meta); f.guante += r.premio.guante; }
      guardar(); SON.nivel(); chispas(-1,rect);
      const v = guantes(f,p);
      v.querySelector('.paseLista').scrollTop = pos;
      celebraE(v); pintar();
      return;
    }
    const estacion = b.closest('.recargaV');
    if (estacion) {
      const p = periodo(PASE_DIAS), f = feria();
      if (+estacion.dataset.turno !== p.id) return abrir('recarga');
      if (a==='verVip') return mostrarMuestraVIP(estacion,b);
      if (a!=='cargar') return;
      const pendientes = recargas(f).filter(n => !b.dataset.parada || n===+b.dataset.parada);
      if (!pendientes.length) return;
      const rect = b.getBoundingClientRect();
      f.cobros.push(...pendientes.map(n=>'rayo'+n));
      dar(f,'rayo',pendientes.length * RAYOS_RUTA.premio.viaje); guardar(); SON.nivel(); chispas(-1,rect); celebraE(recarga(f,p)); pintar();
      return;
    }
    const el = $('ftV'); if (!el || !el.contains(b) || b.disabled) return;
    if (a==='aceptar') return el.querySelector('.cerrar').click();
    const v = el.dataset.v;
    if (+el.dataset.t !== periodo(PASE_DIAS).id) return abrir(v);
    if (a==='pase') return abrirPase();
    const f = feria(v); let objetivo = '';
    if (v==='horno' && soloHorno()) return FESTIN.tocar(f,b);
    if (a==='girar') return girar(f,b);
    if (a==='cobrar' && conPremio(f)) {
      f.boleto += FESTIVAL.giros[f.muelle++];
      if (f.muelle === FESTIVAL.muelles.length) { f.barco -= FESTIVAL.muelles.at(-1); f.muelle = 0; }
    } else if (a==='meta') {
      const i = +b.dataset.num, d = desafios(f)[i]; if (!d || !porRecoger(f,d,i)) return;
      dar(f,d[3],d[4]); f.cobros.push(i);
    } else if (a==='paso' && f.rayo >= coste(f) && f.paso < ruta.length) {
      dar(f,'rayo',-coste(f)); f.paso++; f.piezas++; objetivo = '.ftHabla';
    } else if (a==='sacar') {
      const k = v==='horno'?'guante':'piezas', i = f[v].indexOf(0);
      if (i<0 || f[k]<1) return;
      f[k]--; f[v][i] = v==='horno' ? potencia() : 1; objetivo = `[data-ftcelda="${i}"]`;
      if (v==='horno') sumarSellos(1);
    } else return;
    if (a==='meta' || a==='cobrar') { SON.nivel(); chispas(-1,b.getBoundingClientRect()); }
    else SON.toc();
    guardarCambio(v,objetivo);
  }
  function juntar(origen, destino) {
    const el = $('ftV'), v = el.dataset.v;
    if (+el.dataset.t !== periodo(PASE_DIAS).id) return abrir(v);
    const f = feria(v), t = f[v], i = +origen.dataset.ftcelda, j = +destino.dataset.ftcelda;
    if (v==='horno' && soloHorno()) return FESTIN.juntar(f,i,j);
    if (!t[i] || i===j) return;
    if (t[j] && t[i]!==t[j]) { origen.classList.remove('elegida'); destino.classList.add('elegida'); return; }
    const unir = !!t[j];
    // Una pieza solo desaparece al formar otra mayor. Tras la primera final ya se conoció toda la serie.
    if (unir && !(v==='horno' ? f.panes : f.luces) && !t.some(n=>n>t[i])) sumarSellos(1);
    t[j] = t[i] + Number(unir); t[i] = 0;
    if (t[j]===4) {
      t[j] = 0;
      if (v==='horno') { f.panes++; if (disponible('rio')) f.barco+=3; else f.guante+=2; }
      else { f.luces = 1; dibujar(); }
      SON.nivel(); chispas(-1,destino.getBoundingClientRect());
      guardarCambio(v);
      const titulo = v==='horno' ? (disponible('rio')?'+3 barquitos':'+2 guantes') : '¡Faro encendido!';
      $('ftV').querySelector('.ftSerie').innerHTML = accesoSellos() + objeto(v,4) + titulo;
      return;
    }
    if (unir) SON.une(t[j]); else SON.toc();
    guardarCambio(v, `[data-ftcelda="${j}"]`);
  }
  // El mismo gesto sirve en los dos minijuegos. También se pueden tocar dos casillas.
  $('panel').addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-ftcelda]'); if (!b || !b.firstChild || !e.isPrimary) return;
    if (b.closest('.fnHielo')) return;
    b.setPointerCapture(e.pointerId);
    b.onpointermove = a => {
      const el = b.firstChild;
      const escala = b.getBoundingClientRect().width / b.offsetWidth;
      el.style.translate = `${(a.clientX-e.clientX)/escala}px ${(a.clientY-e.clientY)/escala}px`;
      el.style.zIndex = 5;
    };
    b.onpointercancel = () => { b.onpointermove = null; b.firstChild?.removeAttribute('style'); };
    b.onpointerup = a => {
      b.onpointercancel();
      const d = document.elementFromPoint(a.clientX,a.clientY)?.closest('[data-ftcelda]');
      if (d && b!==d) juntar(b,d);
    };
  });
  document.addEventListener('click',e => {
    const b = e.target.closest('[data-ft]');
    if (b) return tocar(b);
    const d = e.target.closest('[data-ftcelda]'); if (!d) return;
    const o = $('ftV')?.querySelector('.elegida');
    if (o && o!==d) juntar(o,d);
    else if (d.classList.contains('fnHielo')) $('ftV').querySelector('.fnTexto').textContent = 'Lleva una pieza igual hasta aquí para romper el hielo.';
    else if (d.firstChild) d.classList.toggle('elegida');
  });
  return { abrir, faro: () => feria('isla'), pintar, servir, bandeja, traje, unir() { if (EVENTOS_EXTRA.festival && disponible('horno')) feria().uniones++; } };
})();
