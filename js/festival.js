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
        if (rueda?.boleto) b.dataset.cant = rueda.boleto*10; else delete b.dataset.cant;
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
      ${arte('boleto')}<b>${i < f.muelle ? '✓' : '×' + FESTIVAL.giros[i]*10}</b><small>${arte('barco')}${n}</small></button>`).join('')}</div>` +
      pie(m ? `${barra(Math.min(f.barco,m),m)} ${conPremio(f) ? '¡Muelle alcanzado! · ' + f.barco + ' barquitos' : 'Sirve pedidos para reunir barquitos.'}` : '¡Llegaste al último muelle!', (conPremio(f) ? boton('cobrar','Recoger ' + arte('boleto') + ' ×' + FESTIVAL.giros[f.muelle]*10) : '') + enlace('ruleta'));
  }
  // La rueda comparte turno y boletos con el río. Nunca vuelve a sortear una casilla marcada.
  const puestos = RULETA.fases.flat();
  function rueda(f) {
    return f.rueda ||= { nivel:0, vistos:[], cupon:0, canjes:[], extras:[], cofre:false };
  }
  const ficha = r => {
    if (r.cupon) return [pic('fest_ruleta_cupon','','ruCupon'), r.cupon, r.cupon+' cupones'];
    if (r.guante) return [arte('guante'),r.guante,r.guante+' guantes'];
    const [d,n] = picsPremio(r)[0];
    return [d, n === '+1' ? '' : n.replace('+',''), r.id ? ESPECIALES[r.id].nombre : r.energia ? r.energia+' de energía' : r.diamantes ? r.diamantes+' diamantes' : r.sobre===1 ? 'Un sobre' : r.sobre+' sobres'];
  };
  function dibujo(r) {
    const [d,n,txt] = ficha(r);
    return `<span class="ruObjeto" aria-label="${txt}">${d}<b>${n}</b></span>`;
  }
  const peso = (r,i) => r.vistos.includes(i) ? 0 : RULETA.pesos[i];
  const total = r => RULETA.pesos.reduce((s,_,i)=>s+peso(r,i),0);
  const visto = () => pic('feria_palomita','✓','ruVisto');
  const candado = () => pic('icono_candado','🔒','ruLlave');
  const fase = r => Math.floor(r.canjes.length/3);
  const canjeable = (r,i) => !r.canjes.includes(i) && Math.floor(i/3)===fase(r) && r.cupon>=puestos[i][0];
  function ruleta(f) {
    const r = rueda(f), nv = r.nivel, coste = RULETA.costes[nv], alcanza = f.boleto>=coste;
    const tienda = puestos.some((_,i)=>canjeable(r,i)) || (r.canjes.length===puestos.length && !r.cofre);
    return `<div class="ruPlaza" style="background-image:url('${archivoDe('fest_ruleta_plaza')}')">
      <button data-ft="ayudaR" class="ruInfo" aria-label="Cómo jugar">i</button>
      <div class="ruRotulo">${arte('fest_ruleta_letrero')}<b>Ruleta de la bahía</b><small>${arte('icono_cronometro')}<span id="ftReloj"></span></small></div>
      <div id="ftGanado" role="status">${alcanza?'¡Gira y gana regalos en la bahía!':'¡Recoge fichas en el río!'}</div>
      <div class="ruBase">${arte('fest_ruleta_soporte')}</div>
      <div class="ruAro">
       ${Array.from({length:24},(_,i)=>`<i style="rotate:${i*15}deg"></i>`).join('')}
       <div id="ftDisco">${RULETA.interior[nv].map((p,i)=>`<div class="ruPorcion ${peso(r,i)?'':'usada'}" style="--casilla:${i*45}deg">
         <div>${dibujo(RULETA.exterior[nv][i])}${candado()}</div><div>${dibujo(p)}${peso(r,i)?'':visto()}</div></div>`).join('')}</div>
       <div class="ruAguja"></div><strong>Nv. ${nv+1}</strong>
       <button class="ruVip" data-ft="extraR">${pic('caja_elige','')} Ver VIP</button>
      </div>
      <div class="ruMandos">
       <button data-ft="tiendaR" class="ruAcceso ${tienda?'alerta':''}" aria-label="Tienda de giros">${arte('fest_ruleta_tienda')}</button>
       <div><button data-ft="girar" aria-label="Girar por ${coste*10} fichas" ${alcanza?'':'disabled'}>${arte('boleto')}${coste*10}</button><small>${arte('boleto')}<b id="ruSaldo">${f.boleto*10}</b></small></div>
       <button data-ft="rio" class="ruAcceso ${conPremio(f)?'alerta':''}">${arte('cauce')}<b>Río</b></button>
      </div></div>`;
  }
  function celebrar(el) {
    SON.nivel();
    if (quietaP.matches) return;
    chispas(-1,el.getBoundingClientRect());
    const plaza = el.closest('.ruPlaza');
    for (let i=0;i<32;i++) {
      const papel = document.createElement('i');
      papel.className='ruPapel'; papel.style.background=['#ffd437','#ff4267','#3fffc8','#fd90ff'][i%4];
      plaza.append(papel);
      const x=azar(-48,48);
      animaP(papel,[{transform:'scale(.5)'},{transform:`translate(${x}cqw,-22cqh) rotate(150deg)`,offset:.28},{transform:`translate(${x*.82}cqw,78cqh) rotate(780deg)`}],azar(1050,1750),{easing:'linear'}).onfinish=()=>papel.remove();
    }
  }
  function girar(f,b) {
    const disco=$('ftDisco'), r=rueda(f), coste=RULETA.costes[r.nivel];
    if (!disco || f.boleto<coste || b.disabled) return;
    const plaza=disco.closest('.ruPlaza'), estado=$('ftGanado');
    const botones=plaza.querySelectorAll('button');
    botones.forEach(x=>x.disabled=true);
    let suerte=azar(1,total(r));
    const i=RULETA.pesos.findIndex((_,k)=>(suerte-=peso(r,k))<=0);
    const premio=RULETA.interior[r.nivel][i];
    // Guardar una sola vez, incluso si se cierra la ventana durante el giro.
    f.boleto-=coste;
    f.ultimo=Object.entries(premio)[0];
    r.vistos.push(i);
    r.extras.push(RULETA.exterior[r.nivel][i]);
    if (premio.cupon) r.cupon+=premio.cupon;
    else if (premio.guante) dar(feria(),'guante',premio.guante);
    else darPremio(premio);
    const completa=r.vistos.length===RULETA.pesos.length;
    if (completa) { r.nivel=Math.min(r.nivel+1,RULETA.costes.length-1); r.vistos=[]; }
    guardar(); dibujar();
    $('ruSaldo').textContent=f.boleto*10;
    estado.textContent='¡Suerte!';
    const inicio=+(disco.dataset.angulo||0), fin=inicio+1800-(inicio+i*45)%360;
    disco.dataset.angulo=fin;
    const orientar=()=>disco.style.setProperty('--arriba',i*45+'deg');
    const a=animaP(disco,[{transform:`rotate(${inicio}deg)`},{transform:`rotate(${fin}deg)`}],3250,{easing:'cubic-bezier(.15,.52,.14,1)'});
    const activa=()=>disco.isConnected && $('panel').classList.contains('ver');
    function termina() {
      if (!activa()) return;
      disco.style.transform=`rotate(${fin}deg)`;
      const casilla=disco.children[i];
      casilla.classList.add('gano');
      estado.innerHTML='¡Ganaste! '+dibujo(premio);
      celebrar(estado);
      const reponer=()=>{
        if (!activa()) return;
        if (completa) {
          abrir('ruleta');
          $('ftGanado').textContent='¡Nueva rueda! · Nivel '+(r.nivel+1);
          animaP($('ftDisco'),[{scale:'.2',rotate:'-60deg'},{scale:'1',rotate:'0deg'}],480);
          return;
        }
        casilla.classList.replace('gano','usada');
        casilla.lastElementChild.insertAdjacentHTML('beforeend',visto());
        botones.forEach(x=>x.disabled=false);
        b.disabled=f.boleto<coste;
        const tienda=plaza.querySelector('[data-ft=tiendaR]');
        tienda.classList.toggle('alerta',puestos.some((_,j)=>canjeable(r,j)) || r.canjes.length===puestos.length&&!r.cofre);
      };
      if (a) setTimeout(reponer,950); else reponer();
    }
    if (!a) { orientar(); return termina(); }
    setTimeout(orientar,350);
    a.onfinish=termina;
    let marca=0;
    function tic() {
      if (!activa() || a.playState==='finished') return;
      const m=Math.round((a.effect.getComputedTiming().progress||0)*(fin-inicio)/45);
      if (m!==marca) { marca=m; nota(790,{f2:410,d:.038,vol:.035}); }
      requestAnimationFrame(tic);
    }
    tic();
  }

  function ventanaR(f,a,b) {
    const r=rueda(f), plaza=b.closest('.ruPlaza');
    const modal=(titulo,cuerpo,volver='salirR')=>{
      plaza.querySelector('.ruVelo')?.remove();
      plaza.insertAdjacentHTML('beforeend',`<div class="ruVelo"><div class="ruCaja ${a==='tiendaR'?'ruPuesto':''}" role="dialog" aria-label="${titulo}">
        <div class="ruTitulo">${a==='tiendaR'?arte('fest_ruleta_toldo'):''}<b>${titulo}</b></div><button class="ruCerrar" aria-label="Volver" data-ft="${volver}">✕</button>${cuerpo}</div></div>`);
    };
    if (a==='salirR') return plaza.querySelector('.ruVelo').remove();
    if (a==='ayudaR') {
      plaza.querySelector('.ruVelo')?.remove();
      const cupon=pic('fest_ruleta_cupon',''), tienda=pic('fest_ruleta_tienda',''), flecha=pic('fest_ruleta_flecha','','ruFlecha');
      plaza.insertAdjacentHTML('beforeend',`<div class="ruVelo ruAyuda" role="dialog" aria-label="Cómo jugar">
        <button class="ruSigue" data-ft="salirR" aria-label="Toca para continuar"></button>
        <strong>Cómo jugar</strong>
        <div class="ruPedido"><div>${pic('majo','')}${pic('cafe_5','')}</div>${arte('barco')}${arte('boleto')}</div>
        <p>Sirve pedidos y cambia tus ${arte('barco')}<br>por fichas ${arte('boleto')} en el río.</p>
        ${flecha}
        <div class="ruMini">${arte('icono_bahia_ruleta_n')}${cupon}${pic('icono_diamante','')}${pic('icono_energia','')}${cupon}</div>
        <p>Gira para ganar premios y ${cupon}.<br>Con 8 premios renuevas la rueda.</p>
        ${flecha}
        <div class="ruCambio">${tienda}${cupon}${pic('fest_ruleta_botin','')}</div>
        <p>Canjea tus ${cupon} por regalos<br>en la tienda de giros.</p>
        <button class="ruProb" data-ft="probR">Probabilidades</button>
        <small>Toca para continuar</small></div>`);
      return;
    }
    if (a==='probR') return modal('Probabilidades',`<div class="ruLista ruPorcentajes">${RULETA.interior[r.nivel].map((p,i)=>
      `<p class="${RULETA.pesos[i]<=4?'especial':''}">${dibujo(p)}<strong>${peso(r,i)?(peso(r,i)*100/total(r)).toFixed(2)+'%':visto()}</strong></p>`).join('')}</div>
      <small>La probabilidad de cada premio cambia con cada giro.</small>`,'ayudaR');
    if (a==='extraR') return modal('Anillo VIP',`<p>Vista previa de los premios del anillo exterior. El VIP aún no está disponible.</p>
      <div class="ruLista ruExtras">${(r.extras.length?r.extras:RULETA.exterior[r.nivel]).map(dibujo).join('')}</div><button data-ft="salirR" class="ftBtn">Entendido</button>`);
    if (a==='tiendaR') {
      modal('Tienda de giros',`<div class="ruCuenta"><span>${pic('fest_ruleta_cupon','','ruCupon')} ${r.cupon}</span> ${barra(r.canjes.length,puestos.length)}
        <button data-ft="cofreR" class="${r.canjes.length===puestos.length&&!r.cofre?'alerta':''}">${dibujo(RULETA.final)}${r.cofre?visto():''}</button></div>
        <div class="ruLista ruTienda">${RULETA.fases.map((l,n)=>`<div>Fase ${n+1} ${n>fase(r)?candado():''}</div><article>${l.map(([precio,p],j)=>{
          const i=n*3+j, comprado=r.canjes.includes(i);
          return `<button data-ft="verR" data-num="${i}" ${comprado||n>fase(r)?'disabled':''}>${dibujo(p)}
            <small>${comprado?visto():n>fase(r)?candado():pic('fest_ruleta_cupon','','ruCupon')+precio}</small></button>`;
        }).join('')}</article>`).join('')}</div>`);
      const lista=plaza.querySelector('.ruTienda');
      lista.scrollTop=lista.children[Math.min(fase(r),RULETA.fases.length-1)*2].offsetTop;
      return;
    }
    const i=+b.dataset.num;
    if (a==='cofreR') {
      const listo=r.canjes.length===puestos.length&&!r.cofre;
      return modal('Tesoro de la bahía',`<div class="ruGrande">${dibujo(RULETA.final)}</div><p>${r.cofre?'¡Ya recogiste tu cofre!':'Completa los 18 canjes para ganar un cofre girasol.'}</p>
        <button class="ftBtn" data-ft="${listo?'finalR':'tiendaR'}">${listo?'Recoger':'Volver'}</button>`,'tiendaR');
    }
    if (a==='verR') {
      const [precio,p]=puestos[i];
      return modal('Usar cupones',`<div class="ruPrecio">${dibujo(p)}<b>${pic('fest_ruleta_cupon','')}${precio}</b></div>
        <button class="ftBtn" data-ft="canjeR" data-num="${i}" ${canjeable(r,i)?'':'disabled'}>${canjeable(r,i)?'Canjear':'Faltan '+(precio-r.cupon)}</button>`,'tiendaR');
    }
    let premio;
    if (a==='canjeR' && canjeable(r,i)) {
      r.cupon-=puestos[i][0]; r.canjes.push(i); premio=puestos[i][1];
    } else if (a==='finalR' && r.canjes.length===puestos.length && !r.cofre) {
      r.cofre=true; premio=RULETA.final;
    } else return;
    darPremio(premio); guardar(); dibujar();
    abrir('ruleta');
    const nueva=$('ftV').querySelector('.ruPlaza');
    nueva.insertAdjacentHTML('beforeend',`<div class="ruVelo"><button data-ft="tiendaR" class="ruRecibo">¡Premio obtenido!<span class="ruGrande">${dibujo(premio)}</span>${ficha(premio)[2]}<small>Toca para continuar</small></button></div>`);
    celebrar(nueva.querySelector('.ruGrande'));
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
      ruleta: 'Consigue <b>boletos</b> en el río. Canjéalos por giros y consigue cupones.',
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
      ${cerrar}${v==='bono' || v==='ruleta' ? cuerpo : `<header>${titulo}<small id="ftReloj"></small></header>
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
    if (v==='ruleta') return a==='girar' ? girar(f,b) : ventanaR(f,a,b);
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
