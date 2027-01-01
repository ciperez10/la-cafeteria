// La Cafetería: datos del juego. Para agregar, quitar o cambiar objetos, clientes, metas, tienda, pase o tareas, se toca solo este archivo.
// ================= CONFIGURACIÓN (aquí se cambian nombres y dibujos) =================
// Versión del juego (se ve abajo en Perfil y Ajustes). Súbela en cada cambio que se publique.
const VERSION = '4.50 · 1 ene 2027';
// Nube: dirección del servidor que guarda las partidas con correo y clave (carpeta Juego Cafeteria-nube).
// Vacía = sin nube (se oculta el acceso a la cuenta en Ajustes)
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
    ['Jarrita de infusión','🫗'],['Tetera de cristal','🫖'],['Tetera con dos tazas','🫖'] ]},
  flotador: { nombre: 'flotadores', niveles: [
    ['Patito de goma','🦆'],['Patito con sombrero','🦆'],['Aro rojo y blanco','🛟'],['Aro blanco y fucsia','🛟'],['Aro arcoíris','🛟'],
    ['Flotador de sirena','🧜‍♀️'],['Flotador de patito','🦆'],['Flotador de unicornio','🦄'],['Flotador de flamenco','🦩'],
    ['Flotador de pavo real','🦚'],['Flotador de dragón','🐉'] ]},
  concha: { nombre: 'conchas', niveles: [
    ['Almeja marfil','🐚'],['Concha nacarada','🐚'],['Vieira coral','🐚'],['Concha moteada','🐚'],['Caracol dorado','🐚'],
    ['Nautilo a rayas','🐚'],['Caracola espinosa','🐚'],['Caracola de labio rosa','🐚'],['Espiral con espinas','🐚'],
    ['Caracola de borde blanco','🐚'],['Concha con estrella','⭐'],['Concha con perla','🦪'] ]},
  mariscos: { nombre: 'pescados y mariscos', niveles: [
    ['Rodaja de salmón','🍣'],['Lomo de pescado asado','🐟'],['Pescado con limón','🐟'],['Pescado con guarnición','🐟'],
    ['Pasta con camarones','🍤'],['Camarones y mejillones','🍤'],['Mariscos en media concha','🦪'],['Cangrejo con salsa','🦀'],
    ['Cola de langosta','🦞'],['Mariscada de dos pisos','🦞'] ]},
  // La comida de la perrita (v3.19): la da la Bolsa de croquetas; los clientes no la piden (no está en GEN_DESDE)
  perro: { nombre: 'comida de perrito', niveles: [
    ['Croquetas sueltas','🟤'],['Puñado de croquetas','🥣'],['Platito de croquetas','🍽️'],['Tazón con huesito','🦴'],
    ['Galletita de hueso','🍪'],['Cupcake perruno','🧁'],['Pastel perruno','🎂'] ]},
  buceo: { nombre: 'buceo', niveles: [
    ['Lentes de natación','🥽'],['Máscara con snorkel','🤿'],['Chaleco de buceo','🦺'],['Guantes de buceo','🧤'],
    ['Aletas de buceo','🩴'],['Tanque de aire','🧯'],['Tanques dobles','🧯'] ]},
};
// Generadores que crecen uniendo 2 iguales. Antes del nivel «desde» solo se unen; en «desde»
// producen las primeras «inicio» cosas de la lista «da», y cada nivel siguiente agrega la próxima.
// «cuantos» (opcional) dice a mano cuántas cosas de «da» produce cada nivel, empezando en «desde».
// Ningún generador suelta energía, cajas sorpresa ni monedas (v2.83): solo sus comidas.
const GEN_UNE = {
  // Colmado (v2.82): harina/pan y papas. Nivel 4: nivel 1 de las dos; 5 y 6: niveles 1 y 2 de las dos;
  // 7 y 8: hasta el 3; 9 y 10: hasta el 4 (lo más bajo sale más seguido)
  colmado: { desde: 4, cuantos: [2, 4, 4, 6, 6, 8, 8], da: ['pan_1', 'papas_1', 'pan_2', 'papas_2', 'pan_3', 'papas_3', 'pan_4', 'papas_4'], niveles: [
    ['Funda doblada','📄'],['Funda enrollada','🛍️'],['Funda con asas','👜'],['Funda con verduras','🥬'],['Canasta con funda','🧺'],
    ['Canasta con leche','🧺'],['Canasta de verduras','🧺'],['Carrito pequeño','🛒'],['Carrito lleno','🛒'],['Carrito mayorista','🛒'] ]},
  espresso: { desde: 4, inicio: 2, da: ['cafe_1', 'tefrio_1', 'cafe_2', 'tefrio_2', 'cafe_3', 'tefrio_3', 'cafe_4'], niveles: [
    ['Granos de café','🫘'],['Saco de café','🛍️'],['Molino manual','⚙️'],['Jarra con taza','☕'],['Jarra con tapa','☕'],
    ['Jarra y lechera','🥛'],['Cafetera de goteo','☕'],['Cafetera con dos tazas','☕'],['Máquina de espresso','☕'] ]},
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
  // La Bolsa de croquetas (v3.19): desde v3.21 vive en la cocina de la perrita (js/mascota.js), no en el tablero
  croquetas: { desde: 1, cuantos: [1, 2, 3, 3, 4], da: ['perro_1', 'perro_2', 'perro_3', 'perro_4'], niveles: [
    ['Bolsita de croquetas','🦴'],['Bolsa de croquetas','🛍️'],['Saco de croquetas','💼'],['Saco con lazo','🎀'],['Despensa perruna','🏠'] ]},
  acuatico: { desde: 4, inicio: 2, da: ['flotador_1', 'buceo_1', 'flotador_2', 'buceo_2', 'flotador_3', 'buceo_3', 'flotador_4', 'buceo_4'], niveles: [
    ['Cesto vacío','🧺'],['Canasta con lentes','🥽'],['Bolso de playa','👜'],['Bolso con aletas','🩴'],['Bolso con patito','🦆'],
    ['Carrito de playa','🏖️'],['Carrito con flotador','🛟'],['Carrito con flotadores','🛟'],['Carrito acuático lleno','🛟'],['Estación acuática','🏖️'] ]},
};
const GENERADORES = {};
// Arma colmado_1…colmado_10, etc. Cada cadena que da recibe la misma parte; dentro de ella, lo más bajo sale más
Object.entries(GEN_UNE).forEach(([k, g]) => g.niveles.forEach(([nombre, emo], i) => {
  const n = i + 1, cuantas = n < g.desde ? 0 : g.cuantos ? g.cuantos[n - g.desde] : g.inicio + n - g.desde;
  const lista = g.da.slice(0, cuantas).map(s => { const [c, l] = s.split('_'); return { c, l: +l }; });
  const cadenas = [...new Set(lista.map(x => x.c))];
  const tabla = lista.map(x => {
    const de = lista.filter(y => y.c === x.c), m = Math.max(...de.map(y => y.l)), tot = de.reduce((s, y) => s + m - y.l + 1, 0);
    return { c: x.c, obj: [x.l, x.l], p: 100 / cadenas.length * (m - x.l + 1) / tot };
  });
  GENERADORES[`${k}_${n}`] = { nombre, emo, une: n < g.niveles.length ? `${k}_${n + 1}` : undefined, produce: tabla.length ? tabla : undefined };
}));
const GEN_NIVEL_MAX = 5;   // solo para pasar las partidas muy viejas (leerPartida() en js/partida.js)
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
// Monedas que paga cada comida según su nivel. v3.78: la segunda parte sigue lo que cuesta hacerla (el doble por nivel); antes una de nivel 8 pagaba,
// por cada energía, cuatro veces menos que una de nivel 4 y lo difícil no valía la pena
const MONEDAS_COMIDA = l => .5 * Math.pow(l, 1.7) + .105 * Math.pow(2, l - 1);   // v3.81: la mitad (antes 1,05 y 0,22)
// Diamantes que paga cada comida: solo las de nivel 9 en adelante. El reto da además el suyo
const DIAMANTES_COMIDA = l => l >= 9 ? l - 8 : 0;   // v3.81: antes desde la 8
// Pedido especial: desde este nivel, 1 de cada 4 clientes pide algo más alto de lo normal y paga diamantes
const ESPECIAL_DESDE = 6;
// ---------- Dificultad: que no sea ni muy fácil ni imposible ----------
// Cada pedido cuesta cierta energía en armarse (aprox.). Hay 3 tipos:
//   fácil  = victoria rápida (siempre hay al menos uno en la fila)
//   normal = lo de todos los días
//   reto   = cuesta más, su bandeja brilla y paga RETO_PAGA (desde ESPECIAL_DESDE)
// Rangos de energía por pedido según el nivel de la jugadora. Ningún pedido de la fila pasa de TOPE_PEDIDO: una barra entera, y solo en los niveles altos.
// v3.78 (el dueño: «hay que hacer más difícil mi juego y nivelar mejor»): el fácil casi no cambia (siempre hay una victoria rápida), el normal sube
// un poco y el reto se separa de verdad, así hay subidas y bajadas en vez de pedidos todos parecidos
const DIFICULTAD = [
  { desde: 1,  facil: [2, 5],   normal: [4, 10],  reto: [9, 16] },
  { desde: 5,  facil: [3, 8],   normal: [8, 18],  reto: [16, 28] },
  { desde: 10, facil: [5, 12],  normal: [13, 28], reto: [28, 48] },
  { desde: 14, facil: [6, 14],  normal: [15, 32], reto: [34, 58] },
  { desde: 18, facil: [7, 16],  normal: [17, 37], reto: [42, 70] },
  { desde: 25, facil: [8, 18],  normal: [19, 41], reto: [50, 82] },
  { desde: 32, facil: [9, 19],  normal: [21, 45], reto: [58, 92] },
  { desde: 40, facil: [10, 20], normal: [22, 47], reto: [64, 100] },
];
const TOPE_PEDIDO = nv => nv < 14 ? 50 : nv < 18 ? 60 : nv < 25 ? 70 : nv < 32 ? 85 : 100;
const MEZCLA = { facil: 30, normal: 52, reto: 18 };  // de cada 100 pedidos nuevos, cuántos de cada tipo
const RETO_PAGA = { monedas: 1.3, xp: 1.5, diamantes: 1 };   // v3.78: antes 1,25 de monedas y la misma experiencia
// Cuánto rinde un toque al generador (en piezas de nivel 1): crece con el nivel porque los generadores crecen. Hasta v3.76 se quedaba en 2,2 desde el
// nivel 17, pero un naranjo, un arrecife o una pesca de nivel 8 rinden 3,8: los pedidos de los niveles altos salían más fáciles de lo que decía la tabla
const RINDE_TOQUE = nv => nv < 18 ? 1 + nv * 0.07 : Math.min(3.2, 2.2 + (nv - 17) * .025);
// ---------- El gran encargo (v3.78): algo grande que perseguir en cada nivel ----------
// Desde ENCARGO.desde, cada nivel trae un cliente de más que pide algo muy alto, de lo que nadie pide todos los días. No tiene reloj, no ocupa el puesto de otro
// y no hace falta para subir de nivel: se va haciendo con lo que sobra. Nunca hay dos a la vez; si se sube de nivel sin terminarlo, se queda esperando.
// platos: qué pide en cada nivel, empezando por `desde` (después del último, vuelven a salir los 10 de más arriba). Suben y bajan a propósito: los de los
// niveles redondos son los más grandes. paga: por cada energía que cuesta; xp: qué parte del nivel da
const ENCARGO = {
  desde: 16, paga: { monedas: 1.1, diamantes: 1 / 120, minimo: 1 }, xp: .2, gotas: 40, resenas: 3,
  platos: ['pan_8', 'mariscos_8', 'cafe_9', 'concha_9', 'pan_10',
    'flotador_9', 'cafe_8 mariscos_8', 'cafe_10', 'mariscos_9', 'concha_10', 'pan_9 flotador_8', 'flotador_10', 'concha_8 cafe_9', 'mariscos_10', 'pan_11',
    'mariscos_9 cafe_8', 'concha_10 pan_8', 'cafe_11', 'flotador_9 pan_9', 'concha_11', 'cafe_10 mariscos_8', 'flotador_11', 'pan_10 concha_9', 'mariscos_10 cafe_9', 'pan_12',
    'flotador_10 cafe_8', 'cafe_11', 'concha_10 mariscos_9', 'pan_11', 'cafe_12', 'flotador_10 pan_10', 'concha_11', 'mariscos_10 cafe_10', 'flotador_11', 'concha_12'],
};
const encargoDeNivel = nv => { const P = ENCARGO.platos, k = nv - ENCARGO.desde; return k < 0 ? [] : P[k < P.length ? k : P.length - 10 + (k - P.length) % 10].split(' ').map(x => { const [c, l] = x.split('_'); return { c, l: +l }; }); };
// ---------- El antojo (v3.78): una sorpresa por terminar una comida ----------
// Si unes hasta la última comida de una cadena y nadie la estaba pidiendo, entra alguien que la quiere y paga un poco más. Como mucho uno cada `horas`
const ANTOJO = { desde: 17, horas: 3, paga: 1.4 };
// Propina sorpresa: de vez en cuando, al servir, el cliente deja algo extra (otra vez sus monedas, PROPINA_ENERGIA o un diamante)
const PROPINA_PROB = 0.06, PROPINA_ENERGIA = 'energia_1';
// Ritmo del juego: experiencia que pide cada nivel para pasar al siguiente (se gana sirviendo pedidos y con las tareas). Súbelo para que sea más lento.
// v3.78, medido con herramientas/simular.js para quien juega 4 veces al día: el 10 llega en 2 días, el 20 en unas 2 semanas, el 40 en menos de 3 meses, y desde el 20
// cada nivel dura de 2 a 5 días (antes se iban alargando sin parar: el 40 duraba 13 días y el 50, 23)
const CARITAS_POR_NIVEL = n => Math.round(n < 18 ? 6 + 4 * n + n * n + Math.pow(n, 3.2) / 150 : 421 + 50 * Math.pow(n - 17, .65));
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
const FELIZ_MINUTOS = 10, FELIZ_ENERGIA = 1;   // por cada cosa del pedido (v3.42: antes 5; hasta v3.65, 2). v3.81: 10 minutos, antes 20
// Ronda de reseñas 😊 (desde RESENA_DESDE): algunos pedidos traen reseñas (la carita morada en sus premios). Se llenan en el botón de la carita.
// Al llenar la ronda se cobra cuando quieras: trae cosas de lo que piden los clientes en ese momento (llegan a la caja de regalos).
// Cada ronda pide 1 reseña más (de 6 a 12) y trae 1 cosa más (de 7 a 12). Cada 3.ª ronda es súper: si se llena a tiempo, trae 60 % más.
const RESENA_DESDE = 4;
const RESENA_PROB = { facil: .3, normal: .45, reto: 1 }, RESENA_CANT = { facil: 1, normal: 1, reto: 2 };
const RESENA_META = r => Math.min(12, 6 + r);
const RESENA_PREMIO = r => Math.min(12, 7 + r);
const RESENA_SUPER = { cada: 3, minutos: 120, extra: 1.6 };
// Cliente con prisa ⏰ (desde PRISA_DESDE): a veces llega uno con reloj (uno a la vez). Paga más y trae 2 reseñas; si se acaba el tiempo, se va.
const PRISA_DESDE = 11, PRISA_PROB = .12, PRISA_MIN = [60, 90], PRISA_PAGA = { monedas: 1.5, diamantes: 0, resenas: 2 };
// Minijuego «Tesoros de la marea»: dura MINI_DIAS y vuelve a empezar. Una sola serie (los flotadores) en 4 fases:
// cada fase pide un flotador más alto (llave); lo que sobra pasa a la reserva 🎒 de la fase siguiente.
// En pausa hasta rediseñar cada evento. Sus partidas permanecen guardadas.
const EVENTOS_EXTRA = { marea:false, ruleta:true, calendario:false, festival:false, horno:true, sellos:false, ofertas:false };
const MINI_DESDE = 2, MINI_DIAS = 3, MINI_GOTAS_INICIO = 15, MINI_NIVEL2 = .25, MINI_COMPRA = { gotas: 10, diamantes: 3 };
const MINI_SERIE = 'flotador';
// Multiplicador del generador: ×N gasta N gotas y saca de una vez la pieza que valen (×8 = una de nivel 4)
const MINI_MULTI = [1, 2, 4, 8];
// Gotas que trae cada pedido: 1 por cada 8 de energía que cuesta armarlo (se ven en la tarjeta del cliente). v3.78: antes eran 1, 2 o 3 según el tipo
// y, como en los niveles altos se sirven menos pedidos, desde el 20 Tesoros no se podía terminar en sus 3 días. También son los puntos de los eventos de servir
const GOTAS_PEDIDO = e => Math.max(1, Math.round(e / 8));
// Cada fase: llave = nivel del flotador que la abre; en la arena salen sus cosas propias (extra); atrapadas = niveles de las piezas medio enterradas
const MINI_FASES = [
  { llave: 4, gen: 'acuatico_4', extra: [],                                   atrapadas: [1, 2, 2],    premio: { energia: 4, monedas: 15 } },
  { llave: 5, gen: 'acuatico_5', extra: ['moneda_1', 'moneda_1', 'moneda_2'], atrapadas: [2, 3, 3],    premio: { monedas: 20, gotas: 10, id: 'cofre_sencillo' } },
  { llave: 6, gen: 'acuatico_6', extra: ['energia_1', 'moneda_2', 'cofre_1'], atrapadas: [3, 3, 4],    premio: { energia: 6, monedas: 20 } },
  { llave: 8, gen: 'acuatico_7', extra: ['diamante_1', 'moneda_3', 'gema_arcoiris'], atrapadas: [4, 5, 5, 6], premio: { id: 'cofre_lazo', diamantes: 1, feliz: true } },
];
// Segunda colección: las conchas. Al unir un flotador de nivel 3 o más, a veces sale una concha; se unen hasta la Concha con perla.
// MINI_CONCHAS = qué concha es cada paso (de las 12 de la cadena se usan 6)
const MINI_CONCHAS = [1, 2, 4, 6, 9, 12], MINI_CONCHA_PROB = .4, MINI_PERLA = { diamantes: 1, id: 'cofre_dorado' };
// Libro: cada cosa nueva que descubres se cobra una vez
const MINI_LIBRO = (c, k) => c === 'concha' ? { monedas: 5 * k } : { monedas: 2 * k };
// Sellos de la bahía: cada tablero entrega sellos al usar herramientas y descubrir niveles al unir.
// Se conservan los 30 tramos, su coste y los puntos y cobros guardados, también en rutas antiguas.
// Los cinco primeros saltos son de 5 sellos. Cada cinco saltos el coste aumenta en 5.
const META_SELLOS = [0];
for (let i = 1; i < 30; i++) META_SELLOS.push(META_SELLOS[i-1] + 5 * Math.ceil(i / 5));
// Festival de los faroles. Solo usa recursos propios y se renueva con la ruta de sellos.
// Una pieza de la mochila por parada. La energía rosa se recupera cada tres minutos.
const VIAJE_ROSA = { tope:150, costes:[60,60,60,60,60,50,50,100], metas:[60,120,180,240,300,400,500], premio:15 };
// Ruleta de la bahía. Cada boleto guardado equivale a diez fichas de giro.
// Los cupones verdes solo se gastan en el puesto. El anillo exterior es una vista previa.
const RULETA = {
  costes: [1,2,4],
  pesos: [28,21,27,9,9,4,1,1],
  interior: [
    [{cupon:30},{energia:10},{cupon:40},{cupon:50},{guante:2},{energia:20},{id:'cofre_sencillo'},{diamantes:5}],
    [{cupon:45},{energia:15},{cupon:55},{cupon:65},{cupon:80},{energia:45},{id:'caja_elige'},{sobre:1}],
    [{cupon:50},{energia:20},{cupon:70},{cupon:90},{cupon:110},{energia:50},{id:'cofre_lazo'},{id:'caja_elige'}]
  ],
  exterior: [
    [{cupon:40},{energia:20},{cupon:50},{cupon:60},{cupon:70},{energia:40},{diamantes:10},{id:'cofre_dorado'}],
    [{cupon:55},{energia:30},{cupon:65},{cupon:75},{cupon:100},{energia:70},{diamantes:25},{id:'cofre_girasol'}],
    [{cupon:60},{energia:40},{cupon:80},{cupon:110},{cupon:130},{energia:80},{diamantes:25},{sobre:2}]
  ],
  fases: [
    [[50,{id:'cofre_sencillo'}],[100,{energia:50}],[120,{sobre:1}]],
    [[50,{id:'cofre_lazo'}],[100,{energia:50}],[150,{sobre:2}]],
    [[80,{id:'cofre_dorado'}],[140,{energia:75}],[170,{sobre:2}]],
    [[90,{id:'caja_elige'}],[150,{energia:80}],[180,{diamantes:10}]],
    [[110,{id:'cofre_girasol'}],[170,{energia:90}],[200,{sobre:3}]],
    [[120,{id:'cofre_dorado'}],[180,{energia:100}],[220,{diamantes:15}]]
  ],
  final: {id:'cofre_girasol'}
};
const FESTIVAL = { horno: 6, rio: 7, isla: 9, tope: 12, recarga: 3 * 60000, paso: 3, paradasRecarga: [1, 3, 5, 7],
  muelles: [3, 7, 13, 21, 32, 46, 64], giros: [1, 1, 2, 2, 3, 4, 6] };
