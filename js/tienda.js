// La Cafetería · tienda.
// ---------- Tienda ----------
function precioTienda(i) {
  if (!S.compras || S.compras.dia !== new Date().toDateString()) S.compras = { dia: new Date().toDateString() };
  const a = TIENDA[i]; if (!a.escalera) return a;
  const p = a.escalera[Math.min(S.compras[i] || 0, a.escalera.length - 1)];
  return a.monedas ? { ...a, monedas: p } : { ...a, diamantes: p };
}
const yaHoy = (a, i) => a.porDia && (S.compras[i] || 0) >= a.porDia;
const precioDe = a => a.gratis ? ['Gratis', ''] : a.monedas ? [a.monedas, pic('icono_moneda', '🪙')] : [a.diamantes, pic('icono_diamante', '💎')];
function abrirTienda() {
  const arts = TIENDA.map((_, i) => {
    const a = precioTienda(i), [n, ico] = yaHoy(a, i) ? ['Mañana', ''] : precioDe(a), alcanza = !yaHoy(a, i) && (a.gratis || (a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes));
    const dibujo = a.energia ? pic('icono_energia', '⚡') : picDe({ t: 'esp', id: a.id });
    const nombre = a.energia ? `+${a.energia} de energía` : ESPECIALES[a.id].nombre;
    return `<div class="art">${dibujo}<small>${nombre}</small><button class="compra${alcanza ? '' : ' no'}" data-i="${i}">${n} ${ico}</button></div>`;
  }).join('');
  $('panel').innerHTML = `<div class="caja"><button class="cerrar" title="Cerrar">✕</button><h2>Tienda</h2>
    <div class="sub">Tienes ${S.monedas} ${monedaT()} y ${S.diamantes} 💎</div><div class="tiendaG">${arts}</div>
    <div class="nota">El cofre sencillo es gratis una vez al día y el de energía se puede comprar una vez al día. La energía sube de precio con cada compra; mañana vuelve a su precio normal. Los diamantes se ganan con pedidos de nivel alto, tareas, metas del día ★ y el regalo diario.</div></div>`;
  $('panel').classList.add('ver');
}
function comprar(i) {
  const a = precioTienda(i), tiene = a.gratis || (a.monedas ? S.monedas >= a.monedas : S.diamantes >= a.diamantes);
  if (yaHoy(a, i)) { SON.error(); return aviso('Ya lo tomaste hoy<br>Vuelve mañana'); }
  if (!tiene) { SON.error(); return aviso(a.monedas ? 'Te faltan monedas<br>Las ganas sirviendo pedidos' : 'Te faltan diamantes<br>Sirve pedidos de nivel alto 💎'); }
  if (a.monedas) S.monedas -= a.monedas; else if (a.diamantes) S.diamantes -= a.diamantes;
  if (a.escalera || a.porDia) S.compras[i] = (S.compras[i] || 0) + 1;
  if (a.energia) { S.energia += a.energia; aviso(`+${a.energia} ⚡`); }
  else { S.regalos.push({ t: 'esp', id: a.id }); aviso('¡Comprado!<br>Está en tu caja de regalos 🎁'); }
  SON.une(); dibujar();
  if ($('panel').querySelector('.sinE')) $('panel').classList.remove('ver'); else abrirTienda();
}
$('tienda').addEventListener('click', abrirTienda);
$('masEnergia').addEventListener('click', abrirTienda);
