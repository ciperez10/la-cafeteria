# La Cafetería: guía para trabajar en el juego

Juego de unir objetos ("merge") en una cafetería de playa caribeña, hecho con cariño para **Majo**, que es la protagonista.
Se publica en https://ciperez10.github.io/la-cafeteria/ con GitHub Pages desde la rama `main`.

## Reglas
- **Todo en español:** textos del juego, comentarios del código, mensajes de commit y respuestas al dueño del proyecto.
- **Diseño propio.** Se pueden usar ideas y mecánicas de otros juegos (por ejemplo metas diarias, pase de temporada, minijuegos o turbo), pero **nunca** copiar sus nombres, personajes, dibujos, textos ni pantallas.
- **No romper las partidas guardadas.** La partida vive en `localStorage` con la clave `cafeteria_v2` (constante `GUARDADO`) y lleva su número de formato (`S.formato`). Si cambia cómo se guarda algo en `S`: sube `FORMATO_PARTIDA` en `js/base.js` y agrega al final de `leerPartida()` (`js/partida.js`) el paso `if (g.formato < N) { … }` que pasa lo viejo a lo nuevo.
- **Sube el número de versión en cada cambio que se publique.** Es la constante `VERSION` al principio de `config.js` y se ve en el perfil. Antes de elegir el número, revisa cuál tiene `main`: nunca se repite uno.
- **Pantallas con esquinas curvas (iPhone, iPad).** El juego usa `viewport-fit=cover`: todo lo que va pegado abajo o a los lados debe dejar libre `env(safe-area-inset-*)`.
- **Cuidado con los "glitches".** Al dueño no le gustan los parpadeos ni las cosas que saltan. Para redibujar listas (clientes, tablero, minijuego) usa `parchar()`, que cambia solo lo que cambió. No reemplaces todo con `innerHTML`.

## Cómo está hecho
Sin librerías ni compilación: se abren tal cual en el navegador.
- `index.html`: solo el esqueleto de la pantalla. Carga, en este orden, los estilos de `css/`, `dibujos.js`, `config.js` y los archivos de `js/` (v2.57: antes eran un solo `estilos.css` y un solo `juego.js`).
- `config.js`: **los datos del juego**. Aquí se agregan, cambian o quitan objetos (`CADENAS`), generadores, especiales, clientes, pedidos, metas, minijuego (`MINI_FASES`), pase (`PASE`), tareas y tienda. También está `VERSION`.
- `js/`: cómo funciona, repartido por temas (mapa abajo). El estado está en `S`; `guardar()` lo guarda y `dibujar()` pinta la pantalla.
- `css/`: cómo se ve, repartido por temas (mapa abajo).
- **El orden de `index.html` importa.**
  - `js/` son scripts comunes (no módulos): todo lo de arriba de un archivo se ve desde los demás. Una función se puede llamar desde cualquier archivo, pero lo que corre apenas se carga un archivo (constantes calculadas) solo ve lo de los archivos anteriores. El arranque está en `inicio.js`, que va último.
  - **Lo que corre solo (`setInterval`, `ResizeObserver`, `setTimeout`) se arranca en `inicio.js`, nunca en su archivo.** En internet los archivos llegan uno por uno y entre uno y otro el navegador ya dibuja: un reloj arrancado antes llama a cosas que todavía no llegaron (pasó en v2.57). En la PC no se nota porque todo llega junto; la prueba `p_lento` lo simula.
  - `css/`: con la misma fuerza, gana la regla que va después. `pantallas.css` va al final porque corrige lo de antes. Si mueves una regla a otro archivo, revisa que no cambie cuál gana.
  - Archivo nuevo en `js/` o `css/`: agrégalo en `index.html` en su lugar (`.gitignore` ya publica las dos carpetas enteras).
