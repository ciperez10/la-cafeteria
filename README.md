# ☕ La Cafetería

Juego de unir objetos en una cafetería de playa caribeña, hecho con cariño para **Majo**.

**Jugar:** https://ciperez10.github.io/la-cafeteria/
Se puede instalar como app desde el navegador del teléfono (Compartir → «Agregar a inicio»).

---

## Dónde está cada cosa

| Archivo | Qué tiene | ¿Lo toco para…? |
|---|---|---|
| `config.js` | **Todos los datos**: comidas, generadores, clientes, pedidos, metas, minijuego, pase, tareas, tienda y la versión | agregar, cambiar o quitar cosas del juego |
| `js/` | Cómo funciona el juego, un archivo por tema (clientes, tablero, cafetería, tienda, perfil…) | cambiar reglas o agregar algo nuevo |
| `css/` | Cómo se ve todo, un archivo por tema (colores, tamaños) | cambiar tamaños o aspecto |
| `index.html` | El esqueleto de la pantalla | casi nunca |
| `imagenes/` | Los dibujos que usa el juego (casi todos WebP, que pesa poco) | agregar o cambiar dibujos |
| `dibujos.js` | Lista de dibujos (se arma sola, **no se edita a mano**) | nunca a mano |
| `herramientas/dibujos.py` | Prepara dibujos nuevos y arma `dibujos.js` | después de tocar `imagenes/` |
| `pruebas/probar.py` | Pruebas automáticas | antes de publicar |
| `sw.js` | Copia para jugar sin internet | casi nunca |
| `CLAUDE.md` | Reglas, detalles y **el mapa de qué hay en cada archivo de `js/` y `css/`** | — |
| `taller/` | Los dibujos originales, los pedidos a ChatGPT y las referencias. Su mapa: `taller/LEEME.md`. Solo en la PC | no se publica |

No hay nada que compilar: se cambia el archivo, se guarda y listo. Cada archivo de `js/` y `css/` dice en su primera línea qué tiene.

---

## Recetas

### Cambiar o agregar logros
En `config.js`, `LOGROS`: cada fila tiene qué cuenta (`dias`, `pedidos`, `muebles` o `tareas`), su texto (`{n}` es la meta; antes de `|` va cómo se dice con 1) y sus `metas`. Agrega metas **al final** de la lista (las que ya cumplió no se repiten). Los diamantes de cada una están en `LOGRO_DIAMANTES`.

### Cambiar el nombre o el emoji de una comida
En `config.js`, dentro de `CADENAS`, cada comida es `['Nombre', 'emoji']`. Cámbialo ahí.

### Agregar un nivel más a una comida
1. En `config.js` → `CADENAS` → la cadena (por ejemplo `pan`), agrega `['Nombre nuevo', '🥐']` **al final** de `niveles`.
2. Pon su dibujo en `imagenes/` con el nombre `<cadena>_<número>`, por ejemplo `pan_16.png`.
3. Corre `python herramientas/dibujos.py`.

### Cambiar un dibujo
1. Reemplaza el archivo en `imagenes/` (mismo nombre).
2. Si es un dibujo nuevo, mejor: `python herramientas/dibujos.py mi_dibujo.png`. Lo achica a 256 px y lo guarda como WebP liviano (necesita `python -m pip install pillow`).
3. Si no, corre solo `python herramientas/dibujos.py` para rearmar la lista.

Lo que no tiene dibujo se ve con su emoji.

### Colores del juego y vestirlo para un evento (línea gráfica)
- **Colores:** están en `css/tema.css`, cada uno con su uso (verde = acción, oro = premio, turquesa = ver, coral = cuidado, morado = diamantes). Si cambias uno ahí, cambia en todo el juego.
- **Un evento** (Carnaval, verano…) cambia solo unas piezas del juego. La guía completa está en `taller/linea_grafica/LINEA_GRAFICA.md`:
  1. Haz las piezas en ChatGPT con la carpeta `taller/pedidos/evento/`.
  2. Corre `python herramientas/dibujos.py --tema carnaval ventana_cinta.png toldo.png …`.
  3. En `config.js`, agrega en `TEMAS` el evento con sus fechas.
  - **Con un kit completo** (el pedido está en `taller/pedidos/kits/`): en vez de los pasos 1 y 2, pon las imágenes en una carpeta con su nombre (`navidad_cinta.png`…) y corre `python herramientas/dibujos.py --kit navidad carpeta`. Navidad ya está en `TEMAS`: se enciende sola al publicar sus dibujos.
  4. Para verlo antes de tiempo, abre el juego con `?tema=carnaval` al final de la dirección.
