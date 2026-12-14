// La Cafetería · lo que se siente (v3.22): vibración, música de fondo y ventanas que entran con rebote.
// Va justo después de base.js (usa SON, nota(), audio() y mudo). Lo que corre solo lo arranca iniciarSentidos(), desde inicio.js.

// ---------- Vibración ----------
// Android: navigator.vibrate. El iPhone (iOS 18 o más) no tiene vibrate, pero da un toquecito cuando cambia un interruptor
// (<input type="checkbox" switch>): se cambia uno escondido. En iPhone solo funciona dentro de un toque de la jugadora,
// por eso ahí vibra al unir, generar, servir o abrir algo, pero no con lo que llega volando solo.
// Se apaga en Perfil › Ajustes y se recuerda en el aparato ('cafeteria_vibrar'), como el sonido.
let sinVibrar = localStorage.getItem('cafeteria_vibrar') === '0';
const ES_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function toquecito() {
  try {
    const l = document.createElement('label'), i = document.createElement('input');
    i.type = 'checkbox'; i.setAttribute('switch', ''); l.setAttribute('aria-hidden', 'true'); l.style.display = 'none';
    l.appendChild(i); l.addEventListener('click', e => e.stopPropagation());
    document.head.appendChild(l); l.click(); l.remove();
  } catch (e) {}
}
// patron: milisegundos de vibrar, o [vibra, pausa, vibra, …] como navigator.vibrate (en iPhone, un toquecito por cada «vibra»)
function vibrar(patron) {
  if (sinVibrar || !patron) return;
  const p = [].concat(patron);
  if (ES_IOS) { let t = 0; p.forEach((ms, k) => { if (k % 2 === 0) { if (t) setTimeout(toquecito, t); else toquecito(); } t += ms; }); return; }
  // Sin un toque antes, Chrome no deja vibrar (y lo avisa en la consola): ni se pide
  if (navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) try { navigator.vibrate(p); } catch (e) {}
}
// Cada sonido vibra a su medida. Los que se repiten mucho (el toc de los botones, el «tin» de cada moneda) no vibran
const VIBRA = { sale: 10, une: 18, sirve: [18, 60, 28], cofre: [25, 50, 25, 50, 45], nivel: [40, 70, 40, 70, 90], error: [12, 60, 12], sorpresa: 22 };
for (const [k, v] of Object.entries(VIBRA)) { const f = SON[k]; SON[k] = (...a) => { vibrar(v); return f(...a); }; }
// Sonidos nuevos: un «zum» que sube (entra la ventana de nivel) y un pop que sube un poquito con cada premio que sale
SON.zum = () => { nota(240, { f2: 900, d: .32, vol: .05 }); nota(480, { f2: 1500, d: .26, tipo: 'triangle', vol: .025, ret: .05 }); };
SON.brota = (k = 0) => { const s = Math.pow(2, Math.min(k, 8) / 8); nota(420 * s, { f2: 760 * s, d: .09, tipo: 'triangle', vol: .08 }); };

// ---------- Ventanas que entran con rebote ----------
// Al abrirse, el fondo se oscurece y la caja crece hasta un poquito más de su tamaño y se asienta (.abre en css/ventanas.css).
// Solo cuando se abre: si la ventana se redibuja por dentro (perfil, tienda…) no vuelve a rebotar.
function rebotarVentanas() {
  const p = $('panel'); let abierta = p.classList.contains('ver'), t = 0, cual = '';
  new MutationObserver(() => {
    const ahora = p.classList.contains('ver');
    if (ahora && !abierta) { p.classList.remove('abre'); void p.offsetWidth; p.classList.add('abre'); clearTimeout(t); t = setTimeout(() => p.classList.remove('abre'), 500); }
    // Las de marco traen lo suyo una cosa detrás de la otra (ENTRA_V en js/escena.js), también al pasar de una ventana a otra
    const v = ahora && p.firstElementChild, clase = v ? v.classList.value.replace(/ sucio| fin| lista/g, '') : ''; if (clase !== cual && clase && !v.dataset.esc) entraV(v);
    cual = clase; abierta = ahora;
  }).observe(p, { attributes: true, attributeFilter: ['class'], childList: true });
}