- `muebles3d.js` (v2.70): medidas de las imágenes de los muebles 3D (la arma `herramientas/muebles3d.py`; no se edita a mano). Se carga justo después de `dibujos.js`.
- `dibujos.js`: lista de los dibujos que hay en `imagenes/` (no se edita a mano). Las imágenes se ponen con `pic(id, emoji)`: si el id no está en la lista, se ve el emoji. Para la ruta de un dibujo usa `archivoDe(id)` (sabe si es `.webp` o `.png`); no escribas `imagenes/…png` a mano.
- `herramientas/dibujos.py`: **cada vez que agregas, cambias o borras un dibujo** corre `python herramientas/dibujos.py` (rearma la lista). Con archivos nuevos (`python herramientas/dibujos.py nuevo.png`) además los achica a 256 px y los guarda como WebP liviano (necesita Pillow).
- `README.md`: guía para el dueño con recetas (agregar comidas, clientes, dibujos, precios, quitar cosas, probar, publicar). **Si cambias cómo se edita algo, actualiza su receta.**
- `.gitignore` es una lista de lo que se publica: si creas un archivo nuevo para el juego, agrégalo ahí con `!/nombre`.
- `imagenes/`: solo los dibujos que el juego usa. Casi todos en WebP (v2.57: pesan la mitad que los PNG y se ven igual); quedan unos pocos PNG que en WebP no achicaban. Si agregas uno, pásalo por `herramientas/dibujos.py`.
- `prueba/construir.html` (v2.62): la prueba aparte del modo construir (fase 1), con su propio guardado (`construir_prueba_1`). Desde v2.68 el modo construir ya está dentro del juego (ver «La cafetería se construye»); la prueba queda solo para ensayar ideas.
- `taller/` (solo en la PC, no se publica): dibujos viejos de respaldo, plantillas del salón y sus scripts, la lista de dibujos y `guia-mundo/` (ideas para el mundo de la cafetería). Ver `taller/LEEME.md`.
- `icono/` y `manifest.webmanifest`: ícono y datos para instalar el juego como app.
- `sw.js`: copia para jugar sin internet (si el navegador no deja guardar la copia, todo sale igual desde internet). La página siempre se pide primero a internet (sin la copia del navegador, porque GitHub Pages la guarda 10 minutos); si no hay internet, se usa la copia guardada.
  - Los dibujos salen al instante de la copia guardada; por detrás se pregunta si cambiaron y, si cambió uno, el service worker avisa y la página lo cambia en pantalla.
  - La copia se llama `cafeteria2` (v2.57, al pasar a WebP); al activarse borra las copias con otro nombre. Si algún día cambian casi todos los archivos de golpe, sube el número.
  - Además, `revisarVersion()` en `js/inicio.js` pregunta la versión al abrir el juego y al volver a él: si `VERSION` cambió, guarda la partida y recarga sola.
  - Antes de recargar, `recargarFresco()` vuelve a pedir a internet la página y todos sus archivos (`cache: 'reload'`). GitHub Pages deja guardar cada archivo 10 minutos (`max-age=600`): sin eso, al publicar v2.68 salió la página nueva con el código viejo y los botones nuevos no respondían (en Chrome aun con service worker; en Safari sin él). Prueba `p_actualiza`.
- Pantalla de carga (v2.55): la dedicatoria a Majo dura 1,7 s; después la barra sigue la descarga de verdad. `archivosDelJuego()` (`js/inicio.js`) junta todos los dibujos (cadenas, generadores, especiales, clientes, interfaz, las personas de la cafetería `cuerpo_*`, la grama del mundo (`grama`) y los `url()` de `css/`) y `cargarTodo()` los baja de 6 en 6, más la letra. El juego abre cuando todo está listo (máximo 25 s, por si falla internet). Si agregas un dibujo que se usa fuera de esas listas, súmalo en `archivosDelJuego()`.
- Tablero de 7×9 en todos los aparatos (las partidas viejas de 8×8 del iPad se pasan solas en `cambiarTablero()`).
- En tableta (`TABLETA`, clase `tableta` en `<html>`) el juego se arma a 960 de alto (ancho de 600 a 760, según la pantalla, para llenarla de lado a lado) y se agranda parejo (`escalar()`); los clientes miden 154 px de alto y 150 de ancho fijo (nunca se aprietan; los que no caben se ven deslizando), así el tablero ocupa casi dos tercios de la pantalla.
- En teléfono (`html:not(.tableta)` en `css/clientes.css`) el tablero ocupa casi todo el ancho. Los clientes son altos (146 px, suben casi hasta la barra de arriba) y de ancho fijo (112 px): al lado de las 3 tarjetas, que van una al lado de la otra, se ve uno entero y el siguiente se asoma; los demás se ven deslizando.
- **Regla de tamaño de las personas:** en la fila de clientes los bustos se igualan con `cara` en `CLIENTES` (achica el busto; 1 = igual). En la cafetería, los que están igual tienen los ojos a la misma altura del piso (el dueño lo pidió así: que todos se vean del mismo alto): `persona()` en `js/cafeteria.js` usa `OJOS` (metros, de pie o en silla) y los `ojos` medidos en cada dibujo (`SENTADOS`, `MAJO`). Nunca pongas un alto a mano.
- Tarjetas de eventos: miden el 62 % del alto de los clientes (`--h` en `#eventos`). Van pegadas a la esquina izquierda y los clientes empiezan justo donde terminan: `medirEventos()` mide `#eventos` de verdad y pone `--anchoEv` (nunca tapan una bandeja). Sin regalos ni libreta, `#colIzq` no ocupa sitio.
- Cada pedido trae como máximo 3 comidas, cada una de una cadena distinta (nunca la misma dos veces). En la bandeja cada comida ocupa un tercio y mide lo mismo con 1, 2 o 3 (`--tam` y `cqw` en `.cliente .obj`; no uses `--t` ahí: es el retraso de la animación de llegada).