- **El lugar de cada ventana** (tienda, pase, perfil…): es un dibujo entero, `imagenes/es_<ventana>_lugar.webp`, de 864×1872. Si lo cambias por otro con las cosas en el mismo sitio, la ventana lo toma sola.

### Paquetes de oferta
`PAQUETES` en `config.js`:
- `desde`: nivel desde el que salen;
- `cada`: horas que dura cada paquete;
- `bienvenida`: el primero, una sola vez;
- `lista`: los demás.

Cada paquete tiene `nombre`, su precio en `diamantes` o `monedas` (nunca dinero real) y `trae` (energía, monedas, diamantes, `id` de un especial y `sobre` de cromos). El «-N %» sale solo de los precios de la tienda (`valorSuelto()`), así la rebaja siempre es de verdad.

### Los íconos de los botones y avisos
Son `imagenes/icono_<nombre>` (martillo, mano, ladrillos, sofá, escoba, papelera, gota, llave, candado, nube, lápiz…). La lista con su emoji de respaldo está en `ICONOS`, en `js/base.js`. Para cambiar uno, reemplaza su dibujo (mismo nombre) y corre `python herramientas/dibujos.py`. Para uno nuevo: agrégalo a `ICONOS` y úsalo con `icono('nombre')` (en un texto, `iconoT('nombre')`).

### Música, vibración y animaciones
Están en `js/sentidos.js` (v3.22).
- **Música:** se arma sola con el sintetizador, sin archivos. Volumen: `VOL` (al principio de `MUSICA`; ahora 0,85, más bajo = más suave). Ritmo: `BPM`. Los acordes de cada parte están en `PARTE` (A y B). Se apaga en Ajustes (🎵); con el sonido apagado tampoco suena.
- **Vibración:** cuánto vibra cada sonido está en `VIBRA` (milisegundos; con corchetes, vibra-pausa-vibra). Para que algo no vibre, quítalo de la lista. Se apaga en Ajustes (📳). En iPhone solo vibra dentro de un toque y con iOS 18 o más.
- **Los dibujos de los botones** de música y vibración serán `imagenes/icono_musica` e `imagenes/icono_vibrar` (como los demás íconos, ver «Cambiar un dibujo»); mientras no estén, salen 🎵 y 📳.
- **Tiempos de las animaciones** (rebote de las ventanas, subir de nivel por etapas, regalo con 3 toques): en `css/ventanas.css` y `css/dias.css`, en las reglas que dicen v3.22.

### Qué suelta un generador
En `config.js` → `GEN_UNE` (los generadores que crecen uniendo 2 iguales):
- `desde`: el nivel en que empieza a producir; `da`: lo que puede dar, en orden (por ejemplo `'pan_1'`, `'papas_1'`).
- Normal: en `desde` da las primeras `inicio` cosas y cada nivel agrega la siguiente. Con `cuantos` se dice a mano cuántas cosas de `da` da cada nivel, empezando en `desde` (el colmado usa `[2, 4, 4, 6, 6, 8, 8]`: al mejorarlo sube las dos comidas a la vez).
- Los generadores solo sueltan sus comidas: desde v2.83 ninguno da energía, cajas sorpresa ni monedas.
- Los dibujos de los niveles son `imagenes/<generador>_<nivel>` (por ejemplo `colmado_5`): ver «Cambiar un dibujo».

### La guía para quien juega por primera vez
En `config.js` → `GUIA` (lo primero que enseña Majo, paso a paso) y `CONSEJOS` (los que salen después, una sola vez cada uno). Cambia el `txt` para decirlo de otra forma; corto, que quepa en 3 renglones. Para verla: abre el juego en una ventana privada del navegador. A quien ya estaba jugando no le sale.

### Cambiar lo que enseñan las clases de construir
En `config.js` → `CLASES`. `txt` es lo que dice Majo en cada paso (corto, que quepa en 3 renglones), `temas` son los del botón «?» y `porque`, la razón que da al empezar. Salen solas a quien nunca ha hecho eso; para verlas todas: construye y toca el botón «?».