// El festín de Nani. Cada dibujo se cobra una vez, aunque se vuelva a crear.
const RECETARIO_NANI = {
  final: 100,
  colecciones: [
    ['Postres de la bahía',1,12,{energia:20,guante:4,sobre:1}],
    ['Juguetes de madera',13,21,{energia:80,sobre:1}],
    ['Asados de Majo',22,26,{energia:10,guante:2}],
    ['Regalos de Nani',27,31,{energia:30,guante:2}],
    ['Bolas de nieve',32,36,{energia:30,diamantes:10}]
  ]
};
// Manos al horno. Usos acumulados, guantes de vuelta y muestra VIP sin cobro.
const RUTA_HORNO = [
  [5,1,{ energia:15 }], [10,1,{ diamantes:5 }], [15,1,{ id:'cofre_1' }],
  [20,1,{ id:'caja_sorpresa' }], [25,1,{ energia:50 }], [30,1,{ id:'cofre_adivino_1' }],
  [40,2,{ carta:2 }], [55,2,{ diamantes:15 }], [70,2,{ energia:75 }],
  [90,2,{ id:'cofre_3' }], [115,3,{ carta:3 }], [145,3,{ energia:100 }]
].map(([meta,guante,vip]) => ({ meta, premio:{ guante }, vip }));
const RAYOS_RUTA = { premio: { viaje: 1 }, vip: { viaje: 3 } };   // el VIP es una vista previa
const PASE_DIAS = 14, PASE_COSTO = nv => Math.min(80, 30 + 5 * nv), PASE_ANTES = 25;
// Cada casilla muestra y paga una sola cosa. Los alimentos ayudan a preparar pedidos
// de las dos cadenas iniciales. A partir de la mitad llegan las gemas y al final, las cartas.
function premioSellos(n, vip) {
  if (n === 30) return { id: vip ? 'regalo_3' : 'cofre_girasol' };
  if (n % 10 === 0) return { id: vip ? 'cofre_girasol' : 'cofre_dorado' };
  if (n % 5 === 0) return { id: n >= 15 ? (vip ? 'cofre_girasol' : 'cofre_lazo') : (vip ? 'cofre_lazo' : 'cofre_sencillo') };
  if ([21, 22, 24, 26, 27, 29].includes(n)) return { carta: vip ? 3 : 1 };
  if ([16, 19, 23, 28].includes(n)) return { diamantes: vip ? 4 : 1 };
  if (n % 2 === 0) return { comida: { c: n % 4 ? 'pan' : 'cafe', l: 4 + Math.floor(n / 8) + (vip ? 2 : 0) } };
  return { energia: (2 + Math.ceil(n / 6)) * (vip ? 3 : 1) };
}
const PASE = Array.from({ length: 30 }, (_, k) => premioSellos(k + 1, false));
const PASE_VIP = Array.from({ length: 30 }, (_, k) => premioSellos(k + 1, true));   // solo vista previa
// Metas del día: cada día salen 5 (servir y unir siempre, las otras 3 al azar); crecen con el nivel.
// Cada meta cumplida se paga sola (v3.60: baja un letrerito y el premio vuela a su contador); con las 5 llegan el cofre y la hora feliz
const METAS = {
  servir:  { txt: n => `Sirve ${n} pedidos`,              pic: ['cafe_8', '☕'],          meta: nv => Math.min(18, 4 + Math.floor(nv / 2)),           premio: { monedas: 15 } },
  unir:    { txt: n => `Haz ${n} uniones`,                pic: ['boton_batidor', '🥄'],   meta: nv => Math.min(150, 20 + nv * 5),                     premio: { monedas: 10 } },
  generar: { txt: n => `Genera ${n} cosas`,           pic: ['espresso_9', '☕'],       meta: nv => Math.min(200, 30 + nv * 5),                     premio: { energia: 2 } },
  monedas: { txt: n => `Gana ${n} monedas en pedidos`, pic: ['icono_moneda', '🪙'],    meta: nv => Math.min(460, Math.round((20 + nv * 12) / 10) * 10), premio: { diamantes: 1 } },
  caritas: { txt: n => `Gana ${n} de experiencia`,        pic: 'xp',    meta: nv => Math.min(220, 12 + nv * 6),                     premio: { energia: 2 } },
  cofres:  { txt: n => `Abre ${n} cofres`,                pic: ['cofre_sencillo', '🧰'],  meta: () => 2,                                              premio: { monedas: 10 } },
};
const METAS_FIJAS = ['servir', 'unir'];
const COFRE_METAS = { id: 'cofre_dorado', feliz: true };
// Regalo por entrar cada día seguido (después del 7.º vuelve a empezar; si falta un día, vuelve al 1.º)
const RACHA = [{ energia: 4 }, { monedas: 20 }, { id: 'caja_elige' }, { diamantes: 1 }, { id: 'regalo_1' }, { energia: 8 }, { id: 'cofre_lazo', diamantes: 1, feliz: true }];
// Cajas por los días que ha entrado en total, aunque falte alguno (v3.60; S.logros.dias). Después de la última vuelve a empezar.
// pic: el dibujo de la caja; cada una trae una sola cosa (al abrirse ocupa el sitio de la caja)
const DIAS_TOTAL = [
  { dia: 7,  pic: 'regalo_1',     premio: { id: 'caja_elige' } },
  { dia: 15, pic: 'regalo_2',     premio: { diamantes: 3 } },
  { dia: 22, pic: 'regalo_3',     premio: { id: 'gema_arcoiris' } },
  { dia: 30, pic: 'cofre_dorado', premio: { id: 'cofre_girasol' } },
];
const ESPECIALES = {
  // Energía y monedas: se tocan para recoger, o se unen dos iguales para que den más.
  // La energía se dibuja siempre como burbuja dorada con el rayo y su número (ver pic). v3.42: la mitad que antes (10, 25, 60, 150)
  energia_1: { nombre: 'Energía pequeña', emo: '⚡', energia: 5,  une: 'energia_2' },
  energia_2: { nombre: 'Energía mediana', emo: '⚡', energia: 12,  une: 'energia_3' },
  energia_3: { nombre: 'Energía grande',  emo: '⚡', energia: 30,  une: 'energia_4' },
  energia_4: { nombre: 'Energía gigante', emo: '⚡', energia: 75 },
  moneda_1:  { nombre: 'Moneda',             emo: '🪙', monedas: 3,  etq: '+3',  une: 'moneda_2' },
  moneda_2:  { nombre: 'Pila de monedas',    emo: '🪙', monedas: 8,  etq: '+8',  une: 'moneda_3' },
  moneda_3:  { nombre: 'Bolsita de monedas', emo: '💰', monedas: 20, etq: '+20', une: 'moneda_4' },
  moneda_4:  { nombre: 'Saco de monedas',    emo: '💰', monedas: 50, etq: '+50' },
  caja_sorpresa: { nombre: 'Caja sorpresa', emo: '🎁' },
  // Caja tú eliges (v3.60, pedido del dueño con su cubo rojo): al abrirla se escoge 1 de 3 premios (ELIGE, js/elige.js)
  caja_elige: { nombre: 'Caja tú eliges', emo: '🎁' },
  // Cofres: se tocan para empezar a abrirlos y al terminar el tiempo dan regalos. Dos iguales se unen.
  cofre_1: { nombre: 'Cofre pequeño', emo: '🧰', segundos: 15,  une: 'cofre_2' },
  cofre_2: { nombre: 'Cofre mediano', emo: '🧰', segundos: 120, une: 'cofre_3' },
  cofre_3: { nombre: 'Cofre grande',  emo: '🧰', segundos: 480 },
  // Cofres adivinos: sacan cosas de lo que piden los clientes a la vista, sin gastar energía, hasta gastar sus usos
  cofre_adivino_1: { nombre: 'Cofre adivino', emo: '🎁', adivino: { usos: 6, niveles: [1, 2] }, une: 'cofre_adivino_2' },
  cofre_adivino_2: { nombre: 'Cofre adivino plateado', emo: '🎁', adivino: { usos: 8, niveles: [2, 3] } },
  // Gema arcoíris: encima de un objeto lo sube un nivel al instante (no sirve con generadores)
  gema_arcoiris: { nombre: 'Gema arcoíris', emo: '🔮' },
  // Tijeras (v3.28, pedido de Majo; idea de otros juegos, diseño propio): encima de un objeto de nivel 2 o más lo parte en dos del nivel
  // de abajo (el otro va a la casilla libre más cercana). No sirve con generadores. Dibujo `tijeras` desde v3.36
  tijeras: { nombre: 'Tijeras', emo: '✂️' },
  // Diamantes sueltos: se tocan para recoger o se unen dos iguales (se dibujan en burbuja, como la energía)
  diamante_1: { nombre: 'Un diamante',         emo: '💎', diamantes: 1, une: 'diamante_2' },
  diamante_2: { nombre: 'Par de diamantes',    emo: '💎', diamantes: 2, une: 'diamante_3' },
  diamante_3: { nombre: 'Puñado de diamantes', emo: '💎', diamantes: 5 },
  // Cofres que sueltan sus cosas toque a toque, sin gastar energía, hasta vaciarse (suelta.usos = cuántas cosas trae)
  cofre_lazo:     { nombre: 'Cofre de lazo', emo: '🎀', suelta: { usos: 7, tabla: [{ id: 'diamante_1', p: 22 }, { id: 'diamante_2', p: 8 }, { id: 'energia_1', p: 32 }, { id: 'energia_2', p: 6 }, { id: 'moneda_2', p: 32 }] } },
  regalo_1:       { nombre: 'Cofre regalo', emo: '🎁', une: 'regalo_2', suelta: { usos: 4, tabla: [{ id: 'energia_1', p: 50 }, { id: 'moneda_1', p: 50 }] } },
  regalo_2:       { nombre: 'Cofre regalo', emo: '🎁', une: 'regalo_3', suelta: { usos: 8, tabla: [{ id: 'energia_1', p: 25 }, { id: 'energia_2', p: 12 }, { id: 'moneda_1', p: 28 }, { id: 'moneda_2', p: 20 }, { id: 'diamante_1', p: 10 }, { id: 'diamante_2', p: 5 }] } },
  regalo_3:       { nombre: 'Cofre regalo', emo: '🎁', suelta: { usos: 15, tabla: [{ id: 'energia_1', p: 20.3 }, { id: 'energia_2', p: 20 }, { id: 'energia_3', p: 6.6 }, { id: 'moneda_1', p: 20 }, { id: 'moneda_2', p: 13.3 }, { id: 'moneda_3', p: 6.6 }, { id: 'diamante_2', p: 6.6 }, { id: 'diamante_3', p: 6.6 }] } },
  cofre_girasol:  { nombre: 'Cofre girasol', emo: '🌻', suelta: { usos: 10, tabla: [{ id: 'diamante_1', p: 20 }, { id: 'diamante_2', p: 9 }, { id: 'diamante_3', p: 1 }, { id: 'energia_1', p: 34 }, { id: 'energia_2', p: 9 }, { id: 'moneda_3', p: 27 }] } },
  cofre_sencillo: { nombre: 'Cofre sencillo', emo: '🧰', suelta: { usos: 3, tabla: [{ id: 'moneda_1', p: 52 }, { id: 'moneda_2', p: 20 }, { id: 'energia_1', p: 24 }, { id: 'energia_2', p: 4 }] } },
  cofre_energia:  { nombre: 'Cofre de energía', emo: '⚡', suelta: { usos: 5, tabla: [{ id: 'energia_1', p: 40 }, { id: 'energia_2', p: 30 }, { id: 'energia_3', p: 20 }, { id: 'energia_4', p: 10 }] } },
  // Cofre dorado: al tocarlo muestra lo que trae; al abrirlo da energía, monedas y diamantes de una vez
  cofre_dorado: { nombre: 'Cofre dorado', emo: '🧰', trae: { energia: 4, monedas: 15, diamantes: 1 } },
};
// Los 3 premios de la Caja tú eliges: lo más alto que pidan los clientes (hasta el nivel `tope`), un objeto de otra cadena de nivel `niveles`
// [desde, hasta] y una de las `ayudas`
const ELIGE = { tope: 8, niveles: [4, 6], ayudas: ['energia_3', 'diamante_3', 'moneda_4', 'gema_arcoiris', 'tijeras', 'cofre_adivino_2'] };
// Qué trae cada cofre: cuántos regalos y la probabilidad (%) de cada uno.
// { obj: [desde, hasta] } = un objeto de cualquier cadena entre esos niveles
const COFRE_TRAE = {
  cofre_1: { cant: 2, tabla: [{ obj: [1, 2], p: 50 }, ...['colmado', 'espresso', 'naranjo', 'arrecife', 'pesca', 'acuatico'].map(k => ({ gen: k + '_1', p: 2.5 })), { id: 'moneda_1', p: 20 }, { id: 'energia_1', p: 15 }] },
  cofre_2: { cant: 3, tabla: [{ obj: [2, 3], p: 40 }, ...['colmado', 'espresso', 'naranjo', 'arrecife', 'pesca', 'acuatico'].map(k => ({ gen: k + '_1', p: 2.5 })), { id: 'moneda_2', p: 18 }, { id: 'energia_1', p: 17 }, { id: 'caja_sorpresa', p: 10 }, { id: 'cofre_adivino_1', p: 5 }] },
  cofre_3: { cant: 4, tabla: [{ obj: [3, 4], p: 35 }, ...['colmado', 'espresso', 'naranjo', 'arrecife', 'pesca', 'acuatico'].map(k => ({ gen: k + '_2', p: 2.5 })), { id: 'moneda_3', p: 18 }, { id: 'energia_2', p: 22 }, { id: 'caja_sorpresa', p: 10 }, { id: 'cofre_adivino_2', p: 4 }, { id: 'gema_arcoiris', p: 4 }] },
};
// ---------- La cafetería se construye (v2.68) ----------
// Medidas en metros (1 casilla = 1 m). Todo se paga con monedas 🪙. Cómo se dibuja: js/cafeteria.js
// Colores para Pintar las paredes. c: color; r: rayas; z: zócalo (zt: de azulejos)
const ACABADOS = [
  { id: 'crema', nombre: 'Crema', c: '#f3e6cf' }, { id: 'coral', nombre: 'Coral', c: '#f4a98f' },
  { id: 'menta', nombre: 'Menta', c: '#bfe4cf' }, { id: 'celeste', nombre: 'Celeste', c: '#bfe0f1' },
  { id: 'mango', nombre: 'Mango', c: '#f7da86' }, { id: 'lila', nombre: 'Lila', c: '#dacaf0' },
  { id: 'turquesa', nombre: 'Turquesa', c: '#86d2cb' }, { id: 'blanco', nombre: 'Blanco', c: '#fbf8f1' },
  { id: 'rayas_menta', nombre: 'Rayas', c: '#eef8f2', r: '#a9dcc2' }, { id: 'rayas_coral', nombre: 'Rayas', c: '#fdf0e8', r: '#f3b29b' },
  { id: 'madera', nombre: 'Madera', c: '#f3e6cf', z: '#b07b4e' }, { id: 'azulejo', nombre: 'Azulejo', c: '#f6f2ea', z: '#86c9dc', zt: 1 },
  // v3.31 (de las fotos de restaurantes): m = manchitas (cemento, yeso); e = azulejo en espiga de arriba abajo
  { id: 'cemento', nombre: 'Cemento', c: '#c9c5be', m: 1 }, { id: 'yeso', nombre: 'Yeso', c: '#efe5d4', m: 1 },
  { id: 'espiga', nombre: 'Azulejo en espiga', c: '#f8f6f1', e: '#d8d2c6' }, { id: 'crema_calido', nombre: 'Crema cálido', c: '#f1d9b2' },
];
// Pisos. c: color; l: líneas; t: tablas, baldosa o damero
const PISOS = [
  { id: 'madera', nombre: 'Madera', c: '#dcae74', l: '#b98a52', t: 'tablas' },
  { id: 'nogal', nombre: 'Nogal', c: '#a8754a', l: '#7f5532', t: 'tablas' },
  { id: 'terracota', nombre: 'Terracota', c: '#e39a6e', l: '#b8704a', t: 'baldosa' },
  { id: 'damero', nombre: 'Damero', c: '#f4f1ea', l: '#3d4b5c', t: 'damero' },
  { id: 'celeste', nombre: 'Azulejo', c: '#cfe8ee', l: '#9fbfc8', t: 'baldosa' },
  { id: 'piedra', nombre: 'Piedra', c: '#dad1c1', l: '#ada28c', t: 'baldosa' },
  // v3.31 (de las fotos de restaurantes): terrazo (puntitos), espiga (tablitas en zigzag), hidráulica (rombos) y losa (una por metro)
  { id: 'terrazo', nombre: 'Terrazo', c: '#d3cfc8', l: '#8f8a82', t: 'terrazo' },
  { id: 'espiga', nombre: 'Madera en espiga', c: '#c9945f', l: '#93633a', t: 'espiga' },
  { id: 'negra', nombre: 'Baldosa negra', c: '#45433f', l: '#2b2a28', t: 'baldosa' },
  { id: 'hidraulica', nombre: 'Baldosa hidráulica', c: '#efe4c9', l: '#5c9a7c', t: 'hidraulica' },
  { id: 'concreto', nombre: 'Losa de concreto', c: '#d6d3cc', l: '#b2aea6', t: 'losa' },
];
// Precios de la obra: pared y pintura por metro, piso por m². Un terreno cuesta TERRENO_PRECIO + TERRENO_SUBE por cada uno que ya compraste
const PRECIO_OBRA = { pared: 5, pintura: 3, piso: 2, puerta: 40, ventana: 30, ventanal: 60, puerta_vidrio: 80 };
// Ventanas 3D (v2.80): la ventana (con vidrio que deja ver afuera) y el ventanal (pared de vidrio de piso a techo) se ven con su imagen 3D.
// Se ponen con la herramienta Puertas; tocando otra vez con la misma, cambia el color (w.e en la pared). En la pared bajita: la de siempre
// v3.31: la puerta de vidrio también (deja ver adentro por el vidrio; en la pared bajita es el hueco de siempre)
const VENTANAS = { ventana: { foto: 'ventana' }, ventanal: { foto: 'ventanal' }, puerta_vidrio: { foto: 'puerta_vidrio' } };
const TERRENO_PRECIO = 800, TERRENO_SUBE = 700;
// Muebles. tam: casillas [largo, ancho]; giros: 4 si mira a los 4 lados (1 = igual de todos lados); sup: alto de su tapa (ahí se pone lo de «encima»);
// encima: va sobre un mostrador o una mesa; mesa y asiento: una silla que mira a una mesa es un asiento; piso: va en el suelo (alfombra);
// encanto: ✨ que suma; alto: metros. Los que abre una tarea (abre) se compran desde que se cobra esa tarea
// foto: la imagen 3D con que se ve (la pieza de FOTOS en muebles3d.js, con sus 3 colores; ver herramientas/muebles3d.py). Todos los muebles llevan foto
// tonos: en qué orden salen los 3 colores de la pieza 3D (si no, el de muebles3d.js). Los muebles que antes se dibujaban con código lo llevan
// para que lo que ya estaba puesto conserve un color parecido al de antes (la partida guarda el número del color, no el nombre)
const MUEBLES = {
  mostrador: { nombre: 'Mostrador', precio: 50, tam: [2, 1], giros: 4, sup: 1.05, foto: 'barra', tonos: ['madera', 'verde', 'blanco'], encanto: 1, alto: 1.05 },
  caja: { nombre: 'Caja registradora', precio: 30, tam: [1, 1], giros: 4, encima: 1, encanto: 0, alto: .33, foto: 'caja', tonos: ['menta', 'laton', 'negra'] },
  cafetera: { nombre: 'Cafetera', precio: 60, tam: [1, 1], giros: 1, encima: 1, encanto: 1, alto: .4, foto: 'cafetera' },
  mesa: { nombre: 'Mesa redonda', precio: 30, tam: [1, 1], giros: 1, sup: .77, foto: 'mesa_redonda', tonos: ['blanca', 'nogal', 'verde'], mesa: 1, encanto: 1, alto: .8 },
  mesa_cuadrada: { nombre: 'Mesa cuadrada', precio: 35, tam: [1, 1], giros: 1, sup: .78, foto: 'mesa', tonos: ['nogal', 'blanca', 'verde'], mesa: 1, encanto: 1, alto: .8 },
  silla: { nombre: 'Silla', precio: 15, tam: [1, 1], giros: 4, asiento: 1, foto: 'silla', tonos: ['conac', 'mostaza', 'azul'], encanto: 0, alto: 1 },
  florero: { nombre: 'Florero', precio: 20, tam: [1, 1], giros: 1, encima: 1, encanto: 2, alto: .4, foto: 'florero', tonos: ['lavanda', 'girasoles', 'rosas'] },
  planta: { nombre: 'Mata', precio: 25, tam: [1, 1], giros: 1, encanto: 2, alto: .7, foto: 'helecho' },
  palma: { nombre: 'Palmita', precio: 120, tam: [1, 1], giros: 1, encanto: 3, alto: 1.9, foto: 'palmita', tonos: ['terracota', 'blanca', 'negra'] },
  lampara: { nombre: 'Lámpara', precio: 60, tam: [1, 1], giros: 1, encanto: 2, alto: 1.7, foto: 'lampara_pie', tonos: ['laton', 'blanca', 'negra'] },
  estante: { nombre: 'Estante', precio: 100, tam: [1, 1], giros: 4, encanto: 2, alto: 1.8, foto: 'estante_chico' },
  sofa: { nombre: 'Sofá', precio: 120, tam: [2, 1], giros: 4, foto: 'sofa', encanto: 2, alto: .9 },
  alfombra: { nombre: 'Alfombra', precio: 90, tam: [2, 2], giros: 1, piso: 1, encanto: 3, alto: .02, foto: 'alfombra', tonos: ['terracota', 'verde', 'azul'] },
  silla_cuero: { nombre: 'Silla de cuero', precio: 25, tam: [1, 1], giros: 4, asiento: 1, encanto: 1, alto: 1, foto: 'silla_azul' },
  banqueta: { nombre: 'Banqueta alta', precio: 30, tam: [1, 1], giros: 4, encanto: 1, alto: 1, foto: 'banqueta' },
  puesta: { nombre: 'Platos servidos', precio: 20, tam: [1, 1], giros: 1, encima: 1, encanto: 1, alto: .2, foto: 'puesta' },
  monstera: { nombre: 'Monstera', precio: 70, tam: [1, 1], giros: 1, encanto: 2, alto: 1.2, foto: 'monstera' },
  columna: { nombre: 'Columna de mármol', precio: 90, tam: [1, 1], giros: 1, encanto: 2, alto: 2.6, foto: 'columna' },
  estante_botellas: { nombre: 'Estante de botellas', precio: 160, tam: [2, 1], giros: 4, encanto: 4, alto: 2.3, foto: 'estante' },
  arbolito: { nombre: 'Arbolito', precio: 80, tam: [1, 1], giros: 1, encanto: 2, alto: 1.6, foto: 'arbolito' },
  jardinera: { nombre: 'Jardinera', precio: 60, tam: [1, 1], giros: 1, encanto: 2, alto: 1.1, foto: 'jardinera' },
  barandal: { nombre: 'Barandal', precio: 10, tam: [1, 1], giros: 4, encanto: 0, alto: .85, foto: 'barandal' },
  // Jardín (v2.76): van en el pasto de tus terrenos, fuera de las paredes (o adentro, donde quieras)
  arbusto: { nombre: 'Arbusto', precio: 25, tam: [1, 1], giros: 1, encanto: 1, alto: .7, foto: 'arbusto' },
  cantero: { nombre: 'Cantero de flores', precio: 30, tam: [1, 1], giros: 1, encanto: 2, alto: .3, foto: 'cantero' },
  farol: { nombre: 'Farol', precio: 70, tam: [1, 1], giros: 1, encanto: 2, alto: 1.9, foto: 'farol' },
  banco: { nombre: 'Banco', precio: 50, tam: [2, 1], giros: 4, encanto: 1, alto: .9, foto: 'banco' },
  piedras: { nombre: 'Piedras de camino', precio: 8, tam: [1, 1], giros: 1, piso: 1, encanto: 0, alto: .02, foto: 'piedras' },
  fuente: { nombre: 'Fuente', precio: 250, tam: [2, 2], giros: 1, encanto: 5, alto: 1.26, foto: 'fuente' },
  // Recuerdos (v3.69): no se compran, se ganan en su evento (recuerdo: cuál). Cada vez que se gana hay uno más para poner; al quitarlo vuelve a su caja
  maletas: { nombre: 'Maletas de viaje', precio: 0, tam: [1, 1], giros: 1, encanto: 4, alto: .9, foto: 'maletas', recuerdo: 'guagua' },
  globos: { nombre: 'Globos de fiesta', precio: 0, tam: [1, 1], giros: 1, encanto: 4, alto: 1.9, foto: 'globos', recuerdo: 'cumple' },
  cometa_poste: { nombre: 'Cometa de la feria', precio: 0, tam: [1, 1], giros: 1, encanto: 4, alto: 1.9, foto: 'cometa_poste', recuerdo: 'cometas' },
  farolito: { nombre: 'Farolito de papel', precio: 0, tam: [1, 1], giros: 1, encanto: 4, alto: 1.75, foto: 'farolito', recuerdo: 'faroles' },
  // v3.88: los de las fechas especiales, los recuerdos de la casa, la playa de Nani y las cartas (gana = dónde se consigue, si no es un evento)
  bici_majo: { nombre: 'La bici de Majo', precio: 0, tam: [2, 1], giros: 4, encanto: 8, alto: 1.1, foto: 'bici_majo', recuerdo: 'cartas', gana: 'Completa las cartas de «Navidad en la bahía»' },
  cajita_musica: { nombre: 'Cajita de música', precio: 0, tam: [1, 1], giros: 1, encanto: 8, alto: 1.2, foto: 'cajita_musica', recuerdo: 'cartas', gana: 'Completa las cartas de «Bahía de Carnaval»' },
  carretilla_flores: { nombre: 'Carretilla florida', precio: 0, tam: [1, 1], giros: 1, encanto: 8, alto: .9, foto: 'carretilla_flores', recuerdo: 'cartas', gana: 'Completa las cartas de «Flores de la bahía»' },
  carrito_helados: { nombre: 'Carrito de helados', precio: 0, tam: [1, 1], giros: 1, encanto: 8, alto: 1.5, foto: 'carrito_helados', recuerdo: 'cartas', gana: 'Completa las cartas de «Verano en la bahía»' },
  molino_cafe: { nombre: 'Molino de la abuela', precio: 0, tam: [1, 1], giros: 1, encanto: 8, alto: 1.2, foto: 'molino_cafe', recuerdo: 'cartas', gana: 'Completa las cartas de «La cosecha del café»' },
  arco_amor: { nombre: 'Arco de cayenas', precio: 0, tam: [1, 1], giros: 1, encanto: 6, alto: 2.1, foto: 'arco_amor', recuerdo: 'amor' },
  mascara_carnaval: { nombre: 'Máscara de carnaval', precio: 0, tam: [1, 1], giros: 1, encanto: 6, alto: 1.8, foto: 'mascara_carnaval', recuerdo: 'carnaval' },
  butaca_mama: { nombre: 'Mecedora de mamá', precio: 0, tam: [1, 1], giros: 4, encanto: 6, alto: 1.2, foto: 'butaca_mama', recuerdo: 'madres' },
  casita_nani: { nombre: 'Casita de perrito', precio: 0, tam: [1, 1], giros: 1, encanto: 6, alto: 1.3, foto: 'casita_nani', recuerdo: 'cava' },
  radio_vieja: { nombre: 'La radio de la casa', precio: 0, tam: [1, 1], giros: 1, encanto: 6, alto: 1.3, foto: 'radio_vieja', recuerdo: 'arma' },
  camara_vieja: { nombre: 'La cámara de fotos', precio: 0, tam: [1, 1], giros: 1, encanto: 6, alto: 1.7, foto: 'camara_vieja', recuerdo: 'arma' },
  barquito_odilio: { nombre: 'El velero de Odilio', precio: 0, tam: [1, 1], giros: 1, encanto: 6, alto: 1.5, foto: 'barquito_odilio', recuerdo: 'arma' },
  // Lo de la perrita (v3.77): nani = cuál de MASCOTA.tienda.cosas es (de ahí sale su precio). Hay una sola; al quitarla se guarda, no se vende
  camita_nani: { nombre: 'Camita peluda', precio: 0, tam: [1, 1], giros: 2, encanto: 0, alto: .3, foto: 'camita_nani', nani: 'camita' },
  platito_nani: { nombre: 'Platito', precio: 0, tam: [1, 1], giros: 1, encanto: 0, alto: .13, foto: 'platito_nani', nani: 'platito' },
  // De pared (v2.79): van colgadas en una pared alta (sin puerta ni ventana), una cosa por pared. pared: 1; cuelga = a qué alto queda su centro (m).
  // El giro lo da la pared: 0 = la del fondo que se ve a la derecha (paredes 'a'), 1 = la que se ve a la izquierda (paredes 'b')
  bocina: { nombre: 'Bocina', precio: 40, tam: [1, 1], giros: 1, pared: 1, cuelga: 2, encanto: 1, alto: .3, foto: 'bocina' },
  cuadro: { nombre: 'Cuadro', precio: 35, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.5, encanto: 2, alto: .45, foto: 'cuadro' },
  cuadro_grande: { nombre: 'Cuadro grande', precio: 90, tam: [2, 1], giros: 1, pared: 1, cuelga: 1.5, encanto: 4, alto: .8, foto: 'cuadro_grande' },
  aplique: { nombre: 'Lámpara de pared', precio: 45, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.85, encanto: 2, alto: .3, foto: 'aplique' },
  // Restaurantes (v3.31): las 48 piezas de Creador del Mundo (taller/muebles_3d/RESTAURANTES.md), ideas de 9 fotos de restaurantes del dueño.
  // techo: 1 = cuelga del techo (lámparas y la matera): va en su propia capa, así se pone encima de una mesa o del mostrador; cuelga = su centro (m).
  // sobrePuerta: 1 = de pared, pero va en una pared CON puerta (aleros y techito)
  colgante_mimbre: { nombre: 'Lámpara de mimbre', precio: 70, tam: [1, 1], giros: 1, techo: 1, luz: 1.83, cuelga: 2.1, encanto: 3, alto: 1, foto: 'colgante_mimbre' },
  colgante_campana: { nombre: 'Lámpara de campana', precio: 60, tam: [1, 1], giros: 1, techo: 1, luz: 1.76, cuelga: 2.1, encanto: 2, alto: 1, foto: 'colgante_campana' },
  colgante_geometrica: { nombre: 'Lámpara de alambre', precio: 65, tam: [1, 1], giros: 1, techo: 1, luz: 1.79, cuelga: 2.1, encanto: 2, alto: 1, foto: 'colgante_geometrica' },
  colgante_hoja: { nombre: 'Lámpara de hojas', precio: 80, tam: [1, 1], giros: 1, techo: 1, luz: 1.8, cuelga: 2.1, encanto: 3, alto: 1, foto: 'colgante_hoja' },
  ventilador_techo: { nombre: 'Ventilador de techo', precio: 120, tam: [1, 1], giros: 1, techo: 1, luz: 2.14, transluce: 1, gira: 5, cuelga: 2.24, encanto: 3, alto: .5, foto: 'ventilador_techo' },   // v3.32, pedido del dueño; transluce: medio transparente si tapa a alguien
  // Navidad (v3.33, pedido del dueño: van en Muebles, en «Especiales»; diseño propio hecho en Blender)
  arbol_navidad: { nombre: 'Arbolito de Navidad', precio: 150, tam: [1, 1], giros: 1, encanto: 4, alto: 1.95, foto: 'arbol_navidad' },
  regalos_navidad: { nombre: 'Regalos', precio: 60, tam: [1, 1], giros: 1, encanto: 2, alto: .45, foto: 'regalos_navidad' },
  nochebuena: { nombre: 'Nochebuena', precio: 45, tam: [1, 1], giros: 1, encanto: 2, alto: .6, foto: 'nochebuena' },
  corona_navidad: { nombre: 'Corona de Navidad', precio: 50, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.6, encanto: 2, alto: .5, foto: 'corona_navidad' },
  guirnalda_navidad: { nombre: 'Guirnalda de Navidad', precio: 70, tam: [2, 1], giros: 1, pared: 1, cuelga: 2.25, encanto: 3, alto: .35, foto: 'guirnalda_navidad' },
  enredadera_colgante: { nombre: 'Matera colgante', precio: 50, tam: [1, 1], giros: 1, techo: 1, cuelga: 2.1, encanto: 2, alto: 1, foto: 'enredadera_colgante' },
  vela_mesa: { nombre: 'Farolito de vela', precio: 20, tam: [1, 1], giros: 1, encima: 1, encanto: 1, alto: .17, foto: 'vela_mesa' },
  topiario_mesa: { nombre: 'Matita de bolita', precio: 20, tam: [1, 1], giros: 1, encima: 1, encanto: 1, alto: .25, foto: 'topiario_mesa' },
  servilletero: { nombre: 'Servilletero', precio: 10, tam: [1, 1], giros: 1, encima: 1, encanto: 1, alto: .12, foto: 'servilletero' },
  globo_piso: { nombre: 'Esfera de luz', precio: 55, tam: [1, 1], giros: 1, encanto: 2, alto: .46, foto: 'globo_piso' },
  aplique_barra: { nombre: 'Aplique de barra', precio: 45, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.85, encanto: 2, alto: .3, foto: 'aplique_barra' },
  aplique_cilindro: { nombre: 'Aplique de cilindro', precio: 45, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.9, encanto: 2, alto: .3, foto: 'aplique_cilindro' },
  aplique_flexo: { nombre: 'Aplique de cuello largo', precio: 45, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.8, encanto: 2, alto: .3, foto: 'aplique_flexo' },
  guirnalda: { nombre: 'Guirnalda de bombillos', precio: 60, tam: [2, 1], giros: 1, pared: 1, cuelga: 2.3, encanto: 3, alto: .3, foto: 'guirnalda' },
  letrero_neon: { nombre: 'Letrero de neón', precio: 80, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.9, encanto: 4, alto: .4, foto: 'letrero_neon' },
  letras_luz: { nombre: 'Letras «Buen café»', precio: 90, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.8, encanto: 4, alto: .4, foto: 'letras_luz' },
  liston_luz: { nombre: 'Listón con luz', precio: 60, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.3, encanto: 3, alto: .5, foto: 'liston_luz' },
  muro_verde: { nombre: 'Muro verde', precio: 110, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.25, encanto: 4, alto: 2.4, foto: 'muro_verde' },
  nicho_arco: { nombre: 'Arco con espejo', precio: 100, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.2, encanto: 4, alto: 2.2, foto: 'nicho_arco' },
  revestimiento: { nombre: 'Forro de pared', precio: 40, tam: [1, 1], giros: 1, pared: 1, cuelga: 1.25, encanto: 2, alto: 2.5, foto: 'revestimiento' },
  alero_paja: { nombre: 'Alero de cana', precio: 70, tam: [1, 1], giros: 1, pared: 1, sobrePuerta: 1, cuelga: 2.3, encanto: 3, alto: .55, foto: 'alero_paja' },
  techito_tablas: { nombre: 'Techito de tablas', precio: 80, tam: [1, 1], giros: 1, pared: 1, sobrePuerta: 1, cuelga: 2.2, encanto: 3, alto: .55, foto: 'techito_tablas' },
  alero_curvo: { nombre: 'Alero curvo', precio: 80, tam: [1, 1], giros: 1, pared: 1, sobrePuerta: 1, cuelga: 2.45, encanto: 3, alto: .3, foto: 'alero_curvo' },
  silla_tapizada: { nombre: 'Silla tapizada', precio: 30, tam: [1, 1], giros: 4, asiento: 1, encanto: 1, alto: 1, foto: 'silla_tapizada' },
  butaca_concha: { nombre: 'Butaca de terciopelo', precio: 45, tam: [1, 1], giros: 4, asiento: 1, encanto: 2, alto: .85, foto: 'butaca_concha' },
  silla_varillas: { nombre: 'Silla de varillas', precio: 25, tam: [1, 1], giros: 4, asiento: 1, encanto: 1, alto: .95, foto: 'silla_varillas' },
  mesa_horquilla: { nombre: 'Mesa de horquilla', precio: 35, tam: [1, 1], giros: 1, sup: .76, mesa: 1, encanto: 1, alto: .78, foto: 'mesa_horquilla' },
  mesa_horquilla_redonda: { nombre: 'Mesa redonda de horquilla', precio: 35, tam: [1, 1], giros: 1, sup: .76, mesa: 1, encanto: 1, alto: .78, foto: 'mesa_horquilla_redonda' },
  mesa_pedestal: { nombre: 'Mesa de un pie', precio: 40, tam: [1, 1], giros: 1, sup: .76, mesa: 1, encanto: 1, alto: .78, foto: 'mesa_pedestal' },
  mesa_larga: { nombre: 'Mesa larga', precio: 70, tam: [2, 1], giros: 4, sup: .76, mesa: 1, encanto: 2, alto: .78, foto: 'mesa_larga' },
  mesa_centro: { nombre: 'Mesa de centro', precio: 40, tam: [1, 1], giros: 1, sup: .42, encanto: 1, alto: .45, foto: 'mesa_centro' },
  mesita_dorada: { nombre: 'Mesita dorada', precio: 45, tam: [1, 1], giros: 1, sup: .52, encanto: 2, alto: .55, foto: 'mesita_dorada' },
  banco_listones: { nombre: 'Banco de listones', precio: 50, tam: [2, 1], giros: 4, encanto: 1, alto: .9, foto: 'banco_listones' },
  reservado: { nombre: 'Reservado redondo', precio: 220, tam: [2, 2], giros: 4, encanto: 6, alto: 1.1, foto: 'reservado' },
  atril: { nombre: 'Atril de recepción', precio: 60, tam: [1, 1], giros: 4, encanto: 1, alto: 1.2, foto: 'atril' },
  biombo_listones: { nombre: 'Biombo de listones', precio: 60, tam: [1, 1], giros: 4, encanto: 2, alto: 1.8, foto: 'biombo_listones' },
  baranda_metal: { nombre: 'Baranda calada', precio: 15, tam: [1, 1], giros: 4, encanto: 0, alto: .95, foto: 'baranda_metal' },
  gavion: { nombre: 'Gavión', precio: 20, tam: [1, 1], giros: 4, encanto: 1, alto: .5, foto: 'gavion' },
  columna_espiga: { nombre: 'Columna en espiga', precio: 100, tam: [1, 1], giros: 1, encanto: 2, alto: 2.6, foto: 'columna_espiga' },
  poste_tallado: { nombre: 'Poste tallado', precio: 70, tam: [1, 1], giros: 1, encanto: 2, alto: 2.6, foto: 'poste_tallado' },
  escultura: { nombre: 'Adorno de piso', precio: 50, tam: [1, 1], giros: 1, encanto: 2, alto: .8, foto: 'escultura' },
  tapete: { nombre: 'Tapete de entrada', precio: 15, tam: [1, 1], giros: 4, piso: 1, encanto: 1, alto: .02, foto: 'tapete' },
  losa_luz: { nombre: 'Losa con luz', precio: 20, tam: [1, 1], giros: 1, piso: 1, encanto: 1, alto: .02, foto: 'losa_luz' },
  jardinera_larga: { nombre: 'Jardinera larga', precio: 90, tam: [2, 1], giros: 4, encanto: 3, alto: 1.3, foto: 'jardinera_larga' },
  maceta_alta: { nombre: 'Maceta alta', precio: 70, tam: [1, 1], giros: 1, encanto: 2, alto: 1.6, foto: 'maceta_alta' },
  pasto_caja: { nombre: 'Jardinera de pasto', precio: 45, tam: [1, 1], giros: 1, encanto: 2, alto: .9, foto: 'pasto_caja' },
  olivo: { nombre: 'Olivo', precio: 120, tam: [1, 1], giros: 1, encanto: 3, alto: 1.8, foto: 'olivo' },
  // v3.68 (pedido del dueño: «necesito que se creen baños»). El cuartico se hace con sus paredes y su puerta (qué cuenta como baño: BANO)
  inodoro: { nombre: 'Inodoro', precio: 140, tam: [1, 1], giros: 4, encanto: 1, alto: .85, foto: 'inodoro' },
  lavamanos: { nombre: 'Lavamanos', precio: 112, tam: [1, 1], giros: 4, encanto: 2, alto: .95, foto: 'lavamanos' },
  espejo_bano: { nombre: 'Espejo', precio: 64, tam: [1, 1], giros: 2, pared: 1, cuelga: 1.55, encanto: 2, alto: .7, foto: 'espejo_bano' },
  platano: { nombre: 'Mata de plátano', precio: 110, tam: [1, 1], giros: 1, encanto: 3, alto: 2.2, foto: 'platano' },
};
// Logros (v2.78): metas de siempre que se cumplen jugando. Al cumplir una baja un letrerito desde arriba y da diamantes (LOGRO_DIAMANTES).
// cuenta: dias (días que entraste a jugar), pedidos (servidos), muebles (comprados para la cafetería), tareas (de la cafetería).
// texto: {n} es la meta; con 1 se usa lo de antes de «|» y con más, lo de después. Estado en S.logros (formato 6)
const LOGROS = [
  { cuenta: 'dias', texto: 'Entra a jugar {n} día|Entra a jugar {n} días', metas: [1, 3, 7, 14, 30, 60, 100] },
  { cuenta: 'pedidos', texto: 'Sirve {n} pedido|Sirve {n} pedidos', metas: [1, 10, 50, 100, 250, 500, 1000, 2000] },
  { cuenta: 'muebles', texto: 'Pon {n} mueble en tu cafetería|Pon {n} muebles en tu cafetería', metas: [1, 5, 15, 30, 60, 100] },
  { cuenta: 'tareas', texto: 'Termina {n} tarea de la cafetería|Termina {n} tareas de la cafetería', metas: [1, 3, 6, 10, 15, 20, 30] },
];
const LOGRO_DIAMANTES = [1, 1, 2, 2, 3, 4, 5, 6];   // por el 1.º, 2.º, 3.º… logro de cada fila (el último se repite)
// Caja de la cafetería (v2.71): la cafetería junta monedas sola, aunque no estés jugando, hasta llenarse en `horas`.
// Le caben base + porAsiento por cada asiento 🪑 (más asientos, más monedas). Se cobran tocando la burbuja que sale sobre Majo
const CAJA_CAFE = { base: 10, porAsiento: 2, horas: 6 };   // v3.81: antes 3
// ---------- La cafetería viva (v3.68, js/vivo.js; pedido del dueño: «que sea más divertido la tienda, no solo atiende cliente») ----------
// Baño: un cuarto cerrado de hasta `max` casillas con inodoro, lavamanos y una puerta. Los clientes lo usan (uno cada `cada` segundos, se demora `dura`; v3.92: contando lo que camina)
// y cada `horas` se ensucia: se limpia frotando con el dedo y da `premio` y `resenas`. Sucio no quita nada, solo deja de dar.
// ayuda: alguien lo limpia por ti esos días (el premio se cobra igual, con un toque)
const BANO = { max: 12, horas: 6, premio: { monedas: 10 }, resenas: 1, cada: 80, dura: 24, ayuda: { dias: 3, diamantes: 5 } };
// Imprevistos: cosas chiquitas que pasan en la cafetería, una a la vez, cada `horas` (al azar entre las dos) desde que se atendió la anterior.
// No gastan energía ni se vencen. Salen desde el nivel `desde` y con `asientos` puestos
const SUCESOS = { desde: 4, asientos: 2, horas: [2, 4], tipos: {
  derrame: { dice: '¡Se derramó un cafecito!', premio: { monedas: 8 } },        // se seca con el trapeador (3 toques)
  camioneta: { dice: '¡Llegó la camioneta!', premio: {} },                      // trae una comida de las que piden los clientes (a la caja de regalos)
  foto: { dice: '¡Una foto!', premio: { monedas: 5 }, resenas: 1 },             // un cliente quiere una foto
  bolso: { dice: 'Alguien olvidó su bolso', premio: { monedas: 12 } },          // hay que adivinar de quién es por lo que pidió
} };
// Estrellas de la cafetería: lo que pide cada una (como las tareas: lo que hay ahora), sus diamantes (una sola vez) y `caja`: cada estrella hace
// que la caja guarde ese pedazo más. Las ganadas no se pierden. Se ven en el letrero de la entrada; tocarlo abre su ventana
const ESTRELLAS = { desde: 4, caja: .1, niveles: [
  { pide: { asientos: 4, encanto: 10, luces: 1 }, diamantes: 3 },
  { pide: { banos: 1, asientos: 6, plantas: 3 }, diamantes: 4 },
  { pide: { limpiezas: 5, asientos: 10, encanto: 35 }, diamantes: 6 },
  { pide: { sucesos: 12, terrenos: 3, encanto: 60 }, diamantes: 9 },
  { pide: { banos: 2, asientos: 20, encanto: 100 }, diamantes: 15 },
] };
// Abrir ya un mueble que pide más nivel: diamantes según cuántos niveles faltan (se abre para siempre)
const ABRIR_YA = niveles => Math.min(30, 3 + 2 * niveles);
// La perrita (v3.19, js/mascota.js): se cuida como un Tamagotchi. No crece (por ahora); siempre del mismo tamaño.
// Tres barras de 0 a 100 que bajan solas con las horas: comida, higiene y felicidad. Bajo `triste` (comida o felicidad) se pone triste.
// Come solo su comida (la cadena 'perro', que se hace en su cocina con la Bolsa de croquetas): comer no gasta energía (hacerla ya gastó).
// Mimos con el dedo (cada `mimo.energiaCada` mimos, 1 ⚡). Hace popó cada tanto: tocarla la limpia (gratis). Bañarla gasta energía.
// Con la felicidad al tope deja un regalo en la cafetería. Racha: los días que comió, quedó limpia y tuvo mimos.
// Su tienda (con monedas): ropa (un dibujo de ella con cada prenda), juguetes y camita.
const MASCOTA = {
  alto: .55,                                    // metros: lo que mide en la cafetería (con orejas y cola)
  baja: { comida: 8, agua: 8, higiene: 4, feliz: 6, energia: 4 },   // cuánto baja cada barra por hora (la comida se vacía en unas 12 h); dormida, la mitad
  duerme: { sube: 18, minutos: 10 },            // dormida recupera esta energía por hora; de una siesta despierta sola al llenarse (al menos estos minutos)
  triste: 25, sucia: 45,                        // bajo `triste` (comida, agua, cariño o energía) está triste; bajo `sucia` (higiene) se ve sucia y sale Bañar
  pide: 40,                                     // bajo esto (comida, agua o cariño; la energía, bajo `triste`) lo pide con una burbujita sobre su cabeza (v3.26)
  sucioBaja: 3,                                 // sucia, la felicidad baja esto más por hora
  popoCada: 4, popoMax: 3, moscas: 2,           // una popó cada 4 h (máximo 3 sin limpiar); con más de 2 h tiene moscas
  popoBaja: { higiene: 5, feliz: 2 },           // por hora y por cada popó sin limpiar, además de lo normal
  limpiar: 10,                                  // higiene que sube al limpiar una popó
  comida: ['perro'],                            // lo único que come: su comida de perrito
  llena: l => Math.min(80, 6 + 10 * l),         // cuánto llena una comida de nivel l (las croquetas sueltas poco; el pastel casi todo)
  felizComer: 3,                                // felicidad que sube al comer
  mimo: { sube: 5, energiaCada: 2, frote: 70 }, // felicidad por mimo; 1 ⚡ cada 2 mimos; px de dedo por mimo al frotar
  // bañarla: energía, px de dedo en total (repartidos en sus 3 pasos: jabón, enjuague y toalla) y felicidad que sube
  banio: { energia: 5, frote: 1600, pasos: [700, 500, 400], feliz: 8 },
  // v3.82, sin costo: el agua, el cepillo (px de dedo, cuánto limpia y hasta dónde: para quedar brillante hace falta el baño), la pelota y el paseo
  // (gastan energía de ella y la ensucian; no suben el cariño, para no cambiar lo que cuestan los mimos)
  beber: 35, cepillo: { frote: 900, sube: 35, tope: 80 },
  pelota: { energia: 8, higiene: 6 }, paseo: { energia: 5, higiene: 8 }, cansada: 10,   // con menos de `cansada` de energía no juega: pide dormir
  regalo: { horas: 4, premios: [                // con la felicidad al tope deja uno (cada 4 h como mucho); sale uno al azar
    { p: 45, premio: { monedas: 12 } }, { p: 25, premio: { energia: 3 } }, { p: 22, premio: { monedas: 25 } }, { p: 8, premio: { diamantes: 1 } }] },
  racha: { diaria: { monedas: 5 },              // cada día cuidado; y en los días de la lista, un premio más grande
    metas: { 3: { diamantes: 1 }, 7: { diamantes: 2, energia: 4 }, 14: { diamantes: 4, monedas: 60 }, 30: { diamantes: 8, monedas: 150 } } },
  noche: [23, 6],                               // de 23:00 a 6:00 duerme (no se le hacen mimos ni se baña)
  juguete: { sube: 12, horas: 1 },              // jugar con un juguete sube la felicidad (cada juguete una vez por hora)
  tienda: {                                     // id: [nombre, emoji mientras no esté el dibujo, precio en monedas]; dibujos: la ropa, la suya animada (js/nani.js); lo demás, perro_juguete_<id> y perro_<id>
    ropa: { sueter: ['Suéter rosado', '🧶', 300], vestido: ['Vestido de florecitas', '👗', 450], impermeable: ['Impermeable amarillo', '🧥', 400], bandana: ['Bandana', '🧣', 200] },
    juguetes: { dona: ['Dona rosada', '🍩', 150], elefante: ['Elefantito azul', '🐘', 250], estrella: ['Estrellita', '⭐', 120], pelota: ['Pelota', '⚽', 180] },
    cosas: { camita: ['Camita peluda', '🛏️', 500], platito: ['Platito de comida', '🥣', 150] } },   // van en la cafetería: duerme en su camita y come en su platito
};
// Lo del segundo paquete de dibujos de Nani (v3.82): cómo se llama cada cosa. Nada de aquí tiene precio: es gratis hasta que el dueño diga otra cosa
// (para vender algo, ponlo en MASCOTA.tienda.ropa con su precio). Los bocaditos son gustitos: no llenan ninguna barra
const NANI_COSAS = {
  prendas: { rosa: 'Vestido de lunares', lila: 'Vestido de estrellas', azul: 'Vestido de cerezas', playa: 'Traje de playa' },
  alas: { alas: 'Alas' }, tocado: { corona: 'Corona', flores: 'Diadema de flores' },
  collar: { collar_coral: 'Collar coral', collar_mar: 'Collar de mar', collar_uva: 'Collar uva' },
  camas: { rosa: ['Cama rosa', 'accesorios/cama'], luna: ['Cama luna', 'extra/descanso/cama_luna'], flores: ['Cama de flores', 'extra/descanso/cama_flores'] },
  mantas: { corazones: 'Mantita de corazones', estrellas: 'Mantita de estrellas', cuadros: 'Mantita de cuadros' },
  colores: { rosa: 'rosa', turquesa: 'turquesa', lila: 'lila' },
  bocados: { croqueta: ['Croquetas', '🍘'], galleta: ['Galleta', '🦴'], pollo: ['Pollito', '🍗'], zanahoria: ['Zanahoria', '🥕'] },
  juguetes: { pelota: ['Pelota', '🏐', 'accesorios/pelota', 0], cuerda: ['Cuerda', '🪢', 'extra/juguetes/cuerda', 9], hueso: ['Hueso', '🦴', 'extra/juguetes/hueso', 7], pato: ['Patito', '🦆', 'extra/juguetes/pato', 2] },   // el número: cuánto baja para apoyarse en el piso
};
// Los cuartos de Nani (v3.82). El precio es en monedas: cámbialo aquí (precio 0 = viene incluido). No cambies la palabra de la izquierda (nani_bosque…): es
// con la que se guarda lo comprado. `fondo` = su dibujo en imagenes/nani/cuartos/; `tono` = el color de los lados en pantallas anchas; `ventanas` = dónde cae la ventana en el dibujo (480 × 480), para el atardecer y la noche
const NANI_CUARTOS = {
  nani_playa:  { nombre: 'Brisa del Caribe',    precio: 0,    fondo: 'playa',  tono: '#deb18f', ventanas: [[38, 28, 88, 194]] },
  nani_bosque: { nombre: 'Casa del árbol',      precio: 300,  fondo: 'bosque', tono: '#b2b567', ventanas: [[-6, 66, 96, 162]] },
  nani_fresa:  { nombre: 'Dulce fresa',         precio: 500,  fondo: 'fresa',  tono: '#f2b99b', ventanas: [[42, 78, 74, 132]] },
  nani_nieve:  { nombre: 'Chalet nevado',       precio: 750,  fondo: 'nieve',  tono: '#d77a51', ventanas: [[38, 28, 58, 206]] },
  nani_paris:  { nombre: 'Atardecer en París',  precio: 1000, fondo: 'paris',  tono: '#c8a089', ventanas: [[38, 28, 66, 232]] },
  nani_coral:  { nombre: 'Palacio de coral',    precio: 1300, fondo: 'coral',  tono: '#c8beb6', ventanas: [[10, 50, 62, 180], [408, 50, 62, 180]] },
  nani_luna:   { nombre: 'Noche de estrellas',  precio: 1600, fondo: 'luna',   tono: '#b080a7', ventanas: [] },   // ahí siempre es de noche
  nani_hadas:  { nombre: 'Jardín de hadas',     precio: 2000, fondo: 'hadas',  tono: '#c19ab7', ventanas: [[4, 6, 82, 236]] },
};
// v3.41: lo que alumbra al atardecer y de noche: [alto de la luz en m (desde donde se apoya), radio en casillas, fuerza (0–1), color].
// Adentro, la luz se queda en su cuarto (no pasa las paredes); con varias lámparas cerca, el cuarto se ve como de día
const LUCES = {
  colgante_mimbre: [1.83, 3, 1], colgante_campana: [1.76, 3, 1], colgante_geometrica: [1.79, 3, 1], colgante_hoja: [1.8, 3, 1], ventilador_techo: [2.14, 3, 1],
  lampara: [1.45, 2.8, .9], globo_piso: [.3, 2.2, .65], vela_mesa: [.12, 1.6, .5, '255,196,120'],
  aplique: [1.7, 2.4, .75], aplique_barra: [1.7, 2.4, .75], aplique_cilindro: [1.75, 2.4, .75], aplique_flexo: [1.65, 2.4, .75],
  guirnalda: [2.15, 2.6, .8, '255,214,150'], letrero_neon: [1.75, 2, .6, '255,140,205'], letras_luz: [1.65, 2, .6], liston_luz: [1.15, 1.8, .5],
  farol: [1.75, 2.8, .9], losa_luz: [.05, 1.4, .45], arbol_navidad: [1, 2.2, .6, '255,210,150'], guirnalda_navidad: [2.1, 2.2, .55, '255,210,150'], farolito: [1.2, 2.6, .85, '255,205,130'],
};
// Categorías del catálogo de Muebles (v2.81), en este orden. muestra: el mueble que sale en su tarjeta; ids: sus muebles.
// Un mueble nuevo va en la lista de su categoría (si no está en ninguna, sale en Decoración)
// v3.34 (pedido del dueño: «no quiero tantas agrupaciones»): de 9 a 7. Lo de la pared va en Decoración, las lámparas sueltas en Luces,
// la entrada y el jardín juntos, y cada tarjeta con un mueble que se entienda de un vistazo
const CATEGORIAS = [
  { id: 'barra', nombre: 'Barra y café', muestra: 'caja', ids: ['mostrador', 'caja', 'cafetera', 'banqueta', 'estante_botellas'] },
  { id: 'mesas', nombre: 'Mesas y sillas', muestra: 'reservado', ids: ['mesa', 'mesa_cuadrada', 'silla', 'silla_cuero', 'sofa',
    'mesa_horquilla', 'mesa_horquilla_redonda', 'mesa_pedestal', 'mesa_larga', 'silla_tapizada', 'butaca_concha', 'silla_varillas',
    'reservado', 'banco_listones', 'mesa_centro', 'mesita_dorada'] },
  { id: 'bano', nombre: 'Baños', muestra: 'inodoro', ids: ['inodoro', 'lavamanos', 'espejo_bano'] },   // v3.68 (v3.71, el dueño: solo las piezas, sin baño prehecho)
  // v3.31: luces (las colgantes van en el techo: se ponen encima de una mesa o del mostrador)
  { id: 'luces', nombre: 'Luces', muestra: 'colgante_mimbre', ids: ['colgante_mimbre', 'colgante_campana', 'colgante_geometrica', 'colgante_hoja', 'ventilador_techo',
    'lampara', 'globo_piso', 'vela_mesa', 'aplique', 'aplique_barra', 'aplique_cilindro', 'aplique_flexo', 'guirnalda', 'letrero_neon', 'letras_luz', 'liston_luz'] },
  { id: 'plantas', nombre: 'Plantas', muestra: 'monstera', ids: ['planta', 'monstera', 'palma', 'arbolito', 'jardinera', 'florero',
    'enredadera_colgante', 'maceta_alta', 'jardinera_larga', 'pasto_caja', 'olivo', 'platano', 'topiario_mesa'] },
  { id: 'deco', nombre: 'Decoración', muestra: 'cuadro_grande', ids: ['cuadro', 'cuadro_grande', 'nicho_arco', 'muro_verde', 'revestimiento', 'bocina',
    'alfombra', 'estante', 'columna', 'columna_espiga', 'biombo_listones', 'barandal', 'puesta', 'servilletero'] },
  // v3.31: la entrada (los aleros y el techito van sobre una puerta); v3.34: junto con el jardín
  { id: 'afuera', nombre: 'Entrada y jardín', muestra: 'fuente', ids: ['alero_paja', 'techito_tablas', 'alero_curvo', 'tapete', 'losa_luz', 'poste_tallado',
    'atril', 'escultura', 'gavion', 'baranda_metal', 'arbusto', 'cantero', 'farol', 'banco', 'piedras', 'fuente'] },
  { id: 'recuerdos', nombre: 'Recuerdos', muestra: 'globos', ids: ['maletas', 'globos', 'cometa_poste', 'farolito', 'arco_amor', 'mascara_carnaval', 'butaca_mama', 'casita_nani', 'radio_vieja', 'camara_vieja', 'barquito_odilio', 'bici_majo', 'cajita_musica', 'carretilla_flores', 'carrito_helados', 'molino_cafe'] },   // v3.69: los de los eventos
  { id: 'nani', nombre: 'De la perrita', muestra: 'camita_nani', ids: ['camita_nani', 'platito_nani'] },   // v3.77: sale cuando ya la adoptaron, con su nombre
  { id: 'especiales', nombre: 'Navidad', muestra: 'arbol_navidad', ids: ['arbol_navidad', 'regalos_navidad', 'nochebuena', 'corona_navidad', 'guirnalda_navidad'] },   // v3.33
];
// v3.42 (pedido del dueño: «después del nivel 15 no se abre nada nuevo»): muebles que se compran desde cierto nivel, un grupo cada 3 niveles.
// Lo que ya está puesto se queda y se puede mover y pintar; solo no se compra otro hasta ese nivel. En el catálogo salen con candado y «Nivel N»,
// y al subir sale en la ventana de nivel y en el camino. Nunca pongas aquí lo que pide una tarea ni lo que abre una tarea
const MUEBLES_NIVEL = {
  16: ['colgante_mimbre', 'butaca_concha', 'maceta_alta'],
  19: ['colgante_hoja', 'mesa_pedestal', 'jardinera_larga'],
  22: ['ventilador_techo', 'silla_tapizada', 'pasto_caja'],
  25: ['letrero_neon', 'mesita_dorada', 'olivo'],
  28: ['nicho_arco', 'mesa_larga', 'platano'],
  31: ['muro_verde', 'columna_espiga', 'alero_curvo'],
  34: ['letras_luz', 'biombo_listones', 'poste_tallado'],
  37: ['reservado', 'liston_luz', 'escultura'],
  40: ['fuente', 'cuadro_grande', 'techito_tablas'],
};
const NIVEL_MUEBLE = Object.fromEntries(Object.entries(MUEBLES_NIVEL).flatMap(([nv, ids]) => ids.map(id => [id, +nv])));
// Lo que cuesta cada mueble (v3.66: un día de pedidos pagaba el catálogo entero): su `precio` de arriba por esto. Lo básico (hasta 35, el mostrador y la cafetera) queda igual;
// lo demás, el doble y medio, y los que se abren por nivel, de 3 a 7 veces (los últimos son los más caros).
// `antes` = lo que costaba hasta v3.65: es lo que devuelve al venderlo quien ya lo tenía puesto (los comprados ahora guardan lo que costaron, `p`)
for (const [id, m] of Object.entries(MUEBLES)) {
  m.antes = m.precio;
  m.precio = Math.round(m.precio * (NIVEL_MUEBLE[id] ? 3 + (NIVEL_MUEBLE[id] - 16) / 6 : m.precio <= 35 || id === 'mostrador' || id === 'cafetera' ? 1 : 2.5) / 5) * 5 || m.precio;
}
// Retos de la semana (v3.45, idea del juego original; diseño propio, js/retos.js): cada día de la semana (lunes = día 1) abre 5 retos.
// Cada reto: [qué se cuenta, cuánto, puntos]. Lo que se cuenta es de toda la semana. Cada reto da puntos para la temporada y una flor para su cofre.
// Qué se cuenta: 'dias' (días que entras), 'servir', 'unir', 'generar', 'monedas', 'caritas' (experiencia), 'cofres', 'resenas', 'tareas',
// 'sobres' (sobres de cartas abiertos) y 'cromos' (cartas sacadas, repetidas también)
// El mismo pedido suma en toda la escalera. Los pedidos tardíos cuestan más en los niveles altos.
const SEMANA_CRECE = (t,nv) => t === 'servir' || t === 'resenas' ? nv < 20 ? 1 : nv < 36 ? .8 : .6 : 1;
const SEMANA_DESDE = 3, ESCALA_TEMPORADA = 15;   // misma proporción de progreso para partidas anteriores
const COFRE_TEMPORADA = { flores: 11, puntos: 750, premio: { energia: 30, id: 'caja_sorpresa' } };
const SEMANA_RETOS = [
  [['dias', 1, 10], ['servir', 3, 10], ['unir', 10, 10], ['generar', 15, 10], ['servir', 5, 15]],
  [['dias', 2, 10], ['servir', 7, 15], ['servir', 10, 15], ['cofres', 1, 10], ['servir', 13, 15]],
  [['dias', 3, 10], ['unir', 50, 15], ['servir', 16, 20], ['generar', 75, 15], ['servir', 22, 15]],
  [['dias', 4, 15], ['servir', 31, 20], ['resenas', 8, 20], ['servir', 41, 15], ['cofres', 3, 15]],
  [['dias', 5, 15], ['unir', 100, 20], ['monedas', 500, 25], ['sobres', 1, 20], ['tareas', 1, 20]],
  [['dias', 6, 15], ['servir', 60, 25], ['resenas', 15, 25], ['cromos', 6, 20], ['cofres', 5, 20]],
  [['dias', 7, 20], ['unir', 200, 25], ['monedas', 1000, 30], ['servir', 90, 30], ['tareas', 2, 25]],
].map(dia => dia.map(([t,m,p]) => [t,m,p * ESCALA_TEMPORADA]));
const SEMANA_TXT = { dias: n => n === 1 ? 'Entra al juego' : `Entra ${n} días`, servir: n => `Sirve ${n} pedidos`, unir: n => `Haz ${n} uniones`,
  generar: n => `Genera ${n} cosas`, monedas: n => `Gana ${n} monedas`, caritas: n => `Gana ${n} de experiencia`, cofres: n => `Abre ${n} cofres`,
  resenas: n => `Junta ${n} reseñas`, tareas: n => n === 1 ? 'Haz 1 tarea' : `Haz ${n} tareas`,
  sobres: n => n === 1 ? 'Abre 1 sobre' : `Abre ${n} sobres`, cromos: n => `Saca ${n} cartas` };