## Mapa: dónde está cada cosa
Para cambiar algo, busca su tema aquí y abre solo ese archivo. Cada archivo dice en su primera línea qué tiene.

**`js/`** (en el orden en que se cargan)
| Archivo | Qué tiene |
|---|---|
| `base.js` | Atajos (`$`), `S`, `GUARDADO`, `FORMATO_PARTIDA`, `pic()`, `xpIco()`, sonidos (`SON`), `parchar()` |
| `partida.js` | Estado nuevo, `AVATARES`, `MARCOS`, `guardar()`, `leerPartida()` (migraciones), `cargar()`, energía, `nuevoPedido()` |
| `clientes.js` | Fila de clientes (quién llega, servir, ordenar), caja de regalos, libreta (`#colIzq`), `medirEventos()` |
| `tablero.js` | Unir, generar, especiales, cofres, vender y deshacer |
| `dibujo.js` | `dibujar()`, barra de arriba, casillas, vuelos (`recursoVuela`, `enVuelo`, `enCamino`), `escalar()`, la guía |
| `nivel.js` | Ventana de subir de nivel y `medir()` (tamaño del tablero) |
| `toques.js` | Arrastrar y tocar en el tablero, la pista y la manita |
| `cadena.js` | Ventana de una cadena y ficha de un objeto |
| `tareas.js` | Tareas de construir: `progresoTarea()`, `estadoTarea()`, ventana y cobrar (`hacerTarea()`) |
| `cafeteria.js` | La cafetería que se construye (`OBRA`: canvas, paredes, muebles, herramientas, cámara), `cambiarModo()` y botones de la cafetería |
| `tienda.js` | Tienda |
| `perfil.js` | Perfil de jugador, `caritaRieSVG`, ventana de la sesión |
| `nube.js` | Entrar, subir y bajar la partida (`avanceDe`) |
| `inventario.js` | Inventario (`invSVG`) |
| `resenas.js` | Ronda de reseñas y clientes con prisa |
| `dias.js` | Metas del día, regalo diario, hora feliz, falta energía |
| `camino.js` | Novedades de cada nivel (`avisosDeNivel`), línea y camino de niveles |
| `minijuego.js` | Eventos con reloj y el minijuego Tesoros de la marea |
| `pase.js` | Pase de temporada |
| `inicio.js` | Precarga (`archivosDelJuego`, `cargarTodo`), arranque, `revisarVersion()`, pantalla de carga |

**`css/`** (en el orden en que se cargan)
| Archivo | Qué tiene |
|---|---|
| `base.css` | Colores (`:root`), `#app`, fondo de los lados, `.pic` (dibujo o emoji), burbuja de energía, globo del cofre |
| `arriba.css` | Mar, foto, barra de recursos, carita y turbo, vuelos, anuncio de ronda nueva |
| `clientes.css` | Fila de clientes, bandejas, pedidos especiales, prisa, ventana de reseñas. **Medidas «Teléfono:» e «iPad:»** |
| `tablero.css` | Casillas, generadores, especiales, barra de información, vender, avisos |
| `ventanas.css` | Marco, cinta, ✕, `#panel`, ventana de cadena, guía, nivel |
| `tareas.css` | Botón y ventana de tareas |
| `dias.css` | Metas, regalo diario, falta energía |
| `camino.css` | Camino de niveles |
| `minijuego.css` | Minijuego |
| `pase.css` | Pase |
| `inventario.css` | Inventario |
| `perfil.css` | Perfil, muy buenas reseñas, sesión |
| `tienda.css` | Tienda |
| `vida.css` | Movimientos y brillos (`@keyframes`) |
| `cafeteria.css` | Cafetería: canvas, botón Construir, herramientas de construir, botones de abajo, telón |
| `inicio.css` | Dedicatoria, portada y barra de carga |
| `pantallas.css` | Teléfonos bajitos y movimiento reducido (va último a propósito) |