### Los personajes: quién está y quién falta
En el juego están los de `ELENCO` (`config.js`): **Majo, Christian, Mary, Mayer, Odilio, Heriberto, Laura, Fiorella, Yaneth, Gabriella, Sasha, Cano, Erito y José**. El de la foto del perfil atiende y los demás llegan como clientes.

#### Estilo de personajes

Estos siete retratos son la referencia aprobada para los nuevos personajes. Abre cada imagen para verla a tamaño completo.

| Majo | Christian | Laura | Fiorella | Cano | Erito | José |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| ![Majo](imagenes/majo.webp) | ![Christian](imagenes/christian.webp) | ![Laura](imagenes/laura.webp) | ![Fiorella](imagenes/fiorella.webp) | ![Cano](imagenes/cano.webp) | ![Erito](imagenes/erito.webp) | ![José](imagenes/jose.webp) |

- **Majo y Christian** marcan el encuadre de busto, el tamaño de los ojos y la luz cálida sobre el rostro. Fíjate en cómo se leen los ojos de Christian a través de los lentes.
- **Laura y Fiorella** muestran cómo distinguir una mirada y una expresión con las cejas, el giro de la cabeza y los reflejos del pelo.
- **Cano, Erito y José** muestran cómo conservar la edad y el parecido. En Cano se leen las canas bajo la gorra y las líneas suaves de expresión. En Erito destacan la barba y los rizos cortos. En José, el flequillo y los brackets sobre un rostro joven.

Al dibujar a alguien nuevo, conserva sus propios rasgos y su tono de piel. Compara su retrato con estos siete también en miniatura. En movimiento, combina respiración y parpadeo con un gesto propio. Deja que la expresión descanse entre sonrisas.

#### Incorporar personajes

**Pendientes** (fuera del juego hasta tener sus dibujos en el formato nuevo): Mariela, Doña Inés, Sofi, Tía Rosa, Don Pedro, y Capitán Beto. A cada uno le faltan 5 cosas:
1. foto de perfil (plantilla de 2000 px, mirando a la derecha),
2. video de esa foto (480×600, 6 segundos que empalman, delante de la misma playa),
3. de pie,
4. sentado de frente, sin silla,
5. sentado de espaldas, sin silla.

La lista con caras y los pasos para sumar a uno están en `taller/personajes/PENDIENTES.md` (en la PC); el pedido para ChatGPT, en `taller/pedidos/personajes/`. En resumen: sus dibujos a `imagenes/` (`luis`, `luis_anim`, `cuerpo_luis`, `cuerpo_luis_sentado`, `cuerpo_luis_espalda`), si no hay foto aparte, `animar_perfiles.py` la saca del video; sus medidas en `SENTADOS` y `DE_PIE` (`js/cafeteria.js`), su id en `ELENCO` y `python herramientas/dibujos.py`. Quien llega con su archivo de Blender (como Majo, Christian y los demás que ya están en 3D) no lleva dibujos de cuerpo ni medidas: sus cuadros salen de `taller/personajes/pareja_3d/` (en su `LEEME.md` están los pasos) y en `SENTADOS` y `DE_PIE` va solo su id. Alguien totalmente nuevo va además al **final** de `CLIENTES` (los pedidos guardados apuntan a su lugar: esa lista nunca se reordena ni se le borra nadie).