// ---------- Música de fondo ----------
// Un calipso lento y suave en Fa mayor, hecho con el mismo sintetizador de los sonidos (sin archivos): bajo, acordes que
// sostienen, marimba en el 2 y el 4, maraca y una melodía de steel pan que se arma sola con notas que siempre combinan
// (pentatónica), así casi nunca suena igual. Va bajita, a ratos descansa (sin melodía ni bajo) y se calla con el juego oculto.
// Se apaga en Perfil › Ajustes (y también con el sonido apagado). Se recuerda en el aparato ('cafeteria_musica').
const MUSICA = (() => {
  const BPM = 92, OCT = 30 / BPM, VOL = .85;     // OCT: un octavo (8 por compás)
  const hz = m => 440 * Math.pow(2, (m - 69) / 12), azarDe = a => a[Math.floor(Math.random() * a.length)];
  // Acordes: nota del bajo, notas que sostienen y notas del acorde que puede usar la melodía (números MIDI; 60 = Do central)
  const ACORDES = {
    F: [53, [60, 65, 69], [69, 72, 77, 81, 84]], Dm: [50, [62, 65, 69], [69, 74, 77, 81, 86]], Bb: [46, [62, 65, 70], [74, 77, 86]],
    C: [48, [60, 64, 67], [72, 79, 84]], Am: [45, [60, 64, 69], [69, 72, 81, 84]], Gm: [43, [62, 67, 70], [74, 79, 86]] };
  const PARTE = { A: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Bb', 'C'], B: ['Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'F', 'F'] };
  const ESCALA = [69, 72, 74, 77, 79, 81, 84, 86];   // La4 Do5 Re5 Fa5 Sol5 La5 Do6 Re6 (pentatónica de Fa)
  // Ritmos de un compás (8 octavos; 1 = nota). El primero es el 3+3+2 del Caribe. Los «finales» cierran la frase con nota larga
  const RITMOS = [[1, 0, 0, 1, 0, 0, 1, 0], [1, 0, 1, 1, 0, 1, 0, 0], [0, 0, 1, 0, 1, 0, 1, 1], [1, 0, 0, 0, 1, 0, 1, 0], [1, 1, 0, 1, 0, 0, 1, 0], [0, 1, 0, 1, 0, 0, 1, 0]];
  const FINALES = [[1, 0, 0, 0, 0, 0, 0, 0], [1, 0, 1, 0, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0, 0, 0], [1, 0, 0, 1, 0, 0, 0, 0]];
  // La melodía de 8 compases: un motivo de 2, el mismo un poco cambiado, otra vez el motivo y un cierre.
  // En los tiempos fuertes (1 y 3) cae en una nota del acorde; en los demás camina por la escala
  function frase(acordes) {
    const notas = Array(64).fill(null);
    const M = { r: [azarDe(RITMOS), Math.random() < .5 ? azarDe(FINALES) : azarDe(RITMOS)], d: Array.from({ length: 16 }, () => azarDe([-2, -1, -1, 0, 1, 1, 2])) };
    const V = { r: M.r, d: M.d.map((x, k) => k ? x : x + (Math.random() < .5 ? 1 : -1)) }, cierre = { r: [M.r[0], [1, 0, 0, 0, 0, 0, 0, 0]], d: M.d };
    let i = 3;
    [M, V, M, cierre].forEach((mo, f) => {
      let n = 0;
      for (let c = 0; c < 2; c++) {
        const comp = f * 2 + c, tonos = ACORDES[acordes[comp]][2];
        mo.r[c].forEach((si, o) => {
          if (!si) return;
          i = Math.max(0, Math.min(ESCALA.length - 1, i + mo.d[n++ % 16]));
          let m = ESCALA[i];
          if (o === 0 || o === 4) { m = tonos.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a); i = ESCALA.indexOf(m); }
          notas[comp * 8 + o] = { m, vel: (o % 2 ? .75 : 1) * (.9 + Math.random() * .2) };
        });
      }
    });
    return notas;
  }
  // Una nota que se apaga sola (como nota() de base.js, pero a la hora justa y por su propio camino)
  function tono(v, dest, f, t, { d = .5, tipo = 'sine', vol = .05, ataque = .006 } = {}) {
    const o = v.ac.createOscillator(), g = v.ac.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(dest); o.start(t); o.stop(t + d + .05);
  }
  // Las notas que sostienen: entran despacio, duran el compás y se van suave
  function colchon(v, m, t, dur) {
    const g = v.ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.013, t + .5); g.gain.setTargetAtTime(0, t + dur - .2, .35);
    for (const [tipo, cents] of [['sine', 0], ['triangle', 5]]) { const o = v.ac.createOscillator(); o.type = tipo; o.frequency.value = hz(m); o.detune.value = cents; o.connect(g); o.start(t); o.stop(t + dur + 1.6); }
    g.connect(v.fColchon);
  }
  // Steel pan: la nota, su octava y su duodécima, que se apagan rápido (la octava antes); con eco
  const pan = (v, m, t, vel, dur) => [[1, 1, dur], [2, .5, dur * .55], [3, .22, dur * .35], [4.16, .07, .12]].forEach(([k, a, d]) => tono(v, v.melo, hz(m) * k, t, { d, vol: .055 * vel * a, ataque: .004 }));
  const marimba = (v, m, t) => { tono(v, v.bus, hz(m), t, { d: .22, vol: .024 }); tono(v, v.bus, hz(m) * 4, t, { d: .05, vol: .006 }); };
  const bajo = (v, m, t, d) => tono(v, v.fBajo, hz(m), t, { d, tipo: 'triangle', vol: .085, ataque: .012 });
  function maraca(v, t, vol) {
    const s = v.ac.createBufferSource(), g = v.ac.createGain(); s.buffer = v.ruido;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .05);
    s.connect(g).connect(v.fMaraca); s.start(t, Math.random() * .5, .07);
  }
  // Arma el camino del sonido: cada instrumento con su filtro, la melodía con eco, todo a un volumen (bus) y un filtro suave al final
  function armar(ac, destino) {
    const filtro = (tipo, f, a) => { const n = ac.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.connect(a); return n; };
    const bus = ac.createGain(); bus.connect(filtro('lowpass', 5200, destino));
    const melo = ac.createGain(), eco = ac.createDelay(2), vuelta = ac.createGain(), mezcla = ac.createGain();
    eco.delayTime.value = 3 * OCT; vuelta.gain.value = .3; mezcla.gain.value = .22;
    melo.connect(bus); melo.connect(eco); eco.connect(vuelta).connect(eco); eco.connect(mezcla).connect(bus);
    const ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), r = ruido.getChannelData(0);
    for (let k = 0; k < r.length; k++) r[k] = Math.random() * 2 - 1;
    return { ac, bus, melo, ruido, fBajo: filtro('lowpass', 650, bus), fColchon: filtro('lowpass', 1300, bus), fMaraca: filtro('highpass', 6000, bus), paso: 0, melodia: [] };
  }
  // Un octavo de la canción. Vuelta = 16 compases (parte A y parte B). Cada 3.ª vuelta la parte A descansa: sin melodía ni bajo
  function octavo(v, t) {
    const paso = v.paso++, vuelta = Math.floor(paso / 128), parte = paso % 128 < 64 ? 'A' : 'B', p = paso % 64, o = p % 8;
    const respiro = parte === 'A' && vuelta % 3 === 2, [raiz, sostiene] = ACORDES[PARTE[parte][p >> 3]];
    if (p === 0) { v.melodia = respiro ? [] : frase(PARTE[parte]); if (paso === 0) v.melodia.fill(null, 0, 32); }   // al empezar, 4 compases sin melodía
    if (o === 0) sostiene.forEach(m => colchon(v, m, t, 8 * OCT));
    if (!respiro) { if (o === 0) bajo(v, raiz, t, 3 * OCT); if (o === 3) bajo(v, raiz + 7, t, OCT * .9); if (o === 4) bajo(v, raiz, t, 2 * OCT); if (o === 6) bajo(v, raiz + 12, t, 1.8 * OCT); }
    if (o === 2 || o === 6) sostiene.forEach(m => marimba(v, m + 12, t));
    maraca(v, t, [.5, .8, .5, 1, .5, .8, .5, 1][o] * (respiro ? .02 : .035));
    const n = v.melodia[p]; if (n && Math.random() > .06) pan(v, n.m, t + (Math.random() - .5) * .012, n.vel, v.melodia[p + 1] ? .9 : 1.4);
  }
  let quiere = localStorage.getItem('cafeteria_musica') !== '0', v = null, esperando = false;
  // Programa lo que va a sonar en el próximo tercio de segundo (si el reloj del sonido se paró, sigue desde ahora, sin amontonar)
  function programar(x) { const ac = x.ac; if (x.t < ac.currentTime) x.t = ac.currentTime + .05; while (x.t < ac.currentTime + .35) { octavo(x, x.t); x.t += OCT; } }
  // Suena si ella la quiere, con sonido y con el juego a la vista (y después de un toque: antes el navegador no deja)
  function revisar() {
    if (!quiere || mudo || document.hidden) return parar();
    if (v || navigator.userActivation?.hasBeenActive === false) return;
    const ac = audio(); if (!ac) return;
    if (ac.state !== 'running') {
      if (!esperando) { esperando = true; ac.resume().then(() => { esperando = false; revisar(); }, () => { esperando = false; }); }
      return;
    }
    v = armar(ac, ac.destination); v.t = ac.currentTime + .15;
    v.bus.gain.setValueAtTime(0, ac.currentTime); v.bus.gain.linearRampToValueAtTime(VOL, ac.currentTime + 2.5);
    v.reloj = setInterval(programar, 80, v); programar(v);
  }
  function parar() {
    if (!v) return; const x = v, ahora = x.ac.currentTime; v = null; clearInterval(x.reloj);
    x.bus.gain.cancelScheduledValues(ahora); x.bus.gain.setValueAtTime(x.bus.gain.value, ahora); x.bus.gain.setTargetAtTime(0, ahora, .12);
    setTimeout(() => x.bus.disconnect(), 1200);
  }
  return {
    revisar, quiere: () => quiere,
    cambiar() { quiere = !quiere; localStorage.setItem('cafeteria_musica', quiere ? '1' : '0'); revisar(); return quiere; },
    // Para las pruebas: si está sonando y grabar unos segundos sin parlantes (devuelve el AudioBuffer)
    prueba: { suena: () => !!v, grabar(seg = 30) { const off = new OfflineAudioContext(2, 44100 * seg, 44100), x = armar(off, off.destination); x.bus.gain.value = VOL; for (let t = .1; t < seg - 1.5; t += OCT) octavo(x, t); return off.startRendering(); } }
  };
})();