## Lo que ya tiene el juego
- Generadores (`GEN_UNE` en `config.js`, `tablaGenerador()` en `tablero.js`): crecen uniendo 2 iguales y producen lo de `da` desde el nivel `desde`. Solo sueltan sus comidas: desde v2.83 ninguno da energía, cajas sorpresa ni monedas (antes, 2 %, 2 % y 1 %). El colmado da harina/pan y papas. `cuantos` fija a mano cuántas cosas de `da` da cada nivel (el colmado sube las dos comidas a la vez: nivel 4 da el 1 de cada una; 5 y 6, el 1 y el 2; 7 y 8, hasta el 3; 9 y 10, hasta el 4). Dibujos 3D del colmado nuevos en v2.82 y de la cafetera (`espresso_1…9`, del grano a la máquina de espresso) en v2.91: los dos generadores van recortados al 82 % de la casilla, todos sus niveles del mismo tamaño. En las fichas (`#panel .paso`) el dibujo llena casi toda la casilla (v2.83, `scale:1.14`: los dibujos traen margen transparente). Prueba en `p_pedidos`.
- Manita de ayuda (v2.84, `generadorQueFalta()` y `ponerMano()` en `js/toques.js`, estilo `#mano` en `css/vida.css`): si un cliente pide algo que no está en el tablero y no hay nada que unir (v2.86: con dos iguales va primero la pista de unir; v2.89: si ya no falta nada, se va sola), a los 2,5 s sin tocar sale una manita sobre el generador que lo da y aprieta una vez por segundo (con una onda blanca) hasta que se toque la pantalla. Tiempos medidos en el video de referencia. Si no falta nada, sigue la pista de siempre (dos iguales se asoman; desde v2.94 se acercan dos veces seguidas, `iterations: 2` en `pista()`, para que se note más). Los generadores ya no tienen cuadro amarillo: están en su casilla de agua y se distinguen por el rayo y los destellos. Prueba `p_mano`.
- Cadena del café (v2.87): dibujos 3D nuevos de los 14 niveles (del vaso de cartón al juego de merienda), los de antes quedan en `taller/sprites_viejos/cafe_v2.86/`. Cadena del té frío (v2.93): dibujos 3D nuevos de los 7 niveles (de la bolsita a la tetera con dos tazas), del mismo tamaño que los de antes (crecen con el nivel, del 68 % al 84 % de la casilla); los de antes quedan en `taller/sprites_viejos/tefrio_v2.92/`. Conchas (v2.95): dibujos 3D nuevos de los 12 niveles (de la almeja marfil a la concha con perla), mismo tamaño que los de antes (del 62 % al 84 %); el 12 sigue llamándose «Concha con perla» porque así lo nombran los textos del minijuego; los de antes en `taller/sprites_viejos/concha_v2.94/`.
- Fila de clientes que crece con el nivel (2 al empezar, 3 en el nivel 3, 4 en el 8, 5 en el 15). El cliente con su pedido listo pasa al frente.
- Novedades una por nivel (v2.50, la lista está en config.js junto a `FILA_POR_NIVEL`): 2 minijuego, 3 naranjo, 4 reseñas, 5 arrecife, 6 pedidos especiales, 7 pesca, 8 4.º cliente, 9 acuático, 10 turbo x2, 11 prisa, 13 turbo x4. Cada novedad sale en la ventana de nivel y en el camino (`avisosDeNivel`).
- Íconos redondos arriba:
  - a la izquierda: hora feliz (solo cuando está activa);
  - a la derecha: carita de las reseñas y turbo x1/x2/x4 (x2 desde el nivel 10, x4 desde el 13).
- Tarjetas de eventos con marco y reloj (`imagenes/tarjeta_metas.webp`, `tarjeta_tesoros.webp` y `tarjeta_pase.webp`): metas del día, minijuego y pase de temporada.
  - en la vista de unir van en fila a la izquierda de los clientes (en teléfono se ven 2 clientes al lado; en tableta, 3);
  - en la cafetería van a la derecha, una debajo de la otra, bajo la carita y el turbo (v2.56).
- Metas del día con 5 estrellas y cofre, regalo diario de 7 días y combos al unir. El regalo diario (v2.77, `abrirRacha()`/`recogerRacha()` en `dias.js`) se ve grande con rayos de luz y confeti; se suma al abrir la ventana y al tocar «¡Recoger!» solo se ve volar a su contador.
- Logros (v2.78, formato 6, `LOGROS` y `LOGRO_DIAMANTES` en `config.js`, estado `S.logros`, código al final de `dias.js`): días que entró, pedidos servidos, muebles comprados y tareas. Al cumplir uno baja un letrerito desde arriba (`letreroLogro`, uno detrás de otro) y los diamantes vuelan al contador. Las partidas de antes reciben de una vez lo que ya habían hecho (`S.logros.atrasados`, un solo letrero al abrir). Prueba `p_logros`.
- Monedas en textos: usa `monedaT()` (el dibujo del juego), nunca el emoji 🪙 (en iPhone sale gris). En el canvas de la cafetería, `imgMoneda()`.
- Minijuego "Tesoros de la marea" (v2.43): tablero aparte de 6×7. Una sola serie (flotadores) en 4 fases; cada fase pide un flotador más alto (`llave` en `MINI_FASES`).
  - Gotas 💧: cada pedido trae 1 a 3 según lo difícil (`GOTAS_PEDIDO`), se ven en la insignia de la bandeja. El generador tiene multiplicador ×1/×2/×4/×8 (`MINI_MULTI`).
  - Al pasar de fase, lo suelto va a la reserva 🎒 (sale primero del generador). Arena que esconde cosas, piezas medio enterradas (`atr`, se liberan con una igual) y cosas propias de cada fase (`extra`: monedas, energía, cofres, diamantes; se tocan para cobrar).
  - Segunda colección: conchas (`MINI_CONCHAS`) que salen al unir flotadores grandes, hasta la Concha con perla (`MINI_PERLA`). Libro 📖 con premio por cada cosa nueva (`MINI_LIBRO`).