### Muebles, precios y tareas de la cafetería
La cafetería se construye (v2.68). Todo está en `config.js`:
- `MUEBLES`: nombre, `precio`, `encanto` ✨, tamaño (`tam`) y alto de cada mueble. El precio que se ve en el juego sale de ese `precio` y de la regla que está debajo de `NIVEL_MUEBLE` (v3.66): lo básico queda igual, lo demás cuesta 2,5 veces y los que se abren por nivel, de 3 a 7. Todos llevan `foto`: se ven con su imagen 3D y sus 3 colores salen de esa pieza 3D (desde v2.75 ya no hay muebles dibujados con código).
- Muebles 3D nuevos: se hacen en Blender en `taller/muebles_3d` (en la PC). Después corre `python herramientas/muebles3d.py` (pasa al juego solo las piezas que usa algún mueble y arma `muebles3d.js`): primero ponle al mueble `foto: '<pieza>'` en `MUEBLES` y después corre el script.
- La camita y el platito de la perrita (v3.77) son muebles como los demás, pero su precio está en `MASCOTA` › `tienda` › `cosas` (`config.js`). Se dibujan con `taller/muebles_3d/nani_3d.py`.
- Mundo de playa (v2.88): palmas, gaviotas, mariposas, flores silvestres y cositas de playa también salen de Blender (`taller/muebles_3d/mundo_3d.py`, medidas en `salida/mundo.json`); el mismo `muebles3d.py` las pasa todas. El mar y la arena son texturas (`imagenes/mar.webp`, `arena.webp`, 512 px hechas a 2×, copiadas tal cual como la grama). Dónde va cada cosa: `PALMAS`, `FLORES`, `COSITAS`, `PARADAS`, `VUELAN` y `MARIPOSAS` en `js/cafeteria.js`.
- `CATEGORIAS`: las tarjetas del catálogo de Muebles, en orden (nombre, el mueble que sale en la tarjeta (`muestra`) y la lista `ids`). **Un mueble nuevo va en la lista de su categoría**; si no está en ninguna, sale en Decoración. Para una categoría nueva, agrega una fila.
- `RACHA` (los 7 premios del Regalo del día) y `DIAS_TOTAL` (la caja a los 7, 15, 22 y 30 días de entrar; una sola cosa en cada una).
- `ELIGE` (v3.60): qué sale en la Caja tú eliges (`tope` y `niveles` de los objetos, y la lista de `ayudas`).
- Desde la versión 4.23 están activos Nani, Tesoros de la marea, Navidad en la bahía y Objetivos del restaurante. Las demás actividades temporales quedan en pausa en `EVENTOS_EXTRA`.
- [Navidad en la bahía y la guía visual](taller/linea_grafica/LINEA_GRAFICA.md). Cada temporada dura 17 días y 9 horas. `RUTA_TEMPORADA` reúne los 50 niveles y `SEMANA_RETOS` desbloquea cinco misiones al día. Majo y el quiosco de Christian comparten cobros. Cada misión da puntos y una flor. Con 11 flores abres el cofre para recibir 750 puntos, 30 de energía y una caja sorpresa. El lunes conserva tu saldo. Los clientes solo cuentan para los objetivos. La columna VIP y el cofre extra del final son una vista previa.
- `CONCURSO` (v3.45): cada cuántos días hay concurso y cuántos dura, los 4 rivales (`meta` = sus puntos al final, más o menos) y el premio de cada lugar (`premios`, del 1.º al 5.º).
- `BURBUJA` (v3.46): la copia en burbuja que sale a veces al unir. `prob` = qué tan seguido (0,05 = 5 de cada 100), `desde` = nivel mínimo del objeto, `nivel` = nivel de la jugadora, `segundos` = cuánto dura, `por` = diamantes por nivel del objeto para reventarla.
- `ALBUM` (v3.46): el álbum de recuerdos. Cada grupo con su nombre, su premio y sus cromos (`quien` = un cliente, `obj: 'cadena_nivel'` = una comida u objeto, `est` = estrellas de 1 a 5). `suerte` dice qué tan seguido sale cada cantidad de estrellas. Para dar sobres en un premio, ponle `sobre: 1`. Nunca cambies el `id` de un cromo; los grupos nuevos van al final.
- `REGALO_NIVEL` (v3.45): los regalos con candado, en orden: en qué nivel se abren y qué traen. Agrega al final para que duren más.
- `MUEBLES_NIVEL` (v3.42): qué muebles se compran desde qué nivel (un grupo cada 3 niveles, del 16 al 40). Para cambiar uno de grupo, muévelo de lista; antes de ese nivel sale con candado. No pongas ahí uno que pida o abra una tarea.
- Cosas de pared (bocina, cuadros, lámpara de pared): llevan `pared: 1` y `cuelga` (a qué alto queda su centro, en metros). Se cuelgan solas en la pared que se señala; no llevan `giros`.
- Lo que cuelga del techo (lámparas colgantes): llevan `techo: 1` y `cuelga`; van encima de una mesa o del mostrador (una por casilla). Lo de pared con `sobrePuerta: 1` (aleros, techito) solo va en una pared con puerta.
- Personas de la cafetería: de pie van en `DE_PIE` y sentadas en `SENTADOS` (al principio de `js/cafeteria.js`); `ojos` = dónde quedan sus ojos ÷ alto del dibujo (así todos se ven del mismo alto).
- `PRECIO_OBRA`: pared, pintura, piso, puerta, ventana y ventanal (las puertas y ventanas se ponen como los muebles: salen en una pared, se arrastran y se ponen con ✓). `TERRENO_PRECIO` y `TERRENO_SUBE`: lo que cuesta cada terreno.
- `ACABADOS` (colores de pared) y `PISOS`.
- `ENCANTO_MAX`: hasta cuánto % de propina da el encanto.
- `CAJA_CAFE`: las monedas que la cafetería junta sola (cuántas le caben: `base` + `porAsiento` por cada asiento, y en cuántas `horas` se llena).
- `TAREAS`: quién la pide, qué dice, qué pide (`pide`), premios y qué muebles abre (`abre`). Se pueden cambiar los textos y premios; si quitas o cambias el orden, las jugadoras pueden saltarse o repetir alguna (van por número).

