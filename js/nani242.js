/* Nani 242 × 384. Script clásico sin dependencias, red externa ni almacenamiento propio.
   Es el del paquete del dueño (13 dic 2026) tal cual; lo único que se le sumó es higiene() y sus dos renglones en pedir(). Lo usa js/nani.js */
(function (w, doc) {
  'use strict';
  if (Object.prototype.hasOwnProperty.call(w, 'NaniCuidados242')) return;

  const origen = doc.currentScript && doc.currentScript.src;
  const raiz = origen ? origen.slice(0, origen.lastIndexOf('/') + 1) : 'nani/';
  const ancho = 242, alto = 384, columnas = 4;
  // Cantidad de cuadros y duración en milisegundos. Orden de lectura por filas.
  const hojas = {
    sentada: [20,4000], feliz: [20,2000], boca: [16,2000], comer: [20,3000],
    mimos: [20,3000], triste: [16,4000], dormir: [12,4000], cama: [12,4000],
    saltar: [20,1500], caminar: [12,1000], de_pie: [20,4000],
    banar: [20,2000], limpiar: [20,3000]
  };
  const prendas = ['sin','bandana','impermeable','sueter','vestido'];
  const utiles = ['cama','plato','plato_vacio','agua','cepillo','esponja','pelota','mano'];
  const indicadores = ['comida','agua','higiene','carino','energia'];
  const efectos = {
    alimentar: ['comer',{comida:30}], beber: ['comer',{agua:35}],
    limpiar: ['limpiar',{higiene:35}], banar: ['banar',{higiene:100}],
    acariciar: ['mimos',{carino:15}], jugar: ['saltar',{carino:20,energia:-8,higiene:-6}],
    pasear: ['caminar',{energia:-5,higiene:-8,carino:8}],
    ensuciar: ['triste',{higiene:-70}], dormir: ['cama',{}], despertar: ['feliz',{}]
  };
  const inicio = {v:1,comida:80,agua:80,higiene:100,carino:85,energia:85,prenda:'sin',dormida:false};
  const tiene = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const limite = n => Math.max(0,Math.min(100,n));
  function normalizar(s) {
    const r = Object.assign({}, inicio);
    if (s) {
      for (const i of indicadores) if (Number.isFinite(s[i])) r[i]=limite(s[i]);
      if (prendas.indexOf(s.prenda)>=0) r.prenda=s.prenda;
      r.dormida = s.dormida===true;
    }
    return r;
  }

  function crear(opciones) {
    const cfg = opciones || {};
    const ruta = (cfg.ruta || raiz).replace(/\/?$/, '/');
    const ext = cfg.extension === 'webp' ? 'webp' : 'png';
    const imagen = nombre => ruta+nombre+'.'+ext;
    const raizHojas = nombre => 'png/'+nombre+'/';
    const activo = cfg.animar !== false;
    const dormir = cfg.cama === false ? 'dormir' : 'cama';
    const cache = new Map();
    const oyentes = new Set();
    let estado=normalizar(cfg.estado), pose='', turno=0, inicioMs=0;
    let destino=cfg.nodo || null, marco=null, pista=null, animacion=null, fin=null;
    let capas=[], sucia=0, duracion=0, cuadros=0, unaVez=false, viva=true;
    let pendiente='', transitoria=false, lista;
    const descansar=()=>estado.dormida ? dormir :
      Math.min.apply(null,indicadores.map(k=>estado[k])) < (cfg.umbralTriste==null?20:cfg.umbralTriste) ? 'triste':'sentada';

    function cargar(url) {
      if (cache.has(url)) return cache.get(url);
      const p = new Promise((ok,error)=>{
        const im=new Image();
        im.decoding='async';
        im.onload=()=>{if (typeof im.decode==="function") im.decode().then(()=>ok(im),()=>ok(im)); else ok(im);};
        im.onerror=()=>error(new Error('Nani 242. Falta el recurso '+url));
        im.src=url;
      });
      cache.set(url,p);
      p.catch(()=>{ if (cache.get(url)===p) cache.delete(url); });
      return p;
    }
    function publicar(motivo) {
      if (typeof cfg.alCambio === 'function') cfg.alCambio(Object.assign({},estado),motivo);
    }
    function cuadro(t) {
      if (t==null) t=doc.timeline && doc.timeline.currentTime!=null ? doc.timeline.currentTime : performance.now();
      if (!activo || !cuadros) return 0;
      const pos=Math.floor(Math.max(0,t-inicioMs)*cuadros/duracion);
      return unaVez ? Math.min(cuadros-1,pos) : pos%cuadros;
    }
    function trazado(i) {
      const fila=Math.floor(i/columnas), col=i%columnas;
      return 'translate3d('+(-100*col/columnas)+'%,'+(-100*fila*columnas/cuadros)+'%,0)';
    }
    function limpiarDOM() {
      if (animacion) animacion.cancel();
      animacion=null;
      if (marco) marco.remove();
      marco=pista=null;
    }
    function montar() {
      if (!destino || !capas.length) return;
      const caja=doc.createElement('div');
      caja.style.cssText='position:relative;overflow:hidden;width:100%;height:0;padding-bottom:158.67768595041323%;box-sizing:content-box;pointer-events:none;user-select:none;';
      caja.setAttribute('aria-hidden','true');
      const tira=doc.createElement('div');
      tira.style.cssText='position:absolute;top:0;left:0;width:400%;height:'+100*cuadros/columnas+'%;';
      for (const par of capas) {
        const im=par.im;
        im.alt=''; im.draggable=false;
        im.style.cssText='position:absolute;top:0;left:0;display:block;width:100%;height:100%;max-width:none;max-height:none;pointer-events:none;';
        if (par.tipo==='barro') im.style.opacity=String(sucia);
        (par.tipo==='fondo'?caja:tira).appendChild(im);
      }
      caja.appendChild(tira);
      limpiarDOM();
      marco=caja; pista=tira; destino.appendChild(caja);
      if (activo && typeof tira.animate==='function') {
        const pasos=[];
        for (let i=0;i<cuadros;i++) pasos.push({transform:trazado(i),offset:i/cuadros,easing:'steps(1, end)'});
        pasos.push({transform:trazado(unaVez?cuadros-1:0),offset:1});
        animacion=tira.animate(pasos,{duration:duracion,iterations:unaVez?1:Infinity,fill:'forwards'});
        animacion.startTime=inicioMs;
      }
    }
    function pedir(id,temporal,conservar) {
      if (!tiene(hojas,id)) throw new RangeError('Nani 242. Pose desconocida '+id);
      if (!viva) return Promise.resolve(false);
      const ticket=++turno;
      pendiente=id; transitoria=!!temporal;
      const suciedad=(100-estado.higiene)/100;
      const dir=raizHojas(id);
      const plan=[];
      if (id==='cama') plan.push(['fondo','accesorios/cama']);
      plan.push(['base',dir+'base']);
      if (suciedad>0) plan.push(['barro',dir+'barro']);
      if (estado.prenda!=='sin') plan.push(['ropa',dir+estado.prenda]);
      const urls=plan.map(v=>imagen(v[1]));
      const trabajo=Promise.all(urls.map(cargar)).then(ims=>{
        if (!viva || ticket!==turno) return false;
        const mismo=conservar && pose===id && unaVez===!!temporal;
        const datos=hojas[id];
        for(let j=0;j<ims.length;j++) {
          const fondo=plan[j][0]==='fondo';
          if(ims[j].naturalWidth!==ancho*(fondo?1:columnas) || ims[j].naturalHeight!==alto*(fondo?1:datos[0]/columnas))
            throw new Error('Nani 242. Tamaño incorrecto en '+urls[j]);
        }
        clearTimeout(fin);
        pose=id; cuadros=datos[0]; duracion=datos[1]; unaVez=!!temporal;
        if (!mismo) inicioMs=performance.now();
        sucia=(100-estado.higiene)/100;   // (La Cafetería) la de ahora: pudo cambiar mientras llegaba la hoja
        capas=ims.map((im,j)=>({tipo:plan[j][0],im:im}));
        montar();
        // Los bitmaps viejos se liberan al cambiar de acción. No se conserva el vestidor entero.
        for (const url of cache.keys()) if (urls.indexOf(url)<0) cache.delete(url);
        if (unaVez) fin=setTimeout(()=>{
          if (ticket===turno && viva) pedir(descansar(),false,false);
        },Math.max(1,duracion-(performance.now()-inicioMs)));
        if (sucia>0 && !capas.some(c=>c.tipo==='barro')) pedir(id,temporal,true);   // (La Cafetería) se ensució mientras llegaba
        return true;
      });
      lista=trabajo;
      trabajo.catch(e=>{
        if (ticket!==turno || !viva) return;
        pendiente=pose; transitoria=unaVez;
        if (typeof cfg.alError==='function') cfg.alError(e);
        else console.error(e);
      });
      return trabajo;
    }
    function vestir(id) {
      if (prendas.indexOf(id)<0) throw new RangeError('Nani 242. Prenda desconocida '+id);
      estado.prenda=id;
      publicar('vestir');
      return pedir(pendiente||descansar(),transitoria,true);
    }
    function cuidar(id) {
      if (!tiene(efectos,id)) throw new RangeError('Nani 242. Cuidado desconocido '+id);
      const e=efectos[id], delta=Object.assign({},e[1],(cfg.efectos||{})[id]);
      for (const i of indicadores) if (Number.isFinite(delta[i])) estado[i]=limite(estado[i]+delta[i]);
      estado.dormida=id==='dormir';
      publicar(id);
      return pedir(estado.dormida?dormir:e[0],!estado.dormida,false);
    }
    function actualizar(parcial) {
      estado=normalizar(Object.assign({},estado,parcial));
      publicar('actualizar');
      return pedir(descansar(),false,true);
    }
    // Avance explícito con el tiempo que ya calcula el juego. Sin reloj paralelo.
    function avanzar(horas) {
      if (!Number.isFinite(horas)||horas<=0) return lista;
      const reposo=estado.dormida;
      const tasas=Object.assign({},reposo?{comida:-2,agua:-3,higiene:0,carino:0,energia:18}:
        {comida:-5,agua:-6,higiene:-2,carino:-3,energia:-4},reposo?cfg.porHoraDormida:cfg.porHora);
      const antes=descansar(), nivel=estado.higiene;
      for (const i of indicadores) if (Number.isFinite(tasas[i])) estado[i]=limite(estado[i]+horas*tasas[i]);
      publicar('tiempo');
      const actual=pendiente||pose;
      const sig=!transitoria && actual===antes ? descansar() : actual;
      if(sig===actual && nivel===estado.higiene) return lista;
      return pedir(sig,transitoria,true);
    }
    // (Sumado para La Cafetería) Cambia cuánto barro se ve sin cortar lo que está haciendo: bañándola, el barro se va borrando bajo el dedo
    function higiene(n) {
      if (estado.higiene===n) return lista;
      estado.higiene=limite(n); sucia=(100-estado.higiene)/100;
      const b=capas.find(c=>c.tipo==='barro');
      if (b) { b.im.style.opacity=String(sucia); return lista; }
      return sucia>0 ? pedir(pendiente||descansar(),transitoria,true) : lista;
    }
    // El origen de destino está en el centro inferior del marco.
    function dibujar(ctx,x,y,escala,ahora) {
      if (!viva||!capas.length) return false;
      const f=cuadro(ahora);
      const dw=ancho*(escala==null?1:escala),dh=alto*dw/ancho;
      const a=ctx.globalAlpha;
      for (const par of capas) {
        const fondo=par.tipo==='fondo';
        ctx.globalAlpha=a*(par.tipo==='barro'?sucia:1);
        ctx.drawImage(par.im,fondo?0:(f%columnas)*ancho,fondo?0:Math.floor(f/columnas)*alto,
          ancho,alto,x-dw/2,y-dh,dw,dh);
      }
      ctx.globalAlpha=a;
      return true;
    }
    function tacto(elemento,modo) {
      let dedo=null,x=0,y=0,recorrido=0,ultima=-Infinity,ya=false;
      function contacto(ev) {
        if(ev.isPrimary===false || ev.button!==0 || dedo!==null)return;
        dedo=ev.pointerId;x=ev.clientX;y=ev.clientY;recorrido=0;ya=false;
        if(elemento.setPointerCapture)elemento.setPointerCapture(dedo);
      }
      function aplicar() {
        if(ya || performance.now()-ultima<550)return;
        const acto=typeof modo==='function'?modo():modo;
        if(acto===false)return;
        ya=true;ultima=performance.now();cuidar(acto||'acariciar');
      }
      function mover(ev) {
        if(ev.pointerId!==dedo)return;
        recorrido+=Math.hypot(ev.clientX-x,ev.clientY-y);
        x=ev.clientX;y=ev.clientY;
        if(recorrido>=16)aplicar();
      }
      function soltar(ev) {
        if(ev.pointerId!==dedo)return;
        if(ev.type==='pointerup')aplicar();
        dedo=null;
      }
      const eventos={pointerdown:contacto,pointermove:mover,pointerup:soltar,pointercancel:soltar,lostpointercapture:soltar};
      for(const nom in eventos)elemento.addEventListener(nom,eventos[nom],{passive:true});
      function quitar() {
        for(const nom in eventos)elemento.removeEventListener(nom,eventos[nom]);
        oyentes.delete(quitar);
      }
      oyentes.add(quitar);
      return quitar;
    }
    function destruir(){
      viva=false;turno++;clearTimeout(fin);limpiarDOM();
      for (const quitar of oyentes) quitar();
      capas=[];cache.clear();destino=null;
    }
    pedir(descansar(),false,false);
    return {
      get lista(){return lista;},
      get pose(){return pose;},
      estado:()=>Object.assign({},estado),
      mostrar:(nombre,una)=>pedir(nombre,!!una,false),
      reposo:()=>pedir(descansar(),false,false),
      vestir,cuidar,actualizar,avanzar,higiene,dibujar,tacto,destruir,fotograma:cuadro,
      accesorio:id=>{
        if(utiles.indexOf(id)<0)throw new RangeError('Nani 242. Accesorio desconocido '+id);
        return imagen('accesorios/'+id);
      }
    };
  }
  Object.defineProperty(w,'NaniCuidados242',{value:Object.freeze({
    crear,ancho,alto,poses:Object.freeze(Object.keys(hojas)),
    prendas:Object.freeze(prendas.slice()),cuidados:Object.freeze(Object.keys(efectos))
  }),configurable:true});
})(window,document);