- Pase de temporada de 14 días con 30 premios, uno cada 25 caritas felices.
- Ronda de reseñas 😊 (v2.46; en la carita desde v2.47, `RESENA_*` en `config.js`, estado en `S.res`): el botón redondo de la carita (arriba a la derecha) es la ronda de reseñas, no el nivel. Algunos pedidos traen reseñas (la ficha morada con carita; el reto siempre trae 2).
  - Cada ronda pide de 6 a 12 y se cobra cuando la jugadora quiera, tocando la carita: trae de 7 a 12 cosas de lo que piden los clientes en ese momento (un nivel menos que lo pedido), que vuelan al tablero (lo que no cabe, a la caja de regalos de arriba a la izquierda).
  - Cada 3.ª ronda es súper: si se llena en 2 horas, trae 60 % más.
  - Cómo se ve (v2.51): anillo verde de progreso alrededor de la carita; llena, la carita se ríe (`caritaRieSVG`, dibujo propio), el número se pone verde y sale un «!» rojo. La ventana llena muestra el premio saltando alrededor de la carita. Al cobrar, cada cosa vuela de la carita a una casilla libre con estela de luz (`enVuelo` deja la casilla vacía hasta que aterriza; lo que no cabe va a la caja de regalos) y luego `rondaNuevaAnuncio()` muestra la carita grande y la manda a su botón.