// Los umbrales originales se usan al liquidar semanas de la v4.21.
const SEMANA_PREMIOS = [
  { pts: 40,  premio: { energia: 4 },                      vip: { energia: 12 } },
  { pts: 100, premio: { comida: { c: 'pan', l: 6 } },     vip: { comida: { c: 'pan', l: 8 } } },
  { pts: 180, premio: { id: 'cofre_sencillo' },           vip: { id: 'cofre_lazo' } },
  { pts: 280, premio: { diamantes: 1 },                   vip: { diamantes: 4 } },
  { pts: 380, premio: { carta: 1 },                       vip: { carta: 3 } },
  { pts: 500, premio: { id: 'cofre_girasol' },            vip: { id: 'regalo_3' } },
].map(r => ({...r, pts: r.pts * ESCALA_TEMPORADA}));
// Temporada de Majo. Una sola ruta de cobro para la cafetería y el quiosco.
const HORAS_TEMPORADA = 17 * 24 + 9;
const HITOS_ANTERIORES = [1,5,10,15,20,25];
// Parejas de premios de la maqueta aprobada. Solo se entrega el primero.
const RUTA_TEMPORADA = [
  [{id:'cofre_energia'}, {energia:150}],
  [{comida:{c:'mariscos',l:3}}, {id:'cofre_girasol'}],
  [{comida:{c:'pan',l:7}}, {id:'caja_elige'}],
  [{diamantes:5}, {id:'cofre_energia'}],
  [{energia:40}, {diamantes:10}],
  [{comida:{c:'naranja',l:4}}, [{comida:{c:'cafe',l:7}}, {comida:{c:'pan',l:7}}]],
  [{comida:{c:'cafe',l:5}}, {id:'cofre_lazo'}],
  [{comida:{c:'papas',l:4}}, {comida:{c:'mariscos',l:4}}],
  [{comida:{c:'tefrio',l:4}}, {diamantes:10}],
  [{id:'cofre_sencillo'}, [{comida:{c:'mariscos',l:5}}, {comida:{c:'cafe',l:7}}, {comida:{c:'pan',l:8}}]],
  [{comida:{c:'naranja',l:5}}, {energia:65}],
  [{comida:{c:'pan',l:6}}, [{comida:{c:'pan',l:9}}, {comida:{c:'cafe',l:8}}]],
  [{comida:{c:'naranja',l:5}}, {id:'cofre_girasol'}],
  [{energia:30}, {energia:100}],
  [{diamantes:5}, {diamantes:15}],
  [{comida:{c:'mariscos',l:4}}, [{comida:{c:'mariscos',l:6}}, {comida:{c:'tefrio',l:5}}]],
  [{comida:{c:'cafe',l:6}}, [{comida:{c:'cafe',l:9}}, {comida:{c:'naranja',l:6}}]],
  [{comida:{c:'papas',l:5}}, [{comida:{c:'pan',l:10}}, {comida:{c:'papas',l:7}}]],
  [{id:'cofre_energia'}, {id:'regalo_2'}],
  [{sobre:1}, {sobre:3}],
  [{comida:{c:'pan',l:7}}, {comida:{c:'pan',l:10}}],
  [{comida:{c:'tefrio',l:5}}, {energia:100}],
  [{comida:{c:'cafe',l:7}}, {id:'caja_elige'}],
  [{comida:{c:'naranja',l:5}}, [{comida:{c:'naranja',l:7}}, {comida:{c:'cafe',l:9}}]],
  [{id:'cofre_girasol'}, {id:'regalo_3'}],
  [{comida:{c:'mariscos',l:5}}, {comida:{c:'mariscos',l:8}}],
  [{comida:{c:'cafe',l:8}}, {comida:{c:'cafe',l:11}}],
  [{diamantes:6}, {diamantes:18}],
  [{energia:45}, {energia:130}],
  [{comida:{c:'pan',l:8}}, {comida:{c:'pan',l:12}}],
  [{id:'cofre_energia'}, {id:'regalo_2'}],
  [{comida:{c:'papas',l:6}}, {comida:{c:'pan',l:11}}],
  [{comida:{c:'tefrio',l:6}}, {comida:{c:'mariscos',l:8}}],
  [{comida:{c:'naranja',l:6}}, {id:'caja_elige'}],
  [{diamantes:7}, {diamantes:20}],
  [{sobre:1}, [{sobre:3}, {comida:{c:'cafe',l:9}}, {comida:{c:'pan',l:10}}]],
  [{comida:{c:'mariscos',l:6}}, {comida:{c:'mariscos',l:9}}],
  [{sobre:1}, {sobre:3}],
  [{comida:{c:'cafe',l:9}}, {comida:{c:'cafe',l:12}}],
  [{id:'cofre_lazo'}, {id:'cofre_girasol'}],
  [{comida:{c:'pan',l:9}}, {comida:{c:'pan',l:13}}],
  [{energia:60}, {energia:150}],
  [{sobre:1}, [{sobre:3}, {comida:{c:'pan',l:11}}, {comida:{c:'cafe',l:10}}]],
  [{comida:{c:'papas',l:7}}, {id:'caja_elige'}],
  [{comida:{c:'mariscos',l:7}}, {comida:{c:'mariscos',l:10}}],
  [{comida:{c:'naranja',l:7}}, {comida:{c:'cafe',l:13}}],
  [{sobre:1}, {sobre:3}],
  [{diamantes:10}, {diamantes:30}],
  [{energia:70}, {energia:180}],
  [{id:'cofre_girasol'}, [{id:'regalo_3'}, {comida:{c:'pan',l:13}}, {comida:{c:'cafe',l:14}}]],
].map(([premio,vip], k) => {
  const n = k+1;
  // Tres misiones iniciales bastan para el nivel 3. El nivel 50 sigue en 18 750.
  const pts = n<=5 ? n*150 : n<=10 ? 750+(n-5)*225 :
    n<=20 ? 1875+(n-10)*300 : n<=25 ? 4875+(n-20)*375 : 6750+(n-25)*480;
  return {pts, premio, vip};
});
// Lo que dice Christian en la ventana cuando no hay nada para cobrar (si hay, avisa cuántos)
const SEMANA_DICE = '¡Cada día te traigo retos nuevos!';
// Concurso de cocina (v3.49, js/retos.js): el ranking de todas las cuentas de la nube por nivel, desde el nivel `desde`.
// CONCURSO_VIEJO = los premios del concurso de antes (v3.45–3.48, por lugar), solo para cobrar uno que haya quedado pendiente.
// Horas jugadas (v3.91, js/visita.js), en segundos: tras `pausa` sin tocar el juego deja de contar. A las partidas de antes se les calcula lo que
// ya habían jugado: con cuenta, `guardado` por cada vez que subió a la nube (jugando sube cada 15 s); y como poco, `pedido` por cada pedido
// servido y `dia` por cada día que entraron. El servidor hace la misma cuenta (JUGADO en worker.js)
const JUGADO = { pausa: 120, guardado: 15, pedido: 90, dia: 300 };
const CONCURSO = { desde: 5, puntos: { cl: 10, ev: 60, ob: 15 } };   // v3.88: ranking de la semana. cl = por cliente servido, ev = por premio de evento, ob = por cosa construida
const CONCURSO_VIEJO = [{ diamantes: 15, id: 'cofre_dorado', sobre: 2 }, { diamantes: 8, id: 'cofre_1', sobre: 1 }, { diamantes: 4, energia: 10 }, { energia: 10 }, { monedas: 60 }];
// Cartas de la bahía (v3.88, js/album.js): colecciones por temporada. Cada una dura `dias` desde su fecha (mes-día, todos los años): 6 temas de 6 cartas.
// Un tema completo da su premio y las 36 cartas dan el premio mayor; si la temporada se acaba sin completarla, ese no se da. Los dibujos son
// carta_<temporada>_<tema>_<1 a 6>. est = las estrellas de sus 6 cartas (1 común … 5 muy rara). suerte = qué tan seguido sale cada cantidad de estrellas.
// repetida = monedas por estrella de una que ya tenías; ayuda = de cada repetida, cuántas veces se cambia por una que falta (1 = siempre).
// Entre temporadas los sobres se guardan: la siguiente empieza con `guarda` como mucho y los demás se cambian por `sobra` monedas cada uno.
// Los sobres (ALBUM.porSobre cartas) se ganan al subir de nivel (desde ALBUM.desde), con los retos de la semana, el gran encargo y los eventos.
// El id de una temporada o de un tema no se cambia con la temporada empezada: la partida guarda cuántas tiene de cada carta.
// Burbuja (v3.46, como en el juego original): a veces, al unir, sale una copia de lo que hiciste dentro de una burbuja, en la casilla
// libre más cercana. Para usarla se revienta con diamantes (Math.max(1, nivel del objeto × por), redondeado); si no, a los `segundos`
// se va sola. prob = qué tan seguido (0,05 = 5 de cada 100 uniones); desde = nivel mínimo del objeto; nivel = de la jugadora.
const BURBUJA = { prob: .05, desde: 3, nivel: 4, segundos: 60, por: .8 };
// Temas de eventos (línea gráfica, v3.47; guía en taller/linea_grafica/LINEA_GRAFICA.md). Entre `desde` y `hasta`
// (año-mes-día; `hasta` ya no cuenta) el juego usa los dibujos de imagenes/temas/<id>/ en vez de los de siempre y los colores de
// `colores` (nombres de css/tema.css). Lo que el tema no trae se queda igual. Para verlo antes: la dirección del juego con ?tema=<id>.
// Ejemplo: { id: 'carnaval', nombre: 'Carnaval', desde: '2027-02-06', hasta: '2027-02-17', colores: { '--caja1': '#c86bff', '--caja2': '#7d2fc4' } },
// v3.56: un evento no se enciende hasta que tiene dibujos en su carpeta (python herramientas/dibujos.py --kit navidad <carpeta>).
const TEMAS = [
  { id: 'navidad', nombre: 'Navidad caribeña', desde: '2026-12-01', hasta: '2027-01-07', colores: { '--caja1': '#d62b3a', '--caja2': '#a81c2b' } },
];
// Paquetes de oferta (v3.50, como las ofertas del juego original pero sin dinero real: se pagan con diamantes o monedas).
// Sale uno a la vez: cada `cada` horas cambia (el mismo para todos en esa franja) y se compra una vez por franja. Al salir uno nuevo
// se abre solo una vez. valor = lo que costaría suelto, en la misma moneda (de ahí sale la cinta «-N %»): lo saca valorSuelto() de los precios de
// la tienda (v3.66), así la rebaja siempre es de verdad.
// bienvenida: uno grande una sola vez, desde su nivel, por `dura` horas. trae = un premio como los de siempre (energia, monedas,
// diamantes, id de un especial, sobre de cartas)
const PAQUETES = {
  desde: 4, cada: 8,
  bienvenida: { nombre: 'Tesoro de la bahía', nivel: 4, dura: 48, diamantes: 12, trae: { energia: 60, monedas: 300, id: 'cofre_dorado', sobre: 2 } },
  lista: [
    { nombre: 'Paquete de energía', diamantes: 12, trae: { energia: 100, id: 'tijeras' } },
    { nombre: 'Bolsa de monedas', diamantes: 8, trae: { monedas: 600, energia: 20 } },
    { nombre: 'Paquete de cofres', diamantes: 16, trae: { id: 'cofre_3', energia: 40, sobre: 1 } },
    { nombre: 'Paquete de cartas', monedas: 700, trae: { sobre: 3, energia: 15 } },
    { nombre: 'Paquete de la merienda', monedas: 550, trae: { energia: 50, id: 'cofre_2' } },
    { nombre: 'Paquete de la suerte', diamantes: 12, trae: { id: 'gema_arcoiris', energia: 40, diamantes: 3 } },
  ],
};
// ---------- La fábrica de eventos (v3.69, js/eventos.js) ----------
// El calendario corre solo: cada semana hay uno de miércoles a viernes (hueco 'media') y otro sábado y domingo ('finde'), y los de cada hueco se turnan.
// Uno con fecha fija lleva desde y hasta ('2027-05-30') en vez de hueco, y gana ese día. Para verlo: node herramientas/eventos.js, y en el juego ?dia=2026-12-16
// Para sumar un evento basta un renglón en `lista`:
//   molde   'entrega' (se llevan 3 cajas por ronda, 4 rondas) o 'carrera' (puntos por `cuenta`: 'servir' o 'unir'; 6 premios que cuelgan del cielo)
//   ficha   el dibujito que lo representa · fondo y figuras: los de su ventana · su tarjeta es tarjeta_ev_<id>
//   mundo   lo que aparece afuera de la cafetería: [pieza, color, u, v, 1 si se toca] · vuelan: [color, u, v, alto, fase]
//   efecto  qué cambia mientras dura: caja, propina (monedas de los pedidos) o sucesos (imprevistos más seguidos), por cuánto se multiplica
//   recuerdo  el mueble que solo se gana aquí (en MUEBLES, con recuerdo: '<id>') · frases: lo que dicen los clientes
const EVENTO = {
  desde: 5, huecos: { media: [2, 5], finde: [5, 7] },   // días de la semana: lunes = 0
  entrega: {
    rondas: [['facil', 'facil', 'normal'], ['facil', 'normal', 'normal'], ['normal', 'normal', 'normal'], ['normal', 'normal', 'reto']],
    premios: [{ monedas: 20 }, { sobre: 1 }, { det: 1 }, { diamantes: 2 }],   // uno por ronda; con el último va el recuerdo. det = un regalo para un amigo (AMISTAD)
  },
  carrera: {
    pasos: [.08, .2, .36, .55, .76, 1],   // en qué parte de la meta está cada premio
    meta: { servir: nv => nv < 30 ? 60 : 50, unir: nv => nv < 10 ? 200 : 300 },   // se fija al empezar el evento (v3.78: servir da puntos según el esfuerzo, GOTAS_PEDIDO)
    premios: [{ monedas: 15 }, { sobre: 1 }, { det: 1 }, { monedas: 30 }, { sobre: 1 }, { diamantes: 2 }],
  },
  // v3.88, «Huellas en la arena»: cuatro playas (c columnas, f filas, t tesoros escondidos [ancho, alto]); cada pedido trae palas, las mismas que las gotas, y cada pala cava una casilla
  cava: { palas: 10, playas: [{ c: 3, f: 4, t: ['t1', 't7'] }, { c: 4, f: 5, t: ['t2', 't4', 't8'] }, { c: 5, f: 5, t: ['t3', 't5', 't9'] }, { c: 6, f: 5, t: ['t6', 't10', 't11', 't12'] }],
    tesoros: { t1: [2, 1], t2: [2, 1], t3: [2, 1], t4: [3, 1], t5: [3, 1], t6: [3, 1], t7: [2, 2], t8: [2, 2], t9: [2, 2], t10: [2, 2], t11: [3, 2], t12: [2, 3] },
    premios: [{ monedas: 20 }, { sobre: 1 }, { det: 1 }, { diamantes: 1 }] },
  // v3.88, «Los recuerdos de la casa»: la caja da piezas sin gastar energía, se unen en el banco y cada objeto lleva tres. Lo que falte espera a la próxima vez (S.arma)
  arma: { col: 6, fil: 4, caja: 12, horas: 2, premios: [{ monedas: 20 }, { sobre: 1 }, { det: 1 }, { diamantes: 1 }],
    cosas: [
      { mueble: 'radio_vieja', lleva: [4, 5, 6], cuento: `
* Un chisporroteo. Y después, una canción bajita.
mayer: Doce piezas y una tarde. Lo tengo apuntado.
odilio: En esa radio le pedí el primer baile.
mayer: Me pisó dos veces. Eso también lo apunté.` },
      { mueble: 'camara_vieja', lleva: [5, 6, 6], cuento: `
* Clic. La cámara vuelve a abrir su ojo.
laura: ¡Suena! Cuarenta años guardada y todavía suena.
heriberto: Con esa nos retrataron a Mary y a mí, el día que nos conocimos.
mary: Yo salí con los ojos cerrados. Es mi foto favorita.` },
      { mueble: 'barquito_odilio', lleva: [5, 6, 7], cuento: `
* La última pieza entra sin hacer fuerza, como si se acordara de su sitio.
odilio: Lo empecé cuando nació Majo.
majo: ¿Y por qué nunca lo terminaste, papá?
odilio: Quería terminarlo contigo.` },
    ] },
  lista: [
    { id: 'guagua', hueco: 'media', molde: 'entrega', nombre: '¡Llegó la guagua!', dice: 'Prepárales la merienda a los viajeros', gracias: '¡Todos comieron rico!', entra: 'rodando',
      ficha: 'ev_guagua', fondo: 'ev_calle', figuras: ['ev_guagua'], mundo: [['evento', 'guagua', 19.6, 26.7, 1]], recuerdo: 'maletas',
      efecto: { caja: 1.5, ico: ['icono_moneda', '🪙'], dice: 'Hay viajeros: la caja junta 50 % más' }, frases: ['¡Vine en la guagua!', '¡Qué viaje más lindo!', '¡Tremenda parada!'] },
    { id: 'cumple', hueco: 'media', molde: 'entrega', nombre: 'Fiesta sorpresa', dice: 'Sirve la mesa antes de que llegue', gracias: '¡Qué fiesta más linda!', clase: 'ev_fiesta',
      ficha: 'ev_fiesta', fondo: 'ev_calle', figuras: ['ev_fiesta'], mundo: [['evento', 'fiesta', 19.4, 25.1, 1]], recuerdo: 'globos',
      efecto: { propina: 1.15, ico: ['icono_moneda', '🪙'], dice: 'De fiesta: los pedidos pagan 15 % más' }, frases: ['¡Shhh, es sorpresa!', '¿Ya llegó el pastel?', '¡Que viva la fiesta!'] },
    { id: 'arma', hueco: 'media', molde: 'arma', nombre: 'Recuerdos de casa', gracias: '¡Quedó como nuevo!',
      ficha: 'arma_caja_abierta', fondo: 'arma_mesa', figuras: ['arma_caja'], mundo: [['radio_vieja', 'unico', 19.6, 25, 1]], recuerdo: 'radio_vieja',
      efecto: { caja: 1.5, ico: ['icono_moneda', '🪙'], dice: 'Vienen a mirar: la caja junta 50 % más' }, frases: ['¿Eso todavía sirve?', '¡Mi abuela tenía uno igual!', '¡Qué recuerdos!'] },
    { id: 'cometas', hueco: 'finde', molde: 'carrera', cuenta: 'servir', nombre: 'Feria de cometas', como: 'Sirve pedidos: cada cometa vale un punto', gracias: '¡Todas las cometas volaron!',
      ficha: 'feria_rombo', fondo: 'feria_paisaje', figuras: ['feria_rombo', 'feria_chichigua', 'feria_pez', 'feria_cayena', 'feria_taza', 'feria_sol'], recuerdo: 'cometa_poste',
      vuelan: [['sol', 10.2, 21.3, 3.2, 0], ['mar', 10.3, 18.3, 4.2, 2.1], ['flor', 12.9, 17.7, 3.4, 4], ['mar', 22, 8, 4.6, 1.2], ['sol', 27, 12, 4.4, 3.3], ['flor', 3, 24, 4.2, 5.2]],
      efecto: { sucesos: 2, ico: ['icono_confeti', '🎉'], dice: 'Día de feria: el doble de sorpresas' }, frases: ['¡Mira esa cometa!', '¡Qué viento más rico!', '¡Yo quiero volar una!'] },
    { id: 'faroles', hueco: 'finde', molde: 'carrera', cuenta: 'unir', nombre: 'Noche de faroles', como: 'Une piezas para encender los faroles', gracias: '¡Encendiste todos los faroles!',
      ficha: 'ev_farol', fondo: 'ev_noche', figuras: ['ev_farol'], clase: 'ev_faroles', recuerdo: 'farolito',
      mundo: [4, 8, 17.5, 21.5, 25.5, 29.5].map((u, k) => ['farolito', ['coral', 'sol', 'mar'][k % 3], u, 24.6]),
      efecto: { caja: 1.5, ico: ['icono_moneda', '🪙'], dice: 'De paseo: la caja junta 50 % más' }, frases: ['¡Qué lindos los faroles!', '¡Parece un cuento!', '¡La calle está preciosa!'] },
    { id: 'cava', hueco: 'finde', molde: 'cava', nombre: 'Huellas en la arena', gracias: '¡No quedó nada enterrado!',
      ficha: 'cava_t11', fondo: 'cava_playa', figuras: ['cava_pala', 'cava_monton'], mundo: [['casita_nani', 'unico', 19.6, 25, 1]], recuerdo: 'casita_nani',
      efecto: { sucesos: 2, ico: ['icono_confeti', '🎉'], dice: 'Día de playa: el doble de sorpresas' }, frases: ['¡Encontré una huella!', '¿Qué habrá debajo?', '¡Traigo arena en los zapatos!'] },
    // Las fechas especiales (v3.88), una vez al año: `cada` dice de qué día a qué día. Esa semana los de siempre le dejan su sitio. dura = cuántas veces más larga es su meta
    { id: 'amor', cada: a => [new Date(a, 1, 10), new Date(a, 1, 16)], dura: 2, molde: 'carrera', cuenta: 'servir', nombre: 'San Valentín', como: 'Sirve pedidos y reúne cartas de amor', gracias: '¡Qué noche más linda!', clase: 'ev_fecha ev_amor', vida: 9,
      ficha: 'fe_amor_carta', fondo: 'fe_amor_fondo', figuras: ['fe_amor_carta', 'fe_amor_corona', 'fe_amor_regalo', 'fe_amor_vela', 'fe_amor_mariposa', 'fe_amor_petalos'], mundo: [['arco_amor', 'unico', 19.6, 25, 1]], recuerdo: 'arco_amor',
      efecto: { propina: 1.15, ico: ['icono_moneda', '🪙'], dice: 'De amor: los pedidos pagan 15 % más' }, frases: ['¿Me pones dos cucharitas?', '¡Es nuestra primera cita!', '¡Le escribí una carta!'] },
    { id: 'carnaval', cada: a => [new Date(a, 1, 21), new Date(a, 1, 27)], dura: 2, molde: 'carrera', cuenta: 'unir', nombre: '¡Carnaval!', como: 'Une en el tablero y arma la comparsa', gracias: '¡Qué comparsa!', clase: 'ev_fecha ev_carnaval', vida: 14,
      ficha: 'fe_carnaval_cuernos', fondo: 'fe_carnaval_fondo', figuras: ['fe_carnaval_tambor', 'fe_carnaval_cuernos', 'fe_carnaval_plumas', 'fe_carnaval_serpentina', 'fe_carnaval_sol', 'fe_carnaval_confeti'], mundo: [['mascara_carnaval', 'unico', 19.6, 25, 1]], recuerdo: 'mascara_carnaval',
      efecto: { sucesos: 2, ico: ['icono_confeti', '🎉'], dice: 'Pasa la comparsa: el doble de sorpresas' }, frases: ['¡Ya se oye el tambor!', '¿Me conoces, mascarita?', '¡Tengo confeti hasta en el café!'] },
    { id: 'madres', cada: a => { const d = new Date(a, 4, 31); d.setDate(31 - d.getDay()); return [new Date(a, 4, d.getDate() - 4), d]; }, molde: 'entrega', nombre: 'Día de las Madres', dice: 'Pónganle la mesa a mamá', gracias: '¡Feliz día, mamá!', clase: 'ev_fecha ev_madres', vida: 3,   // el último domingo de mayo
      ficha: 'fe_madres_flores', fondo: 'fe_madres_fondo', figuras: ['fe_madres_flores', 'fe_madres_bizcocho', 'fe_madres_cafe', 'fe_madres_tarjeta', 'fe_madres_regalo', 'fe_madres_globo'], mesa: [1, 2, 3, 3, 4, 4], mundo: [['butaca_mama', 'unico', 19.6, 25, 1]], recuerdo: 'butaca_mama',
      efecto: { caja: 1.5, ico: ['icono_moneda', '🪙'], dice: 'Con mamá: la caja junta 50 % más' }, frases: ['¡Hoy invito yo, mamá!', '¿Tienen café para dos?', '¡Le traje flores!'] },
  ],
};
const FIN_BIENVENIDA = 5;   // Último nivel que muestra los regalos con progreso de bienvenida
// Visitas de la bahía. Una de cada tipo por temporada, sin reloj ni coste de entrada.
const MOTIVO_ENCARGO = {
  majo: 'Hoy vienen mis amigas a conocer la cafetería.', christian: '¡Terminamos la terraza! Quiero invitar al equipo.',
  mary: 'Voy a dar una sorpresa en la merienda familiar.', mayer: 'Hoy reuní al club de lectura en el jardín.',
  odilio: 'Se nos hizo tarde en el ensayo. ¡Qué hambre!', heriberto: 'De camino a casa quiero llevar algo para compartir.',
  laura: 'Vamos de paseo a la playa. Me toca llevar la merienda.', fiorella: 'Quiero retratar tu plato estrella con la luz del atardecer.',
  yaneth: 'Tengo invitados en casa y me falta el toque final.', gabriella: 'Nos reunimos en el muelle para ver la puesta de sol.', sasha: '¡Hoy celebramos un cumpleaños en la bahía!',
  cano: 'Hoy toca dominó. Yo llevo la merienda.', erito: 'Prometí llevar algo para el partido.', jose: 'Vamos a ver el atardecer en el muelle. ¿Me preparas algo para compartir?',
  mayi: 'Vine de vacaciones a ver a mi sobrino. ¿Me preparas algo para los dos?'
};
const VISITAS_CARTAS = {
  mayer: { nombre: 'Merienda especial', charla: ['Aparté la mesita junto a las flores para nuestra merienda.', '¿Te hago el capuchino que te gusta?', '¡Sí! ¿Me dibujas una flor en la espuma?', 'Una flor para ti. Guárdame la silla de al lado.'], reto: 'Alta', cartas: 1, min: 2, items: [{ c: 'cafe', l: 8 }] },
  odilio: { nombre: 'Serenata', charla: ['Esta noche estreno una canción en la terraza.', '¿Me dejas oír un pedacito?', '¡Claro! Pero primero, un sándwich y algo frío para la voz.', 'Yo preparo la merienda. Tú afina esa guitarra.'], reto: 'Muy alta', cartas: 2, min: 3, items: [{ c: 'pan', l: 9 }, { c: 'tefrio', l: 6 }] },
  fiorella: { nombre: 'Sesión de fotos', charla: ['¡Mira cómo entra el sol por esa ventana!', '¿Trajiste la cámara?', 'Sí. Quiero una foto del moka, el pastel y el sándwich juntos.', '¡Perfecto! Preparo los tres y tú eliges el ángulo.'], reto: 'Experta', cartas: 4, min: 4, items: [{ c: 'cafe', l: 10 }, { c: 'naranja', l: 7 }, { c: 'pan', l: 7 }] },
};
const ALBUM = {
  desde: 3, porSobre: 3, porNivel: 1, repetida: 5,
  suerte: [42, 30, 17, 8, 3],
  ayuda: .25, guarda: 5, sobra: 25,
  temporadas: [
    { id: 'nav', nombre: 'Navidad en la bahía', desde: '12-18', dias: 20, premio: { diamantes: 5, monedas: 800, id: 'cofre_dorado', mueble: 'bici_majo' }, temas: [
      { id: 'cena', nombre: 'La cena de Nochebuena', tono: '#f3b25a', premio: { monedas: 40 }, est: '111223',
        cartas: ['Pernil asado', 'Pastelitos en hoja', 'Pan de telera', 'Ensalada rusa', 'Moro humeante', 'Ponche de canela'] },
      { id: 'tazas', nombre: 'Tacitas de invierno', tono: '#8fd3e8', premio: { det: 'coco' }, est: '112233',
        cartas: ['Palma nevada', 'Don Pelícano', 'Chocolate de mar', 'Bastón de caramelo', 'Dos que se quieren', 'Casita en la nieve'] },
      { id: 'medias', nombre: 'Medias en la ventana', tono: '#f09a8e', premio: { monedas: 60 }, est: '112334',
        cartas: ['Huellita', 'Media del mar', 'Media de mangos', 'Mediecitas', 'Cola de sirena', 'Media dorada'] },
      { id: 'arbol', nombre: 'El arbolito de la playa', tono: '#9fdc9a', premio: { monedas: 80 }, est: '122334',
        cartas: ['Estrella de la punta', 'Ola en una bola', 'Guirnalda de caracoles', 'Palmita en su lata', 'Pelícano de madera', 'Arbolito de playa'] },
      { id: 'parranda', nombre: 'La parranda', tono: '#f7cf62', premio: { det: ['ramo', 'pulsera'] }, est: '123344',
        cartas: ['La güira', 'La tambora', 'El acordeón', 'Las maracas', 'La pandereta', 'La guitarra'] },
      { id: 'noches', nombre: 'Noches de la bahía', tono: '#9aa8ee', premio: { id: 'cofre_sencillo' }, est: '233445',
        cartas: ['La casita encendida', 'El faro de regalo', 'La sorpresa', 'El botecito', 'La fogata', 'Estrella fugaz'] },
    ] },
    { id: 'car', nombre: 'Bahía de Carnaval', desde: '02-08', dias: 20, premio: { diamantes: 5, monedas: 800, id: 'cofre_dorado', mueble: 'cajita_musica' }, temas: [
      { id: 'mascaras', nombre: 'Caras de carnaval', tono: '#f3a6d0', premio: { monedas: 40 }, est: '111223',
        cartas: ['Cuernos de colores', 'Antifaz de plumas', 'Pez brillante', 'Sol de fiesta', 'Mariposa', 'Espejitos de oro'] },
      { id: 'comparsa', nombre: 'La comparsa', tono: '#f0a25f', premio: { det: 'pulsera' }, est: '112233',
        cartas: ['Traje de cintas', 'Capa de conchas', 'Sombrero de flores', 'Botas con cascabel', 'Bastón de fiesta', 'Corona de frutas'] },
      { id: 'dulces', nombre: 'Dulces de feria', tono: '#f7bcc9', premio: { monedas: 60 }, est: '112334',
        cartas: ['Nube de azúcar', 'Manzana de caramelo', 'Paletas de coco', 'Cono de maní', 'Yaniqueque', 'Batida de mango'] },
      { id: 'amor', nombre: 'Cartas de amor', tono: '#f58f9c', premio: { monedas: 80 }, est: '122334',
        cartas: ['Sobre rosado', 'Mensaje en botella', 'Cayenas rojas', 'Bombones', 'Un solo corazón', 'Candado del amor'] },
      { id: 'ritmo', nombre: 'Suena el malecón', tono: '#f7cf62', premio: { det: ['coco', 'libro'] }, est: '123344',
        cartas: ['Trompeta con confeti', 'La conga', 'Bocina con luces', 'Tocadiscos rojo', 'El silbato', 'Micrófono de oro'] },
      { id: 'desfile', nombre: 'El desfile', tono: '#8fd9cf', premio: { id: 'cofre_sencillo' }, est: '233445',
        cartas: ['Carroza pelícano', 'Guagua de flores', 'Con antifaz', 'Lluvia de confeti', 'Globo ballena', 'Fuegos sobre el faro'] },
    ] },
    { id: 'flo', nombre: 'Flores de la bahía', desde: '04-05', dias: 20, premio: { diamantes: 5, monedas: 800, id: 'cofre_dorado', mueble: 'carretilla_flores' }, temas: [
      { id: 'jardin', nombre: 'El jardín de Mary', tono: '#f3a6c4', premio: { monedas: 40 }, est: '111223',
        cartas: ['Cayena en tiesto', 'Orquídea en coco', 'Girasol en taza', 'Rosa de Bayahíbe', 'Buganvilla en arco', 'Regadera dorada'] },
      { id: 'bichitos', nombre: 'Bichitos con alas', tono: '#9fdc9a', premio: { det: 'ramo' }, est: '112233',
        cartas: ['Mariposa naranja', 'Mariquita con botas', 'Abejita y su miel', 'Libélula turquesa', 'Colibrí verde', 'Mariposa de vidrio'] },
      { id: 'dulces', nombre: 'Dulces de Semana Santa', tono: '#f3b25a', premio: { monedas: 60 }, est: '112334',
        cartas: ['Habichuelas con dulce', 'Pan de batata', 'Majarete', 'Arroz con leche', 'Torrijas con miel', 'Bandeja de dulces'] },
      { id: 'sombreros', nombre: 'Sombreros de paseo', tono: '#f7cf62', premio: { monedas: 80 }, est: '122334',
        cartas: ['Sombrero de paja', 'Pamela rosada', 'Gorrita con concha', 'Sombrero pescador', 'Diadema de flores', 'Corona dorada'] },
      { id: 'pajaros', nombre: 'Cantan temprano', tono: '#8fd3e8', premio: { det: ['coco', 'pulsera'] }, est: '123344',
        cartas: ['Cigüita amarilla', 'Cotorra glotona', 'Pelícano con pez', 'Nido con huevitos', 'Jaula con flores', 'Flamenco elegante'] },
      { id: 'picnic', nombre: 'Picnic en la loma', tono: '#f09a8e', premio: { id: 'cofre_sencillo' }, est: '233445',
        cartas: ['Canasta tejida', 'Mantel y sandía', 'Termo y tacitas', 'Cometa con lazos', 'Bici con flores', 'Árbol y columpio'] },
    ] },
    { id: 'ver', nombre: 'Verano en la bahía', desde: '07-05', dias: 20, premio: { diamantes: 5, monedas: 800, id: 'cofre_dorado', mueble: 'carrito_helados' }, temas: [
      { id: 'helados', nombre: 'Helados de la esquina', tono: '#f7bcc9', premio: { monedas: 40 }, est: '111223',
        cartas: ['Paleta de tamarindo', 'Cono de coco', 'Frío frío', 'Helado en piña', 'Sándwich de concha', 'Copa gigante'] },
      { id: 'orilla', nombre: 'La orilla', tono: '#f7cf62', premio: { det: 'coco' }, est: '112233',
        cartas: ['Baldecito y palita', 'Pelota de playa', 'Toalla y sandalias', 'Nevera con frutas', 'Sombrilla de rayas', 'Castillo de arena'] },
      { id: 'fondo', nombre: 'Bajo el mar', tono: '#8fd3e8', premio: { monedas: 60 }, est: '112334',
        cartas: ['Pez globo', 'Caballito de mar', 'Pulpo con lentes', 'Tortuga florida', 'Medusa brillante', 'Ballenita arcoíris'] },
      { id: 'frutas', nombre: 'Frutas de aquí', tono: '#9fdc9a', premio: { monedas: 80 }, est: '122334',
        cartas: ['Mango en cuadritos', 'Lechosa abierta', 'Guineítos', 'Limoncillos', 'Piña con lentes', 'Canasta y cotorra'] },
      { id: 'botes', nombre: 'Todos a bordo', tono: '#8fd9cf', premio: { det: ['pulsera', 'libro'] }, est: '123344',
        cartas: ['Botecito de remos', 'Velero de rayas', 'Bote banana', 'Kayak turquesa', 'Yola florida', 'Barco de fiesta'] },
      { id: 'fogata', nombre: 'Noche de fogata', tono: '#9aa8ee', premio: { id: 'cofre_sencillo' }, est: '233445',
        cartas: ['Malvaviscos', 'Linterna', 'Manta y almohadas', 'Luciérnagas', 'Casa de campaña', 'Fogata y estrellas'] },
    ] },
    { id: 'cos', nombre: 'La cosecha del café', desde: '10-05', dias: 20, premio: { diamantes: 5, monedas: 800, id: 'cofre_dorado', mueble: 'molino_cafe' }, temas: [
      { id: 'grano', nombre: 'Del grano a la taza', tono: '#e0a06a', premio: { monedas: 40 }, est: '111223',
        cartas: ['Cerezas de café', 'Canasto de granos', 'Saco de yute', 'Molinillo', 'Colador de tela', 'Greca dorada'] },
      { id: 'finca', nombre: 'La finca de la loma', tono: '#9fdc9a', premio: { det: 'libro' }, est: '112233',
        cartas: ['Casita de madera', 'Burrito cargado', 'Gallo en la cerca', 'Puente del río', 'Tractorcito rojo', 'Loma al amanecer'] },
      { id: 'pan', nombre: 'Pan caliente', tono: '#f3b25a', premio: { monedas: 60 }, est: '112334',
        cartas: ['Pan sobao', 'Quipe', 'Hojaldre', 'Bizcocho de maíz', 'Rosquitas', 'Horno de leña'] },
      { id: 'abuela', nombre: 'Cosas de la abuela', tono: '#f3a6c4', premio: { monedas: 80 }, est: '122334',
        cartas: ['Mecedora y tejido', 'Radio antigua', 'Plancha de hierro', 'Baúl con mantas', 'Máquina de coser', 'Cajita con bailarina'] },
      { id: 'lluvia', nombre: 'Cuando llueve', tono: '#8fd3e8', premio: { det: ['ramo', 'coco'] }, est: '123344',
        cartas: ['Botas en el charco', 'Paraguas coral', 'Capita turquesa', 'Barquito de papel', 'Ventana con gotas', 'Nube contenta'] },
      { id: 'noche', nombre: 'Cuentos de noche', tono: '#9aa8ee', premio: { id: 'cofre_sencillo' }, est: '233445',
        cartas: ['Vela en su plato', 'Libro de cuentos', 'Búho con lentes', 'Pijama de estrellas', 'Luna en hamaca', 'Dulces sueños'] },
    ] },
  ],
  // El álbum de antes (v3.46 a v3.84): premio de cada grupo y estrellas de cada cromo, solo para pagarle lo suyo a quien lo tenía (formato 18)
  viejo: [
    ['vecinos', { diamantes: 8, energia: 12 }, { c_mariela: 1, c_nico: 1, c_nina: 1, c_dona_ines: 2, c_capitan: 2, c_yaneth: 2, c_fiorella: 3, c_laura: 4, c_sasha: 5 }],
    ['dulces', { diamantes: 8, id: 'cofre_sencillo' }, { c_cafe_2: 1, c_pan_4: 1, c_tefrio_2: 1, c_naranja_3: 2, c_cafe_7: 2, c_pan_12: 3, c_tefrio_7: 3, c_naranja_7: 4, c_cafe_14: 5 }],
    ['mar', { diamantes: 10, id: 'cofre_dorado' }, { c_concha_1: 1, c_flotador_1: 1, c_buceo_1: 1, c_mariscos_3: 2, c_flotador_6: 2, c_buceo_5: 3, c_mariscos_10: 4, c_flotador_10: 4, c_concha_12: 5 }],
    ['familia', { diamantes: 15, energia: 15 }, { c_majo: 4, c_christian: 4, c_mary: 4, c_gabriella: 3, c_odilio: 3, c_heriberto: 3, c_valeria: 3, c_fiore: 3, c_yane: 3, c_gaby: 3, c_sash: 3, c_nani: 5 }],
  ],
};
// Encanto ✨: cada punto es 1 % más de monedas en los pedidos, hasta ENCANTO_MAX %
const ENCANTO_MAX = 50;
// Tareas: lo que pide cada cliente para la cafetería. Se cumplen solas cuando la cafetería lo tiene y se cobran en la libreta.
// pide: lo que tiene que haber. Un mueble (mostrador: 1 = un mostrador), mesas, asientos (sillas que miran a una mesa), encanto,
// pintada (metros de pared pintada de otro color), ventanas, piso (m²), terrenos (cuántos tienes), banos (baños completos), y de la cafetería
// viva (v3.68) limpiezas, sucesos y estrellas (cuántas veces lo hizo), o un tipo (TIPOS_PIDE: luces,
// plantas o pared: cuenta cualquiera de ese tipo).
// cuesta: más o menos cuántas monedas hacen falta (con eso se avisa que ya alcanza). abre: muebles que se pueden comprar desde que se cobra
// v3.41: deseos por tipo, no por mueble (pedido del dueño: «Que haya más luz: pon 2 luces» cuenta cualquiera de las lámparas; ella
// elige cuál, de qué color y dónde). ids: lo que cuenta; cat: la categoría de Muebles que se abre al ir a construir
const TIPOS_PIDE = {
  luces: { cat: 'luces', ids: Object.keys(LUCES) },   // todo lo que alumbra (también el farol, la losa con luz y lo de Navidad)
  plantas: { cat: 'plantas', ids: CATEGORIAS.find(c => c.id === 'plantas').ids.concat(['arbusto', 'cantero', 'nochebuena']) },
  pared: { cat: 'deco', ids: Object.keys(MUEBLES).filter(id => MUEBLES[id].pared) },   // lo que se cuelga en la pared
};
const TAREAS = [
  { quien: 'mary',      dice: 'Pon un mostrador y, encima, la caja registradora.', que: 'Mostrador y caja', pide: { mostrador: 1, caja: 1 }, cuesta: 80, xp: 8, premios: ['cofre_1'], abre: ['cafetera'] },
  { quien: 'christian', dice: '¡Sin cafetera no hay cafecito! Ponla en el mostrador.', que: 'Una cafetera', pide: { cafetera: 1 }, cuesta: 60, xp: 10, premios: ['energia_2'], abre: ['florero', 'puesta'] },
  { quien: 'mayer',     dice: 'La gente quiere sentarse: 2 mesas con sus sillas.', que: '2 mesas con sillas', pide: { mesas: 2, asientos: 2 }, cuesta: 90, xp: 12, premios: ['cofre_1', 'caja_sorpresa'], abre: ['mesa_cuadrada', 'silla_cuero'] },
  { quien: 'laura',     dice: 'Un rincón verde: pon 2 plantas, las que más te gusten.', que: '2 plantas', pide: { plantas: 2 }, cuesta: 50, xp: 15, premios: ['cofre_2'], abre: ['lampara', 'monstera'] },
  { quien: 'christian', dice: '¡Esas paredes están muy simples! Píntalas de colores.', que: 'Pintar 8 m de pared', pide: { pintada: 8 }, cuesta: 30, xp: 18, premios: ['energia_2'], abre: ['estante', 'columna'] },
  { quien: 'odilio',    dice: 'Cada día viene más gente: hacen falta 4 asientos.', que: '4 asientos', pide: { asientos: 4 }, cuesta: 100, xp: 22, premios: ['cofre_2', 'moneda_3'], abre: ['sofa', 'banqueta'] },
  { quien: 'yaneth',    dice: '¡Que haya más luz! Pon 2 luces, las que tú quieras.', que: '2 luces', pide: { luces: 2 }, cuesta: 90, xp: 26, premios: ['cofre_3'], abre: ['alfombra'] },
  { quien: 'sasha',     dice: 'Que se sienta acogedor: llega a 15 de encanto ✨.', que: '15 de encanto', pide: { encanto: 15 }, cuesta: 300, xp: 30, premios: ['cofre_3', 'energia_2'], abre: ['palma', 'estante_botellas'] },
  { quien: 'mayer',     dice: '¡Ya no cabemos! Compra el terreno de al lado.', que: 'Comprar un terreno', pide: { terrenos: 2 }, cuesta: 800, xp: 32, premios: ['cofre_2', 'caja_sorpresa'] },
  { quien: 'fiorella',  dice: 'Con más espacio, haz el salón más grande.', que: '40 m² de piso', pide: { piso: 40 }, cuesta: 150, xp: 34, premios: ['energia_2'] },
  { quien: 'odilio',    dice: 'Más ventanas, para que entre la brisa del mar.', que: '5 ventanas', pide: { ventanas: 5 }, cuesta: 80, xp: 36, premios: ['cofre_3'] },
  { quien: 'heriberto', dice: 'Que quepan todos: llega a 8 asientos.', que: '8 asientos', pide: { asientos: 8 }, cuesta: 400, xp: 38, premios: ['cofre_2', 'moneda_3'] },
  { quien: 'laura',     dice: 'Súbele el encanto a 30 ✨, que dé gusto venir.', que: '30 de encanto', pide: { encanto: 30 }, cuesta: 900, xp: 40, premios: ['cofre_3', 'energia_2'] },
  { quien: 'heriberto', dice: '¡Más terreno para jugar! Compra otro.', que: 'Otro terreno', pide: { terrenos: 3 }, cuesta: 1500, xp: 42, premios: ['caja_sorpresa', 'caja_sorpresa', 'energia_2'] },
  { quien: 'gabriella', dice: 'Un salón tan grande necesita 12 asientos.', que: '12 asientos', pide: { asientos: 12 }, cuesta: 900, xp: 44, premios: ['cofre_3'], diamantes: 2 },
  { quien: 'yaneth',    dice: 'Llega a 45 de encanto ✨: la más linda de la playa.', que: '45 de encanto', pide: { encanto: 45 }, cuesta: 1500, xp: 46, premios: ['cofre_3', 'moneda_4'] },
  { quien: 'gabriella', dice: '¡Con 16 asientos no cabe nadie más!', que: '16 asientos', pide: { asientos: 16 }, cuesta: 1200, xp: 48, premios: ['cofre_3', 'energia_2'], diamantes: 2 },
  { quien: 'fiorella',  dice: '¡60 de encanto ✨! Que se sienta el Caribe de verdad.', que: '60 de encanto', pide: { encanto: 60 }, cuesta: 2000, xp: 50, premios: ['cofre_3', 'energia_3'], diamantes: 2 },
  { quien: 'mary',      dice: 'Un terreno más y media playa es tuya.', que: 'El cuarto terreno', pide: { terrenos: 4 }, cuesta: 2200, xp: 55, premios: ['cofre_3', 'cofre_3'], diamantes: 3 },
  // v3.41: más deseos por tipo, al final (así no se corre el número de la tarea de nadie)
  { quien: 'fiorella',  dice: 'Las paredes se ven solas: pon 3 cosas bonitas en la pared.', que: '3 cosas en la pared', pide: { pared: 3 }, cuesta: 200, xp: 58, premios: ['cofre_3'], diamantes: 2 },
  { quien: 'gabriella', dice: '¡Que de noche se vea como de día! Pon 6 luces donde quieras.', que: '6 luces', pide: { luces: 6 }, cuesta: 400, xp: 60, premios: ['cofre_3', 'energia_2'], diamantes: 2 },
  { quien: 'sasha',     dice: 'Un café lleno de verde: llega a 8 plantas.', que: '8 plantas', pide: { plantas: 8 }, cuesta: 450, xp: 62, premios: ['cofre_3', 'caja_sorpresa'], diamantes: 3 },
  // v3.68: los baños y la cafetería viva. cuesta 0 = no es de comprar: el botón lleva a hacerlo
  { quien: 'mayer',     dice: '¡Aquí hace falta un baño! Un cuartico con puerta, inodoro y lavamanos.', que: 'Un baño', pide: { banos: 1 }, cuesta: 720, xp: 64, premios: ['cofre_3', 'energia_2'], diamantes: 3 },
  { quien: 'sasha',     dice: 'Un baño sin espejo no es baño. ¡Pon uno!', que: 'Un espejo', pide: { espejo_bano: 1 }, cuesta: 160, xp: 66, premios: ['cofre_3'], diamantes: 2 },
  { quien: 'heriberto', dice: 'El baño, siempre limpiecito: límpialo 3 veces.', que: 'Limpiar el baño', pide: { limpiezas: 3 }, cuesta: 0, xp: 68, premios: ['cofre_3', 'caja_elige'], diamantes: 2 },
  { quien: 'mary',      dice: '¡Que se note! Consigue 2 estrellas en el letrero.', que: '2 estrellas', pide: { estrellas: 2 }, cuesta: 0, xp: 70, premios: ['cofre_3', 'energia_2'], diamantes: 3 },
  { quien: 'odilio',    dice: 'Aquí siempre pasa algo: atiende 6 imprevistos.', que: '6 imprevistos', pide: { sucesos: 6 }, cuesta: 0, xp: 72, premios: ['cofre_dorado'], diamantes: 3 },
  { quien: 'christian', dice: 'La fila del baño no termina… ¡hace falta otro!', que: 'Otro baño', pide: { banos: 2 }, cuesta: 720, xp: 74, premios: ['cofre_3', 'energia_3'], diamantes: 3 },
  { quien: 'laura',     dice: '¡80 de encanto ✨! La más linda de toda la costa.', que: '80 de encanto', pide: { encanto: 80 }, cuesta: 3000, xp: 76, premios: ['cofre_dorado', 'caja_elige'], diamantes: 3 },
  { quien: 'yaneth',    dice: '4 estrellas: ¡van a venir de todas partes!', que: '4 estrellas', pide: { estrellas: 4 }, cuesta: 0, xp: 80, premios: ['cofre_dorado', 'cofre_dorado'], diamantes: 4 },
];
// v3.88: cada tarea con su cuento: lo que suelta quien la pidió al cobrarla (mismos renglones que HISTORIA). La clave es el número de la tarea.
// Las que no están aquí (1, 2, 3, 5, 7, 8, 9 y 12) son las que pide la historia: al cobrarlas sigue su escena
const CUENTO_TAREA = {
  4: `
laura cel: ¿Ya pusiste las matas? ¡Mándame foto!
majo cel: Ahí va. La grande se llama Doña Hoja.
laura cel: ¿Le pusiste nombre a una mata?
majo cel: Si una le habla, crece más rápido. Es ciencia.`,
  6: `
odilio: Cuatro sillas. Ya tengo dónde sentarme a no hacer nada.
majo: ¿Y por qué siempre escoges la de la esquina?
odilio: Porque desde ahí te veo trabajar. Y me siento orgulloso sin que se note.
majo: Papi… se nota.`,
  10: `
fiorella: ¡Mira este piso! Aquí sí se puede bailar.
majo: Esto es una cafetería, {fiorella}.
fiorella: Las mejores fiestas empiezan en una cocina. Y la tuya ya tiene pista.`,
  11: `
odilio: Cuando eras chiquita, no te dormías si no te abría la ventana.
majo: Decía que el mar me estaba contando algo.
odilio: ¿Y qué te contaba?
majo: Creo que esto.`,
  13: `
laura: Ya no hay que buscarle el ángulo bueno. ¡Todos son buenos!
majo: ¿Y por qué tú nunca sales en las fotos?
laura: Porque alguien tiene que cuidar el recuerdo. Además, siempre parpadeo.`,
  14: `
heriberto: Aquí mismo, los domingos, se jugaba dominó hasta que se iba la luz.
majo: ¿Y después?
heriberto: Después se jugaba con velas. Nadie quería ser el primero en irse.
majo: Entonces aquí va una mesa. Y velas, por si acaso.`,
  15: `
gabriella: ¿Te fijaste? La gente se sienta siempre en el mismo sitio.
majo: ¿Todos?
gabriella: Todos. Menos {christian}. Ese se sienta donde se vea la barra.`,
  16: `
yaneth: Hoy entregué siete cartas con esta misma dirección.
majo: ¿Siete? ¿Y qué dicen?
yaneth: Que si hay mesa para el domingo. Yo no las leí… las leí por encima.`,
  17: `
gabriella: Conté dieciséis sillas y diecisiete personas.
majo: ¿Y quién se quedó de pie?
gabriella: Nadie. {mary} cargó a un niño que ni conocía.`,
  18: `
fiorella: Cuando cerré la última oficina donde trabajé, nadie se despidió.
majo: No me lo habías contado.
fiorella: Aquí llevo un mes, y hasta el perico me dice adiós.
majo: Entonces no te vayas.`,
  19: `
mary: ¡Media playa! Cuando yo me casé no teníamos ni media mesa.
majo: ¿Y cómo hicieron?
mary: Comíamos de pie, muertos de la risa. La mesa llegó después. La risa no se fue nunca.`,
  20: `
fiorella: Esa pared estaba pidiendo algo a gritos.
majo: ¿Las paredes te hablan?
fiorella: A {majo} le habla el mar. A mí, las paredes. Cada quien con lo suyo.`,
  21: `
gabriella: Desde el muelle se ve tu ventana encendida.
majo: ¿De verdad? ¿Desde tan lejos?
gabriella: Los pescadores dicen que ya no buscan el faro. Buscan la cafetería.`,
  22: `
sasha: Tengo una pregunta. ¿Las matas oyen?
majo: {laura} dice que sí.
sasha: Entonces saben TODO lo que se habla aquí.
majo: …Voy a mover a Doña Hoja para la cocina.`,
  23: `
mayer: ¿Sabes por qué te pedí un baño?
majo: Porque sin baño no hay cafetería.
mayer: Porque hoy una señora se iba temprano por eso. Y estaba contando algo precioso.
mayer: Nadie debería irse a mitad de una historia.`,
  24: `
sasha: Un espejo sirve para tres cosas.
majo: ¿Para cuáles?
sasha: El pelo, los dientes y darse ánimo antes de decir algo importante.
majo: ¿Por eso {christian} tardó tanto ahí adentro?`,
  25: `
heriberto: Mi mamá decía: si quieres conocer una casa, mírale el baño.
majo: ¿Y qué diría de este?
heriberto: Se quedaría callada. Y eso, en ella, era un aplauso.`,
  26: `
mary: ¡Dos estrellas! Yo ya llamé a todo el mundo.
majo: ¿A quién?
mary: A mi hermana, a la otra hermana y a un número equivocado. Va a venir el domingo.`,
  27: `
odilio: Se derramó el jugo, se perdió un bolso y llegó una camioneta sin avisar.
majo: ¿Y tú qué hiciste?
odilio: Lo mismo que tú: resolver. Eso no te lo enseñé, eso lo sacaste de tu mamá.
majo: ¿Se lo digo?
odilio: Ni se te ocurra.`,
  28: `
christian: Listo el segundo baño. Esta vez no dejé ningún tornillo flojo.
majo: ¿Ninguno?
christian: Ya no me hace falta una excusa para venir.`,
  29: `
laura: Pon la cámara ahí. No, más para acá. ¡Ya!
majo: ¿Y tú?
laura: Yo también salgo. Esta no me la quiero perder.
* Parpadeó. Pero salió.`,
  30: `
yaneth: Llegó una carta de muy lejos. Dice: «A la cafetería de las cuatro estrellas».
majo: ¿Sin dirección?
yaneth: Sin dirección. Y mira: llegó igual.`,
};
// Número de la tarea que abre un mueble (-1: se compra desde el principio)
const tareaQueAbre = id => TAREAS.findIndex(t => (t.abre || []).includes(id));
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
  // Más reto (v2.39): un cofre y una pieza por nivel; el cofre regalo cada 2 niveles, el adivino cada 4, la gema cada 5, las tijeras cada 6 y la Caja tú eliges cada 6
  const r = [{ t: 'esp', id: nv < 4 ? 'cofre_1' : nv < 8 ? 'cofre_2' : 'cofre_3' }];
  if (nv % 2 === 0) r.unshift({ t: 'esp', id: 'regalo_1' });
  // Generador nuevo en los niveles de GEN_DESDE; si no, una pieza de uno de los que ya tiene (más grande mientras más nivel)
  const nuevo = Object.keys(GEN_DESDE).find(k => GEN_DESDE[k] === nv && nv > 1);
  if (nuevo) r.push({ t: 'gen', id: nuevo + '_4' });
  else { const ab = Object.keys(GEN_DESDE).filter(k => GEN_DESDE[k] <= nv); r.push({ t: 'gen', id: ab[nv % ab.length] + '_' + (nv < 3 ? 1 : nv < 8 ? 2 : nv < 14 ? 3 : 4) }); }
  if (nv % 4 === 0) r.push({ t: 'esp', id: nv < 8 ? 'cofre_adivino_1' : 'cofre_adivino_2' });
  if (nv % 5 === 0) r.push({ t: 'esp', id: 'gema_arcoiris' });
  if (nv % 6 === 3) r.push({ t: 'esp', id: 'tijeras' });   // v3.28: las tijeras en los niveles 3, 9, 15…
  if (nv % 6 === 0) r.push({ t: 'esp', id: 'caja_elige' });   // v3.60: la Caja tú eliges en los niveles 6, 12, 18…
  return r;
}
// Las personas del juego. Desde v3.63 (pedido del dueño) solo salen las del ELENCO (abajo): Majo, Christian, Mary, Mayer, Odilio, Heriberto, Laura, Fiorella, Yaneth, Gabriella y Sasha. Las otras 7
// están pendientes hasta tener sus dibujos en el formato nuevo (qué le falta a cada una: taller/personajes/PENDIENTES.md). Su renglón se
// queda aquí guardándoles el lugar: los pedidos y las fotos del perfil se guardan con ese número, así que nunca se borra ni se reordena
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
  { id: 'yaneth',    nombre: 'Yaneth',        emo: '👩🏽‍🦱' },   // en el juego desde v3.73, con sus 3 dibujos y su video
  { id: 'fiorella',  nombre: 'Fiorella',      emo: '👩🏽' },   // en el juego desde v3.73, con sus 3 dibujos y su video
  { id: 'laura',     nombre: 'Laura Valeria', emo: '👩🏻' },   // en el juego desde v3.67, con sus 4 dibujos
  { id: 'gabriella', nombre: 'Gabriella',     emo: '👱🏽‍♀️' },   // en el juego desde v3.73, con sus 3 dibujos y su video
  { id: 'sasha',     nombre: 'Sasha',         emo: '👩🏽' },   // en el juego desde v3.73, con sus 3 dibujos y su video
  // Majo como clienta (v3.01): solo llega cuando la encargada es otra (la foto del perfil); en el perfil no sale (ya está de primera)
  { id: 'majo',      nombre: 'Majo',          emo: '👩🏽' },
  // Mary (v3.18): hecha con la base de Majo y Christian (sus 4 dibujos: busto, de pie, sentada de frente y de espaldas)
  { id: 'mary',      nombre: 'Mary',          emo: '👩🏽' },
  // Mayer (v3.60): la cuarta del elenco, con sus 4 dibujos hechos con la misma base
  { id: 'mayer',     nombre: 'Mayer',         emo: '👱🏽‍♀️' },
  // Odilio (v3.64): el quinto, con sus 3 dibujos y su video
  { id: 'odilio',    nombre: 'Odilio',        emo: '👨🏽‍🦱' },
  // Heriberto (v3.64): el papá de Christian, con sus 3 dibujos y su video
  { id: 'heriberto', nombre: 'Heriberto',     emo: '👨🏽‍🦳' },
  { id: 'cano',      nombre: 'Cano',          emo: '👴🏽', rincon: 'mary' },
  { id: 'erito',     nombre: 'Erito',         emo: '🧔🏽', rincon: 'christian' },
  { id: 'jose',      nombre: 'José',          emo: '👨🏽‍🦱', rincon: 'majo' },
  { id: 'mayi',      nombre: 'Mayi',          emo: '👩🏽' },
];
const JUGADORA = { id: 'jugadora', nombre: 'Majo', emo: '👩🏽' };
// Quiénes están en el juego (v3.18; desde v3.63, los únicos): los que tienen todo (foto, foto con vida, de pie, sentados de frente y de
// espaldas). Se eligen en el perfil en este orden; el elegido atiende y los demás llegan como clientes. Para sumar uno, agrega su id aquí
const ELENCO = ['jugadora', 'christian', 'mary', 'mayer', 'odilio', 'heriberto', 'laura', 'fiorella', 'yaneth', 'gabriella', 'sasha', 'cano', 'erito', 'jose', 'mayi'];
// Tablero de 7 × 9 en todos los aparatos (antes el iPad tenía 8 × 8: esas partidas se pasan solas en cambiarTablero).
// TABLETA se decide por el aparato (no por la ventana): así al girar el iPad nada se reacomoda
const TABLETA = Math.min(screen.width, screen.height) >= 700;
document.documentElement.classList.toggle('tableta', TABLETA);
const COLS = 7, FILAS = 9;
const rc = (r, c) => r * COLS + c;  // número de casilla según fila y columna
const ENERGIA_MAX = 100;
// 1 de energía cada 3 minutos (gratis): se llena en 5 horas. v3.81 (el dueño: «ajusta demasiado más la dificultad»); antes cada 2, y hasta v3.42 cada 1
const SEGUNDOS_POR_ENERGIA = 180;
// La energía guardada de más se dejó en este tope dos veces, para emparejar a todos: en v3.42 (había quien tenía 700) y en v3.72. No es un límite:
// después se puede pasar de 100 y de 150 como siempre
const ENERGIA_TOPE_AJUSTE = 150;
const PRECIO_ENERGIA = 20;         // la tienda vende 20 de energía (en monedas cuesta 80, y sube con cada compra del día)
// Energía y diamantes que regala cada nivel nuevo (antes 50 y 3: sobraba mucho y el juego era muy fácil)
const ENERGIA_POR_NIVEL = 5, DIAMANTES_POR_NIVEL = 1;   // v3.81: antes 8 y 2
// Los generadores sueltan más de lo que piden los clientes en la fila: cada cadena pedida pesa esto (1 = parejo)
const PEDIDO_PESA = 3;
const maxNivel = c => CADENAS[c].niveles.length;
// Casillas libres al empezar (el resto del tablero está tapado)
const ZONA_INICIAL = [3, 4, 5].flatMap(r => [1, 2, 3, 4, 5].map(c => rc(r, c)));
// Guía de la primera vez (v3.67, js/guia.js): Majo enseña jugando, con lo que hay que tocar iluminado y una manita que lo hace.
// txt: lo que dice ({quien} = el primer cliente); senala: qué se ilumina (SENALA en js/guia.js); espera: qué la hace seguir (une, sirve, genera) y
// cuántas veces; ok: el botón, si se sigue tocando; premio: lo que regala al terminar ese paso. claro = sin sombra alrededor. Las pruebas la apagan con SIN_GUIA
const GUIA_ACTIVA = !window.SIN_GUIA;
const GUIA = [
  { txt: 'La primera tanda la hacemos a medias. ¿Empezamos?', ok: '¡Vamos!' },
  { txt: '<b>Arrastra</b> un vaso encima del otro y se vuelven algo mejor.', espera: 'une', senala: 'par' },
  { txt: '¡Eso es lo que quiere <b>{quien}</b>! Toca <b>¡Servir!</b>', espera: 'sirve', senala: 'servir' },
  { txt: 'Con las <b>monedas</b> construyes tu cafetería. Con las <b>estrellas</b> subes de nivel.', ok: '¡Qué bien!', senala: 'ganas' },
  { txt: 'La <b>cafetera</b> da más. Tócala unas veces: cada toque gasta un poquito de <b>energía</b>.', espera: 'genera', veces: 4, senala: 'cafetera' },
  { txt: 'Arriba ves qué quieren. <b>Saca, une y sirve.</b> Toma estas monedas para empezar a construir.', ok: '¡Gracias!', senala: 'fila', premio: { monedas: 80 } },
];
// Consejos: salen una sola vez, cuando hacen falta (CUANDO en js/guia.js), solo a quien empezó con la guía. Se cierran haciéndolo; tocándolos se van un rato
// (CONSEJO_VUELVE) y vuelven si siguen haciendo falta. Cómo se construye lo enseñan las CLASES de abajo
const CONSEJO_VUELVE = 5 * 60e3;
const CONSEJOS = [
  { id: 'camino', txt: 'Falta cómo llegar. Toca las <b>piedras</b> y haz el caminito hasta la puerta.', senala: 'camino' },
  { id: 'volver', txt: 'Falta la <b>cafetera</b>. ¡Vamos a ganar monedas! Toca el batidor.', senala: 'batidor' },
  { id: 'tienda', txt: '¡Tu primer cofre es <b>gratis</b>! Toca el carrito para ir a la <b>tienda</b>.', senala: 'tienda', espera: 'tienda' },
  { id: 'cartas', txt: 'Tienes sobres por abrir. Toca el <b>álbum</b> para descubrir tus cartas.', senala: 'cartas', espera: 'cartas' },
  { id: 'receta', txt: '¿No sabes cómo se hace? Toca la <b>comida</b> que pide y te lo enseño.', senala: 'receta', espera: 'receta' },
  { id: 'regalos', txt: 'Toca la <b>caja con la flecha</b>. Cada toque baja un premio al tablero.', senala: 'regalos', espera: 'regalo' },
  { id: 'pompa', txt: '¡Una <b>burbuja</b>! Tócala para ver el precio en diamantes. También puedes dejarla ir.', senala: 'pompa', ok: 'Entendido' },
  { id: 'envuelto', txt: 'Lo que tiene <b>telaraña</b> se suelta poniéndole uno igual encima.', senala: 'envuelto' },
  { id: 'reto', txt: 'Este pedido cuesta más, pero paga <b>diamantes</b>.', senala: 'reto', ok: '¡A por él!' },
  { id: 'lleno', txt: '¿Sin espacio? Guarda algo en el <b>armario</b> o véndelo.', senala: 'inventario', ok: '¡Entendido!' },
  { id: 'energia', txt: 'Te queda poca <b>energía</b>. Vuelve sola; mientras, pasa a ver tu cafetería.', senala: 'energia', ok: '¡Entendido!' },
  { id: 'encanto', txt: 'Cada cosa linda suma <b>encanto</b> ✨, y con más encanto te pagan más. Mira el numerito de cada tarjeta.', senala: 'encanto', ok: '¡Entendido!' },
];
// ---------- Clases (v3.96, js/clases.js): cómo se construye, paso a paso ----------
// Salen solas la primera vez que una tarea pide algo que la jugadora nunca ha hecho, y con el botón «?» mientras se construye.
//   no        a las cuántas veces de «Ahora no» dejan de salir solas
//   abierta   hasta qué tarea se ofrece cerrar las paredes si no hay ningún cuarto cerrado
//   de        lo que pide la tarea → qué clase lo enseña · trae: lo que ya viene con la cafetería nueva (si tiene más, ya sabe)
//   temas     los del botón «?»: [clase, nombre, miniatura del catálogo]
//   txt       lo que dice Majo. Cortos: que quepan en 3 renglones
const CLASES = {
  no: 3, abierta: 8,
  de: { mostrador: 'muebles', caja: 'muebles', cafetera: 'muebles', mesas: 'mesas', asientos: 'mesas', pintada: 'pintar', luces: 'luces', terrenos: 'terreno', piso: 'piso', ventanas: 'puertas', banos: 'bano' },
  trae: { piso: 20, ventanas: 3, terrenos: 1 },
  temas: [
    ['muebles', 'Comprar y poner', 'mostrador'], ['mover', 'Mover y girar', 'silla'],
    ['paredes', 'Levantar paredes', 'ac:crema'], ['puertas', 'Puertas y ventanas', 'ab:puerta'],
    ['pintar', 'Pintar', 'ac:coral'], ['piso', 'Agrandar el piso', 'pi:madera'],
    ['luces', 'Poner luces', 'lampara'], ['bano', 'Hacer un baño', 'inodoro'],
  ],
  // por qué vale la pena, al tocar Construir
  porque: { muebles: '¡Vamos a armar tu cafetería!', mesas: 'Con mesas, la gente se queda.', pintar: 'Con color se ve otra.', luces: 'De noche también tiene que brillar.', terreno: 'Más terreno, más cafetería.',
    piso: 'Con más piso caben más mesas.', puertas: 'Que entre la brisa del mar.', bano: 'Un baño trae más clientes.', paredes: 'Tu cafetería está abierta: hay que cerrarla.' },
  txt: {
    libreta: '¡Ya te alcanza! Toca la <b>libreta</b> y mira qué hace falta.', cobraL: '¡Lo lograste! Toca la <b>libreta</b> y cobra tu premio.',
    construir: '{porque} Toca <b>Construir</b>.', faltan: 'Te faltan <b>{n}</b> {monedas}. Se ganan sirviendo pedidos.',
    muebles: 'Toca <b>Muebles</b>: aquí se compra todo.', volver: 'Eso está en otro grupo. Toca <b>‹</b> para volver.', grupo: 'Toca <b>{grupo}</b>.', cualGrupo: 'Escoge un <b>grupo</b>, el que quieras.',
    carta: 'Toca <b>{cosa}</b>. Abajo dice cuánto cuesta.', cualCarta: 'Toca lo que más te guste. Abajo dice cuánto <b>cuesta</b>.',
    arrastra: 'Ponle el dedo encima y <b>llévalo</b> a donde te guste.', poner: 'Si se ve <b>verde</b>, cabe. Toca <b>✓</b> y se queda ahí.', encima: 'Va <b>encima</b> de un mostrador o una mesa. Toca <b>✓</b>',
    techo: 'Cuelga del <b>techo</b>. Llévalo y toca <b>✓</b>', pared: 'Va colgado en una <b>pared</b>. Llévalo y toca <b>✓</b>',
    silla: 'La silla tiene que <b>mirar a la mesa</b>. Así está bien: toca <b>✓</b>', girar: 'Gírala con <b>↻</b> hasta que mire a la mesa.', junto: 'Arrástrala <b>al lado de una mesa</b>.',
    suelta: 'Esta silla no mira a la mesa. <b>Tócala</b> y gírala con <b>↻</b>',
    rojo: '{por}. <b>Arrastra</b> hasta que se ponga verde.',
    mover: '¿No te gusta ahí? <b>Tócala</b> y se mueve.', cualMover: '<b>Toca</b> un mueble que ya pusiste.',
    lleva: 'Ya está en tu mano: <b>llévala</b> a otro sitio.', deja: 'La <b>papelera</b> te devuelve sus monedas. Si te gusta ahí, toca <b>✓</b>', dejaG: '<b>↻</b> gira. La <b>papelera</b> te devuelve sus monedas. Si te gusta ahí, <b>✓</b>',
    obra: 'Toca <b>Obra</b>: paredes, puertas, pintura y piso.', parte: 'Toca <b>{parte}</b>.',
    pinta: 'Escoge un color abajo y <b>pasa el dedo</b> por la pared.', ponPiso: '<b>Arrastra</b> sobre la grama y se llena de piso.',
    cierra: 'Aquí falta pared. <b>Arrastra</b> de una esquina a la otra.', levanta: '<b>Arrastra</b> por las rayas del piso y sube la pared.',
    entrada: 'Falta la <b>puerta</b> de la calle: sin ella nadie entra. Tócala.',
    quitar: 'A ese lado no se puede entrar. Toca <b>Quitar</b>.', paso: 'Pasa el dedo por la <b>pared del medio</b> y se abre el paso.',
    cualPuerta: 'Toca la <b>puerta</b> o la <b>ventana</b> que quieras.', ventana: 'Toca <b>Ventana</b>.', puerta: 'Toca <b>Puerta</b>.', llevaPuerta: '<b>Arrástrala</b> por las paredes y toca <b>✓</b>',
    mirar: 'Toca <b>Mirar</b>.', cartel: 'Toca el <b>cartel</b> del terreno que quieras.',
    cuartico: 'Un baño es un <b>cuartico cerrado</b>. Levanta sus paredes, pegadas a las tuyas.',
    noche: 'Así se ve <b>de noche</b> con tu luz.', yaNoche: '¡Mira cómo <b>alumbra</b>! De noche hace falta en cada cuarto.',
    vista: 'Las paredes de adelante se ven <b>bajitas</b> para mirar adentro. Con este botón suben.',
    cobrar: '¡Quedó precioso! Toca aquí y <b>cobra tu premio</b>.', listo: 'Toca <b>✓</b> cuando termines de construir.',
    ir: 'Tu cafetería está <b>abierta</b>. Toca aquí y la cerramos.', sabe: '¡Ya sabes! Puedes hacerlo las veces que quieras.',
  },
};
// ---------- Afuera de la cafetería (v3.88, js/afuera.js): solo se ve, no da premios ----------
//   desde   nivel desde el que hay algo a cada hora y llueve
//   gente   max: cuántos a la vez; cada: segundos entre uno y otro; paso: metros por segundo; zancada: metros por cuadro; lejos: desde dónde vienen; saludos
//   horas   de qué hora a qué hora, quién lo atiende, dónde se para (lado: metros desde lo suyo) y lo que dice al tocarlo
//   clima   cada: cada cuántas horas puede llover; suerte: qué tan seguido; llueve, seca y arco: minutos de llovizna, charcos y arcoíris
const AFUERA = {
  desde: 2,
  // entra: lo rápido que caminan los clientes (m/s); entra3D: los que están en 3D, a su paso natural · llega: a cuántos metros del caminito aparecen
  gente: { max: 2, cada: [7, 16], paso: 1.15, entra: 1.75, entra3D: 1.4, llega: 6.5, zancada: .31, lejos: 11, despide: ['¡Estaba riquísimo!', '¡Gracias!', '¡Hasta mañana!', '¡Nos vemos!', '¡Vuelvo pronto!'], saludos: ['¡Hola!', '¡Buenas!', '¡Hola, {majo}!', '¡Qué bonito!', '¡Huele a café!', '¡Ahorita paso!'] },
  horas: [
    { id: 'coco', de: 6, a: 12.5, quien: 'heriberto', lado: [-1.25, .25], dice: ['¡Coco frío!', '¡Bien frío!', '¿Uno con pitillo?', '¡Agua de coco!'] },
    { id: 'juegos', de: 12.5, a: 18.5 },   // el castillo de arena, sin nadie (el dueño: «borra el niño»)
    { id: 'guitarra', de: 18.5, a: 24, quien: 'odilio', lado: [-.45, -.15], dice: ['¿Cuál te toco?', '¡Esta es para ti!', '¡Canta conmigo!', 'Una más y ya'] },
  ],
  clima: { cada: 2, suerte: .5, llueve: 8, seca: 15, arco: 7 },
  // v3.92, la calle (js/brisa.js): cada cuántos segundos sale algo, dónde aparece y se pierde (u) y lo rápido que va cada uno (m/s)
  calle: { cada: [6, 15], de: -24, a: 56, tipos: { carro: { vel: 4.8 }, bici: { vel: 2.6 }, motor: { vel: 5 }, guagua: { vel: 4.2 } }, busca: '¡Vengo por un pedido!', gracias: '¡Va calientico!' },
};
// v3.95: quien atiende sale a una mesa (js/gente3d.js). primera y cada: segundos · paso: m/s · habla: segundos en la mesa · lejos: metros de camino, como mucho
// Afinidades para elegir mesa. Solo se consultan al llegar, nunca se cambia un pedido.
const GRUPOS_MESA = [
  [10, 'heriberto', 'mary', 'christian'], [10, 'mayer', 'odilio'], [10, 'christian', 'majo'],
  [8, 'mayer', 'majo'], [8, 'majo', 'odilio'], [7, 'majo', 'jose'], [6, 'cano', 'mary', 'christian'],
  [8, 'erito', 'christian'], [8, 'mayi', 'christian'], [5, 'fiorella', 'laura', 'majo']
];
const CHICAS_MESA = ['mary', 'mayer', 'majo', 'fiorella', 'laura', 'gabriella', 'yaneth', 'sasha', 'mayi'];
const CHARLAS_MESA = [
  ['¿Otro café?', '¡Con pan, por favor!'],
  ['¿Te gusta la música?', '¡Me encanta la guitarra!'],
  ['¿Vamos al muelle?', 'Después del postre.'],
  ['¡Qué rico el coco!', '¡Guárdame uno!'],
  ['¿Vienes mañana?', '¡En esta misma mesa!']
];
const RONDA = { primera: 9, cada: [24, 48], paso: 1.15, habla: 3.4, lejos: 16, dice: ['¡Buen provecho!', '¿Todo bien?', '¿Está rico?', '¿Algo más?', '¡Qué bueno verte!'], responde: ['¡Riquísimo!', '¡Gracias!', '¡Todo perfecto!', '¡Me encanta!'], hola: ['¡Hola!', '¡Ya voy!', '¡Qué bonito día!'] };
// v3.92: lo que dicen los clientes cuando falta algo (js/pasos.js): es una pista, no quita nada. desde y bano: niveles · asientos: cuántos tiene que haber para pedir baño ·
// cada, dura: segundos · descansa: minutos que callan al tocar el globito
const QUEJAS = { desde: 3, bano: 8, asientos: 4, cada: 24, dura: 5, descansa: 10,
  sinBano: ['¿Y el baño?', '¿Dónde está el baño?', 'Hace falta un bañito'], sucio: ['El baño está sucio', '¿Le dan una limpiadita al baño?'], sinLuz: ['Está oscuro aquí', 'No veo mi café', '¿Prenden una luz?'],
  yaBano: ['¡Ahora sí hay baño!'], yaLuz: ['¡Ahora sí se ve!'] };
