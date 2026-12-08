// La Cafetería: datos del juego. Para agregar, quitar o cambiar objetos, clientes, metas, tienda, pase o tareas, se toca solo este archivo.
// ================= CONFIGURACIÓN (aquí se cambian nombres y dibujos) =================
// Versión del juego (se ve abajo en el perfil). Súbela en cada cambio que se publique.
const VERSION = '2.61 · 8 dic 2026';
// Nube: dirección del servidor que guarda las partidas con correo y clave (carpeta Juego Cafeteria-nube).
// Vacía = sin nube (no se ve en el perfil)
const NUBE_URL = 'https://la-cafeteria-nube.uego--afeteria-nube.workers.dev';
// Cada objeto busca su dibujo en imagenes/<id> (WebP o PNG: la lista la arma dibujos.js). Si no existe, se ve el emoji.
const CADENAS = {
  pan: { nombre: 'pan', niveles: [
    ['Harina','🌾'],['Masa fermentada','🥣'],['Bollito dorado','🍞'],['Pan de agua','🥖'],['Pan de molde','🍞'],
    ['Tostada con mermelada','🍓'],['Sándwich de queso','🥪'],['Sándwich de vegetales','🥗'],['Sándwich triple','🥪'],
    ['Bocadillo de pollo','🥖'],['Bagel con huevo','🥯'],['Croissant relleno','🥐'],['Hamburguesa clásica','🍔'],
    ['Hamburguesa con papas','🍟'],['Combo de hamburguesa','🍱'] ]},
  papas: { nombre: 'papas', niveles: [
    ['Papas enteras','🥔'],['Papas en rodajas','🥔'],['Papas fritas','🍟'],['Papas fritas con ketchup','🍟'],
    ['Papas rejilla','🧇'],['Papas rústicas con salsa','🍠'],['Cubeta de papas cargadas','🪣'] ]},
  cafe: { nombre: 'café', niveles: [
    ['Vaso de cartón','🥤'],['Café en vaso','☕'],['Café para llevar','☕'],['Café en taza','☕'],['Café con platillo','☕'],
    ['Café en taza rayada','☕'],['Café con azúcar','☕'],['Capuchino espumoso','☕'],['Café con leche en copa','☕'],
    ['Moka con crema','☕'],['Copa de caramelo','🍨'],['Copa de fresa','🍓'],['Copa dulce con pastel','🍰'],
    ['Café con postres','☕'] ]},
  naranja: { nombre: 'repostería', niveles: [
    ['Naranja','🍊'],['Naranja partida','🍊'],['Galletas de naranja','🍪'],['Cupcake de naranja','🧁'],
    ['Bizcocho glaseado','🍰'],['Pastel con crema','🎂'],['Pastel deluxe','🎂'] ]},
  tefrio: { nombre: 'té frío', niveles: [
    ['Bolsita de té','🍃'],['Taza con bolsita','🍵'],['Vaso de té frío','🧊'],['Tarro de té frío','🥤'],
    ['Jarra de té','🫗'],['Tetera de cristal','🫖'],['Servicio de té','🫖'] ]},
  flotador: { nombre: 'flotadores', niveles: [
    ['Patito de goma','🦆'],['Patito con sombrero','🦆'],['Salvavidas','🛟'],['Flotador en espiral','🛟'],['Flotador arcoíris','🛟'],
    ['Flotador de sirena','🧜‍♀️'],['Flotador de patito','🦆'],['Flotador de unicornio','🦄'],['Flotador de flamenco','🦩'],
    ['Flotador de pavo real','🦚'],['Flotador de dragón','🐉'] ]},
  concha: { nombre: 'conchas', niveles: [
    ['Concha marfil','🐚'],['Vieira nacarada','🐚'],['Vieira coral','🐚'],['Concha moteada','🐚'],['Caracola dorada','🐚'],
    ['Nautilo rayado','🐚'],['Caracola espinosa','🐚'],['Caracola rosada','🐚'],['Caracola con puntas','🐚'],
    ['Caracola corona','🐚'],['Concha con estrella','⭐'],['Concha con perla','🦪'] ]},
  mariscos: { nombre: 'pescados y mariscos', niveles: [
    ['Rodaja de salmón','🍣'],['Salmón glaseado','🐟'],['Pescado a la parrilla','🐟'],['Pescado con papas','🐟'],
    ['Camarones con papas','🍤'],['Camarones y mejillones','🍤'],['Ostras al limón','🦪'],['Cangrejo con mantequilla','🦀'],
    ['Cola de langosta','🦞'],['Torre de mariscos','🦞'] ]},
  buceo: { nombre: 'buceo', niveles: [
    ['Lentes de natación','🥽'],['Máscara con snorkel','🤿'],['Chaleco de buceo','🦺'],['Guantes de buceo','🧤'],
    ['Aletas de buceo','🩴'],['Tanque de aire','🧯'],['Tanques dobles','🧯'] ]},
};
// Generadores que crecen uniendo 2 iguales. Antes del nivel «desde» solo se unen; en «desde»
// producen las primeras «inicio» cosas de la lista «da», y cada nivel siguiente agrega la próxima.
const GEN_UNE = {
  colmado: { desde: 4, inicio: 2, da: ['pan_1', 'papas_1', 'pan_2', 'papas_2', 'pan_3', 'papas_3', 'pan_4', 'papas_4'], niveles: [
    ['Funda doblada','📄'],['Funda enrollada','🛍️'],['Funda con asas','👜'],['Funda con verduras','🥬'],['Canasta con funda','🧺'],
    ['Canasta con leche','🧺'],['Canasta de verduras','🧺'],['Carrito pequeño','🛒'],['Carrito lleno','🛒'],['Carrito mayorista','🛒'] ]},
  espresso: { desde: 4, inicio: 2, da: ['cafe_1', 'tefrio_1', 'cafe_2', 'tefrio_2', 'cafe_3', 'tefrio_3', 'cafe_4'], niveles: [
    ['Granos de café','🫘'],['Funda de café','🛍️'],['Molinillo','⚙️'],['Jarra de café','☕'],['Tetera con té','🫖'],
    ['Kit de café','🥛'],['Cafetera de goteo','☕'],['Cafetera doble','☕'],['Máquina de espresso','☕'] ]},
  naranjo: { desde: 4, inicio: 1, da: ['naranja_1', 'naranja_2', 'naranja_3', 'naranja_4', 'naranja_5', 'naranja_6'], niveles: [
    ['Semillas','🌰'],['Brote','🌱'],['Brote en maceta','🪴'],['Naranjo joven','🌿'],['Naranjo en flor','🌼'],
    ['Primeros frutos','🍊'],['Naranjas maduras','🍊'],['Naranjo abundante','🌳'],['Naranjo de cosecha','🌳'] ]},
  arrecife: { desde: 4, inicio: 1, da: ['concha_1', 'concha_2', 'concha_3', 'concha_4', 'concha_5', 'concha_6', 'concha_7', 'concha_8'], niveles: [
    ['Piedras lavanda','🪨'],['Pila de piedras','🪨'],['Rocas con coral','🪸'],['Montículo de coral','🪸'],['Coral con concha','🐚'],
    ['Arrecife con caracola','🐚'],['Arrecife con nautilo','🐚'],['Arrecife con caracola espinosa','🐚'],['Arrecife floreciente','🪸'],
    ['Arrecife de perlas','🦪'],['Gran arrecife caribeño','🏝️'] ]},
  pesca: { desde: 4, inicio: 1, da: ['mariscos_1', 'mariscos_2', 'mariscos_3', 'mariscos_4', 'mariscos_5', 'mariscos_6', 'mariscos_7'], niveles: [
    ['Anzuelos','🪝'],['Señuelo','🎣'],['Cubeta con agua','🪣'],['Caña de pescar','🎣'],['Red de mano','🥅'],
    ['Trampa plegada','🥅'],['Trampa abierta','🥅'],['Cubeta con peces','🐟'],['Tanque con filtro','🐠'],['Tanque deluxe','🐠'] ]},
  acuatico: { desde: 4, inicio: 2, da: ['flotador_1', 'buceo_1', 'flotador_2', 'buceo_2', 'flotador_3', 'buceo_3', 'flotador_4', 'buceo_4'], niveles: [
    ['Cesto vacío','🧺'],['Canasta con lentes','🥽'],['Bolso de playa','👜'],['Bolso con aletas','🩴'],['Bolso con patito','🦆'],
    ['Carrito de playa','🏖️'],['Carrito con flotador','🛟'],['Carrito con flotadores','🛟'],['Carrito acuático lleno','🛟'],['Estación acuática','🏖️'] ]},
};
const GENERADORES = {};
// Arma colmado_1…colmado_10, etc. Cada cadena que da recibe la misma parte; dentro de ella, lo más bajo sale más
Object.entries(GEN_UNE).forEach(([k, g]) => g.niveles.forEach(([nombre, emo], i) => {
  const n = i + 1, lista = n < g.desde ? [] : g.da.slice(0, g.inicio + n - g.desde).map(s => { const [c, l] = s.split('_'); return { c, l: +l }; });
  const cadenas = [...new Set(lista.map(x => x.c))];
  const tabla = lista.map(x => {
    const de = lista.filter(y => y.c === x.c), m = Math.max(...de.map(y => y.l)), tot = de.reduce((s, y) => s + m - y.l + 1, 0);
    return { c: x.c, obj: [x.l, x.l], p: 100 / cadenas.length * (m - x.l + 1) / tot };
  });
  GENERADORES[`${k}_${n}`] = { nombre, emo, une: n < g.niveles.length ? `${k}_${n + 1}` : undefined, produce: tabla.length ? tabla : undefined };
}));
// Generadores que suben de nivel con el uso: toques para pasar del nivel n al n+1
const GEN_TOQUES = [0, 20, 40, 70, 110];
const GEN_NIVEL_MAX = 5;
// % de que suelte un objeto de nivel 1 / 2 / 3 / 4, según el nivel del generador
const GEN_SUELTA = { 1: [90, 10, 0, 0], 2: [75, 22, 3, 0], 3: [60, 31, 9, 0], 4: [48, 37, 14, 1], 5: [38, 40, 19, 3] };
// Cómo crecen los pedidos con el nivel de la jugadora: cuántas cosas piden y de qué niveles
const PEDIDOS_POR_NIVEL = [
  // Desde el principio un cliente puede pedir hasta 3 cosas (cada una de una cadena distinta)
  { desde: 1,  cant: [1, 2, 3],    min: 2, max: 3 },
  { desde: 3,  cant: [1, 2, 3],    min: 2, max: 4 },
  { desde: 5,  cant: [1, 2, 2, 3], min: 3, max: 5 },
  { desde: 7,  cant: [2, 2, 3],    min: 3, max: 6 },
  // De aquí en adelante los niveles pedidos suben despacio, para que no haya muros de energía
  { desde: 10, cant: [2, 2, 3],    min: 3, max: 7 },
  { desde: 14, cant: [2, 2, 3],    min: 4, max: 7 },
  { desde: 18, cant: [2, 3, 3],    min: 4, max: 8 },
  { desde: 23, cant: [2, 3, 3],    min: 5, max: 8 },
  { desde: 28, cant: [2, 3, 3],    min: 5, max: 9 },
];
// Pedido especial: desde este nivel, 1 de cada 4 clientes pide algo más alto de lo normal y paga diamantes
const ESPECIAL_DESDE = 6;
// ---------- Dificultad: que no sea ni muy fácil ni imposible ----------
// Cada pedido cuesta cierta energía en armarse (aprox.). Hay 3 tipos:
//   fácil  = victoria rápida (siempre hay al menos uno en la fila)
//   normal = lo de todos los días
//   reto   = cuesta más, su bandeja brilla y paga 1 💎 y 25 % más monedas (desde ESPECIAL_DESDE)
// Rangos de energía por pedido según el nivel de la jugadora. El reto nunca pasa de la mitad de la barra llena.
const DIFICULTAD = [
  { desde: 1,  facil: [2, 5],  normal: [4, 10],  reto: [9, 16] },
  { desde: 5,  facil: [3, 8],  normal: [8, 18],  reto: [16, 28] },
  { desde: 10, facil: [5, 12], normal: [12, 26], reto: [24, 40] },
  { desde: 18, facil: [6, 15], normal: [15, 32], reto: [30, 50] },
];
const MEZCLA = { facil: 30, normal: 55, reto: 15 };  // de cada 100 pedidos nuevos, cuántos de cada tipo
// Cuánto rinde un toque al generador (en piezas de nivel 1): crece con el nivel porque los generadores crecen
const RINDE_TOQUE = nv => Math.min(2.2, 1 + nv * 0.07);
// Propina sorpresa: de vez en cuando, al servir, el cliente deja algo extra (monedas, energía o un diamante)
const PROPINA_PROB = 0.08;
// Ritmo del juego: experiencia que pide cada nivel para pasar al siguiente (se gana sirviendo pedidos y con las tareas).
// Pensado para que, jugando varias veces al día, se llegue al nivel 10 en 1 o 2 días, al 20 en ~11,
// al 30 en ~5 semanas y al 40 en ~3 meses (como en el juego que le gusta a Majo). Súbelo para que sea más lento.
const CARITAS_POR_NIVEL = n => Math.round(6 + 4 * n + n * n + Math.pow(n, 3.2) / 150);
// Clientes en la fila según el nivel: al empezar solo 2, y van llegando más al subir (en el celular se ven 3 a la vez)
// Lo nuevo llega poco a poco, una cosa por nivel (v2.50):
//   1 colmado y espresso · 2 Tesoros de la marea · 3 naranjo y 3.er cliente · 4 reseñas · 5 arrecife · 6 pedidos especiales 💎
//   7 pesca · 8 4.º cliente · 9 acuático · 10 turbo x2 · 11 clientes con prisa · 13 turbo x4 · 15 5.º cliente
const FILA_POR_NIVEL = [{ desde: 1, n: 2 }, { desde: 3, n: 3 }, { desde: 8, n: 4 }, { desde: 15, n: 5 }];
// Turbo de los generadores: cada toque puede gastar 2 o 4 de energía para sacar cosas 1 o 2 niveles más altas.
// El x2 se abre en TURBO_DESDE y el x4 más tarde, en TURBO4_DESDE (v2.50: antes llegaban los dos juntos en el nivel 6)
const TURBO_DESDE = 10, TURBO4_DESDE = 13, TURBOS = [1, 2, 4];
// Inventario (botón de abajo a la izquierda, desde el nivel INVENTARIO_DESDE): se arrastra algo del tablero encima para guardarlo
// y se toca en la ventana para sacarlo. Trae INV_GRATIS espacios; los demás (hasta INV_MAX) se compran con diamantes, cada uno más caro.
// INV_PRECIOS[k] = precio del espacio número INV_GRATIS + 1 + k. Es la mitad de lo del juego de referencia, porque aquí se ganan menos diamantes.
const INVENTARIO_DESDE = 2, INV_GRATIS = 5, INV_MAX = 32;
const INV_PRECIOS = [25, 28, 33, 40, 50, 65, 83, 113, 153, 210, 290, 403, 563, 790, 1108, 1563, 2200, 3105, 4385, 6175, 8755, 12375, 17495, 24735, 34975, 34975, 34975];
// Hora feliz (se gana con el cofre de las metas del día y el 7.º día de la racha): cada pedido servido da energía extra
const FELIZ_MINUTOS = 20, FELIZ_ENERGIA = 5;
// Ronda de reseñas 😊 (desde RESENA_DESDE): algunos pedidos traen reseñas (la carita morada en sus premios). Se llenan en el botón de la carita.
// Al llenar la ronda se cobra cuando quieras: trae cosas de lo que piden los clientes en ese momento (llegan a la caja de regalos).
// Cada ronda pide 1 reseña más (de 6 a 12) y trae 1 cosa más (de 7 a 12). Cada 3.ª ronda es súper: si se llena a tiempo, trae 60 % más.
const RESENA_DESDE = 4;
const RESENA_PROB = { facil: .3, normal: .45, reto: 1 }, RESENA_CANT = { facil: 1, normal: 1, reto: 2 };
const RESENA_META = r => Math.min(12, 6 + r);
const RESENA_PREMIO = r => Math.min(12, 7 + r);
const RESENA_SUPER = { cada: 3, minutos: 120, extra: 1.6 };
// Cliente con prisa ⏰ (desde PRISA_DESDE): a veces llega uno con reloj (uno a la vez). Paga más y trae 2 reseñas; si se acaba el tiempo, se va.
const PRISA_DESDE = 11, PRISA_PROB = .12, PRISA_MIN = [60, 90], PRISA_PAGA = { monedas: 1.5, diamantes: 2, resenas: 2 };
// Minijuego «Tesoros de la marea»: dura MINI_DIAS y vuelve a empezar. Una sola serie (los flotadores) en 4 fases:
// cada fase pide un flotador más alto (llave); lo que sobra pasa a la reserva 🎒 de la fase siguiente.
const MINI_DESDE = 2, MINI_DIAS = 3, MINI_GOTAS_INICIO = 15, MINI_NIVEL2 = .25, MINI_COMPRA = { gotas: 10, diamantes: 3 };
const MINI_SERIE = 'flotador';
// Multiplicador del generador: ×N gasta N gotas y saca de una vez la pieza que valen (×8 = una de nivel 4)
const MINI_MULTI = [1, 2, 4, 8];
// Gotas que trae cada pedido según lo difícil que es (se ven en la tarjeta del cliente)
const GOTAS_PEDIDO = { facil: 1, normal: 2, reto: 3 };
// Cada fase: llave = nivel del flotador que la abre; en la arena salen sus cosas propias (extra); atrapadas = niveles de las piezas medio enterradas
const MINI_FASES = [
  { llave: 4, gen: 'acuatico_4', extra: [],                                   atrapadas: [1, 2, 2],    premio: { energia: 30, monedas: 40 } },
  { llave: 5, gen: 'acuatico_5', extra: ['moneda_1', 'moneda_1', 'moneda_2'], atrapadas: [2, 3, 3],    premio: { diamantes: 3, gotas: 10, id: 'cofre_sencillo' } },
  { llave: 6, gen: 'acuatico_6', extra: ['energia_1', 'energia_1', 'cofre_1'], atrapadas: [3, 3, 4],   premio: { energia: 60, diamantes: 3 } },
  { llave: 8, gen: 'acuatico_7', extra: ['diamante_1', 'diamante_1', 'gema_arcoiris'], atrapadas: [4, 5, 5, 6], premio: { id: 'cofre_girasol', diamantes: 8, feliz: true } },
];
// Segunda colección: las conchas. Al unir un flotador de nivel 3 o más, a veces sale una concha; se unen hasta la Concha con perla.
// MINI_CONCHAS = qué concha es cada paso (de las 12 de la cadena se usan 6)
const MINI_CONCHAS = [1, 2, 4, 6, 9, 12], MINI_CONCHA_PROB = .4, MINI_PERLA = { diamantes: 10, id: 'cofre_dorado' };
// Libro: cada cosa nueva que descubres se cobra una vez
const MINI_LIBRO = (c, k) => c === 'concha' ? { monedas: 10 * k } : { energia: k + 1 };
// Pase de temporada: dura PASE_DIAS; cada PASE_COSTO de experiencia abren el premio siguiente
const PASE_DIAS = 14, PASE_COSTO = 25;
const PASE = Array.from({ length: 30 }, (_, k) => { const n = k + 1;
  if (n === 30) return { id: 'cofre_girasol', diamantes: 10, feliz: true };
  if (n % 10 === 0) return { id: 'cofre_dorado', diamantes: 5, feliz: true };
  if (n % 5 === 0) return { id: n < 15 ? 'cofre_sencillo' : 'cofre_lazo', diamantes: 3 };
  return [{ energia: 10 + n * 2 }, { monedas: 20 + n * 5 }, { gotas: 5 + Math.floor(n / 4) * 2 }, { diamantes: 1 + Math.floor(n / 10) }][(n - 1) % 4];
});
// Metas del día: cada día salen 5 (servir y unir siempre, las otras 3 al azar); crecen con el nivel.
// Cada meta cumplida se cobra (premio chiquito + una estrella); con las 5 estrellas se abre el cofre del día
const METAS = {
  servir:  { txt: n => `Sirve ${n} pedidos`,              pic: ['cafe_8', '☕'],          meta: nv => Math.min(12, 4 + Math.floor(nv / 3)),           premio: { energia: 10 } },
  unir:    { txt: n => `Haz ${n} uniones`,                pic: ['boton_batidor', '🥄'],   meta: nv => Math.min(80, 20 + nv * 4),                      premio: { monedas: 25 } },
  generar: { txt: n => `Saca ${n} cosas de generadores`, pic: ['espresso_9', '☕'],       meta: nv => Math.min(120, 30 + nv * 3),                     premio: { energia: 10 } },
  monedas: { txt: n => `Gana ${n} monedas con pedidos`,   pic: ['icono_moneda', '🪙'],    meta: nv => Math.min(900, Math.round((40 + nv * 25) / 10) * 10), premio: { diamantes: 2 } },
  caritas: { txt: n => `Gana ${n} de experiencia`,        pic: 'xp',    meta: nv => Math.min(150, 12 + nv * 4),                     premio: { energia: 10 } },
  cofres:  { txt: n => `Abre ${n} cofres`,                pic: ['cofre_sencillo', '🧰'],  meta: () => 2,                                              premio: { monedas: 30 } },
};
const METAS_FIJAS = ['servir', 'unir'];
const COFRE_METAS = { id: 'cofre_dorado', feliz: true };
// Regalo por entrar cada día seguido (después del 7.º vuelve a empezar; si falta un día, vuelve al 1.º)
const RACHA = [{ energia: 20 }, { monedas: 50 }, { id: 'cofre_1' }, { diamantes: 3 }, { id: 'regalo_2' }, { energia: 60 }, { id: 'cofre_girasol', diamantes: 5, feliz: true }];
const ESPECIALES = {
  // Energía y monedas: se tocan para recoger, o se unen dos iguales para que den más.
  // La energía se dibuja siempre como burbuja dorada con el rayo y su número (ver pic)
  energia_1: { nombre: 'Energía pequeña', emo: '⚡', energia: 10,  une: 'energia_2' },
  energia_2: { nombre: 'Energía mediana', emo: '⚡', energia: 25,  une: 'energia_3' },
  energia_3: { nombre: 'Energía grande',  emo: '⚡', energia: 60,  une: 'energia_4' },
  energia_4: { nombre: 'Energía gigante', emo: '⚡', energia: 150 },
  moneda_1:  { nombre: 'Moneda',             emo: '🪙', monedas: 3,  etq: '+3',  une: 'moneda_2' },
  moneda_2:  { nombre: 'Pila de monedas',    emo: '🪙', monedas: 8,  etq: '+8',  une: 'moneda_3' },
  moneda_3:  { nombre: 'Bolsita de monedas', emo: '💰', monedas: 20, etq: '+20', une: 'moneda_4' },
  moneda_4:  { nombre: 'Saco de monedas',    emo: '💰', monedas: 50, etq: '+50' },
  caja_sorpresa: { nombre: 'Caja sorpresa', emo: '🎁' },
  // Cofres: se tocan para empezar a abrirlos y al terminar el tiempo dan regalos. Dos iguales se unen.
  cofre_1: { nombre: 'Cofre pequeño', emo: '🧰', segundos: 15,  une: 'cofre_2' },
  cofre_2: { nombre: 'Cofre mediano', emo: '🧰', segundos: 120, une: 'cofre_3' },
  cofre_3: { nombre: 'Cofre grande',  emo: '🧰', segundos: 480 },
  // Cofres adivinos: sacan cosas de lo que piden los clientes a la vista, sin gastar energía, hasta gastar sus usos
  cofre_adivino_1: { nombre: 'Cofre adivino', emo: '🎁', adivino: { usos: 6, niveles: [1, 2] }, une: 'cofre_adivino_2' },
  cofre_adivino_2: { nombre: 'Cofre adivino plateado', emo: '🎁', adivino: { usos: 8, niveles: [2, 3] } },
  // Gema arcoíris: encima de un objeto lo sube un nivel al instante (no sirve con generadores)
  gema_arcoiris: { nombre: 'Gema arcoíris', emo: '🔮' },
  // Diamantes sueltos: se tocan para recoger o se unen dos iguales (se dibujan en burbuja, como la energía)
  diamante_1: { nombre: 'Un diamante',         emo: '💎', diamantes: 1, une: 'diamante_2' },
  diamante_2: { nombre: 'Par de diamantes',    emo: '💎', diamantes: 2, une: 'diamante_3' },
  diamante_3: { nombre: 'Puñado de diamantes', emo: '💎', diamantes: 5 },
  // Cofres que sueltan sus cosas toque a toque, sin gastar energía, hasta vaciarse (suelta.usos = cuántas cosas trae)
  cofre_lazo:     { nombre: 'Cofre de lazo', emo: '🎀', suelta: { usos: 8, tabla: [{ id: 'diamante_1', p: 25 }, { id: 'diamante_2', p: 25 }, { id: 'energia_1', p: 25 }, { id: 'energia_2', p: 12.5 }, { id: 'energia_3', p: 12.5 }] } },
  regalo_1:       { nombre: 'Cofre regalo', emo: '🎁', une: 'regalo_2', suelta: { usos: 4, tabla: [{ id: 'energia_1', p: 50 }, { id: 'moneda_1', p: 50 }] } },
  regalo_2:       { nombre: 'Cofre regalo', emo: '🎁', une: 'regalo_3', suelta: { usos: 10, tabla: [{ id: 'energia_1', p: 20 }, { id: 'energia_2', p: 20 }, { id: 'moneda_1', p: 30 }, { id: 'moneda_2', p: 10 }, { id: 'diamante_1', p: 10 }, { id: 'diamante_2', p: 10 }] } },
  regalo_3:       { nombre: 'Cofre regalo', emo: '🎁', suelta: { usos: 15, tabla: [{ id: 'energia_1', p: 20.3 }, { id: 'energia_2', p: 20 }, { id: 'energia_3', p: 6.6 }, { id: 'moneda_1', p: 20 }, { id: 'moneda_2', p: 13.3 }, { id: 'moneda_3', p: 6.6 }, { id: 'diamante_2', p: 6.6 }, { id: 'diamante_3', p: 6.6 }] } },
  cofre_girasol:  { nombre: 'Cofre girasol', emo: '🌻', suelta: { usos: 12, tabla: [{ id: 'diamante_1', p: 16.6 }, { id: 'diamante_2', p: 21.1 }, { id: 'diamante_3', p: 4.1 }, { id: 'energia_1', p: 20.8 }, { id: 'energia_2', p: 20.8 }, { id: 'energia_3', p: 26.6 }] } },
  cofre_sencillo: { nombre: 'Cofre sencillo', emo: '🧰', suelta: { usos: 4, tabla: [{ id: 'moneda_1', p: 37.5 }, { id: 'moneda_2', p: 12.5 }, { id: 'energia_1', p: 37.5 }, { id: 'energia_2', p: 12.5 }] } },
  cofre_energia:  { nombre: 'Cofre de energía', emo: '⚡', suelta: { usos: 5, tabla: [{ id: 'energia_1', p: 40 }, { id: 'energia_2', p: 30 }, { id: 'energia_3', p: 20 }, { id: 'energia_4', p: 10 }] } },
  // Cofre dorado: al tocarlo muestra lo que trae; al abrirlo da energía, monedas y diamantes de una vez
  cofre_dorado: { nombre: 'Cofre dorado', emo: '🧰', trae: { energia: 40, monedas: 30, diamantes: 6 } },
};
// Qué trae cada cofre: cuántos regalos y la probabilidad (%) de cada uno.
// { obj: [desde, hasta] } = un objeto de cualquier cadena entre esos niveles
const COFRE_TRAE = {
  cofre_1: { cant: 2, tabla: [{ obj: [1, 2], p: 50 }, ...['colmado', 'espresso', 'naranjo', 'arrecife', 'pesca', 'acuatico'].map(k => ({ gen: k + '_1', p: 2.5 })), { id: 'moneda_1', p: 20 }, { id: 'energia_1', p: 15 }] },
  cofre_2: { cant: 3, tabla: [{ obj: [2, 3], p: 40 }, ...['colmado', 'espresso', 'naranjo', 'arrecife', 'pesca', 'acuatico'].map(k => ({ gen: k + '_1', p: 2.5 })), { id: 'moneda_2', p: 18 }, { id: 'energia_1', p: 17 }, { id: 'caja_sorpresa', p: 10 }, { id: 'cofre_adivino_1', p: 5 }] },
  cofre_3: { cant: 4, tabla: [{ obj: [3, 4], p: 35 }, ...['colmado', 'espresso', 'naranjo', 'arrecife', 'pesca', 'acuatico'].map(k => ({ gen: k + '_2', p: 2.5 })), { id: 'moneda_3', p: 18 }, { id: 'energia_2', p: 22 }, { id: 'caja_sorpresa', p: 10 }, { id: 'cofre_adivino_2', p: 4 }, { id: 'gema_arcoiris', p: 4 }] },
};
// Tareas para arreglar la cafetería: cuestan monedas, dan premios (a la caja de regalos) y ponen un adorno en el local
const TAREAS = [
  { quien: 'mariela',   dice: '¡Este mostrador está muy feo! ¿Lo pintamos?', que: 'Pintar el mostrador', cuesta: 60, xp: 8, premios: ['cofre_1'], deco: 'mostrador' },
  { quien: 'nico',      dice: 'Con unas lucecitas esto se vería precioso de noche.', que: 'Colgar luces', cuesta: 105, xp: 10, premios: ['energia_2'], deco: 'luces' },
  { quien: 'dona_ines', dice: 'Mija, ese toldo está desteñido. Pongamos uno alegre.', que: 'Toldo nuevo', cuesta: 150, xp: 12, premios: ['cofre_1', 'caja_sorpresa'], deco: 'toldo' },
  { quien: 'mariela',   dice: '¿Y si ponemos matas a los lados del mostrador?', que: 'Poner plantas', cuesta: 210, xp: 15, premios: ['cofre_2'], deco: 'plantas' },
  { quien: 'nico',      dice: '¡Hace falta un letrero! Que todo el mundo sepa dónde está lo bueno.', que: 'Letrero nuevo', cuesta: 270, xp: 18, premios: ['energia_3'], deco: 'letrero' },
  { quien: 'dona_ines', dice: 'Unas banderitas de colores, como en las fiestas del pueblo.', que: 'Banderitas', cuesta: 360, xp: 22, premios: ['cofre_2', 'moneda_3'], deco: 'banderitas' },
  { quien: 'mariela',   dice: '¡Unos globos de colores para que todo el mundo se fije!', que: 'Globos', cuesta: 450, xp: 26, premios: ['cofre_3'], deco: 'globos' },
  { quien: 'nico',      dice: 'Una pizarrita con el menú del día y quedamos listos.', que: 'Pizarra del menú', cuesta: 600, xp: 30, premios: ['cofre_3', 'energia_3'], deco: 'pizarra' },
  { quien: 'nina',      dice: '¡Quiero un gatito en la cafetería! Le pondremos Canela.', que: 'Adoptar a Canela', cuesta: 750, xp: 32, premios: ['cofre_2', 'caja_sorpresa'], deco: 'gato' },
  { quien: 'cliente_2', dice: 'Un radiecito con bachata y esto se llena, mija.', que: 'Radio con música', cuesta: 960, xp: 34, premios: ['energia_3'], deco: 'radio' },
  { quien: 'capitan',   dice: 'Traje conchas del mar para adornar el mostrador.', que: 'Conchas en el mostrador', cuesta: 1200, xp: 36, premios: ['cofre_3'], deco: 'conchas' },
  { quien: 'cliente_1', dice: 'Una sombrilla de playa, que la gente quiere sentarse a la sombra.', que: 'Sombrilla de playa', cuesta: 1440, xp: 38, premios: ['cofre_2', 'moneda_3'], deco: 'sombrilla' },
  { quien: 'christian', dice: 'Una campanita en el mostrador, para que sepas cuando llega alguien.', que: 'Campanita', cuesta: 1710, xp: 40, premios: ['cofre_3', 'energia_2'], deco: 'campana' },
  { quien: 'nina',      dice: '¡Una piñata! Así parece fiesta todos los días.', que: 'Piñata', cuesta: 2010, xp: 42, premios: ['caja_sorpresa', 'caja_sorpresa', 'energia_3'], deco: 'pinata' },
  { quien: 'capitan',   dice: 'Todo negocio frente al mar necesita su salvavidas.', que: 'Salvavidas', cuesta: 2340, xp: 44, premios: ['cofre_3'], diamantes: 4, deco: 'salvavidas' },
  { quien: 'cliente_1', dice: 'Unas flores de cayena le dan alegría a cualquiera.', que: 'Flores de cayena', cuesta: 2700, xp: 46, premios: ['cofre_3', 'moneda_4'], deco: 'flores' },
  { quien: 'cliente_2', dice: 'Mi guitarra vieja se vería bonita ahí, al lado del letrero.', que: 'Guitarra de Don Pedro', cuesta: 3090, xp: 48, premios: ['cofre_3', 'energia_3'], diamantes: 4, deco: 'guitarra' },
  { quien: 'christian', dice: '¡Una palmera! Para que se sienta el Caribe de verdad.', que: 'Palmera', cuesta: 3510, xp: 50, premios: ['cofre_3', 'energia_4'], diamantes: 5, deco: 'palmera' },
  { quien: 'capitan',   dice: 'Si les dejas pancito, las gaviotas vienen solas.', que: 'Gaviotas', cuesta: 3960, xp: 55, premios: ['cofre_3', 'cofre_3'], diamantes: 6, deco: 'gaviotas' },
  // La Terraza de la Pérgola (zona 2): sus tareas siguen a las del comedor. La primera arregla el piso
  { zona: 'terraza', quien: 'mariela',   dice: '¡Mira esas losas! Vamos a dejar la terraza como nueva.', que: 'Arreglar la terraza', cuesta: 4200, xp: 58, premios: ['cofre_3', 'energia_3'], diamantes: 4, deco: 'terraza_piso' },
  { zona: 'terraza', quien: 'dona_ines', dice: 'Una pérgola con trinitarias, mija, para comer a la sombrita.', que: 'Pérgola con trinitarias', cuesta: 4500, xp: 60, premios: ['cofre_3', 'caja_sorpresa'], diamantes: 4, deco: 'terraza_pergola' },
  { zona: 'terraza', quien: 'laura',     dice: 'Unas mesitas aquí afuera, con la brisa del mar…', que: 'Mesas con sillas', cuesta: 4800, xp: 62, premios: ['cofre_3', 'moneda_4'], diamantes: 4, deco: 'terraza_mesas' },
  { zona: 'terraza', quien: 'nico',      dice: 'Con unos faroles, la terraza de noche va a ser otra cosa.', que: 'Faroles', cuesta: 5100, xp: 64, premios: ['cofre_3', 'energia_3'], diamantes: 5, deco: 'terraza_faroles' },
  { zona: 'terraza', quien: 'cliente_2', dice: 'Unas mecedoras para coger fresco después del almuerzo.', que: 'Mecedoras', cuesta: 5400, xp: 66, premios: ['cofre_3', 'caja_sorpresa'], diamantes: 5, deco: 'terraza_mecedoras' },
  { zona: 'terraza', quien: 'cliente_1', dice: 'Unas tinajas con matas, como en la casa de mi abuela.', que: 'Tinajas con matas', cuesta: 5800, xp: 68, premios: ['cofre_3', 'energia_4'], diamantes: 5, deco: 'terraza_tinajas' },
  { zona: 'terraza', quien: 'christian', dice: '¡Una barra de jugos! Chinola, lechosa y limonada bien fría.', que: 'Barra de jugos', cuesta: 6200, xp: 70, premios: ['cofre_3', 'moneda_4'], diamantes: 6, deco: 'terraza_barra' },
  { zona: 'terraza', quien: 'capitan',   dice: 'Un banco con cojines para esperar mesa mirando el mar.', que: 'Banco con cojines', cuesta: 6600, xp: 72, premios: ['cofre_3', 'cofre_3'], diamantes: 6, deco: 'terraza_banco' },
];
// Zonas nuevas del mundo (casa de campo). El comedor es el salón de siempre (las tareas sin «zona»).
// Cada zona se ve ROTA desde el principio y se arregla con sus tareas de arriba (las que dicen su «zona», en orden).
// u, v: su piso en la cuadrícula del salón. caja: dónde va su dibujo [x, y, ancho, alto] en px del mundo.
// Dibujos: mundo_<zona>_base y mundo_<zona>_base_rota. ChatGPT los dibuja sobre la plantilla de la zona y
// taller/guia-mundo/fuente/poner_zona.py los prepara y dice su caja (así caen justo en su sitio).
const ZONAS = [
  { id: 'terraza', nombre: 'La Terraza de la Pérgola', u: [13.5, 21.5], v: [0, 11], caja: [434.5, 552, 591.7, 343.5] },
];
// Piezas de las zonas: dónde se paran [u, v] (una o varias; el dibujo va con la base ahí, centrado) y cómo se ven mientras
// no llegue su dibujo (emoji y su tamaño).
// Con dibujo: mundo_<pieza>_0, _1 y _2 (las 3 versiones que se eligen; ancho en px del mundo) y, si hay, mundo_<pieza>_antes
// (lo que se ve antes de la tarea). fondo: la tarea arregla el piso de la zona. mesitas: sin dibujo propio, usa la mesita del salón.
// Terraza: la escalera está en el borde de adelante a la izquierda (u 15,5 a 18,3, v 11): ahí no va nada.
const PIEZAS = {
  terraza_piso: { fondo: true },
  terraza_pergola: { en: [[17.6, 4.6]], ancho: 240, emo: '🌺', tam: 54 },  // en medio de las 4 mesas (las cubre)
  terraza_mesas: { en: [[16.4, 3.4], [18.8, 3.4], [16.4, 5.8], [18.8, 5.8]], ancho: 70, mesitas: true },
  terraza_faroles: { en: [[14.1, 0.6], [21, 0.6], [14.1, 10.5], [21, 10.5]], ancho: 34, emo: '🏮', tam: 26 },  // en las 4 esquinas
  terraza_mecedoras: { en: [[21, 2.6], [21, 4.8]], ancho: 60, emo: '🪑', tam: 40 },
  terraza_tinajas: { en: [[14.2, 5.4], [18.9, 10.5]], ancho: 50, emo: '🪴', tam: 46 },
  terraza_barra: { en: [[20.3, 8.3]], ancho: 110, emo: '🍹', tam: 48 },
  terraza_banco: { en: [[17.6, 0.7]], ancho: 110, emo: '🛋️', tam: 42 },
};
// Nombres de los adornos (para las tareas de renovar)
const DECO_NOMBRE = { mostrador: 'el mostrador', luces: 'las luces', toldo: 'el toldo', plantas: 'las plantas', letrero: 'el letrero', banderitas: 'las banderitas', globos: 'los globos', pizarra: 'la pizarra',
  gato: 'la camita de Canela', radio: 'el radio', conchas: 'las conchas', sombrilla: 'la sombrilla', campana: 'la campanita', pinata: 'la piñata', salvavidas: 'el salvavidas', flores: 'las flores',
  guitarra: 'la guitarra', palmera: 'la palmera', gaviotas: 'el rincón de las gaviotas',
  terraza_pergola: 'la pérgola', terraza_mesas: 'las mesas de la terraza', terraza_faroles: 'los faroles', terraza_mecedoras: 'las mecedoras',
  terraza_tinajas: 'las tinajas', terraza_barra: 'la barra de jugos', terraza_banco: 'el banco de la terraza' };