- Ventanas (v2.51): marco de `ventana_marco.webp`, cinta azul del título (`ventana_cinta.webp`), ✕ (`boton_cerrar.webp`), pestañas (`pestana_on/off.webp`), tarjetas y botón de precio de la tienda (`tarjeta_producto.webp`, `boton_precio.webp`). Lo que no cabe se desliza con toda la ventana (`#panel` tiene el scroll, no `.caja`). El minijuego conserva su ventana celeste.
- Nivel y experiencia (v2.47): la experiencia (estrella azul, `xpIco()`) se gana sirviendo pedidos y con las tareas, y vuela a la estrella del nivel en la foto. Su barra se ve en el perfil; el regalo con «!» azul abre las recompensas del próximo nivel y «Ver camino de niveles ›». También llena el pase y la meta «Gana N de experiencia» (su clave sigue siendo `caritas`).
- Clientes con prisa ⏰ (v2.46, desde el nivel 11, `PRISA_*`): uno a la vez, con reloj de 60 a 90 minutos. Pagan 50 % más monedas, 2 diamantes y 2 reseñas; si se acaba el tiempo se van y llega otro.
- **La cafetería se construye** (v2.68, formato 5; antes eran tareas que ponían adornos). El taladro lleva a la cafetería: un mundo en canvas (`OBRA` en `js/cafeteria.js`, lo construido en `S.obra`, el cuartico del principio en `obraNueva()` de `partida.js`). Se ve solo mirando; el botón 🔨 Construir saca las herramientas (Mirar, Pared, Puertas, Pintar, Piso, Muebles, Quitar) y arriba la tarea, el encanto ✨, los asientos 🪑, deshacer y ✓ para terminar.
  - Todo se paga con las monedas del juego (precios en `config.js`). Vender devuelve lo que costó; deshacer devuelve o quita las monedas de ese paso.
  - Los terrenos se compran tocando su 🏷️ (con cualquier herramienta). Los clientes (dibujos `cuerpo_*`) se sientan en las sillas que miran a una mesa y van y vienen (v2.74, `quienSienta()`: cada silla cambia cada `CICLO_SILLA` con un desvanecido; el reloj de `inicio.js` avisa con `OBRA.caja()`); Majo se para detrás del mostrador (si no se puede, en una punta del mostrador, v2.77). Los muebles que antes se dibujaban con código llevan `tonos` en `MUEBLES` para que lo ya puesto conserve un color parecido (la partida guarda el número del color).
  - Caja de la cafetería (v2.71, `CAJA_CAFE` en `config.js`, `S.obra.cajaT`): la cafetería junta monedas sola (le caben `base` + `porAsiento` por asiento y se llena en `horas`). Se ven en una burbuja sobre Majo (solo mirando): llena, salta y sale «!»; al tocarla las monedas vuelan al contador (`recursoVuela`). El reloj de `inicio.js` la pone al día (`OBRA.caja()`). Prueba `p_caja`.
  - Encanto ✨ (suma de los muebles): cada punto es 1 % más de monedas en los pedidos nuevos, hasta `ENCANTO_MAX` (`OBRA.propina()` en `nuevoPedido()`).
  - Tareas (`TAREAS` en `config.js`): piden algo de la cafetería (`pide`) y se cumplen solas; se cobran en la libreta (premios, experiencia, diamantes y la barra del día). Algunas abren muebles nuevos (`abre`); en el catálogo salen con candado hasta entonces. La libreta y el taladro avisan con «!» cuando se puede cobrar o ya alcanzan las monedas (`estadoTarea()`).
  - Partidas de antes (formato 4): se les devuelven las monedas de las tareas y renovaciones que ya habían hecho (`S.obra.devuelto`, sale en la bienvenida) y las tareas empiezan de nuevo.
  - Muebles 3D (v2.70; todos desde v2.75): los muebles llevan `foto` en `MUEBLES` y se ven con imágenes hechas en Blender con la misma vista y escala (`taller/muebles_3d`, en la PC). `herramientas/muebles3d.py` pasa solo las piezas que usa algún `foto:` a `imagenes/m3d_<pieza>_<color>_g<giro>.webp` (4 veces el tamaño, tal cual) y escribe `muebles3d.js` (`FOTOS`: medidas y dónde cae el centro de la huella; no se edita a mano). `dFoto()` las pega en `js/cafeteria.js` (también la miniatura del catálogo). Jardín (v2.76): arbusto, cantero, farol, banco, piedras (van al ras, `piso` como la alfombra) y fuente se ponen en el pasto de tus terrenos (cualquier casilla tuya sirve, con o sin paredes). La pantalla de carga baja las de los muebles ya puestos (`OBRA.fotosPuestas()`). La grama es una textura (`imagenes/grama.webp`, 512 px hecha a 2×: va copiada tal cual, sin pasarla por `dibujos.py` que la achicaría; `grama()` en `js/cafeteria.js`). Prueba `p_construir`.
  - Mundo de playa (v2.88, hecho en Blender por `taller/muebles_3d/mundo_3d.py`, medidas en `salida/mundo.json` con `porColor`: cada «color» es otra forma, `por` en `FOTOS`): el mar (`mar.webp`, se corre despacito) y la arena (`arena.webp`) son texturas como la grama; la orilla (agua bajita, arena mojada y 3 líneas de espuma que se mueven) va con código en `fondo()`. Palmas 3D (recta, inclinada, doble; algunas en espejo) en `PALMAS`, flores silvestres (`FLORES`, en la grama de afuera y en los terrenos que no son tuyos: al comprar uno, ahí no salen), cositas de playa (`COSITAS`), gaviotas paradas (`PARADAS`), gaviotas que cruzan volando (`VUELAN`, aletean 8 poses por segundo y planean) y mariposas sobre flores de afuera (`MARIPOSAS`). Lo que vuela se pinta encima de todo (`enElAire()`); mientras se ve la cafetería se repinta unas 20 veces por segundo (con movimiento reducido no se mueve). `dMundo()` pinta cada pieza. Prueba `p_playa`.
  - Cosas de pared (v2.79, `pared: 1` y `cuelga` en `MUEBLES`): bocina, cuadro, cuadro grande y lámpara de pared. Van en una pared alta (no la bajita del frente), sin puerta ni ventana, una por pared (capa `pared0`/`pared1` en `ocup`); el giro lo da la pared (`paredDe`). Se dibujan justo después de su pared (el grande, cada mitad después de su pedazo). Con algo colgado, esa pared no se quita ni se le pone puerta o ventana. Prueba `p_pared`.
  - Clientes de la fila en la cafetería (v2.79, `quienEsta()`): los que esperan en unir están en la cafetería: sentados si tienen dibujo sentado (`SENTADOS`) y hay silla; si no, de pie frente al mostrador (`DE_PIE`, con sus `ojos` medidos). Las sillas que sobran siguen con los que van y vienen. Al servir, el cliente se desvanece. Encima de cada uno, su pedido en una burbujita (v2.80, `ponerPedidos()`; las comidas que ya tienes llevan punto verde y con todo listo salta); al tocarla, `cambiarModo()` (devuelve una promesa) lleva a unir y `senalarPedido(k)` (`clientes.js`) desliza la fila hasta ese cliente y hace brillar su bandeja y sus comidas en el tablero (`senal`, lo pinta `dibujar()`).
  - Catálogo y anillo (v2.81): en Muebles salen primero las categorías (`CATEGORIAS` en `config.js`: tarjeta con la foto de `muestra` y cuántos hay; lo que no está en ninguna lista va a Decoración); al tocar una salen sus muebles y ‹ vuelve. Al entrar por una tarea se abre la categoría de lo que pide. Al elegir un mueble, o al tocar uno ya puesto (con Mirar o Muebles), sale el anillo alrededor (`#anillo`, `ponerAnillo()` en cada cuadro): ✓ ponerlo, ✕ no ponerlo (lo que se movía vuelve a su sitio), 🎨 color, ↻ girar y 🗑️ quitar (devuelve lo que costó). Si tiene algo encima no se levanta: sale sin ✓ ni ↻. Con un mueble en la mano (v2.85): agarrado desde encima (o un poquito afuera, `cerca()`) se arrastra sin saltar (`agarre`); arrastrar en otro lado mueve el mapa y un toque en otro lado lo trae ahí. Los botones del anillo responden al soltar el dedo (`pointerup`: el click a veces no llega justo después de arrastrar) y se mueven con `translate`, no `transform` (al apretarlos se achican sin correrse del dedo). Los avisos en construir salen arriba y chiquitos (`#app.obra #aviso`) para no tapar el anillo.
  - Gestos del mapa (v2.85, `apoya()`, `mueve()`, `soltar()` y `cortar()` en `js/cafeteria.js`): un dedo mueve el mapa y dos hacen zoom (en la PC, la rueda). Si se levanta un dedo del pellizco, el otro sigue moviendo. Antes, si al mapa no le llegaba que un dedo se levantó, ese dedo quedaba «colgado» y el siguiente arrastre con un dedo hacía zoom: ahora el primer dedo que se apoya (`isPrimary`) olvida lo de antes, y `pointercancel`/`lostpointercapture` sueltan el dedo sin tomarlo como toque. Un arrastre que empieza sobre una burbuja (pedidos, caja) o un botón del anillo también mueve el mapa (el mapa toma ese dedo con `setPointerCapture`); un toque los sigue usando. Prueba `p_gestos`.
  - Construyendo no se ven las personas (v2.90, `alfaGente()` en `js/cafeteria.js`): al entrar a construir los clientes y Majo se desvanecen en 0,35 s (las sillas quedan vacías: el dibujo del sentado trae su silla, así que se funde con la silla sola) y al terminar vuelven. Prueba en `p_caja` (`OBRA.prueba.gente()`).
  - Tarjetas en todo construir (v2.92): Puertas, Pintar, Piso y Pared usan la misma tarjeta que los muebles (`carta()` en `js/cafeteria.js`: dibujo, nombre y precio). El dibujo es un pedacito del mundo pintado con el mismo código del salón (`miniMundo()`, lejos de lo construido, en las casillas 300): tres metros de pared con la puerta o la ventana en medio (`miniPared()`, la ventana 3D se repinta cuando llega su imagen) o cuatro casillas de piso. Los textos de ayuda van chiquitos al final (`.pista.corta`). Quitar también quita piso: si se empieza sobre el piso (no sobre un mueble o una pared), un toque quita esa casilla y arrastrando, un rectángulo (como «Quitar piso», sin cobrar ni devolver); deshacer lo devuelve. Prueba `p_obra_hud`.
