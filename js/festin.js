// El festín de Nani. Cada número corresponde a un dibujo del recetario.
// Los premios del libro se entregan al tocarlos, nunca al dibujar el tablero.
const FESTIN = (() => {
  const nombres = ['', 'Copo de azúcar','Bastón de menta','Galleta de Santa','Macarrón','Corona de fresa','Cupcake','Tronco de cacao','Cruasán de Santa','Muñeco de jengibre','Tarta de fresas','Casita de galleta','Árbol de crema',
    'Trompo','Anillos','Patito','Tambor','Soldadito','Caballito','Tren','Velero','Carrusel',
    'Tocino','Costillas','Bistec','Jamón','Pollo asado','Horno','Paquete','Lazo violeta','Regalo de acebo','Torre de regalos',
    'Bola de nieve','Pino nevado','Muñeco de nieve','Cabaña','Castillo'];
  const { colecciones } = RECETARIO_NANI;
  const llaves = [4,7,10];
  const pieza = i => pic('festin_'+i,nombres[i]);
  const etapa = f => llaves.filter(n=>f.vistos.includes(n)).length;
  const zona = i => i<14 ? (i%7<5 ? 2 : 3) : i<21 ? 1 : 0;
  const inicio = { 21:4, 26:5, 27:22, 28:24, 34:28, 41:13 };
  const helada = (f,i) => inicio[i] && !f.libres.includes(i);
  const nuevo = t => ({
    t, guante:2, usos:0, cobros:[], horno:Array.from({length:49},(_,i)=>inicio[i]||0),
    vistos:[27], libro:[], series:[], libres:[], canjes:0
  });
  function descubrir(f,id) {
    if (!f.vistos.includes(id)) f.vistos.push(id);
  }
  const huecos = f => f.horno.map((n,i)=>!n && zona(i)<=etapa(f) ? i : -1).filter(i=>i>=0);
  function cabecera(f) {
    const e = etapa(f), meta = llaves[e], desde = Math.max(1,(meta||11)-5);
    const pasos = Array.from({length:7},(_,k)=>desde+k).filter(i=>i<=12).map(i=>
      `<span class="${f.vistos.includes(i)?'':'fnFalta'}">${pieza(i)}</span>`).join('');
    return `<button data-ft="libro" aria-label="Recetario" class="fnLibro ${f.vistos.length>f.libro.length?'fnAviso':''}">${pic('icono_libro','')}<b>${f.libro.length}/36</b></button>
      <div class="fnCamino">${pasos}</div>
      <button data-ft="guantes" aria-label="Manos al horno" title="Manos al horno" class="fnRuta ${RUTA_HORNO.some(r=>f.usos>=r.meta&&!f.cobros.includes(r.meta))?'fnAviso':''}">${pic('feria_nani','')}${pic('fest_guante','','fnInsignia')}<b>Premios</b></button>`;
  }
  function tablero(f) {
    const e = etapa(f);
    const celdas = f.horno.map((n,i) => {
      const cubierta = zona(i)>e, hielo = helada(f,i);
      return `<button data-ftcelda="${i}" aria-label="${cubierta?'Nieve':n?nombres[n]+(hielo?', congelado':''):'Casilla vacía'}"
        class="${cubierta?zona(i)===3?'fnOro':'fnNube':hielo?'fnHielo':''}" ${cubierta?'disabled':''}>${!cubierta&&n?pieza(n):''}</button>`;
    }).join('');
    return celdas+(e===3?'':`<button data-ft="pista" class="fnLlave fnPaso${e}" aria-label="Descubre ${nombres[llaves[e]]}">${pieza(llaves[e])}<b>0/1</b></button>`);
  }
  function pie(f) {
    const n = etapa(f)+1;
    // Fila posterior primero para que cada puerta quede delante del horno de atrás.
    const sitios = [[],[[0,0]],[[-40,-17],[40,17]],[[-36,-19],[36,-19],[0,14]],[[0,-31],[-54,-5],[54,-5],[0,21]]][n];
    const hornos = sitios.map(([x,y])=>`<span class="fnCubo" style="--x:${x}px;--y:${y}px">${pieza(27)}</span>`).join('');
    return `<button data-ft="canjear" class="fnNani ${f.horno.includes(26)?'fnAviso':''}" aria-label="Intercambiar pollo por juguetes">${pic('feria_nani','Nani')}<b>${pieza(26)} → ${pieza(13)}</b></button>
      <button data-ft="sacar" class="fnHornos fnX${n}" aria-label="Usar un guante en ${n} hornos">${hornos}
      <b>Hornear · 1 ${pic('fest_guante','')}</b></button>
      <button data-ft="saldo" class="fnSaldo" aria-label="Cómo ganar guantes">${pic('fest_guante','')} ×${f.guante}</button>`;
  }
  function abrir(f,p) {
    const panel = $('panel');
    panel.innerHTML = `<div class="caja escV fnV" data-esc="festin" id="ftV" data-v="horno" data-t="${p.id}" style="--nieve:url('${new URL(archivoDe('feria_nube_1'),document.baseURI)}');--silueta:url('${new URL(archivoDe('festin_27'),document.baseURI)}')">
      ${cintaSellos('El festín de Nani')}<button class="cerrar" aria-label="Cerrar">✕</button><button class="fnInfo" data-ft="ayuda" aria-label="Cómo jugar">i</button>
      <div class="paseReloj">${icono('cronometro')}<b id="ftReloj"></b></div>
      <div class="fnTexto" role="status"></div><div class="fnFila"></div>
      <div class="fnTab"></div><div class="fnPie"></div></div>
      <div class="fnFondo" style="background-image:url('${archivoDe('fest_taller_n')}')"></div>`;
    panel.classList.add('ver'); ajustarEscena(); pintar(f);
  }
  function decir(txt) { $('ftV').querySelector('.fnTexto').innerHTML = txt; }
  function pintar(f, txt, nuevos=[]) {
    const v = $('ftV');
    v.querySelector('.fnFila').innerHTML = cabecera(f);
    v.querySelector('.fnTab').innerHTML = tablero(f);
    v.querySelector('.fnPie').innerHTML = pie(f);
    if (f.guante && !nuevos.length && !txt && huecos(f).length>etapa(f)) v.querySelector('.fnHornos').insertAdjacentHTML('beforeend','<span class="fnDedo">'+MANO_SVG+'</span>');
    decir(txt || (f.guante ? 'Toca el horno y une dos piezas iguales. ¡Cada zona nueva añade un horno!' : 'Sirve pedidos con guantes para volver a hornear.'));
    for (const [k,i] of nuevos.entries()) {
      const el = v.querySelector(`[data-ftcelda="${i}"] .pic`);
      if (!el || pocoMovimiento.matches) continue;
      const a = v.querySelectorAll('.fnCubo')[k].getBoundingClientRect(), b = el.getBoundingClientRect(), s = b.width/el.offsetWidth;
      animaP(el,[{translate:`${(a.x+(a.width-b.width)/2-b.x)/s}px ${(a.y+a.height*.55-b.y)/s}px`,scale:'.3'},{scale:'1.28',offset:.8},{translate:'0 0',scale:'1'}],360);
    }
    FEST.pintar();
  }
  const premio = r => picsPremio(r).map(([h,n])=>`<span>${h}${n}</span>`).join('')+(r.guante?`<span>${pic('fest_guante','')}×${r.guante}</span>`:'');
  function modal(titulo,cuerpo) {
    $('ftV').insertAdjacentHTML('beforeend',`<div class="fnVelo"><div class="fnCaja" role="dialog" aria-label="${titulo}">
      <button class="fnSalir" data-ft="volver" aria-label="Volver">✕</button><strong>${titulo}</strong>${cuerpo}</div></div>`);
  }
  function libro(f) {
    const grupos = colecciones.map(([nombre,a,b,r]) => `<div class="fnGrupo">
      <div>${nombre}<small>${f.series.includes(b)?pic('icono_tarea_lista','✓'):premio(r)}</small></div>
      ${Array.from({length:b-a+1},(_,k)=>{
        const n=a+k, visto=f.vistos.includes(n), cobrado=f.libro.includes(n);
        return `<button data-ft="descubrimiento" data-id="${n}" ${visto&&!cobrado?'':'disabled'} aria-label="${visto?nombres[n]:'Por descubrir'}">${visto?pieza(n):'?'}${visto&&!cobrado?pic('icono_energia','','fnEnergia'):''}</button>`;
      }).join('')}</div>`).join('');
    modal('Recetario de Nani',`<div class="fnTotal">${pic('icono_libro','')}${f.libro.length}/36 ${f.libro.length===36?pic('icono_tarea_lista','✓'):premio({energia:RECETARIO_NANI.final})}</div>
      <div class="fnGrupos">${grupos}</div><div class="fnNota">Toca cada descubrimiento para recibir 1 de energía.</div>`);
  }
  function cobrar(f,n) {
    if (!f.vistos.includes(n) || f.libro.includes(n)) return;
    const pos = $('ftV').querySelector('.fnGrupos').scrollTop;
    f.libro.push(n);
    const [,a,b,r] = colecciones.find(([,a,b])=>n>=a && n<=b);
    const serie = f.libro.filter(i=>i>=a && i<=b).length===b-a+1;
    const regalos = {energia:1};
    if (serie) {
      f.series.push(b); Object.assign(regalos,r); regalos.energia++;
      f.guante+=r.guante||0;
    }
    if (f.libro.length===36) regalos.energia+=RECETARIO_NANI.final;
    darPremio(regalos); guardar(); dibujar(); SON.monedas();
    $('ftV').querySelector('.fnVelo').remove(); pintar(f); libro(f);
    $('ftV').querySelector('.fnGrupos').scrollTop = pos;
    const el = $('ftV').querySelector(`[data-id="${n}"]`);
    chispas(-1,el.getBoundingClientRect());
    if (serie) modal(f.libro.length===36?'¡Recetario completo!':'¡Colección completa!',`<div class="fnPremios">${premio(regalos)}</div><button class="fnOk" data-ft="volver">¡Genial!</button>`);
  }
  function ayuda(e) {
    const guante=pic('fest_guante',''), flecha=pic('fest_ruleta_flecha','','ruFlecha');
    const meta=llaves[e]||12, base=pieza(meta-1);
    $('ftV').insertAdjacentHTML('beforeend',`<div class="fnVelo ruAyuda" role="dialog" aria-label="Cómo jugar">
      <button class="ruSigue" data-ft="volver" aria-label="Toca para continuar"></button>
      <strong>Cómo jugar</strong>
      <div class="ruPedido"><div>${pic('majo','')}${pic('cafe_5','')}</div>${pieza(3)}${guante}</div>
      <p>Gana guantes al servir pedidos.<br>Uno activa todos los hornos.</p>
      ${flecha}
      <div class="fnEjemplo">${pieza(27)}<div>${base}${base}${pieza(meta)}</div></div>
      <p>${e<3?'Une dos postres iguales.<br>¡El de la nube te da otro horno!':'¡Ya tienes los cuatro hornos!<br>Une dos casitas y crea el árbol.'}</p>
      ${flecha}
      <div class="ruCambio fnCanje">${pic('feria_nani','')}${pieza(26)}<div>${pieza(13)}${pieza(28)}${pieza(32)}</div></div>
      <p>Dale pollo asado a Nani y une<br>juguetes, regalos y bolas de nieve.</p>
      <button class="ruProb" data-ft="libro">${pic('icono_libro','')} Recoge premios en el recetario</button>
      <small>Toca para continuar</small></div>`);
  }
  function tocar(f,b) {
    const a=b.dataset.ft, e=etapa(f);
    if (a==='volver') return b.closest('.fnVelo').remove();
    if (a==='libro') {
      b.closest('.ruAyuda')?.remove();
      return libro(f);
    }
    if (a==='descubrimiento') return cobrar(f,+b.dataset.id);
    if (a==='ayuda') return ayuda(e);
    if (a==='pista') return decir('Une dos de estas piezas '+pieza(llaves[e]-1)+' para abrir la zona y ganar otro horno.');
    if (a==='saldo') return decir('Sirve los pedidos con '+pic('fest_guante','')+' o recoge guantes en Manos al horno.');
    const hueco = huecos(f);
    if (a==='canjear') {
      const i = f.horno.indexOf(26);
      if (i<0) return decir('Une los asados '+pieza(22)+' hasta conseguir un pollo '+pieza(26)+' para Nani.');
      // Se libera la casilla del pollo incluso si el tablero está lleno.
      const id = 13 + Math.min(4, Math.floor(f.canjes/4));
      f.canjes++; f.horno[i]=id; descubrir(f,id);
      const regalo = f.canjes%2 ? 28 : 32;
      if (hueco.length) { f.horno[hueco[0]]=regalo; descubrir(f,regalo); }
      else (f.reserva ||= []).push(regalo);
      guardar(); SON.nivel(); pintar(f,'¡Nani te trajo un juguete! Une dos iguales.',[i]);
    } else if (a==='sacar') {
      if (!f.guante) return decir('¡Faltan guantes! Sirve pedidos marcados con '+pic('fest_guante','')+'.');
      if (hueco.length<e+1) return decir('Libera '+(e+1-hueco.length)+' casillas más para que quepa la tanda.');
      f.guante--; f.usos++;
      const piezas=hueco.slice(0,e+1);
      for (const i of piezas) {
        const n = Math.random()<.24 ? 22+azar(0,Math.max(0,e-1)) : 1+azar(0,Math.max(0,2*e-2));
        f.horno[i]=n; descubrir(f,n);
      }
      guardar(); SON.toc(); pintar(f,RUTA_HORNO.some(r=>r.meta===f.usos)?'¡Hay guantes para ti! Toca Premios.':'',piezas);
    }
  }
  function juntar(f,i,j) {
    const t=f.horno, n=t[i], e=etapa(f);
    if (!n || i===j || zona(j)>e || helada(f,i)) return;
    if (t[j] && n!==t[j]) return decir('Junta dos piezas iguales.');
    const doble = !!t[j];
    if (doble && n===26) return decir('Toca a Nani para cambiar tu pollo por un juguete.');
    if (doble && helada(f,j)) f.libres.push(j);
    t[i]=0;
    if (!doble) { t[j]=n; SON.toc(); }
    else {
      // Las piezas finales dan paso a la siguiente colección.
      t[j]=({12:28,21:32,31:32,36:0})[n] ?? n+1;
      if (t[j]) descubrir(f,t[j]);
      SON.une(2);
    }
    if (doble && f.reserva?.length) { t[i]=f.reserva.shift(); descubrir(f,t[i]); }
    const subio=etapa(f)>e;
    guardar(); pintar(f,subio?`¡Nuevo horno! Ahora salen ${e+2} piezas con un guante.`:doble?(t[j]?nombres[t[j]]:'¡Completaste un castillo!'):'');
    const d = $('ftV').querySelector(`[data-ftcelda="${j}"]`);
    if (doble) { chispas(-1,d.getBoundingClientRect()); animaP(d,[{scale:'.68'},{scale:'1.12'},{scale:'1'}],280); }
    if (subio) {
      SON.nivel(); celebraE($('ftV'));
      const horno=$('ftV').querySelector('.fnCubo .pic');
      animaP(horno,[{translate:'0 -85px',scale:'.4'},{scale:'1.32'},{scale:'1'}],550);
    }
  }
  return { nuevo, abrir, tocar, juntar };
})();