// Cuando se acaban las tareas, siguen las de renovar adornos (nunca se acaban; cada una cuesta un poco más). Se cuentan en S.renov
const RENOVAR_DICE = ['¿Le damos una pintadita a {x}? Ya le hace falta.', 'Vamos a ponerle un color nuevo a {x}, para variar.', 'Mija, hay que darle cariño a {x}.', '¿Qué tal si renovamos {x}? Quedaría precioso.'];
const RENOVAR_PREMIOS = [['cofre_3'], ['cofre_2', 'energia_3'], ['caja_sorpresa', 'moneda_4'], ['cofre_3', 'energia_2']];
function tareaActual() {
  if (S.tarea < TAREAS.length) return TAREAS[S.tarea];
  const n = S.renov, decos = TAREAS.filter(t => !PIEZAS[t.deco]?.fondo).map(t => t.deco), x = decos[n % decos.length];
  const quien = CLIENTES[(n * 3 + 1) % CLIENTES.length], dice = RENOVAR_DICE[n % RENOVAR_DICE.length].replace('{x}', DECO_NOMBRE[x]).replace(' a el ', ' al ');
  return { quien: quien.id, dice: dice.charAt(0).toUpperCase() + dice.slice(1), que: 'Renovar ' + DECO_NOMBRE[x], cuesta: Math.min(12000, 4500 + n * 450), xp: 55 + n * 2,
    premios: RENOVAR_PREMIOS[n % RENOVAR_PREMIOS.length], diamantes: 3, deco: x, renovar: true };
}
// Cada tarea llena un pedazo de la barra del día; al llenarla, un cofre dorado
const TAREAS_POR_DIA = 4;
// Los generadores aparecen uno a uno: con qué nivel de jugadora llega cada uno (al empezar solo colmado y espresso)
const GEN_DESDE = { colmado: 1, espresso: 1, naranjo: 3, arrecife: 5, pesca: 7, acuatico: 9 };
// Cadenas que ya puede pedir un cliente: las de los generadores que ya llegaron (o que ya tiene en el tablero o la caja)
function tiposAbiertos() {
  const tiene = new Set([...S.b, ...S.regalos].filter(o => o && o.t === 'gen').map(o => o.id.split('_')[0]));
  return Object.keys(GEN_DESDE).filter(k => GEN_DESDE[k] <= S.nivel || tiene.has(k));
}
const cadenasDe = k => [...new Set(GEN_UNE[k].da.map(s => s.split('_')[0]))];
const cadenasAbiertas = () => [...new Set(tiposAbiertos().flatMap(cadenasDe))].filter(c => CADENAS[c]);
// Regalos de cada nivel nuevo (van a la caja de regalos; la energía se suma directo)
function regalosDeNivel(nv, dar = false) {
  // Más reto (v2.39): un cofre y una pieza por nivel; el cofre regalo cada 2 niveles, el adivino cada 4 y la gema cada 5
  const r = [{ t: 'esp', id: nv < 4 ? 'cofre_1' : nv < 8 ? 'cofre_2' : 'cofre_3' }];
  if (nv % 2 === 0) r.unshift({ t: 'esp', id: 'regalo_1' });
  // Generador nuevo en los niveles de GEN_DESDE; si no, una pieza de uno de los que ya tiene (más grande mientras más nivel)
  const nuevo = Object.keys(GEN_DESDE).find(k => GEN_DESDE[k] === nv && nv > 1);
  if (nuevo) r.push({ t: 'gen', id: nuevo + '_4' });
  else { const ab = Object.keys(GEN_DESDE).filter(k => GEN_DESDE[k] <= nv); r.push({ t: 'gen', id: ab[nv % ab.length] + '_' + (nv < 3 ? 1 : nv < 8 ? 2 : nv < 14 ? 3 : 4) }); }
  if (nv % 4 === 0) r.push({ t: 'esp', id: nv < 8 ? 'cofre_adivino_1' : 'cofre_adivino_2' });
  if (nv % 5 === 0) r.push({ t: 'esp', id: 'gema_arcoiris' });
  return r;
}
const CLIENTES = [
  { id: 'mariela',   nombre: 'Mariela',       emo: '👩🏾‍🦱' },
  { id: 'nico',      nombre: 'Nico',          emo: '👦🏽' },
  { id: 'dona_ines', nombre: 'Doña Inés',     emo: '👵🏽' },
  { id: 'nina',      nombre: 'Sofi',          emo: '👧🏽' },
  { id: 'cliente_1', nombre: 'Tía Rosa',      emo: '👩🏽‍🦱' },
  { id: 'cliente_2', nombre: 'Don Pedro',     emo: '👨🏾‍🦳' },
  { id: 'capitan',   nombre: 'Capitán Beto',  emo: '🧔🏽' },
  { id: 'christian', nombre: 'Christian',     emo: '👨🏽‍🦱' },
  // Nuevas (dic 2026): siempre se agregan al final, así los pedidos guardados no cambian de cliente.
  // cara: achica el busto (1 = igual) cuando el dibujo viene más de cerca, así todas las caras se ven del mismo tamaño
  { id: 'yaneth',    nombre: 'Yaneth',        emo: '👩🏽‍🦱' },
  { id: 'fiorella',  nombre: 'Fiorella',      emo: '👩🏽' },
  { id: 'laura',     nombre: 'Laura Valeria', emo: '👩🏻' },
  { id: 'gabriella', nombre: 'Gabriella',     emo: '👱🏽‍♀️' },
  { id: 'sasha',     nombre: 'Sasha',         emo: '👩🏽' },
];
const JUGADORA = { id: 'jugadora', nombre: 'Majo', emo: '👩🏽' };
// Tablero de 7 × 9 en todos los aparatos (antes el iPad tenía 8 × 8: esas partidas se pasan solas en cambiarTablero).
// TABLETA se decide por el aparato (no por la ventana): así al girar el iPad nada se reacomoda
const TABLETA = Math.min(screen.width, screen.height) >= 700;
document.documentElement.classList.toggle('tableta', TABLETA);
const COLS = 7, FILAS = 9;
const rc = (r, c) => r * COLS + c;  // número de casilla según fila y columna
const ENERGIA_MAX = 100;
const SEGUNDOS_POR_ENERGIA = 60;   // 1 de energía por minuto (gratis): se llena en 1 h 40 min
const PRECIO_ENERGIA = 20;         // la tienda vende 20 de energía (en monedas cuesta 40, y sube con cada compra del día)
// Energía y diamantes que regala cada nivel nuevo (antes 50 y 3: sobraba mucho y el juego era muy fácil)
const ENERGIA_POR_NIVEL = 15, DIAMANTES_POR_NIVEL = 2;
// Los generadores sueltan más de lo que piden los clientes en la fila: cada cadena pedida pesa esto (1 = parejo)
const PEDIDO_PESA = 3;
const maxNivel = c => CADENAS[c].niveles.length;
// Casillas libres al empezar (el resto del tablero está tapado)
const ZONA_INICIAL = [3, 4, 5].flatMap(r => [1, 2, 3, 4, 5].map(c => rc(r, c)));
// Guía para la primera partida (false = apagada)
const GUIA_ACTIVA = false;
const GUIA = [
  { txt: '¡Bienvenida a tu cafetería! ☕<br>Toca la <b>máquina de café</b> para sacar café.', espera: 'genera', marca: 'espresso_4' },
  { txt: '¡Eso! Ahora <b>arrastra un grano encima del otro</b> para unirlos.', espera: 'une' },
  { txt: 'Tía Rosa quiere un <b>puñado de granos</b>.<br>Toca <b>¡Servir!</b> arriba.', espera: 'sirve' },
  { txt: 'Lo <b>envuelto</b> se saca poniendo uno igual encima. Las <b>cajas</b> se abren cuando liberas lo que tienen al lado.', espera: 'ok' },
];
// Tienda: lo que se compra con monedas o diamantes (lo que no es energía llega a la caja de regalos)
const TIENDA = [
  // La energía sube de precio con cada compra del mismo día; al día siguiente vuelve al primero
  { energia: PRECIO_ENERGIA, monedas: PRECIO_ENERGIA, escalera: [40, 80, 150, 250, 400, 600] },
  { energia: 120, diamantes: 5, escalera: [5, 10, 20, 40] },
  { id: 'caja_sorpresa', diamantes: 4 },
  { id: 'cofre_1', monedas: 300 },
  { id: 'cofre_2', diamantes: 8 },
  { id: 'cofre_3', diamantes: 15 },
  { id: 'cofre_adivino_1', diamantes: 6 },
  { id: 'gema_arcoiris', diamantes: 10 },
  // Uno gratis al día, el de energía una vez al día, y los dos grandes cuando quiera
  { id: 'cofre_sencillo', gratis: true, porDia: 1 },
  { id: 'cofre_energia', diamantes: 10, porDia: 1 },
  { id: 'cofre_lazo', diamantes: 15 },
  { id: 'cofre_girasol', diamantes: 25 },
];
// ====================================================================================