- Inventario (v2.52, `INVENTARIO_DESDE`/`INV_*` en `config.js`, estado `S.inv` y `S.invEsp`, formato 4): botón de abajo a la izquierda (dibujo SVG propio `invSVG` hasta que llegue el del kit 8). Se arrastra algo del tablero encima para guardarlo; en la ventana (estantes de 4) se toca para sacarlo a una casilla libre. 5 espacios gratis y más con diamantes (dos toques para comprar). Todavía no tiene la pestaña de piezas de generador.
- Arriba a la izquierda de las tarjetas (v2.52, `#colIzq`): la caja de regalos con flecha ↓ (solo si hay regalos) y la libreta de tareas con «!» (solo si alcanza para una; abre las tareas ahí mismo y «Hacer» es lo que lleva a la cafetería, v2.56). En teléfono, con la columna visible, las tarjetas se achican un poco para que el cliente no se corra.
- Monedas, diamantes y energía que se cobran en el tablero (v2.52, `recursoVuela`): salen tantas como valen (hasta 10), se riegan alrededor de la casilla y suben una tras otra a su contador, que suma con cada una (`enCamino`). El cofre dorado hace lo mismo con sus tres premios.
- Nube (v2.53, `NUBE_URL` en `config.js`; servidor en la carpeta hermana `Juego Cafeteria-nube`, Worker + D1 en la cuenta personal de Cloudflare, ver su LEEME.md): en Perfil › Ajustes, el botón «Iniciar sesión» abre su ventana (`abrirSesion`) para crear cuenta o entrar con correo y clave; ya dentro dice «Sesión iniciada» y la sesión queda guardada en el aparato (`cafeteria_nube`), no hay que volver a entrar. La partida sube 15 s después de guardar y al salir, baja al abrir o volver al juego; si chocan, gana la más avanzada (`avanceDe`) y la otra queda en `cafeteria_v2_anterior`. «Empezar de cero» sale de la cuenta. Las pruebas locales del juego no tocan la nube real.
- Perfil (v2.54): cabe sin deslizar la ventana en teléfono e iPad; la lista de fotos/marcos mide siempre 2 filas (8), también en Marco, para que la ventana no cambie de alto al cambiar de pestaña (v2.56), y se desliza sola. Las casillas de Foto y Marco son cuadradas y del mismo tamaño. Marcos = el aro dibujado `marco_foto.webp` en 4 colores (`MARCOS` con `fondo` y `filtro`), igual en la foto de arriba (`--marcoF`). Ajustes: sonido e iniciar sesión; «Empezar de cero» va chiquito abajo. Ya no hay copiar/pegar partida (la nube lo reemplaza). Prueba `p_perfil`.
- Tienda: ofertas del día (v2.73, `OFERTAS` en `config.js`, `ofertasDeHoy()` en `js/tienda.js`): 6 comidas de las cadenas que dan tus generadores (tablero e inventario), de 1 a 3 niveles más que lo que dan, por diamantes; 5 de cada una y la última «¡Rara!» (más alta, el doble de precio, 1 sola). Se arman la primera vez que se abre la tienda en el día y se guardan en `S.compras` (se vacía al cambiar el día). Lo comprado va a la caja de regalos. Prueba `p_ofertas`.
- Telaraña de los envueltos (v2.53): opaca, con borde azul oscuro, y el objeto debajo un poco apagado, para que se note sobre el agua.
- Clientes (v2.52): ¡Servir! va en el centro y las fichas de premio a la derecha, asomando sobre el cliente de al lado, para que se vea la cara.

