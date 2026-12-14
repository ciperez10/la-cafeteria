// La Cafetería · el mar de detrás del tablero (v3.92; css/mar.css): nubes que pasan, dos yates que se mecen, un velero y una yola que cruzan, una gaviota y el cielo según la hora (la misma de la cafetería).
// El dibujo mide 1536×1024 y todo va en % de él. Las piezas las corta taller/linea_grafica/armar_mar.py. Solo se mueven transform y opacity.
{
  const pieza = (n, x, y, w, cls = '', dentro = '') => `<i class="mE ${cls}" style="left:${(x / 15.36).toFixed(2)}%;top:${(y / 10.24).toFixed(2)}%;width:${(w / 15.36).toFixed(2)}%">${n ? `<img src="${archivoDe(n)}" alt="" draggable="false">` : ''}${dentro}</i>`;
  const azarM = n => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
  // Ventanitas del pueblo y faroles del muelle que se encienden de noche; brillitos del agua (x, y, tamaño)
  const LUCES_P = [[112, 240, 46], [146, 246, 40], [36, 192, 26], [152, 190, 22], [301, 232, 34], [300, 190, 22], [428, 262, 40], [412, 238, 22], [210, 306, 26], [288, 308, 26], [337, 300, 26], [509, 296, 26], [362, 288, 24], [545, 286, 24]];
  $('marE').innerHTML = `<div class="marP">
    <img class="mF" src="${archivoDe('mar_fondo')}" alt="" draggable="false">
    <i class="cieloM tardeM"></i><i class="cieloM nocheM">${Array.from({ length: 34 }, (_, k) => `<b style="left:${(azarM(k) * 98).toFixed(1)}%;top:${(azarM(k + 50) * 82).toFixed(1)}%;--d:-${(azarM(k + 99) * 5).toFixed(1)}s"${k % 4 ? '' : ' class="gr"'}></b>`).join('')}</i>
    <i class="solM"></i>
    ${pieza('mar_nube_2', 1010, 34, 340, 'nubeM n1')}${pieza('mar_nube_1', 420, 12, 250, 'nubeM n2')}${pieza('mar_nube_2', 60, 70, 230, 'nubeM n3')}
    ${pieza('mar_costa', 560, 232, 940)}
    <i class="rumbo veleroM"><i class="bote"><img src="${archivoDe('mar_velero')}" alt="" draggable="false"></i><i class="estelaM"></i></i>
    <img class="mF frenteM" src="${archivoDe('mar_frente')}" alt="" draggable="false">
    ${pieza('mar_yate_1', 300, 248, 156, 'yateM')}${pieza('mar_yate_2', 468, 244, 170, 'yateM y2')}${pieza('mar_muelle', 292, 290, 226)}
    ${Array.from({ length: 12 }, (_, k) => `<i class="brilloM" style="left:${(4 + azarM(k + 7) * 92).toFixed(1)}%;top:${(34 + azarM(k + 31) * 30).toFixed(1)}%;--d:-${(azarM(k + 3) * 6).toFixed(1)}s"></i>`).join('')}
    <i class="rumbo yolaM"><i class="bote"><img src="${archivoDe('mar_yola')}" alt="" draggable="false"></i><i class="estelaM"></i></i>
    <i class="tinteM tardeM"></i><i class="tinteM nocheM"></i><i class="lunaM"></i>
    <i class="lucesM nocheM">${LUCES_P.map(([x, y, w], k) => pieza('', x - w / 2, y - w / 2, w, 'luzM', '') + (y > 280 ? pieza('', x - 7, 322, 14, 'reflejoM') : '')).join('')}</i>
    <i class="gaviotaM"><i><img src="${archivoDe('m3d_gaviota_planeo_g1')}" alt="" draggable="false"></i></i></div>`;
}
let marAntes = '';
function marHora() {   // tarde y noche: de 0 a 1 (cambian despacito, por la transición del css)
  const { tarde, noche } = OBRA.hora(), t = tarde.toFixed(2) + ',' + noche.toFixed(2); if (t === marAntes) return; marAntes = t;
  const e = $('marE'); e.style.setProperty('--tarde', tarde.toFixed(2)); e.style.setProperty('--noche', noche.toFixed(2)); e.classList.toggle('deNoche', noche > .5);
}