### Los baños, los imprevistos y las estrellas de la cafetería
Todo está en `config.js`:
- `BANO`: de cuántas casillas puede ser el más grande (`max`), cada cuántas horas se ensucia, cuánto paga limpiarlo, cada cuánto va un cliente y cuánto cuesta que lo limpien por ella. El inodoro, el lavamanos y el espejo están en `MUEBLES`, como cualquier mueble.
- `SUCESOS`: las cositas que pasan en la cafetería (café derramado, camioneta, foto, bolso olvidado), cada cuántas horas y qué dan.
- `ESTRELLAS`: qué pide cada estrella del letrero, sus diamantes y cuánto agranda la caja.
- `ABRIR_YA`: cuántos diamantes cuesta abrir un mueble antes de su nivel.

### Los eventos de cada semana (la fábrica de eventos)
- **El calendario corre solo:** uno de miércoles a viernes y otro el fin de semana. Para ver los próximos: `node herramientas/eventos.js` (el número de semanas va al final: `… 20`).
- **Mirar uno antes de tiempo:** abre el juego con `?dia=2026-12-16` al final de la dirección. Es solo para mirar: no guarda nada.
- **Crear uno nuevo:** en `config.js`, en `EVENTO` › `lista`, copia el renglón de uno que se parezca y cambia su `id`, nombre, textos y dibujos. Para uno nuevo sirven dos moldes: `entrega` (llevar cajas de comida) y `carrera` (juntar puntos sirviendo o uniendo). Los otros dos, `cava` (Nani en la playa) y `arma` (los recuerdos de la casa), son de un solo evento. Su tarjeta se llama `imagenes/tarjeta_ev_<id>` y su recuerdo es un mueble de `MUEBLES` con `recuerdo: '<id>'`. `node herramientas/eventos.js` dice qué le falta.
- **Que salga en una fecha fija** (un cumpleaños, por ejemplo): en vez de `hueco` ponle `desde: '2027-05-30', hasta: '2027-06-01'`.
- **Qué cambia en la cafetería:** `efecto` (`caja`, `propina` o `sucesos`). **Premios y cuánto cuesta:** `EVENTO.entrega` y `EVENTO.carrera` (servir da 1 punto por cada 8 de energía del pedido, `GOTAS_PEDIDO`). El día antes, su tarjeta ya sale en la cafetería con «Mañana». Después corre `node herramientas/simular.js`.

- **Que salga todos los años** (San Valentín, Carnaval, Día de las Madres): `cada: año => [primer día, último día]`.
- **La playa y el banco:** en `EVENTO.cava` están las cuatro playas, sus tesoros y con cuántas palas empieza; en `EVENTO.arma`, cuántas piezas da la caja, cada cuántas horas y qué pide cada objeto. `node herramientas/simular.js` dice cuántas palas y piezas hacen falta.

### La gente de la bahía, las cartas y lo de afuera
Todo está en `config.js`:
- `AMISTAD`: cuánto sube cada regalo, el favorito de cada persona, sus frases, sus dos momentos y qué paga cada nivel.
- `ALBUM` › `temporadas`: cada colección con sus fechas, 6 temas de 6 cartas y sus premios. Hoy hay cinco al año (diciembre, febrero, abril, julio y octubre) y vuelven solas cada año. Para una nueva hacen falta 36 dibujos.
- `AFUERA`: cuánta gente pasa, qué hay a cada hora y cada cuánto llueve. Desde v3.92 también lo rápido que caminan los clientes y lo que dicen al irse (`gente`), y cada cuánto pasan la guagua, la bicicleta y la pasola (`calle`).
- `QUEJAS` (v3.92): lo que dicen los clientes cuando falta un baño o hay poca luz, desde qué nivel y cada cuánto.
- `CONCURSO` › `puntos`: cuánto vale en el ranking servir, un premio de evento y construir.