## Cómo probar
- **Pruebas automáticas:** `python pruebas/probar.py` (la primera vez: `python -m pip install playwright` y `python -m playwright install chromium`). Abre el juego, juega 500 jugadas al azar y revisa pedidos, guardado, partida vieja, tarjetas y bandejas en teléfono y iPad. Las capturas quedan en `pruebas/capturas/`.
  - GitHub las corre solo en cada pull request y en cada cambio de `main` (`.github/workflows/pruebas.yml`); si fallan, sale en rojo. Si agregas algo nuevo al juego, agrega su prueba en `pruebas/probar.py`.
1. Para verlo a mano: sirve la carpeta con `python3 -m http.server 8766` y abre `http://localhost:8766/`.
2. Revisa la sintaxis antes de publicar: `for f in config.js sw.js js/*.js; do node --check $f; done` (en bash).
3. Prueba en teléfono y en iPad (con Playwright: por ejemplo `devices['iPhone 13']`, `devices['iPhone SE']` y `devices['iPad (gen 7)']`) y mira capturas de pantalla.
4. Juega al azar varios cientos de jugadas y confirma que no hay errores en la consola.
   - Al probar con clics, primero cierra las ventanas abiertas (por ejemplo "¡Subiste de nivel!"). Si no, el clic espera y parece que el juego falla.

## Cómo publicar
Decisión del dueño (8 dic 2026), para que cada cambio salga rápido:
1. **Cambios normales: directo a `main`** (commit y push). GitHub Pages publica en unos 40 s. Las pruebas de GitHub corren igual después del push: revisa que salgan en verde y, si fallan, arregla o deshaz (`git revert`) enseguida.
2. **Cambios grandes** (la forma de guardar la partida / `FORMATO_PARTIDA`, la nube, migraciones): rama nueva + pull request, esperar las pruebas en verde y después unirlo.
3. Ya no se actualiza el artefacto de claude.ai: Majo juega en la página de GitHub.
4. Si la publicación se queda trabada en GitHub (en la pestaña Actions, "pages build and deployment" en cola mucho tiempo), un commit nuevo en `main` la vuelve a lanzar.

## Para cambiar entre la PC y la nube
- Antes de cambiar, sube todo a GitHub.
- Al empezar en el otro lado, trae lo último de `main` antes de tocar nada.