// v3.40: sonido suave de playa mientras se está en la cafetería: olas (ruido grave que sube y baja despacito, cada ~7 s) y de vez en
// cuando una gaviota a lo lejos. Va bajito y sigue al botón de música (y al sonido apagado); se calla en el tablero y con el juego oculto
const PLAYA = (() => {
  const VOL = .22;
  let v = null;
  function ruido(ac) {   // 4 s de ruido «marrón» (grave, como el mar), en bucle
    const n = ac.sampleRate * 4, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let u = 0;
    for (let i = 0; i < n; i++) { u = (u + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = u * 3.5; }
    return b;
  }
  function armar(ac, destino) {
    const bus = ac.createGain(); bus.gain.value = 0; bus.connect(destino);
    const src = ac.createBufferSource(); src.buffer = ruido(ac); src.loop = true;
    const filtro = ac.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 700;
    const ola = ac.createGain(); ola.gain.value = .25;
    const lfo = ac.createOscillator(); lfo.frequency.value = 1 / 7;   // la ola: sube el volumen y se abre el filtro, y vuelve
    const vol = ac.createGain(); vol.gain.value = .22; const brillo = ac.createGain(); brillo.gain.value = 350;
    lfo.connect(vol); vol.connect(ola.gain); lfo.connect(brillo); brillo.connect(filtro.frequency);
    src.connect(filtro); filtro.connect(ola); ola.connect(bus); src.start(); lfo.start();
    return { ac, bus, partes: [src, lfo] };
  }
  function gaviota(x) {   // 2 o 3 grititos que bajan de tono
    const ac = x.ac, t = ac.currentTime + .05;
    for (let k = 0, n = 2 + Math.floor(Math.random() * 2); k < n; k++) {
      const t0 = t + k * .32, o = ac.createOscillator(), g = ac.createGain(), f = 1500 + Math.random() * 400;
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * .62, t0 + .26);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.025, t0 + .03); g.gain.exponentialRampToValueAtTime(.0005, t0 + .28);
      o.connect(g); g.connect(x.bus); o.start(t0); o.stop(t0 + .3);
    }
  }
  function revisar() {
    if (!MUSICA.quiere() || mudo || document.hidden || !enCafe()) return parar();
    if (v || navigator.userActivation?.hasBeenActive === false) return;
    const ac = audio(); if (!ac || ac.state !== 'running') return;
    v = armar(ac, ac.destination);
    v.bus.gain.setValueAtTime(0, ac.currentTime); v.bus.gain.linearRampToValueAtTime(VOL, ac.currentTime + 3);
    v.reloj = setInterval(x => { if (Math.random() < .12) gaviota(x); }, 1500, v);
  }
  function parar() {
    if (!v) return; const x = v, ahora = x.ac.currentTime; v = null; clearInterval(x.reloj);
    x.bus.gain.cancelScheduledValues(ahora); x.bus.gain.setValueAtTime(x.bus.gain.value, ahora); x.bus.gain.setTargetAtTime(0, ahora, .3);
    setTimeout(() => { x.partes.forEach(p => { try { p.stop(); } catch (e) { } }); x.bus.disconnect(); }, 2000);
  }
  return { revisar, prueba: { suena: () => !!v } };
})();

// Lo que corre solo (lo llama inicio.js al arrancar)
function iniciarSentidos() {
  rebotarVentanas();
  ['pointerdown', 'touchend'].forEach(ev => window.addEventListener(ev, MUSICA.revisar, { passive: true }));
  document.addEventListener('visibilitychange', MUSICA.revisar);
  setInterval(PLAYA.revisar, 1000);   // v3.40: entra o sale de la cafetería, cambia la música o se oculta el juego
  document.addEventListener('visibilitychange', PLAYA.revisar);
}