### La historia y sus misiones
Todo está en `config.js`, en `HISTORIA`: 4 capítulos de 6 misiones. Van en una sola fila con las tareas de construir: una a la vez. Cada misión tiene:
- `pide`: lo que hay que hacer. `servir`, `unir`, `resenas`, `sobres` y `caja` cuentan desde que empieza la misión; `nivel: 8` es llegar a ese nivel; `perrita: 1`, adoptarla; `tarea: 3`, terminar la tarea 3 de construir; y con una comida (`cafe: 4`), tenerla de ese nivel o más.
- `dice` y `quien`: lo que se lee en la libreta y quién lo dice. `premio`: monedas, diamantes o `sobre` (cartas).
- `escena`: lo que se cuenta al cumplirla, un renglón por toque: `majo: texto` (alguien habla), `laura cel: texto` (mensaje de celular), `* texto` (narración), `[hi_llave]` (un dibujo cruzado) y `# Título | hi_postal | texto` (un recuerdo).

Cada persona habla con su nombre: `majo`, `christian`, `mary`, `heriberto`, `mayer`, `odilio`, `laura`, `fiorella`, `sasha`, `gabriella` y `yaneth`. Dentro de un texto, `{mary}` escribe su nombre y `{cafe}`, el de la cafetería. La historia siempre es la de Majo; quien escoge otra cara es su gerente y la ve desde su lado. En `quien` se puede poner `guia`: es Majo o, si juegas con ella, Christian. Lo que se lee al escoger cada cara está en `quienes`.
- **Seguir la historia:** agrega capítulos **al final** (la partida guarda en qué misión va cada quien). Los dibujos van en `imagenes/hi_<nombre>.webp` (900×600). Si algo está mal escrito, la prueba del modo historia dice en qué misión.
- **Poner un dibujo nuevo en una escena:** el pedido con las referencias y los textos está en `taller/pedidos/historia_escenas`. Guarda la imagen como `taller/linea_grafica/fuentes/historia/hi_<nombre>.png`, corre `taller/linea_grafica/historia_capas.py` y después `python herramientas/dibujos.py`, y quita su nombre de `porLlegar` en `HISTORIA`. Mientras un dibujo no llega, ese renglón se lee como texto. Para que la gente respire aparte del fondo, dale su renglón en `D` de `historia_capas.py` (la reconoce sola; ahí solo se corrige lo que sobre o falte); sin él, la escena va entera. Para que brille un farol, humee un café o destelle el mar, agrégalo en `VIDA_H` (`js/historia.js`).
- **El nombre de la cafetería:** se escribe en el juego (al empezar y tocando el letrero de la entrada). Las ideas que salen, cuántas letras caben y lo que dicen los clientes están en `CAFE`, en `config.js`.

### Cambiar qué piden los clientes
En `config.js` → `PEDIDOS_POR_NIVEL`:
- `cant` dice cuántas comidas puede pedir (máximo 3).
- `min` y `max` dicen qué tan altos son los niveles pedidos.

Cada comida de un pedido sale de una cadena distinta, así nunca se repite.

### Hacer el juego más fácil o más difícil
En `config.js`:
- `DIFICULTAD` dice cuánta energía cuesta un pedido **fácil**, **normal** o **reto** según el nivel. Súbelos para que sea más difícil y bájalos para que sea más fácil. `TOPE_PEDIDO` es lo máximo que puede costar uno (hasta una barra entera en los niveles altos). `RETO_PAGA` es lo que paga de más el reto.
- `RINDE_TOQUE` es cuántas piezas de nivel 1 salen por toque, más o menos: con eso se calcula lo que cuesta cada pedido.
- `MEZCLA` dice cuántos de cada tipo salen. Siempre hay al menos un pedido fácil en la fila.
- `PROPINA_PROB` es qué tan seguido llega una propina sorpresa al servir (0.12 = 12 %).
- `CARITAS_POR_NIVEL` dice cuánta experiencia pide cada nivel. Hoy está pensado para que, desde el 20, cada nivel dure de 2 a 5 días y el 40 llegue en 2 o 3 meses jugando varias veces al día. Súbelo para que se avance más lento y bájalo para que vaya más rápido.