// ---------- El nombre de la cafetería (v3.80, js/historia.js) ----------
// largo: cuántas letras caben · ideas: las que salen para tocar, además de «Café» y el nombre de Majo
const CAFE = { largo: 12, largoAnterior: 22, ideas: ['Dulce Marea', 'Sol y Café', 'Café Canela'],
  frases: ['¡Ya extrañaba {cafe}!', '¡Todos hablan de {cafe}!', '¡Qué lindo es {cafe}!'] };   // lo que a veces dicen los clientes al llegar
// ---------- Modo historia (v3.70; historia de amor desde v3.80, js/historia.js) ----------
// La historia siempre es la de Majo: cómo abrió La Perla y cómo se enamoraron ella y Christian. Quien juega puede escoger cualquier cara: si no es la de Majo,
// es quien le lleva la cafetería (la gerencia) y mira la historia desde su lado (sus renglones salen a la derecha; si no habla en esa escena, los de Majo).
// Cada misión se cumple jugando y después cuenta un pedacito de la historia.
//   pide    qué hay que hacer: servir, unir, resenas, sobres o caja (cuentan desde que empieza la misión); tarea: cuántas tareas de construir lleva;
//           nivel; perrita: 1 (tenerla); una cadena y su nivel ({ cafe: 4 } = haber hecho esa comida); o lo mismo que pide una tarea (estrellas, banos…)
//   quien   quién la pide y dice: con qué palabras (guia = Majo, la dueña; si juegas con Majo, Christian) · premio: como cualquier premio
//   escena  un renglón por globito:   majo: texto       lo dice esa persona (majo, christian, mary, heriberto, mayer, odilio, laura, fiorella, sasha, gabriella, yaneth)
//                                     laura cel: texto  un mensaje por el celular
//                                     * texto           lo que se cuenta · [dibujo] una viñeta · # Título | dibujo | texto   un recuerdo grande
//           {majo}, {christian}… se cambian por el nombre de esa persona (el de quien juega es el que escribió en su perfil) y {cafe} por el de la cafetería
// version: súbela solo si la historia cambia tanto que haya que empezarla otra vez. quienes: lo que se lee al escoger cada cara
const HISTORIA = {
  activa: !window.SIN_HISTORIA,   // las pruebas la apagan
  version: 2,
  colores: { jugadora: '#e0559a', christian: '#2f8fd6', mary: '#8a5bd0', mayer: '#e07a2f', odilio: '#3a9d5d', heriberto: '#b5563a', laura: '#16a39a', fiorella: '#5b6ee0', yaneth: '#c9285f', gabriella: '#b8860b', sasha: '#9b3f86', cano: '#425795', erito: '#167887', jose: '#b15b33', mayi: '#ad4b43' },
  quienes: {
    jugadora: 'Llega con una maleta y una llave.', christian: 'Pinta la casita todos los años.',
    mary: 'Mamá de Christian. Se entera de todo.', heriberto: 'Papá de Christian. Guarda un secreto.',
    mayer: 'Mamá de Majo. Todo lo cronometra.', odilio: 'Papá de Majo. Vino por dos días.',
    laura: 'Amiga de Majo. Siempre con la cámara.', fiorella: 'Amiga de Majo. Todo lo publica.',
    sasha: 'Amiga de Majo. Pregunta de más.', gabriella: 'Amiga de Majo. Se fija en todo.', yaneth: 'Reparte las cartas. Casi no las lee.',
    cano: 'Papá de Mary y abuelo de Christian.', erito: 'Primo de Christian.', jose: 'Hermano de Majo. Tiene 21 años.',
    mayi: 'Tía de Christian. Vive en otro país y vino de vacaciones a la bahía.',
  },
  // Escenas que todavía no tienen dibujo: mientras tanto ese renglón se lee como los de «*». Al llegar uno, quítalo de aquí (pedido: taller/pedidos/historia_escenas)
  porLlegar: [],
  puesto: ['La protagonista', 'Gerente de la cafetería'],   // lo que eres si juegas con Majo, y con cualquier otra cara
  // Antes del principio, si no juegas con Majo
  contexto: `
* Esta cafetería es de {majo}. Y tú eres su gerente: quien la lleva cada día.
* Pero antes de atender, tienes que saber cómo empezó todo. Esta es su historia.`,
  inicio: `
# La parada | hi_guagua | Un autobús viejo, una maleta y una llave que nadie pidió.
[hi_llave]
* El sobre no decía quién lo mandaba. Solo traía la llave y una postal.
# La postal | hi_postal | «Esta casita lleva años callada. Ábrela, y que vuelva a oler a café.»
christian: ¿Te ayudo con esa maleta?
majo: Busco una casita cerrada, frente al mar.
christian: Esa la pinto yo todos los años. Y nunca la he visto abierta.
majo: ¿Y por qué pintas una casa que nadie abre?
christian: Mi papá dice que un día va a llegar alguien.
# La casita de la bahía | hi_llegada | Veinte años con la puerta cerrada.
* La llave dio la vuelta a la primera.
christian: Pues llegaste. ¿Y cómo se va a llamar?`,
  capitulos: [
    { nombre: 'La llave', foto: 'hi_casita', misiones: [
      { pide: { servir: 2 }, quien: 'guia', dice: 'Ya hay gente asomada a la puerta. ¡Vamos a servirles!', premio: { monedas: 30 }, escena: `
# La primera mañana | hi_fila | La puerta no terminaba de abrirse y ya tocaban.
mary: ¡Veinte años cerrada y ya hay fila!
majo: ¿De dónde salió tanta gente?
mary: El olor a café camina solo. Yo soy {mary}, la mamá de {christian}.
christian: Mami…
mary: Soltero, por si preguntan.
majo: Nadie preguntó.
mary: Todavía.` },
      { pide: { tarea: 1 }, quien: 'mary', dice: 'Para cobrar hace falta un mostrador y su caja. ¡Vamos a ponerlos!', premio: { monedas: 40 }, escena: `
majo: Quedó precioso. ¿Cuánto te debo?
christian: Un café. Uno por cada cosa que arregle.
majo: Trato hecho. Oye… ¿y eso que salió detrás de la tabla?
[hi_pared]
majo: ¡Es el mismo dibujo de la postal!
christian: Yo lo he visto antes. Pero no me acuerdo dónde.` },
      { pide: { cafe: 4 }, quien: 'guia', dice: 'Alguien espera afuera desde temprano. Prepárale un café en taza.', premio: { diamantes: 2 }, escena: `
heriberto: Permiso… ¿ese olor sale de aquí?
majo: De aquí mismo. ¿Le sirvo uno?
heriberto: Hace mucho que no me siento en esta casa.
majo: ¿Usted la conoció abierta?
heriberto: Dame ese café bien caliente. Esa es una historia larga.
# La mesa de la ventana | hi_ventana | Se lo tomó despacio, mirando el mar. Y se fue sin contarla.
christian: Qué raro. Papi nunca deja una historia a la mitad.` },
      { pide: { tarea: 2 }, quien: 'mary', dice: 'Esa cafeterita prestada ya no da más. ¡Pon una de verdad!', premio: { monedas: 50 }, escena: `
laura cel: ¡Amiga! ¡Cuéntalo todo! ¿Cómo es ese sitio?
majo cel: Se llama {cafe}. Viejo, salado y precioso. Les mando fotos.
sasha cel: Precioso, sí. ¿Y el de los lentes?
majo cel: ¿Cuál de los lentes?
gabriella cel: El que sale en TODAS las fotos.
# En todas las fotos | hi_selfi | {majo} las miró otra vez. Salía en todas.` },
      { pide: { servir: 6 }, quien: 'mayer', dice: 'Vine a ver si lo de ayer fue suerte. Sírveles a 6 y hablamos.', premio: { monedas: 60 }, escena: `
# Visita de dos días | hi_maletas | {mayer} llegó con el reloj en la mano.
mayer: Tres minutos y medio. Eso tardó mi pedido.
majo: ¡Mami! ¿Cuándo llegaron?
mayer: Hace tres minutos y medio.
odilio: Venimos por dos días. Trajo cinco maletas.
mayer: El café está bueno. ¿Y ese muchacho, qué tanto arregla en la ventana?
majo: Es que se daña mucho, la ventana.
mayer: Ajá.` },
      { pide: { tarea: 3 }, quien: 'mary', dice: '¡Encontré una foto! Pon 2 mesas, que esto hay que verlo con calma.', premio: { sobre: 1, diamantes: 3 }, escena: `
mary: Estaba en mi casa, escondida detrás de otra.
# Cafetería La Perla | hi_foto | Una mesa larga, globos y una silla vacía.
majo: ¡Es esta misma ventana! Antes de {cafe} hubo otra cafetería.
christian: Dale la vuelta. Tiene algo escrito.
* «La silla vacía es de quien tomó la foto. Siempre se la guardo. Perla»
majo: ¿Y quién tomó la foto?
* {heriberto} la miró desde la puerta… y se fue sin pedir nada.` } ] },
    { nombre: 'El cuaderno', foto: 'hi_cuaderno', misiones: [
      { pide: { unir: 40 }, quien: 'guia', dice: 'Hoy quieren de todo. ¡Une 40 veces y llena esa barra!', premio: { monedas: 60 }, escena: `
christian: Arreglando el estante, se cayó esto.
majo: ¿Otra vez se dañó el estante?
[hi_cuaderno]
majo: ¡El cuaderno de Perla! Le falta la última hoja: la especial de la casa.
christian: Mira los bordes. Escribía notitas.
* «Hoy vino otra vez. Pidió el café sin azúcar. Se lo endulcé igual.»
christian: Eso no es una receta.
majo: No. Eso es otra cosa.` },
      { pide: { perrita: 1 }, quien: 'odilio', dice: 'Alguien rasca la puerta de atrás. ¡Ve a ver quién es!', premio: { diamantes: 2 }, escena: `
odilio: Se metió en la canasta de los manteles, como si esperara a alguien.
majo: ¡Pero qué cosita! ¿De quién es?
christian: De nadie y de todos. Duerme en el muelle.
# La que escogió | hi_perrita | Olió a {majo}. Olió a {christian}. Y se acostó en el medio de los dos.
odilio: Esa ya decidió.
majo: ¡Papi!` },
      { pide: { nivel: 4 }, tras: 4, quien: 'laura', dice: 'Que se entere la bahía entera: ¡llega al nivel 4!', premio: { monedas: 70 }, escena: `
# Las cuatro amigas | hi_amigas | Una foto vieja, un teléfono y cuatro cabezas encima.
fiorella cel: Subí la foto vieja y la gente no para de comentar.
fiorella cel: «Yo me enamoré en esa cafetería».
fiorella cel: «¿Todavía hacen LA especial?»
majo cel: ¿Qué llevaba la especial?
laura cel: Nadie se acuerda. Solo dicen que sabía a domingo.
sasha cel: ¿Y nadie va a hablar de lo de «me enamoré»?` },
      { pide: { sobres: 1 }, quien: 'yaneth', dice: 'Te traje un sobre de cartas. ¡Ábrelo, que pesa poquito!', premio: { monedas: 60 }, escena: `
yaneth: Y otra cosa: esta postal. Tampoco dice quién la manda.
[hi_postal2]
* «Vas bien. La hoja que falta no está perdida: la guarda quien nunca dejó de venir.»
majo: ¡El mismo dibujo! ¿Quién me escribe?
yaneth: Yo solo las reparto. No las leo.
christian: ¿Nunca?
yaneth: …La de la semana pasada, un poquito.` },
      { pide: { tarea: 5 }, quien: 'mayer', dice: 'Esas paredes pálidas dan sueño. Ponles plantas y color.', premio: { monedas: 80 }, escena: `
heriberto: Turquesa mar picado. Lo mezclábamos en una cubeta, a mano.
christian: ¿«Mezclábamos», papi?
heriberto: …Mezclaban. Dije mezclaban.
# Una mancha de pintura | hi_pintura | A {majo} le quedó turquesa en la nariz.
* {christian} tardó una hora en decírselo.
majo: ¿¿Una hora??
christian: Es que te quedaba bien.` },
      { pide: { naranja: 5 }, tras: 6, quien: 'mayer', dice: 'Según el cuaderno, llevaba naranja. ¡Hornea un bizcocho glaseado!', premio: { sobre: 1, diamantes: 4 }, escena: `
mayer: Seguí el cuaderno al pie de la letra. Prueben.
majo: ¡Mami, está increíble!
mary: Le falta canela.
mayer: ¿Perdón?
mary: Una pizca, al final.
# La hoja que faltaba | hi_receta | {mary} abrió la cartera y sacó una hoja doblada en cuatro.
[hi_hoja]
mary: Vengo todos los domingos a barrer la entrada. Perla me pidió que la guardara.
* Detrás de la receta decía: «Lo que no se dijo, duerme donde duerme la luz».` } ] },
    { nombre: 'Donde duerme la luz', foto: 'hi_faro', misiones: [
      { pide: { tarea: 7 }, quien: 'guia', dice: '¿Donde duerme la luz? Pon 2 lámparas, que a oscuras no se piensa.', premio: { monedas: 90 }, escena: `
majo: Donde duerme la luz… ¿una lámpara? ¿Un farol?
heriberto: El faro.
# El faro viejo | hi_faro | Se apagó la misma noche que cerró La Perla.
heriberto: Yo voy los domingos, a darle cuerda al reloj.
christian: ¿Desde cuándo?
heriberto: Desde que me lo pidieron.` },
      { pide: { servir: 15 }, quien: 'odilio', dice: 'Vayan a ver ese faro. Pero antes, ¡hay que atender a 15!', premio: { monedas: 100 }, escena: `
# Camino al faro | hi_camino | Era cerca. Los dos caminaron despacio.
christian: La puerta tiene un candado de cinco letras.
majo: ¿PLAYA? ¿BAHÍA?
christian: Ya las probé. ¿Y si es NARANJA?
majo: Esa tiene siete.
christian: Es que estoy nervioso.
majo: ¿Por el candado?
christian: …Sí. Por el candado.` },
      { pide: { caja: 3 }, quien: 'mary', dice: 'La cafetería junta monedas solita. ¡Recoge la caja 3 veces!', premio: { diamantes: 3 }, escena: `
mary: ¡Ya alcanza para arreglar el techo!
christian: Y la ventana.
odilio: Muchacho, esa ventana está buena. Te vi aflojarle el tornillo.
# El tornillo | hi_tornillo | {christian} se puso del color de las cayenas.
majo: ¿La dañas… para venir?
christian: El café también me gusta.
* {majo} se quedó pensando en ese «también».` },
      { pide: { nivel: 8 }, quien: 'heriberto', dice: 'Al faro se sube cuando uno está listo. Llega al nivel 8.', premio: { monedas: 120 }, escena: `
majo: La silla vacía de la foto… ¡SILLA tiene cinco letras!
* S. I. L. L. A. El candado cayó al piso.
# Donde duerme la luz | hi_lata | Una lata de galletas, llena de cartas sin mandar.
christian: Todas dicen «Para Perla». Hay más de cien.
majo: Léeme una.
* «Hoy tampoco te lo dije. Mañana sí.»
majo: ¿Y la de abajo?
* «Hoy tampoco. Mañana sí.»` },
      { pide: { tarea: 8 }, quien: 'mary', dice: 'Que se sienta como casa: llega a 15 de encanto.', premio: { monedas: 130 }, escena: `
heriberto: Así que subieron.
majo: ¿Quién escribió esas cartas?
heriberto: Elías, el que cuidaba el faro. Y el que tomaba las fotos.
# Elías | hi_elias | Cada noche, desde arriba, miraba encenderse la ventana de La Perla.
christian: ¿Y nunca se lo dijo?
heriberto: Él creía que se notaba. Ella creía que no le importaba.
* {majo} y {christian} miraron para lados distintos. A la misma vez.` },
      { pide: { unir: 120 }, quien: 'guia', dice: 'Esas cartas merecen comida de verdad. ¡Une 120 veces!', premio: { sobre: 1, diamantes: 5 }, escena: `
majo: Yo digo que las mandemos.
mary: ¡Veinte años tarde!
christian: Más tarde es nunca.
yaneth: Dámelas. Yo sé dónde vive Perla: le llevo el correo todos los meses.
majo: ¿¿Y por qué no lo dijiste??
yaneth: Nadie preguntó.
# Más de cien cartas | hi_correo | {yaneth} las guardó en su bolso, una por una, sin doblarlas.
yaneth: Ah, y esta llegó hoy.
[hi_carta]
* Era para {majo}.` } ] },
    { nombre: 'La noche de los faroles', foto: 'hi_fiesta', misiones: [
      { pide: { tarea: 9 }, quien: 'mayer', dice: 'Viene mucha gente y aquí no cabe un alfiler. ¡Compra el terreno!', premio: { monedas: 150 }, escena: `
# Llegaron las cuatro | hi_llegan | El abrazo no cupo por la puerta.
laura: ¡Llegamos! Las cuatro, con nueve maletas.
fiorella: ¡Ay, el de los lentes! Te conocemos de todas las fotos.
majo: ¡{fiorella}!
sasha: ¿Ya abriste la carta?
majo: Dice: «Ábrela cuando esté puesta la mesa larga». Puedo esperar.
gabriella: Elías también podía esperar. Y mira.` },
      { pide: { servir: 25 }, tras: 10, quien: 'mayer', dice: 'Hay que practicar para la gran noche. ¡Atiende a 25!', premio: { monedas: 180 }, escena: `
mayer: Hice la lista. Cuarenta y dos personas, nueve niños y un perico.
mary: ¿Un perico?
mayer: Confirmó por escrito.
mary: Consuegra… digo, {mayer}. ¿Y a estos dos cuándo les decimos?
mayer: ¿Decirles qué? Si lo sabe hasta el perico.
# La apuesta | hi_apuesta | {odilio} y {heriberto} apostaron un café. Uno dijo que esa noche. El otro, que nunca.` },
      { pide: { tarea: 12 }, quien: 'heriberto', dice: 'La mesa larga era de ocho. Pon 8 asientos, por favor.', premio: { diamantes: 4 }, escena: `
# La mesa larga | hi_mesa | La mesa larga quedó puesta. {majo} se sentó en la punta y abrió la carta.
[hi_carta]
* «No te acuerdas, pero ya estuviste aquí. Un verano, cuando tenías cinco años.»
majo: …¿Mami?
mayer: Reconocí la ventana apenas entré. Quería que te acordaras tú.
* «Mira bien la foto. Debajo de la mesa.»
majo: ¡{laura}! ¿Tú puedes acercar esa foto?` },
      { pide: { resenas: 12 }, quien: 'laura', dice: 'Voy a ampliar la foto. Mientras, ¡gánate 12 reseñas!', premio: { monedas: 200 }, escena: `
laura: Le subí la luz. Mira.
# Debajo de la mesa | hi_foto2 | Unos zapatitos llenos de harina… y una concha.
majo: Esa concha la tengo yo. Me la dio un niño, para que no llorara cuando nos fuimos.
laura: ¿Qué niño?
majo: No me acuerdo. Tenía los zapatos llenos de harina.
# El niño de la harina | hi_caracola | Se la puso en la mano y salió corriendo. Dejó las huellas blancas por todo el piso.
* A {christian} se le cayó la bandeja.
mary: Con razón en mi casa nunca duraba la harina.` },
      { pide: { nivel: 14 }, tras: 13, quien: 'heriberto', dice: 'Ya casi es la noche. Llega al nivel 14 y te lo cuento todo.', premio: { monedas: 250 }, escena: `
heriberto: La llave la mandé yo. Las postales las escribe Perla.
heriberto: Le mandé una foto de tu letrero. Leyó «{cafe}»… y lloró bonito.
majo: ¿Y por qué a mí?
heriberto: Porque nadie lloró tanto por irse de aquí.
christian: Papi… ¿y por qué me pusiste a pintar la casita todos los años?
heriberto: Para que estuvieras ahí cuando ella llegara.
# Un poco de aire | hi_muelle | {christian} salió a tomar aire. {majo} salió detrás.` },
      { pide: { servir: 30 }, tras: 14, quien: 'guia', dice: '¡Es hoy! ¡Es HOY! Atiende a 30 y encendemos los faroles.', premio: { sobre: 2, diamantes: 8 }, escena: `
* Se fue la luz del día. Y uno por uno, se encendieron los faroles.
# La noche de los faroles | hi_fiesta | La misma casita, la misma mesa. Veinte años después.
christian: Llevo cuarenta tornillos aflojados. Ya no me queda nada que dañar.
majo: {christian}… hay cien cartas que dicen «mañana sí».
christian: Hoy. Me gustas, {majo}. Desde que te bajaste de ese autobús. O desde los cinco años.
majo: Y tú a mí. Y la ventana siempre estuvo buena.
# Hoy sí | hi_hoy | No hizo falta esperar a mañana.
* {odilio} pagó el café sin decir nada.
* Y allá, en la punta, el faro viejo se encendió. Solo.
* A la mañana siguiente, debajo de la puerta, había otra postal. Sin la concha.
[hi_postal3]
majo: ¿Una estrella de mar? ¿De quién es?
heriberto: Esa es la firma de Elías.
* Continuará…` } ] },
  ],
  // v3.88: lo que sigue en la fila cuando se acaban los capítulos: las tareas que quedan, hasta la número «hasta»
  despues: [{ nombre: 'La casa se llena', foto: 'hi_fiesta', hasta: 22 }, { nombre: 'De todas partes', foto: 'hi_hoy', hasta: 30 }],
};
// Tienda: lo que se compra con monedas o diamantes (lo que no es energía llega a la caja de regalos)
// Ofertas del día en la tienda (v2.73): comida de las cadenas que dan tus generadores, de 1 a 3 niveles más alta que lo que dan, por diamantes.
// cant: cuántas hay; quedan: cuántas se pueden comprar de cada una; rara: la última es rara (rara niveles más alta y solo 1)
// PRECIO_YA (v3.67): diamantes por tener ya una comida de ese nivel: lo que le falta a un pedido, en la ventana de su cadena («Tenerlo ya»).
// v3.93 (el dueño: «según la dificultad»): sube con lo que cuesta hacerla, y siempre sale más caro que la energía para hacerla uno mismo (10 ⚡ = 1 💎):
// 1, 2, 4, 6, 9, 13, 19, 29, 48, 82, 148… (antes 1, 1, 1, 1, 2, 3, 6, 12, 24, 47, 94…: con los diamantes de un día se saltaban varios pedidos).
// Las ofertas, que salen al azar, un poco menos (precioOferta() en js/tienda.js)
const PRECIO_YA = l => Math.round(.9 * Math.pow(l, 1.3) + Math.pow(2, l - 1) / 8);
const OFERTAS = { cant: 6, quedan: 5, rara: 4 };
const TIENDA = [
  // La energía sube de precio con cada compra del mismo día; al día siguiente vuelve al primero
  { energia: PRECIO_ENERGIA, monedas: PRECIO_ENERGIA, escalera: [80, 160, 320, 640, 1280, 2500] },
  { energia: 100, diamantes: 10, escalera: [10, 20, 40, 80] },   // v3.66: antes 120 por 5 💎
  { id: 'caja_sorpresa', diamantes: 4 },
  { id: 'cofre_1', monedas: 300 },
  { id: 'cofre_2', diamantes: 8 },
  { id: 'cofre_3', diamantes: 15 },
  { id: 'cofre_adivino_1', diamantes: 6 },
  { id: 'gema_arcoiris', diamantes: 10 },
  { id: 'tijeras', diamantes: 8 },
  // Uno gratis al día, el de energía una vez al día, y los dos grandes cuando quiera
  { id: 'cofre_sencillo', gratis: true, porDia: 1 },
  { id: 'cofre_energia', diamantes: 10, porDia: 1 },
  { id: 'cofre_lazo', diamantes: 6 },
  { id: 'cofre_girasol', diamantes: 10 },
  { id: 'caja_elige', diamantes: 15 },   // v3.93: antes 6; trae lo más alto que piden (hasta el nivel 8): no puede salir más barata que «Tenerlo ya»
];
// Lo que vale suelto lo que trae un paquete, en diamantes: los precios de arriba (el primero del día), 60 monedas = 1 💎, un sobre = 5 💎
const DORADO_VALE = 2, SOBRE_VALE = 5, MONEDAS_VALE = 60;
const valorSuelto = t => (t.energia || 0) / 10 + (t.monedas || 0) / MONEDAS_VALE + (t.diamantes || 0) + (t.sobre || 0) * SOBRE_VALE
  + (t.id === 'cofre_dorado' ? DORADO_VALE : t.id ? TIENDA.find(x => x.id === t.id && x.diamantes).diamantes : 0);
