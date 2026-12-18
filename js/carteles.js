// Carteles por edición y perfil. Solo se recuerda en este dispositivo qué se mostró.
// Los rayos, la mochila y los cobros del faro siguen en la partida del jugador.
const FIESTAS = (() => {
  let clave, vistos, cola = [], desde = 0;
  function recordar() {
    if (DIA_PRUEBA) return;
    try { localStorage.setItem(clave, JSON.stringify(vistos)); } catch {}
  }
  function perfil() {
    const k = 'caf-carteles-' + S.perfil.id;
    if (k === clave) return;
    clave = k; cola = []; vistos = {};
    if (DIA_PRUEBA) return;
    try { vistos = JSON.parse(localStorage.getItem(k)) || {}; } catch {}
  }
  const foto = id => pic(id,'');
  const reloj = fin => `<span class="nvTiempo" data-fin="${fin}">${foto('icono_cronometro')}<b>${tiempoCorto(fin-Date.now())}</b></span>`;
  function ediciones() {
    perfil();
    const e = {}, n = S.nivel, p = periodo(PASE_DIAS), t = temporadaDe();
    function pon(id,fin,titulo,arte,frase) {
      if (fin > Date.now()) e[id] = {id,fin,titulo,arte,frase};
    }
    if (n >= FESTIVAL.isla && !EVENTOS_EXTRA.festival && EVENTOS_EXTRA.horno)
      pon('nvFaro',p.fin,'Estación de recarga','fiesta_faro','¡Enciende el faro! Usa energía rosa en el viaje y recupera 15 rayos en cada meta.');
    if (EVENTOS_EXTRA.ruleta && n>=FESTIVAL.rio) pon('ftruleta',p.fin,'Ruleta de la bahía','fest_ruleta_plaza','Sirve pedidos, recoge fichas en el río y gira para ganar premios y cupones.');
    if (EVENTOS_EXTRA.marea && n >= MINI_DESDE) pon('tarjMini',periodo(MINI_DIAS).fin,'Tesoros de la marea','fiesta_cristal','Consigue gotas con los pedidos y une los tesoros que trae la marea.');
    if (n >= SEMANA_DESDE) {
      const w = semanaActual(), nav = navidadBahia(w);
      pon('temporadaBtn',w.fin,nav?'Navidad en la bahía':'Temporada de la bahía',nav?'temporada_navidad':'fest_taller','Completa misiones y reúne 11 fichas para abrir el cofre.');
      pon('tarjSemana',periodo(7).fin,'Objetivos del restaurante','sem_playa','Cumple los retos de la semana y recoge tus premios antes del lunes.');
    }
    if (n >= FESTIVAL.horno && EVENTOS_EXTRA.horno) {
      pon('fthorno',p.fin,'El festín de Nani','fest_taller'+FEST.traje(),'Gana guantes al servir pedidos. Enciende los hornos y descubre las recetas de Nani.');
      pon('ftguantes',p.fin,'Manos al horno','fest_taller'+FEST.traje(),'Usa los guantes en el festín y recoge más para seguir cocinando.');
    }
    if (albumAbierto() && t.hay) pon('albumBtn',t.fin,'Cartas de la bahía','es_cartas_lugar',`Abre sobres y completa las colecciones de «${t.T.nombre}».`);
    const a = eventoAhora();
    if (a && !S.evento?.visto) {
      const ev = a.ev, lugar = 'es_'+ev.id+'_lugar';
      pon('tarjEvento',a.fin,ev.nombre,archivoDe(lugar)?lugar:'icono_bahia_'+ev.id,ev.dice||ev.como||'¡Participa y descubre las sorpresas de la bahía!');
    }
    // Las muestras nacen solo una vez por Navidad, aunque cierres y abras el juego.
    const d = new Date(), anio = d.getFullYear() - Number(d.getMonth() === 0);
    const fin = +new Date(anio+1,0,7);
    if (n >= FESTIVAL.isla && +d >= +new Date(anio,11,1) && +d < fin) {
      if (vistos.anio !== anio && !$('carga')) {
        vistos.anio = anio; vistos.inicio = +d; recordar();
      }
      if (vistos.anio === anio) {
        pon('nvCombo',Math.min(fin,vistos.inicio+375*60000),'Oferta especial','fiesta_taza');
        pon('nvChef',Math.min(fin,vistos.inicio+132*60000),'Novedades navideñas','fiesta_chef');
      }
    }
    return e;
  }
  function entrada() {
    if (VISITA) return;
    const e = ediciones();
    cola = Object.values(e).filter(a => a.frase && vistos[a.id] !== a.fin);
    desde = Date.now()+3000;
    preparar(cola[0]);
  }
  function visto(a) {
    if (!a || vistos[a.id] === a.fin) return;
    vistos[a.id] = a.fin; recordar();
    if (a.id==='tarjEvento' && S.evento) { S.evento.visto=1; guardar(); }
  }
  function ventana(tipo,titulo,contenido,fin) {
    const p = $('panel');
    p.innerHTML = `<div class="caja escV nvV ${tipo}" data-esc="${tipo}" data-hasta="${fin}" role="dialog" aria-label="${titulo}">
      <header><b>${titulo}</b></header>${contenido}<button class="cerrar" aria-label="Cerrar">✕</button></div>`;
    p.classList.add('ver'); ajustarEscena();
    return p.firstElementChild;
  }
  const brillo = '<i class="nvLuz"></i><i class="nvLuz"></i><i class="nvLuz"></i>';
  // Se arma solo el próximo cartel. Los fondos de las ventanas por sí solos están vacíos.
  function preparar(a) {
    if (!a || a.postal) return;
    let frente = '';
    if (a.id==='albumBtn') {
      const t = temporadaDe().T;
      frente = [1,3,5].map(i => htmlCarta(cartasDe(t,t.temas[i]).at(-1))).join('') + foto('carta_sobre');
    } else if (a.id==='ftruleta') {
      frente = foto('icono_bahia_ruleta'+FEST.traje()) + foto('fest_ruleta_cupon') + foto('icono_diamante');
    } else if (a.id==='tarjSemana') {
      frente = foto('sem_christian') + foto('icono_bahia_semana') + foto('sem_medalla');
    } else if (a.id==='fthorno') {
      frente = foto('feria_nani') + foto('festin_27') + foto('festin_9');
    } else if (a.id==='ftguantes') {
      frente = foto('fest_guante') + foto('festin_6') + foto('festin_4');
    }
    const postal = document.createElement('div');
    postal.className = 'nvPostal';
    postal.dataset.evento = a.id;
    postal.innerHTML = foto(a.arte) + (frente ? '<div class="nvEscena">'+frente+'</div>' : '') + brillo;
    a.postal = postal;
    // Mientras está fuera de pantalla, el reintento es del cartel completo.
    for (const im of postal.querySelectorAll('img')) {
      im.removeAttribute('onerror');
      if (a.fallos?.has(im.src)) im.src += '?r='+a.reintento;
    }
  }
  function avisar() {
    if (!cola.length || Date.now()<desde || document.hidden || $('carga') || arr || cambiando || !nadaAbierto() || faltaPrincipio()) return;
    const e = ediciones();
    for (let pendientes=cola.length; pendientes>0; pendientes--) {
      const a = cola.shift();
      if (a.fin !== e[a.id]?.fin || vistos[a.id] === a.fin) continue;
      if (a.reintento > Date.now()) { cola.push(a); continue; }
      preparar(a);
      const dibujos = [...a.postal.querySelectorAll('img')];
      const fallos = dibujos.filter(im => im.complete && !im.naturalWidth);
      if (!dibujos.length || fallos.length) {
        a.fallos = new Set(fallos.map(im => im.src.split('?')[0]));
        a.postal = null; a.reintento = Date.now()+10000;
        cola.push(a); continue;
      }
      if (dibujos.some(im => !im.complete)) { cola.unshift(a); return; }
      const v = ventana('nvEstreno',a.titulo,`
        <strong>¡Ha comenzado el evento!</strong><p>${a.frase}</p>
        <button class="nvBoton" data-nv="bien">¡Genial!</button>`,a.fin);
      v.querySelector('header').after(a.postal);
      visto(a);
      preparar(cola.find(p => !p.reintento || p.reintento<=Date.now()));
      break;
    }
  }
  const gastado = f => VIAJE_ROSA.costes.slice(0,f.paso).reduce((a,b)=>a+b,0);
  const cobrado = (f,m) => f.cobros.includes('rosa'+m);
  const disponibles = f => VIAJE_ROSA.metas.filter(m=>m<=gastado(f) && !cobrado(f,m));
  const listos = f => disponibles(f).length;
  const articulos = { rosa:['icono_energia','Energía rosa'], sol:['icono_energia','Energía'], gema:['icono_diamante','Diamantes'],
    cofre:['temporada_cofre','Cofre'], regalo:['cofre_lazo','Regalo de Navidad'], cartas:['carta_sobre','Sobre de tres estrellas'] };
  const premio = (k,n) => `<span class="nvObjeto nv-${k}" aria-label="${articulos[k][1]} ${n||1}">${foto(articulos[k][0])}<b>${n||''}</b></span>`;
  const candado = () => pic('icono_candado','','nvCandado');
  function estacion(f,p,pos) {
    const vip = [['sol',30],['sol',70],['regalo',1],['gema',15],['cofre',1],['gema',35],['sol',100]];
    const g = gastado(f), filas = VIAJE_ROSA.metas.map((m,i) => {
      const listo = g >= m, hecho = cobrado(f,m);
      return `<div class="nvFila">
        <div>Usa ${m} de energía<div class="nvMed"><i style="width:${Math.min(100,g*100/m)}%"></i>${premio('rosa')}<b>${Math.min(g,m)}/${m}</b></div></div>
        <div><button class="${hecho?'nvHecho':listo?'nvBoton':''}" data-nv="cobro" data-meta="${m}" ${hecho||!listo?'disabled':''}>${premio('rosa',VIAJE_ROSA.premio)}${hecho?foto('feria_palomita'):listo?'Recoger':''}</button></div>
        <div><button class="${listo?'nvBoton':''}" data-nv="vip">${premio(...vip[i])}${listo?'Recoger'+candado():''}</button></div></div>`;
    }).join('');
    const v = ventana('nvRuta','Estación de recarga',`${reloj(p.fin)}
      <div class="nvPostal">${foto('fiesta_faro')}${brillo}<span>¡Usa rayos en el viaje y recárgalos aquí!</span></div>
      <div class="nvLista">${filas}</div><footer>
        <button class="nvBoton nvViaje" data-ft="isla">Viajar<br>${premio('rosa',f.rayo)}</button>
        <button class="nvBoton" data-nv="cobro" ${listos(f)?'':'disabled'}>Recoger<br>todo</button>
        <button class="nvBoton" data-nv="vip">VIP · US$3.99<small>Vista previa</small></button></footer>`,p.fin);
    const l = v.querySelector('.nvLista'), i = VIAJE_ROSA.metas.findIndex(m=>!cobrado(f,m));
    l.scrollTop = pos ?? (i<0 ? l.scrollHeight : Math.max(0,i-1)*87);
    return v;
  }
  const precio = n => `<button class="nvBoton nvPrecio" data-nv="precio">US$${n}<small>Vista previa</small></button>`;
  function oferta(a) {
    if (a.id === 'nvCombo') {
      const extras = [1,2,3,4].map(i=>`<div><section>${i<3?premio('rosa',30):premio('gema',40)+premio('sol',40)}</section>
        <button class="nvBoton" data-nv="precio">GRATIS${candado()}</button></div>`).join('');
      ventana('nvOferta',a.titulo,`<div class="nvPostal">${foto(a.arte)}${brillo}<b>1+4</b></div>
        <strong>¡Un pack y cuatro de regalo!</strong><div class="nvPacks">
        <div><section>${premio('rosa',12)}${premio('gema',70)}${premio('sol',50)}</section>${precio('3.99')}</div>${extras}</div>${reloj(a.fin)}`,a.fin);
    } else {
      ventana('nvHorno',a.titulo,`<div class="nvPostal">${foto(a.arte)}${brillo}</div>${reloj(a.fin)}
        <div class="nvBandeja">${premio('gema',100)}${premio('sol',100)}<button data-nv="regalo" aria-label="Regalo de Navidad">${premio('regalo')}</button>${premio('cartas')}</div>
        ${precio('1.93')}`,a.fin);
    }
  }
  function rotulo(el,txt) { if (el.textContent!==txt) el.textContent=txt; }
  // Se mantienen los que ya están en pantalla hasta que acaba su edición.
  const columnas = new Map();
  function repartir(id,maximo) {
    const botones = [...$(id).children].filter(b => b.tagName==='BUTTON' && !b.hidden &&
      !b.classList.contains('recurso') && b.id!=='tarjSemana' && !b.classList.contains('bloq'));
    const dentro = (columnas.get(id)||[]).filter(b=>botones.includes(b));
    for (const b of botones) {
      if (dentro.length<maximo && !dentro.includes(b)) dentro.push(b);
      b.classList.toggle('nvEspera',!dentro.includes(b));
    }
    columnas.set(id,dentro);
  }
  function limites() {
    if (!enCafe()) return;
    repartir('retosFila',5);
    repartir('eventos',6);
  }
  function pintar() {
    const v = $('panel').querySelector('.nvV');
    if (!VISITA && v && $('panel').classList.contains('ver')) {
      if (+v.dataset.hasta<=Date.now()) $('panel').classList.remove('ver');
      const r = v.querySelector('.nvTiempo');
      if (r) rotulo(r.lastElementChild,tiempoCorto(+r.dataset.fin-Date.now()));
      const n = v.querySelector('.nvViaje b');
      if (n && +v.dataset.hasta>Date.now()) rotulo(n,String(FEST.faro().rayo));
    }
    if (VISITA) return;
    const e = ediciones();
    for (const id of ['nvFaro','nvCombo','nvChef']) {
      const a = e[id], b = $(id); b.hidden = !a;
      if (!a) continue;
      if (!b.firstChild) b.innerHTML = `<span class="ico">${foto(id==='nvFaro'?'icono_bahia_recarga':'icono_'+a.arte)}${id==='nvCombo'?'<b>1+4</b>':''}</span><small></small>`;
      rotulo(b.lastElementChild,tiempoCorto(a.fin-Date.now()));
      if (id === 'nvFaro') b.classList.toggle('alerta', S.festival?.t === periodo(PASE_DIAS).id && !!listos(S.festival));
    }
  }
  document.addEventListener('click',ev => {
    if (ev.target === $('panel') && $('panel').querySelector('.nvEstreno')) cola = [];
    const b = ev.target.closest('button'); if (!b || VISITA) return;
    const id = b.id==='uHorno' ? 'fthorno' : b.id;
    if (['ftruleta','fthorno','ftguantes','tarjEvento','tarjMini','tarjSemana','temporadaBtn','albumBtn','nvChef','nvCombo','nvFaro'].includes(id)) {
      const a = ediciones()[id]; if (!a) return;
      visto(a);
      if (id==='nvFaro') FEST.abrir('recarga');
      if (id==='nvCombo'||id==='nvChef') oferta(a);
    }
    const v = b.closest('.nvV');
    if (!v) return;
    if (v.classList.contains('nvEstreno') && b.classList.contains('cerrar')) cola = [];
    if (!b.dataset.nv || b.disabled) return;
    SON.toc();
    if (b.dataset.nv==='bien') { $('panel').classList.remove('ver'); avisar(); return; }
    if (b.dataset.nv==='regalo') return aviso('Regalo de Navidad · Vista previa');
    if (b.dataset.nv!=='cobro') return aviso('Vista previa · Compras desactivadas');
    const p = periodo(PASE_DIAS);
    if (+v.dataset.hasta!==p.fin || S.nivel<FESTIVAL.isla) return;
    const f = FEST.faro(), metas = disponibles(f).filter(m=>!b.dataset.meta || +b.dataset.meta===m);
    if (!metas.length) return;
    f.cobros.push(...metas.map(m=>'rosa'+m));
    f.rayo += VIAJE_ROSA.premio*metas.length;
    guardar(); SON.nivel(); chispas(-1,b.getBoundingClientRect());
    celebraE(estacion(f,p,v.querySelector('.nvLista').scrollTop)); pintar();
  },true);
  return { entrada, avisar, pintar, limites, estacion, listos, pendiente: () => cola.some(a=>a.id==='tarjEvento') };
})();