- `MONEDAS_COMIDA` y `DIAMANTES_COMIDA` dicen cuánto paga cada comida según su nivel.
- **El festín de Nani** se enciende con `EVENTOS_EXTRA.horno` desde el nivel `FESTIVAL.horno`. En `config.js`, `RUTA_HORNO` indica cuántos usos se piden, cuántos guantes devuelve cada tramo y qué se ve en VIP. `RECETARIO_NANI` contiene los premios por colección y el final. El progreso del horno se guarda aparte. Para probar usa `python pruebas/probar.py p_festin p_retos p_bandejas`.
- `META_SELLOS` reúne los umbrales crecientes de los 30 tramos. `PASE_COSTO` conserva la escala interna de cada partida. Se gana un sello por gota o guante gastado en el minijuego y por nivel nuevo descubierto al unir. `SEMANA_CRECE` adapta los objetivos de la temporada al nivel de la semana.

**Antes de publicar un cambio de números, corre `node herramientas/simular.js`.** Saca una tabla por nivel: pedidos, energía regalada, monedas y diamantes al día, y cuántos días duran el pase, la semana y cada nivel. Si algo se sale de lo sano (`META`, en ese archivo) lo dice y termina en error; las pruebas también lo revisan. Con `--detalle` dice de dónde sale cada cosa.

### El gran encargo y el antojo
En `config.js`:
- `ENCARGO` es el cliente de más que pide algo muy alto, uno por nivel desde el 16. `platos` dice qué pide en cada nivel, en orden (dos comidas se separan con un espacio: `'pan_9 flotador_8'`). `paga` es lo que da por cada energía que cuesta y `xp`, qué parte del nivel.
- `ANTOJO` es quien llega cuando se une hasta la última comida de una cadena y nadie la pedía: desde qué nivel, cada cuántas horas como mucho y cuánto paga de más.

### Cambiar precios de la tienda
En `config.js` → `TIENDA`: `monedas` o `diamantes` es el precio y `porDia` es cuántas veces se puede comprar al día.
Las ofertas del día están en `OFERTAS`: `cant` (cuántas), `quedan` (cuántas de cada una) y `rara` (cuántos niveles más alta es la rara). El precio en diamantes sale de `precioOferta()` en `js/tienda.js`.

### Cambiar la energía
En `config.js`:
- `ENERGIA_MAX` es lo máximo.
- `SEGUNDOS_POR_ENERGIA` es cada cuánto se recarga.
- `PRECIO_ENERGIA` es su precio.

Las burbujas de energía del tablero dan 5, 12, 30 y 75.

### La perrita
Todo lo de la perrita está en `MASCOTA`, en `config.js`:
- **Cuánto bajan solas sus barras:** `baja` (comida, agua, higiene, cariño —`feliz`— y energía, de 100 por hora). Dormida bajan a la mitad y la energía sube (`duerme`: cuánto por hora).
- **Cuándo se pone triste o sucia:** `triste` (comida, agua, cariño o energía) y `sucia` (higiene: ahí pide el baño). El barro se le ve desde que la higiene baja de 90.
- **Cuándo lo pide con su burbujita:** `pide` (comida o felicidad por debajo de eso; la popó y el baño los pide cuando hay popó o está sucia).
- **Su comida:** la cadena `perro` en `CADENAS` y su Bolsa de croquetas `croquetas` en `GEN_UNE` (nombres y `cuantos`: qué tan rico sale de cada nivel de la bolsa). Se hace en su cocina (un tablerito aparte: cada toque a la bolsa gasta 1 ⚡). Cuánto llena cada nivel: `llena`.
- **Mimos:** `mimo` (cuánto sube la felicidad, cada cuántos mimos cuesta 1 ⚡ y cuánto hay que frotar).
- **Popó:** `popoCada` (horas), `popoMax`, `moscas` (horas hasta que salen moscas) y `limpiar`.
- **Baño:** `banio` (energía, cuánto frotar en total, `pasos` = cuánto con la esponja, la ducha y la toalla, y cariño que sube).
- **Lo que no cuesta nada:** `beber` (cuánto llena el agua), `cepillo` (cuánto frotar, cuánto limpia y hasta dónde), `pelota` y `paseo` (la energía de ella que gastan y cuánto la ensucian) y `cansada` (con menos energía no juega).
- **Regalo:** `regalo` (cada cuántas horas como mucho y qué premios pueden salir).
- **Racha:** `racha` (premio de cada día y de los días 3, 7, 14 y 30).
- **De noche duerme:** `noche` (de qué hora a qué hora).
- **Su tienda:** `tienda` (ropa, juguetes y sus cosas, con nombre, emoji y precio en monedas). La ropa necesita sus hojas en `imagenes/nani/` (una por movimiento, ver abajo).
- **Tamaño en la cafetería:** `alto` (metros).
- **Sus cuartos:** `NANI_CUARTOS`, también en `config.js`. Para cambiar un precio, cambia el número de `precio` (en monedas); lo que ya se compró no se vuelve a cobrar. El nombre se puede cambiar; la palabra de la izquierda (`nani_bosque`…) no, porque con ella se guarda la compra.
- **Adornos, camas, mantas, platos y favoritos:** `NANI_COSAS` (sus nombres; por ahora son gratis).
- **Su llegada (v3.84):** Nani aparece en la misión con `perrita: 1` de la historia (`HISTORIA`, en `config.js`); si mueves esa misión, ella llega ahí. Los textos de la escena están en `js/llegada.js` y sus dibujos son `imagenes/llega_*.webp` (los hacen `taller/muebles_3d/nani_llegada.py` y `taller/linea_grafica/armar_llegada.py`).