for (const p of [PAQUETES.bienvenida, ...PAQUETES.lista]) p.valor = Math.round(valorSuelto(p.trae) * (p.monedas ? MONEDAS_VALE : 1));
// ====================================================================================
// ---------- La gente de la bahía (v3.88, js/amigos.js): la amistad con cada persona ----------
// El dueño: «cada personaje tendrá un nivel de amistad, tendrán preferencias, y cada uno desbloquea una escena que se puede ver de nuevo y dan recompensas».
//   niveles   puntos de amistad para llegar a cada nivel (el primero es el 1) · sirve: lo que suma atenderlo, una vez al día
//   otro / favorito   lo que suma un regalo · premios: por nivel (en los de «momentos» va una escena: 0 = la primera, 1 = la segunda)
//   gente     fav: su regalo favorito · lugar: su rincón · pista: lo que dice hasta que se descubre su favorito · gracias: al recibirlo
//             dice: lo que saluda según cuánta confianza hay (poca, más, mucha) · momentos: { nombre, dib, escena } (se escriben como las escenas de HISTORIA)
// Alguien nuevo en el elenco necesita su renglón aquí (lo revisa p_amigos).
const AMISTAD = {
  desde: 4, sirve: 1, otro: 2, favorito: 6, principio: 1,   // principio: cuántos regalos de cada uno hay al abrirse
  // Tienda diaria. Cada precio es una unidad disponible, la segunda casilla usa monedas.
  tienda: [['pulsera', [0]], ['pulsera', [60,70,80,90,100,110]], ['ramo', [10,10,10]], ['coco', [12,12,12]], ['libro', [12,12,12]], ['pulsera', [15,15,15]]],
  niveles: [0, 3, 8, 15, 24, 35, 48, 63, 80, 100],
  momentos: { 3: 0, 7: 1 }, momento: { diamantes: 1 },
  premios: { 2: { monedas: 25 }, 4: { diamantes: 1 }, 5: { sobre: 1 }, 6: { monedas: 50 }, 8: { id: 'tijeras' }, 9: { diamantes: 2 }, 10: { monedas: 100, diamantes: 3 } },
  semana: [3, 2, 2, 1],   // regalos por tu lugar en el concurso de la semana (el último vale para todos los demás)
  regalos: { ramo: ['Ramo de cayenas', '💐'], coco: ['Dulce de coco', '🥥'], libro: ['Libro de poemas', '📘'], pulsera: ['Pulsera de conchas', '📿'] },
  gente: {
    christian: { bio: 'En su taller siempre hay una silla para un amigo.', fav: 'coco', lugar: 'Su taller', pista: 'Arreglando me da hambre… de algo dulce.', gracias: '¡Dulce de coco! ¿Quién te dijo?',
      dice: ['¿Se dañó algo? ¡Yo lo arreglo!', 'Pasa, pasa. Cuidado con la pintura.', 'Contigo aquí, hasta el martillo suena bonito.'],
      momentos: [{ nombre: 'El baile con la escoba', dib: 'mo_christian_1', escena: `
* La cafetería ya estaba cerrada. Majo volvió por las llaves.
# El baile con la escoba | mo_christian_1 | Las sillas arriba, la radio bajita y alguien dando vueltas con los ojos cerrados.
majo: Baila muy bien.
christian: ¡Majo! ¿Hace cuánto estás ahí?
majo: Desde que le dijiste a la escoba que se veía linda.
christian: Estaba barriendo. Con ritmo.
majo: Deja la radio puesta. Yo también tengo que barrer.` }, { nombre: 'Los zapatos con harina', dib: 'mo_christian_2', escena: `
* Las cuatro de la mañana. En la cocina había luz.
# Los zapatos con harina | mo_christian_2 | El pan salió torcido. Él, peor.
majo: ¿Cuántos llevas?
christian: Cinco. No preguntes por los otros cuatro.
majo: Tienes harina hasta en los zapatos.
christian: Desde chiquito.
majo: Está feo. Y está buenísimo.
christian: Entonces mañana hago otro igual de feo.` }] },
    mary: { bio: 'Su patio es el punto de encuentro de la familia.', fav: 'ramo', lugar: 'Su patio', pista: 'Este patio pide flores, mi amor.', gracias: '¡Cayenas! Estas van en la sala, para que las vean.',
      dice: ['¡Entra, mi niña, que el café está puesto!', 'Siéntate, que te tengo un cuento.', 'Tú ya eres de la casa.'],
      momentos: [{ nombre: 'La cartera sin fondo', dib: 'mo_mary_1', escena: `
majo: Mary, ¿tendrá una curita?
mary: Claro, mi niña. Aguántame esto.
# La cartera sin fondo | mo_mary_1 | Una sombrilla. Un sartén. Una mata. Un abanico.
majo: ¿Usted anda con un sartén?
mary: Una nunca sabe dónde la van a invitar a cocinar.
majo: ¿Y la mata?
mary: Esa vino a pasear. Se aburre sola.
* La curita estaba en el bolsillo de la blusa.
mary: Lo importante se lleva cerquita.` }, { nombre: 'La serenata', dib: 'mo_mary_2', escena: `
majo: ¿Para quién es la serenata?
heriberto: Para la única que me ha dejado cantar hasta el final.
# La serenata | mo_mary_2 | Desafinó tres veces. Ella no contó ninguna.
mary: ¡Heriberto, que los vecinos duermen!
heriberto: ¡Pues que se asomen!
mary: Treinta años y todavía se le olvida la segunda parte.
majo: ¿Y por qué no se la dice?
mary: Porque así la canta dos veces.` }] },
    mayer: { bio: 'Cocina para todos y lee cuando la casa se duerme.', fav: 'libro', lugar: 'Su cocina', pista: 'Por las noches leo. Diez páginas exactas.', gracias: 'Un libro de poemas. Hoy leo veinte páginas.',
      dice: ['Llegaste a tiempo. Eso me gusta.', 'Prueba esto y dime la verdad.', 'Contigo se me olvida mirar la hora.'],
      momentos: [{ nombre: 'Tres minutos y medio', dib: 'mo_mayer_1', escena: `
mayer: Silencio. Está contando.
majo: Mami, es café.
mayer: Shhh. Dos minutos cuarenta.
# Tres minutos y medio | mo_mayer_1 | Nadie respiraba. Ni la cafetera.
mayer: ¡Ya! Pruébalo.
majo: Está perfecto. ¿Siempre hay que medirlo?
mayer: No. Este lo medí para que a ti te quede igual.` }, { nombre: 'Sin reloj', dib: 'mo_mayer_2', escena: `
majo: ¿Qué hora es, mami?
mayer: No sé.
majo: ¿Cómo que no sabes?
# Sin reloj | mo_mayer_2 | El cronómetro se quedó en la arena. Nadie lo buscó.
mayer: Cuando eras chiquita te daba diez minutos de playa.
majo: Y yo pedía cinco más.
mayer: Hoy te los traje.
* Fueron muchos más de cinco.` }] },
    odilio: { bio: 'Nunca deja que termine la tarde sin una canción.', fav: 'coco', lugar: 'Su sombra', pista: 'Si vas para el colmado, tráeme algo de coco.', gracias: 'De coco. Siéntate, que hay para los dos.',
      dice: ['Hay sombra para dos.', 'Aquí no se corre.', 'Qué bueno que viniste.'],
      momentos: [{ nombre: 'El columpio', dib: 'mo_odilio_2', escena: `
odilio: Ven. Cierra los ojos.
majo: Papi, ya estoy grande para sorpresas.
# El columpio | mo_odilio_2 | Una tabla, dos sogas y un nudo que no se suelta.
majo: ¡Es igualito al de la casa!
odilio: Es la misma tabla.
majo: ¿La trajiste desde allá?
odilio: Pesaba menos que dejarla.
majo: ¡Más alto!
odilio: Agárrate.` }, { nombre: 'La siesta', dib: 'mo_odilio_1', nani: 1, escena: `
majo: Papi, ¿me ayudas con…?
# La siesta | mo_odilio_1 | Dos roncaban. Una tenía cuatro patas.
* Majo se fue en puntillas. Una tabla sonó.
odilio: No estoy durmiendo.
majo: ¿Y qué haces con los ojos cerrados?
odilio: Cuidando la sombra.
majo: ¿Y ella?
odilio: Es mi ayudante.` }] },
    heriberto: { bio: 'Entre cocos y cuentos, alegra la terraza.', fav: 'libro', lugar: 'Su terraza', pista: 'Los buenos cuentos no siempre los invento yo.', gracias: 'Poemas… Este se lo leo a Mary sin que sepa de dónde salió.',
      dice: ['¿Café o dominó?', 'Esta silla te estaba esperando.', 'A ti sí te cuento las historias completas.'],
      momentos: [{ nombre: 'La lección de dominó', dib: 'mo_heriberto_1', escena: `
heriberto: Siéntate. Hoy aprendes a perder.
majo: ¡Pero si vengo ganando!
# La lección de dominó | mo_heriberto_1 | Levantó la última ficha despacito, para que doliera más.
majo: ¿Cómo supo que yo tenía el cinco?
heriberto: Porque lo miraste cuatro veces.
majo: Eso no es dominó. Es chisme.
heriberto: Es lo mismo, pero con fichas. Otra vez. Y no mires.` }, { nombre: 'El barco de papel', dib: 'mo_heriberto_2', escena: `
christian: ¿Qué es ese papel, papi?
heriberto: Una carta vieja. Pedía perdón por una tontería.
christian: ¿Y no la vas a mandar?
# El barco de papel | mo_heriberto_2 | El barquito se fue derechito, como si supiera el camino.
heriberto: Era para ti. Por el partido al que no llegué.
christian: Yo ni me acordaba.
heriberto: Yo sí.
christian: Papi. Ya estás aquí.` }] },
    laura: { bio: 'Ve una buena foto en cada rincón de la bahía.', fav: 'pulsera', lugar: 'Su cuarto de fotos', pista: 'A esta muñeca le falta algo de playa, ¿no?', gracias: '¡Conchitas! Espera, que le tomo una foto.',
      dice: ['¡No te muevas! Ya. Listo.', '¡Mira esta! Aquí sales riéndote.', 'Contigo tengo un álbum entero.'],
      momentos: [{ nombre: '¡Quietos todos!', dib: 'mo_laura_1', escena: `
laura: ¡Diez segundos! ¡Nadie se mueva!
christian: ¿Y tú sales?
laura: ¡Para eso corro!
# ¡Quietos todos! | mo_laura_1 | Nueve. Ocho. Siete. ¡Ay!
majo: ¡La agarré!
christian: ¡Yo también!
laura: ¿Salió?
majo: Salió tu zapato. En el aire.
laura: Es la mejor foto de mi vida.` }, { nombre: 'La foto que faltaba', dib: 'mo_laura_2', escena: `
majo: Revisé tus álbumes. Hay más de mil fotos.
laura: Mil doscientas.
majo: Y tú no sales en ninguna.
laura: Alguien tiene que aguantar la cámara.
majo: Dámela.
# La foto que faltaba | mo_laura_2 | Primero no supo qué hacer con las manos. Después se le olvidaron.
laura: ¿Salí bien?
majo: Saliste tú.` }] },
    fiorella: { bio: 'Siempre tiene una idea para su próximo video.', fav: 'pulsera', lugar: 'Su estudio', pista: 'Para el próximo video quiero algo con conchas.', gracias: '¡Me la pongo ahora mismo! Esto hay que enseñarlo.',
      dice: ['¡Saluda, que estamos grabando!', 'Dime la verdad: ¿esta luz o la otra?', 'Espérate, que apago esto. Ahora sí, cuéntame.'],
      momentos: [{ nombre: 'En vivo', dib: 'mo_fiorella_1', escena: `
fiorella: ¡Hola, hola! Hoy les enseño la cocina más limpia de la bahía.
christian: Cuidado, que voy con la…
# En vivo | mo_fiorella_1 | Se vieron unos lentes. Y una mano saludando.
fiorella: Y así, mi gente, es la nieve en el Caribe.
majo: ¿Eso salió?
fiorella: Cuatro mil personas. Preguntan si lo hace todos los días.
christian: Cof. Solo los martes.` }, { nombre: 'Sin teléfono', dib: 'mo_fiorella_2', escena: `
fiorella: Guárdamelo. Si no lo veo, no lo agarro.
majo: ¿Cuánto tiempo?
fiorella: Una hora. No: media.
# Sin teléfono | mo_fiorella_2 | El teléfono se quedó en el frasco. El cielo, no.
fiorella: Esa se movió.
majo: Pide algo.
fiorella: ¿Y si nadie se entera de que estuve aquí?
majo: Yo me enteré.
* Se les pasó la media hora. Se les pasaron tres.` }] },
    yaneth: { bio: 'Conoce cada cuesta de su ruta del correo.', fav: 'coco', lugar: 'Su correo', pista: 'Con tanta loma, un dulcecito me vendría bien.', gracias: '¡De coco! Con esto subo la loma dos veces.',
      dice: ['¡Carta no hay, pero saludo sí!', 'Ven, que hoy el bolso pesa poquito.', 'Por ti hago la ruta más larga.'],
      momentos: [{ nombre: 'Las cartas mojadas', dib: 'mo_yaneth_1', escena: `
yaneth: ¡Ayúdame! ¡Me agarró la lluvia en la loma!
majo: ¿Se mojaron todas?
yaneth: ¡Todas!
# Las cartas mojadas | mo_yaneth_1 | Una por una, con pinzas, como si fueran medias.
majo: ¿Soplo más fuerte?
yaneth: Sopla con cariño, que esa es de amor.
majo: ¿Cómo sabes?
yaneth: Huele a perfume. Te juro que casi no leo.` }, { nombre: 'Una carta para ella', dib: 'mo_yaneth_2', escena: `
majo: Yaneth, te llegó una carta.
yaneth: No, mi amor. Yo las llevo. A mí no me llegan.
majo: Esta dice tu nombre.
# Una carta para ella | mo_yaneth_2 | La leyó despacio. Después otra vez, desde el principio.
* «Gracias por subir la loma todos los días. Toda la calle.»
yaneth: Una de las firmas tiene una manchita de café.
majo: Qué casualidad.` }] },
    gabriella: { bio: 'Llena su balcón de colores y de flores.', fav: 'ramo', lugar: 'Su balcón', pista: 'Me falta un color. Uno que crezca en una mata.', gracias: 'Rosado y amarillo. Justo los que me faltaban.',
      dice: ['Cambiaste algo. El pelo, ¿verdad?', 'Siéntate aquí, que se ve mejor.', 'Te estaba dibujando. No mires todavía.'],
      momentos: [{ nombre: 'Lo que nadie ve', dib: 'mo_gabriella_1', escena: `
gabriella: No te muevas. Mira ahí.
majo: ¿Una tapita de botella?
gabriella: Mírala bien.
# Lo que nadie ve | mo_gabriella_1 | La tapita tenía patas. Y mucha prisa.
majo: ¡Anda con sombrero!
gabriella: Lleva tres días buscando su talla.
majo: ¿Tú llevas tres días mirándolo?
gabriella: Cuatro. El primero vino sin nada.` }, { nombre: 'El mural', dib: 'mo_gabriella_2', escena: `
gabriella: Pásame el amarillo. Ya casi.
majo: Pero el faro está apagado, Gaby.
gabriella: En la pared no.
# El mural | mo_gabriella_2 | Medianoche, un farolito en el piso y un pedazo de mar en la pared.
majo: ¿Y para qué pintarlo encendido?
gabriella: Para que alguien lo vea así y le den ganas.
majo: A mí ya me dieron.` }] },
    sasha: { bio: 'De cada libro saca cien preguntas.', fav: 'libro', lugar: 'Su sala', pista: '¿Tú lees? ¿Qué lees? ¿Me lo prestas?', gracias: '¿Poemas? ¿De quién? ¿Por qué? ¡Gracias!',
      dice: ['Te tengo tres preguntas.', 'Siéntate. ¿Dormiste bien? ¿Seguro?', 'Contigo no hace falta preguntar.'],
      momentos: [{ nombre: 'Cien preguntas', dib: 'mo_sasha_1', escena: `
sasha: Faltan tres galletas.
christian: Qué raro.
sasha: ¿Dónde estaba usted a las cuatro y diez?
# Cien preguntas | mo_sasha_1 | La lámpara le daba en la cara. La galleta, en la mano.
christian: Quiero hablar con mi abogada.
majo: Yo también quiero saber.
christian: Fue hambre.
sasha: Caso cerrado. Última pregunta: ¿me das una?` }, { nombre: 'La pregunta difícil', dib: 'mo_sasha_2', escena: `
sasha: Te tengo una pregunta.
majo: ¿Otra?
sasha: La última. ¿Eres feliz aquí?
# La pregunta difícil | mo_sasha_2 | El sol ya tocaba el agua cuando contestó.
majo: Me despierto antes que la alarma.
sasha: Eso no es un sí.
majo: Y me río sola barriendo.
sasha: Eso sí es un sí.` }] },
    mayi: { bio: 'Tía de Christian. Vive en otro país y vino de vacaciones.', fav: 'pulsera', lugar: 'La terraza', pista: '¿Conchas para mi muñeca?', gracias: '¡Esta pulsera se va conmigo!',
      dice: ['¡Qué gusto verte en persona!', '¡Te guardé la silla con vista al mar!', '¡Te voy a extrañar al volver!'],
      momentos: [{ nombre: 'La maleta amarilla', dib: 'mo_mayi_1', escena: `
* Christian escuchó una voz conocida detrás de la puerta de la cafetería.
mayi: ¿Aquí todavía le guardan mesa a una tía que vive en otro país?
christian: ¡Tía Mayi! ¿Y la videollamada que teníamos hoy?
# La maleta amarilla | mo_mayi_1 | La maleta amarilla se quedó en la puerta. El abrazo duró un buen rato.
mayi: La cambié por un vuelo. ¡Estoy de vacaciones!
christian: ¿Y viniste directo del aeropuerto?
mayi: Claro. Primero el abrazo, después deshago la maleta.` }, { nombre: 'Una para cada uno', dib: 'mo_mayi_2', escena: `
* Al caer la tarde, Christian puso una cajita sobre la mesa.
christian: ¿Te acuerdas de las conchas que recogimos ayer?
mayi: ¡Con razón no me dejabas abrir esa caja!
# Una para cada uno | mo_mayi_2 | Dos pulseras iguales, hechas con las conchas de la bahía.
christian: Cuando vuelvas a casa y quieras un café conmigo, me mandas una foto de la tuya.
mayi: ¿Y si allá son las seis de la mañana y aquí todavía es de noche?
christian: Pues me lo preparo doble, tía.` }] },
    majo: { bio: 'Sueña con llenar de flores las mesas del café.', fav: 'ramo', lugar: 'Su cuarto', pista: 'Esta ventana se vería más linda con unas flores.', gracias: '¡Cayenas! Mañana una va en cada mesa.',
      dice: ['¡Sube, que hay café recién colado!', 'Cuéntame cómo va el día.', 'Sin ti, esta casita no sería la misma.'],
      momentos: [{ nombre: 'El primer panqueque', dib: 'mo_majo_1', escena: `
majo: No digas nada.
christian: No he dicho nada.
majo: Lo pensaste.
# El primer panqueque | mo_majo_1 | Negro por un lado. Por el otro, también.
christian: Tiene forma de corazón.
majo: Es que se me pegó.
christian: Está… crujiente.
majo: ¿Te lo vas a comer?
christian: El primero no se bota.` }, { nombre: 'La caracola', dib: 'mo_majo_2', escena: `
* Antes de dormir, siempre hace lo mismo.
# La caracola | mo_majo_2 | Se la pega a la oreja, cierra los ojos y espera.
majo: Me la regalaron cuando tenía cinco años.
majo: Yo creía que adentro vivía el mar.
majo: Ahora abro la ventana y está ahí mismo.
* Igual la escucha. Por si un día le contesta otra cosa.` }] },
  },
};