Sus dibujos (v3.82) son hojas de cuadros en `imagenes/nani/png/<movimiento>/`: `base`, `barro` y una por prenda o adorno, todas con 4 columnas de 242×384, así la ropa le queda puesta en cualquier movimiento. Los `nani_*` sueltos de `imagenes/` son lo quieto (Tamagotchi, tienda). Los cuartos están en `imagenes/nani/cuartos/`. Todos salen del paquete original con `python "taller/personajes/nani/animada/pasar_al_juego.py" .` (no los pases por `dibujos.py`, que los achicaría; después corre `python herramientas/dibujos.py` sin nada). El Tamagotchi es `tamagotchi.webp`. La foto de la pared de su cuarto usa los bustos `jugadora` y `christian` (para cambiarla: `cuadroC` en `js/mascota.js`).

### Cambiar tamaños en el teléfono o el iPad
En `css/clientes.css`, busca **«Teléfono:»** o **«iPad:»**. Ahí están juntas las medidas de clientes, bandejas y tarjetas de cada aparato. El tablero se ajusta solo (`medir()` en `js/nivel.js`).

### Quitar algo del juego
Cuidado: la partida de Majo puede tenerlo guardado.
1. Quítalo de `config.js`.
2. En `js/base.js` sube `FORMATO_PARTIDA` (por ejemplo de 4 a 5).
3. Al final de `leerPartida()` (en `js/partida.js`) agrega `if (g.formato < 5) { … }`, que cambie lo viejo por otra cosa (por ejemplo, monedas).

Así su partida se arregla sola al abrir el juego.

---

## Probar

```
python -m pip install playwright
python -m playwright install chromium
python pruebas/probar.py
```

La primera y la segunda línea son solo la primera vez. Debe decir **14 de 14 pruebas bien**.

Revisa:
- que el juego abre;
- 500 jugadas al azar;
- los pedidos;
- el guardado;
- partidas viejas;
- las tarjetas;
- las bandejas en teléfono y iPad.

Las capturas quedan en `pruebas/capturas/`. Si agregas algo nuevo, agrega su prueba ahí.

Para verlo a mano: `python -m http.server 8766` y abre http://localhost:8766/

## Publicar

1. Sube el número `VERSION` en `config.js`. Nunca se repite: mira cuál tiene `main`.
2. Cambios normales: súbelos directo a `main`. GitHub Pages publica en menos de un minuto y las pruebas corren solas después; si salen en rojo, se arregla o se deshace.
3. Cambios grandes (cómo se guarda la partida, la nube): rama nueva y *pull request* hacia `main`; acéptalo («Merge pull request») cuando las pruebas salgan en verde.
4. El juego se actualiza solo en los teléfonos al abrirlo: revisa la versión y recarga.

Si creas un **archivo nuevo** para el juego, agrégalo a `.gitignore` con `!/nombre` (lo que va dentro de `js/`, `css/` o `imagenes/` ya se publica; un archivo nuevo de `js/` o `css/` hay que agregarlo también en `index.html`). Ese archivo es la lista de lo que se publica; lo que no está ahí se queda solo en la PC.
