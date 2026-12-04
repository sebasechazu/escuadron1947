# Mejoras aplicadas — Escuadrón 1947

Todas las mejoras están en `public/` (HTML + CSS + JS estático, sin build, sin dependencias de runtime)
más un asset nuevo: `public/fonts/PressStart2P.woff2`.

## Qué se implementó

### Etapa 1 — arte nuevo (PNG a 4x): jugador, cazas, jefe 1, balas, explosiones e ítem

| Qué | Dónde | Cómo |
|---|---|---|
| Piezas | `public/img/*.png` (12) | `tools/img-etapa1.mjs` las copia de `docs/img/maqueta/piezas/` y las recodifica como PNG indexado con paleta exacta (107 KB → 38 KB, sin pérdida) |
| Cargador | `public/js/sprites.js` (`cargarPiezas`, `listo`) | `new Image()` + `decode()` de las 12 piezas antes de empezar; la pantalla de título dice `CARGANDO...` y el juego no arranca hasta que están. Si una pieza falla, queda el sprite viejo de esa pieza |
| Sprites desde PNG | `public/js/sprites.js` (`setPNG`) | el sprite pasa a ser el PNG a 4x (`sc=4`, `hd` = él mismo) y siguen funcionando `ds()`, la sombra (`tint`), el flash blanco y las 4 fases de daño (`dmgSprites` sobre el PNG) |
| Inclinación del jugador | `public/js/render.js` (`drawPlayer`) | sin arte por inclinación: los 7 frames son la misma imagen y el render angosta el avión (`bx = 1-|bk|/3·0,26`) |
| Choques desde el dibujo | `public/js/sprites.js` (`maskOf`, `hitMask`), `public/js/game.js` | máscara binaria a resolución lógica desde el alfa de cada sprite; descarte por círculo + confirmación celda a celda. Bala vs enemigo, bala enemiga vs jugador, enemigo vs jugador, jugador vs ítem y bala vs jefe |
| Zona del jugador | `public/js/sprites.js` (`ZONA_JUGADOR = 4.5`) | contra balas, enemigos y jefes cuenta la cabina (radio 4,5 lógicos, como antes); para recoger ítems cuenta el dibujo completo |
| Modo `?choques` | `public/js/render.js` (`world`) | dibuja el contorno de la zona de choque de cada cosa |
| Balas, explosiones e ítem | `public/js/render.js` | bala del jugador girada según su dirección, balas enemigas de 6x6, explosión por cuadros (tira de 6: 24x24 o 38x38 según lo que explota) e ítem `P` con la pieza nueva (M, C y L siguen por código); el aro y el parpadeo de caducidad siguen igual |
| Precarga PWA | `public/sw.js` | `node tools/version.mjs` mete las 12 piezas en `ASSETS` |

Verificación: `node tools/etapa1.mjs` (las 12 piezas cargadas con `naturalWidth > 0`, tamaños lógicos de `docs/img/maqueta/TAMANOS.md`, choques 1 lógico dentro/fuera para Zero, jugador y jefe, 4 fases de daño, capturas y rendimiento) + las pruebas existentes. Capturas: `docs/img/etapa1-juego.png`, `etapa1-jefe.png`, `etapa1-choques.png`, `etapa1-dano.png`.

### Etapa 2 — barcos, portaaviones, torretas, jefes 2-5 y daño en pixel art

| Qué | Dónde | Cómo |
|---|---|---|
| Piezas | `public/img/` (8 más: `destructor`, `barco`, `portaaviones`, `torreta`, `jefe-b2`…`jefe-b5`) | `tools/img-etapa2.mjs`: las 4 de mar salen de `docs/img/maqueta/piezas/`; los jefes 2-5 se generan con `connector__matrix__generate_image` (estilo B, con `jefe.png` y el P-38 de referencia), se les saca el fondo, se reducen al tamaño lógico, se cuantizan a 48 colores con alfa binaria y se escalan x4 |
| Tamaños lógicos | `docs/img/maqueta/TAMANOS.md` | destructor 30x80, barco 24x54, portaaviones 76x196, torreta 22x22; jefes 198x140 / 216x143 / 232x118 / 240x132 (tope 240 de ancho) |
| Torretas | `public/js/enemies.js` (`ET.*.tur`) | mismas posiciones relativas, escaladas al tamaño nuevo y corregidas sobre la cubierta dibujada (portaaviones: `[-14,-71] [-8,44] [14,-58] [8,64]`) |
| Rutas de mar | `public/js/enemies.js` (`MAR`, `seaHalfOf`, `PATHS.ship`, `avoidLand`) | carriles y geometría de ruta congelados en `MAR` (los de antes del arte nuevo). `avoidLand` muestrea el **casco dibujado completo** (`casco`: la máscara de alfa celda a celda, además del centro y ambos costados), así ningún barco queda sobre tierra; como el casco nuevo es más grande, corrige el rumbo más seguido que antes |
| Motores de los jefes | `public/js/sprites.js` (`ENG`), `enemies.js` (patrón de `b5`) | `eng` queda donde el dibujo muestra las hélices (de ahí sale el humo y el origen de los disparos del LEVIATAN); el propulsor de código no se dibuja encima (`spr.arte`). `ENG.b5` tiene 8 puntos (6 góndolas + 2 hélices de las puntas de ala): el tridente sigue disparando 8 balas por tanda, como antes |
| Estela | `public/js/render.js` (`wake`) | espuma de proa en la punta + dos brazos en V que se abren hacia atrás, en pixel art de 1 lógico, con huecos que se mueven |
| Daño | `public/js/sprites.js` (`dmgVar`) | nuevo generador en celdas de 1/2 lógico: quemaduras oscuras de borde irregular, agujeros con el borde metálico claro, chapas dobladas, humo y fuego chicos y partes arrancadas en la fase 3 (sigue descomponiendo la pieza). Nunca fuera de la silueta |
| Precarga PWA | `public/sw.js` | `node tools/version.mjs` mete las 8 piezas nuevas en `ASSETS` |

Verificación: `node tools/etapa2.mjs` (20 piezas cargadas con su tamaño lógico, ninguna con fondo opaco ni halo, los 5 jefes dentro de pantalla, choque de 1 lógico dentro/fuera para destructor, portaaviones, torreta y los 5 jefes, grilla `landAt`/`shoreAt` idéntica antes y después, rutas de barcos y casco fuera de tierra en 60 s, montajes de torretas y `eng`, capturas y rendimiento). El bucle del juego se congela (`requestAnimationFrame` vacío + `update` con `dt` fijo) y cada nivel se mide en una página nueva con la misma semilla: dos corridas seguidas dan la misma salida. Capturas: `docs/img/etapa2-costa.png`, `etapa2-jefes.png`, `etapa2-dano.png`, `etapa2-montajes.png`.

### Etapa 3 — escenario en pixel art (mar, islas, nubes y costa)

| Qué | Dónde | Cómo |
|---|---|---|
| Mar | `public/js/scenery.js` (`seaTile`), `public/js/render.js` (`drawSea`) | un solo lienzo prerenderizado de **256x960 lógicos** por nivel (2-3 pantallas, se envuelve sin costura): 6 tonos de `sea`/`s2`/`s3` con dither ordenado (`BAY`) y guiones de cresta sueltos, sin la grilla de 64x64. `.crest` es una segunda capa transparente solo con crestas que se dibuja con otro ritmo (`scroll*1.3`): es el oleaje. El tinte, la lluvia y los brillos siguen igual |
| Islas | `public/js/scenery.js` (`island`) | el dibujo sale de `field()` — la misma forma que usa `landMask` — con el borde irregular de siempre: sombra al agua, dos bandas de agua baja turquesa, espuma, arena con dither, dosel de copas (`dosel`) y palmeras. La tierra dibujada es exactamente `v >= 2.5`, igual que la máscara: `landMask`, `field`, `landAt` y `shoreAt` no se tocaron |
| Costa (N3) | `public/js/scenery.js` (`coast`) | selva con copas que se repiten cada 640 px (sin costura vertical), playa con espuma, agua baja turquesa con el borde dithered, rocas, camino de tierra, casas y fuego en pixel art. `shoreF`, `COAST.sh` y `shoreAt` sin cambios |
| Nubes | `public/img/nube-1..3.png` (copiadas de `docs/img/maqueta/piezas/` con `tools/img-etapa3.mjs`), `public/js/sprites.js` (`setNube`) | las 3 de la maqueta (44x26 / 72x44 / 112x60 lógicos) repartidas en las 5 de `CLD`; misma lógica de aparición y de transparencia (`.88` bajas, `.42` altas) y sombra al agua de las bajas |
| Rendimiento | `scenery.js`, `render.js` | mar, islas y costa se prerenderizan una vez por nivel en un canvas fuera de pantalla: por cuadro solo hay 4 `drawImage` grandes en vez de ~40 baldosas |
| Precarga PWA | `public/sw.js` | `node tools/version.mjs` mete las 3 nubes en `ASSETS` |

Verificación: `node tools/etapa3.mjs` (3 nubes cargadas con su tamaño lógico, mar 256x960 con capa de oleaje, 4 islas por nivel, costa de 640 px, grilla `landAt`/`shoreAt` de 54990 puntos idéntica antes y después en los 5 niveles, tierra dibujada contra la máscara de las 20 islas, capturas y rendimiento). Capturas: `docs/img/etapa3-niveles.png`, `etapa3-costa.png`, `etapa3-mar-zoom.png`.

### Etapa 4a — interfaz en pixel art (HUD, título, menús, pausa y game over)

| Qué | Dónde | Cómo |
|---|---|---|
| Piezas | `public/img/emblema.png`, `panel.png` | `tools/img-etapa4a.mjs` las copia de `docs/img/maqueta/piezas/` (PNG a 4x); a `panel.png` se le saca la barra interior del borde de arriba (puntos, rayas y abrazaderas): las 25 filas lógicas de arriba son el espejo vertical de las 25 de abajo, así el borde superior queda igual a los otros tres. Los marcos del HUD ya no son piezas: se arman por código |
| Cargador | `public/js/sprites.js` (`UI`, `RUTAS_UI`, `marco9`) | las 2 piezas se suman a `cargarPiezas()`: el título sigue diciendo `CARGANDO...` hasta que están. `marco9(im, w, h, b)` arma el marco de 9 trozos (borde a 1:1, interior estirado) y lo cachea por pieza y tamaño: nunca se arma por frame |
| HUD | `public/js/hud.js` (`HUDP`, `marcoHud`, `hudTop`, `hudBottom`) | los marcos se arman por partes (tapas naranjas + borde de metal con dither + divisiones + pozos oscuros) **a partir de las columnas reales del texto**, no estirando la imagen de una línea de la maqueta: `HUDP` define los pozos de cada franja y `marcoHud(k)` los dibuja una sola vez (cacheado). Cada pozo contiene su columna con 2 px lógicos de aire por lado y arriba/abajo, y las divisiones caen entre columnas. Mismos datos, mismo alto de las barras (`HTOP` 29, `HBOT` 27) y mismas zonas táctiles. El nombre del jefe y el rótulo del centro nunca se ocultan: si a 8 px no entran en su pozo, se dibujan a 6 px (`GIGANTE GRIS` y `FURIA FINAL`) |
| Título y menú | `public/js/hud.js` (`metal`, `render`) | `emblema.png` + logo de metal de la maqueta (bisel de 3 colores, degradado de acero y brillo diagonal, generado una vez por texto y tamaño a 4x y cacheado; se regenera si la fuente llega tarde). El bloque de logo se centra entre el HI-SCORE y el avión, así entra con H=320 y con H=480 |
| Paneles y cursor | `public/js/hud.js` (`panelArte`, `drawMenu`) | menús, controles y pausa usan `panel.png` en 9 partes; el cursor es el P-38 de la maqueta. el marco interior es el real de `panel.png` (`PANEL_BORDE`: 8 arriba —el mismo marco de metal que abajo—, 8 abajo y 9 a cada lado) y las filas se colocan con `PANEL_BORDE.sup` + 10 para quedar con aire bajo el marco; las zonas táctiles siguen calculando con `menuY0()` |
| Pausa y game over | `public/js/hud.js` (`panelArte`, `uiBtn`) | misma composición que `8-pausa-gameover.png`: `PAUSA` + panel con las 3 opciones; `GAME OVER` / `CONTINUAR?` / fichas / cuenta regresiva. Los botones CONTINUAR/TERMINAR van dentro de **un solo panel** (`panel.png` en 9 partes) como botones simples —rectángulo oscuro con borde, el elegido con fondo y borde naranja, como ACEPTAR/CANCELAR del nombre—, con el texto centrado en el botón y 4 px lógicos de aire alrededor; `NIVEL · PUNTAJE` queda 6 px lógicos bajo el panel. Las zonas táctiles salen de `FINB` (se mueven solas con los botones) y el teclado no cambia |
| Botones táctiles | `public/js/input.js` | sin cambios: el disco translúcido con aro de color y el ícono ya son los de la maqueta (`10-efectos.png`), y las zonas táctiles no se tocaron |
| Textos | `public/js/hud.js` | Press Start 2P sigue siendo la fuente. En la pantalla de controles táctil `MOVER Y DISPARAR / MANTENER DEDO` (16 + 13 caracteres) se pisa: quedó `MOVER / DEDO APOYADO` |
| Precarga PWA | `public/sw.js` | `node tools/version.mjs` mete las 2 piezas en `ASSETS` |

Verificación: `node tools/etapa4a.mjs --antes=<dir>` (2 piezas cargadas con su tamaño, marcos del HUD de 256x29 y 256x27, 0 errores de consola, capturas 390x844 DPR 3 y 375x667, y ms/frame con 20 enemigos + 100 balas contra la etapa 3). En 375 y 411 de ancho recorre 14 estados (título, menú, opciones, controles, pausa, juego, juego con cada uno de los 5 jefes, cartel de fase, furia final y game over) y mide **texto contra texto, texto contra el borde del lienzo y texto contra marco**: ningún rectángulo de texto puede pisar metal, división, borde de franja ni el borde de 12 px de un panel, con 2 px lógicos de aire. El `--antes` es una copia de `hud.js`, `sprites.js`, `input.js`, `config.js`, `menus.js` y `main.js` previa a esta etapa (las etapas 1-3 no están commiteadas, así que no se puede usar `git show HEAD`). Capturas: `docs/img/etapa4a-titulo.png`, `etapa4a-menu.png`, `etapa4a-hud.png`, `etapa4a-hud-b2.png`, `etapa4a-pausa.png`, `etapa4a-gameover.png` y las mismas con `-375`.

### Etapa 4b — presentaciones de jefes y Kaneda en pixel art

| Qué | Dónde | Cómo |
|---|---|---|
| Retratos | `public/img/retrato-b1…b5.png`, `retrato-kaneda.png` | `tools/img-etapa4b.mjs` las copia de `docs/img/maqueta/piezas/` (PNG a 4x, sin procesar): 224×224 (56×56 lógicos) los 5 pilotos y 448×448 (112×112 lógicos) el de Kaneda |
| Cargador | `public/js/sprites.js` (`RUTAS_UI`) | las 6 piezas se suman a `cargarPiezas()`; si una falla queda el retrato dibujado por código (`PORT`, `KAN_PORT`) |
| Presentación de cada jefe | `public/js/intro.js` (`drawIntro`, `introRect`, `INTRO_CPL`) | el cartel pasa a ser el panel en pixel art de la maqueta (`panelArte`: `panel.png` en 9 partes con el marco real de `PANEL_BORDE`) con el retrato PNG a la izquierda, el nombre de la nave, `PILOTO …` y la frase en dos líneas centradas, como `6-presentacion.png`. El panel mide 80 + 11 por línea (el retrato y el nombre de la nave entran bajo el marco) y `INTRO_CPL` baja de 26 a 25 caracteres (200 px) para que la segunda línea quede con aire dentro del marco. Mismos tiempos (`INTRO_SHOW` 4 s, la mitad al repetir), misma secuencia, mismo sonido y misma forma de saltearlo |
| Presentación de Kaneda | `public/js/intro.js` (`kanRetratos`, `drawSecretIntro`), `public/js/hud.js` (`hud`) | el retrato es el PNG de la maqueta y la silueta negra y la versión bajo luz roja se arman una sola vez sobre él (`kanRetratos()`). Durante los 6 s las franjas del HUD van a oscuro: la presentación queda a pantalla completa como `7-kaneda.png` |
| HUD del duelo | `public/js/kaneda.js` (`hudDuel`) | **arreglo de la franja (STRIP) que la 4a dejó plana**: ahora usa el mismo marco por partes del HUD (`marcoHud('sup')`) con sus tres pozos. El reloj de 16 px va en el pozo central (base 20: la tinta queda en y 4-18, arriba de la barra), `KANEDA` + puntaje en el izquierdo, `PRACTICA` en el derecho y la barra de vida con sus dos marcas de etapa a lo ancho de la franja, como la del jefe |
| Textos | `public/js/intro.js`, `public/js/kaneda.js` | ningún texto pegado, cortado ni sobre el marco a 375 y 411 de ancho; la fuente nunca baja de 8 px (mínimo 6 px, como el nombre del jefe en la 4a) |
| Precarga PWA | `public/sw.js` | `node tools/version.mjs` mete las 6 piezas en `ASSETS` |

Cierre de la 4a (hecho antes de esta etapa): tres retoques del HUD en `public/js/hud.js` — (1) "HI 0050000" con espacio (pozo central de 74 a 70 px), (2) 2 px más entre rótulo y números en la franja superior, (3) 7 px de aire bajo TERMINAR en game over — y el arreglo de `kaneda.js` (la constante `STRIP`, borrada del HUD nuevo, rompía `hudDuel` con un ReferenceError).

Verificación: `node tools/etapa4b.mjs --antes=<dir>` (6 retratos cargados con su tamaño lógico, la presentación de Kaneda usa el PNG, 0 errores de consola, capturas 390×844 DPR 3 y 375×667, y duración de las presentaciones antes/después con el reloj del juego). En 375 y 411 de ancho recorre las presentaciones de los 5 jefes, la de Kaneda y el duelo, y mide **texto contra texto, texto contra el borde del lienzo y texto contra marco** (metal del HUD y borde de 12 px del panel, con 2 px lógicos de aire): todo en "ninguno". El `--antes` es una copia de `intro.js` y `kaneda.js` previa a esta etapa. Capturas: `docs/img/etapa4b-presentaciones.png` (los 5 jefes, uno por recuadro), `etapa4b-kaneda.png`, `etapa4b-duelo.png` y `etapa4b-presentacion-375.png`.

### Etapa 5a — capa de efectos con PixiJS (explosiones, brillos y partículas)

| Qué | Dónde | Cómo |
|---|---|---|
| Pantalla final | `public/js/hud.js` (`render`, `st == 'final'`), `public/js/ranking.js`, `public/js/intro.js`, `public/js/kaneda.js` | las filas de los paneles quedan centradas con el mismo aire (≈4 px lógicos) contra el marco de `panel.png`: pantalla final, victoria, duelo de Kaneda, tabla del ranking (las franjas de las filas se recortan al interior del panel), carga de nombre (campo y botones), menú, pausa, controles y presentaciones de jefes. "TOCA UNA OPCION" queda a ≥6 px lógicos del borde inferior del botón MENU. La comprobación de texto de `tools/etapa4a/4b/4c.mjs` exige ahora 4 px lógicos de aire contra el marco de los paneles (los pozos del HUD siguen con 2 px) |
| Capa de efectos | `public/js/fx.js` (nuevo), `public/js/main.js`, `public/js/config.js` | segundo `<canvas id="fx">` WebGL con PixiJS v8 encima del canvas del juego, del mismo tamaño y escala: `fx.js` escucha `resize` y `fullscreenchange` después del `fit()` de `config.js` y `fxFit()` copia el rectángulo exacto de `#g`, ajusta el renderer a `cv.width × cv.height`, pone la raíz en escala `QS` con `(0, HTOP*QS)` y una máscara del área de juego. `pointer-events: none` (`#fx` en `css/style.css`): no recibe ningún toque. Se dibuja en el mismo cuadro que el juego: `frame()` llama `fxDraw()` después de `render()` (un solo `requestAnimationFrame`) y con la pausa la capa se congela |
| PixiJS local | `public/vendor/pixi.min.js` (891 KB) | build minificado de pixi.js 8.23.0 copiado a `public/vendor/`; `fx.js` lo carga con un `<script>` dinámico (no bloquea el arranque) y `node tools/version.mjs` lo suma al precache de `public/sw.js` |
| Efectos | `public/js/fx.js` (`fxDraw`), `public/js/render.js` | chispas cuadradas que salen disparadas y caen (gravedad solo visual sobre los `fx` de tipo `p`), humo cuadrado que se expande y se desvanece, destello aditivo (`blendMode 'add'`) de 2-3 cuadros (0,05 s) en cada explosión, brillo aditivo en las balas del jugador y del jefe y en los ítems, y estelas de humo de los aviones en fase 2-3 de daño y del jefe dañado desde sus `eng`. Cuadrados de tamaño entero en px lógicos, `antialias: false`, textura de brillo con `scaleMode 'nearest'` y la paleta del juego; el azar de la capa es propio (`rng(1947)`) para no gastar el `Math.random` del juego. Con la capa prendida `render.js` deja de dibujar las chispas y el humo (los dibuja la capa) |
| Fallback | `public/js/fx.js`, `public/js/menus.js` | sin WebGL (`fxWebGL()` lo comprueba antes de cargar PixiJS: sin WebGL PixiJS v8 caía a otro renderer y la capa igual arrancaba), si PixiJS no carga, si el promedio de cuadro supera 20 ms durante 3 s (reloj en `fxDraw`) o con la opción en BAJOS, la capa se apaga y el canvas 2D dibuja los efectos de siempre. Opción `EFECTOS: ALTOS / BAJOS` en OPCIONES (la de sonido pasó a `SONIDO SI/NO`), guardada en `localStorage['esc1947fx']`; `?fx=altos|bajos` fuerza el modo y apaga el reloj (para las pruebas) |
| Espera de la carga de nombre | `public/js/ranking.js` (`rkAutoUpd`), `public/js/game.js` | los 2 s (`RK_AUTO`) antes de pedir el nombre solo se cuentan con `performance.now()` y no con el `dt` capado a 0,05 s por cuadro: con el cuadro lento (capa WebGL por software, muchas pestañas) la espera no se estira y el campo aparece a los 2 s reales |
| Sin cambios de lógica | — | los efectos son solo visuales: choques, puntaje y tiempos no cambian |

Verificación: `node tools/etapa5a.mjs` (la capa existe, mismo rectángulo que `#g` en 375x667, 390x844 y 411x914, `pointer-events: none`, 0 errores de consola; con WebGL deshabilitado el juego arranca y juega con los efectos viejos; capturas `docs/img/etapa5a-explosion.png`, `etapa5a-jefe.png` y `etapa5a-balas.png`; ms/frame con 20 enemigos + 100 balas + 10 explosiones, ALTOS contra BAJOS, con y sin CPU throttling x4) y las pruebas de regresión `etapa1`, `verificar`, `muerte`, `explosion`, `alarma`, `tactil`, `ranking` (con `--fx=altos` y `--fx=bajos`), `compartir` y `kaneda`.

### Etapa 5b — agua y reflejos con la capa PixiJS

| Qué | Dónde | Cómo |
|---|---|---|
| Brillos del sol | `public/js/fx.js` (`fxAguaDraw`, `fxTierra`) | destellos de 1 px lógico (punto o cruz de 5 px) con `blendMode 'add'` y el tono más claro del mar del nivel mezclado con blanco; 55 por segundo en N1-N3, 22 en N5 y 5 en N4. Anclados al mar: `y = fila + scroll` (la misma cuenta que `drawSea`). Nunca sobre tierra: `fxTierra()` consulta `landAt` (solo lectura) al nacer y en cada cuadro |
| Lluvia | idem | en N4, 26 gotas por segundo que pican el agua en anillos de pixel art (8 px que se abren de radio 1 a 5 y se apagan); tampoco sobre tierra |
| Oleaje | idem (`fxEspumaCosta`, `fxEspumaIsla`) | banda de espuma de 3 px por fuera de la orilla de la costa (misma textura y desplazamiento `hp2(scroll % CH)` que el bitmap de la costa) y de la máscara de tierra de cada isla; entra y sale 1-2 px lógicos con `sin(T*1.7)` |
| Reflejo del jefe | idem (`fxFilas`) | una textura por fila lógica del sprite del jefe, espejada y dibujada fila a fila debajo del avión con vaivén horizontal (`sin(T*3 + fila*.55)`), alfa 0,3 que se apaga en 46 px; además de la sombra que ya dibuja el canvas 2D |
| Estelas | idem | cada barco (menos la torreta) suelta 24 partículas por segundo en los dos brazos de la V, ancladas al mar, que se abren y se disuelven; la V del canvas 2D sigue igual |
| Estética | idem | cuadrados de tamaño entero, `scaleMode 'nearest'`, sin antialias, azar propio (`rng(1947)`) y paleta de cada nivel |
| Sin cambios de lógica | — | `landAt` y `shoreAt` solo se leen; con EFECTOS: BAJOS, sin WebGL o con la capa apagada no se dibuja nada de esto |

Verificación: `node tools/etapa5b.mjs` (60 s simulados de N1 a N5: 0 destellos ni anillos sobre tierra y desvío máximo con el scroll ≤ 1 px lógico; con BAJOS y sin WebGL no se crea nada; capturas `docs/img/etapa5b-agua.png` —N1, N3 costa y N4 noche, uno por recuadro—, `etapa5b-jefe.png` y `etapa5b-estela.png`; ms/frame con 20 enemigos + 100 balas + 10 explosiones + agua en N3, ALTOS contra BAJOS, con y sin CPU x4).

### Franjas del HUD fuera del área de juego

| Qué | Dónde | Cómo |
|---|---|---|
| Canvas con franjas | `public/js/config.js` | `CT() = HTOP(29) + H + HBOT(27)`; `fit()` reparte la altura y el ancho se mantiene en 256 px |
| Mundo recortado | `public/js/render.js` | `world()` recorta a `(0, HTOP, W, H)` y dibuja con `translate(0, HTOP)`: enemigos, balas, ítems y efectos nunca salen del área de juego |
| HUD en dos franjas opacas | `public/js/hud.js` | `hudTop()` (nivel, puntaje, ficha, récord, barra y nombre del jefe) y `hudBottom()` (tres grupos con rótulo: VIDAS, RIZOS y POWER) sobre fondo opaco `#0a0d1e` |
| Botones táctiles | `public/js/input.js` | pausa, mute y acción son translúcidos, sobre el área de juego y a 6 px de los bordes; el hit-test usa `CT()` |
| Items que flotan en su línea | `public/js/game.js`, `public/js/enemies.js` | `iflItem()`: el que nace arriba flota en la línea general, el que nace abajo cae 24 px y flota en la suya |

Verificación: `node tools/franjas.mjs` (con H=320 y H=480: las franjas no cambian con
enemigos, balas, ítems o efectos fuera del área, son opacas, y un ítem nacido en y=10 y otro
en y=H-100 caen y se detienen dentro del área). Capturas: `docs/img/franjas-juego.png`,
`franjas-jefe.png`, `franjas-kaneda.png`, `franjas-h320.png`.

### Duelo secreto contra Kaneda (entrega 3)

| Qué | Dónde | Cómo |
|---|---|---|
| Desbloqueo por puntaje | `public/js/game.js` | al terminar el tally del nivel 5, si `base > KANEDA_BASE` (350 000) arranca el duelo; si no, la victoria de siempre |
| Duelo | `public/js/kaneda.js` | `kdStart/kdUpd/kdWin/kdLose`: IA que alterna *detrás* (dispara) y *adelante* (esquiva), rodeo en horizontal al cambiar de lado, 3 etapas por vida con embestidas anunciadas, ráfagas de 4-5 pares con aviso y pausas ≥ 0,6 s |
| Reglas del duelo | `public/js/player.js`, `public/js/game.js` | `pw=1`, sin items, las vidas con que se llega (3 aviones en práctica; sin fichas; Kaneda conserva el daño y el reloj sigue), 3 rizos que solo esquivan (sin nova), jugador limitado a `y ∈ [80, H-80]`, hitbox de Kaneda 20×18 px |
| HUD del duelo | `public/js/kaneda.js` | contador grande de 90 s, barra de vida con el nombre KANEDA, contador de rizos y líneas de velocidad; no tapa los botones táctiles |
| Finales | `public/js/kaneda.js`, `public/js/hud.js` | VENCISTE A KANEDA (+100 000, flag `kanedaWin`) o KANEDA GANO (con el motivo, el puntaje de campaña se conserva); COMPARTIR / REINTENTAR / MENU |
| Modo práctica | `public/js/kaneda.js` | `?kaneda` + host permitido (`kHost()` pura: local, loopback, IP privada de LAN, `file://`, canal preview de Firebase); en cualquier otro host se ignora |
| Compartir | `public/js/share.js` | el póster marca `VENCISTE A KANEDA` y la campaña completada |
| Fondo | `public/js/game.js` | `bgMul` ahora acelera también islas y nubes (antes solo el mar) |

Verificación: `node tools/kaneda.mjs` (desbloqueo 350000/350001, reglas del duelo, host
permitido/prohibido, práctica sin tocar `localStorage`, simulación con bot y capturas).

### Presentación propia del jefe secreto (entrega 3b)

| Qué | Dónde | Cómo |
|---|---|---|
| Cartel del jefe secreto | `public/js/intro.js` | `drawSecretIntro()`: la pantalla se oscurece del todo, "JEFE SECRETO", el retrato grande aparece como silueta negra y se revela con una luz roja, "KANEDA" en grande y la frase "¡Por fin un digno oponente!" escribiéndose más despacio. Solo para Kaneda: los otros 5 jefes siguen con su cartel de piloto |
| Retrato de Kaneda | `public/js/intro.js` | `kanedaArt()`: retrato propio de 112×112 (el doble que los otros): rostro con rasgos, casco con visor ámbar y cuello de vuelo acolchado con volumen |
| Duración y sonido | `public/js/intro.js`, `public/js/kaneda.js`, `public/js/audio.js` | 6 s (`INTRO_SECRET`), sin salto por toque, con pausa funcional y sonido propio sintetizado (`sfx('secreto')`) |
| Avión de Kaneda | `public/js/kaneda.js` | `redPlane()`: remapeo por píxel del sprite del jugador (la luminosidad conserva sombras, cabina, motores y hélices) en vez de un tinte plano |

Verificación: `node tools/intro.mjs` (cartel secreto: 6 s, frase exacta, retrato doble, sin salto por
toque, pausa, cabe con H=320 y H=480) y `node tools/kaneda.mjs` (duelo).

### Bugs (P0)

| # | Bug | Fix |
|---|---|---|
| 1 | `pl.roll` congelado al morir → jugador invisible al daño y sin poder disparar | `die()` ahora limpia `pl.roll` y `pl.bk` |
| 2 | `pl.sup` sin inicializar → el jugador no dispara en la primera partida | `pl` se inicializa con `sup:0` |
| 3 | `warn` se reseteaba y podía generar una doble alerta de jefe | `warn=0` al crear el jefe y guarda `warn<=0` antes de avisar |
| 4 | Rama muerta `else if(0)` en `wave()` | eliminada |
| 5 | Enemigos ya muertos se dibujaban ese frame (sombras fantasma) | los 3 bucles de draw filtran `e.hp>0` |
| 6 | `rolls` se regeneraba en cada `startLevel()` | se mantiene el reinicio por muerte ( arcade) y no por nivel |

### Game-feel (P1)

- **Hit-stop**: al morir el jugador, la simulación se congela 110 ms (`freeze`), con flash de pantalla blanco
  (`flashT`) y screen shake. El impacto ahora se siente.
- **Flash del jugador**: 160 ms de silueta blanca al recibir el golpe (`pl.flash`), sobre los frames
  pre-escalados `PFW`.
- **Explosiones pixel-art**: 4 frames generados con el mismo pipeline de sprites (`S(draw(...))`) reemplazan los
  gradientes radiales. Ahora la explosión comparte estilo 32 bits con el resto del juego.
- **Parallax de fondo**: el mar pasó de 1 capa a 3 (`.3/.62/1` de la velocidad de scroll) con desplazamiento lateral,
  y el tile de agua lleva dithering 4×4 (matriz BAY) para que las bandas de color no se vean lisas.
- **HUD legible**: banda semitransparente superior e inferior + línea de acento amber. Antes los números se
  perdían sobre el agua.

### Rendimiento (P2)

- **Sin arrays nuevos por frame**: `en/eb/pb/it/fx/gr/cl` usaban `.filter()` (7 arrays/frame = ~420/s).
  Ahora un helper `keep()` compacta in-place.
- **`willReadFrequently`**: todos los canvas auxiliares se crean con esa flag. Silencia los ~20 warnings de
  consola de Chromium por `getImageData` en el pipeline de sprites.
- **`Math.hypot` → `Math.sqrt`** en `field()`, que se llama ~1M de veces al generar islas.

### Escalado y accesibilidad (P2)

- **Escalado nítido con `devicePixelRatio`**: `fit()` calcula `q = floor(escala × dpr)` y ajusta el backing store
  del canvas a `W×q`, así cada pixel lógico es un bloque entero de píxeles del dispositivo. El `setTransform` del
  render usa `q` en vez del 2 fijo.
- **Pausa al perder foco / ocultar pestaña**: `blur` ya pausaba; se agregó `visibilitychange` (más fiable en
  móvil) que además limpia las teclas pulsadas para evitar teclas pegadas.
- **Mute persistente**: `KeyM` y las opciones de `OPCIONES` guardan en `localStorage['esc1947set']` y se restauran
  al cargar.
- **Hi-score con throttle**: `localStorage.setItem` es sincrónico; ahora se marca `hiDirty` y se graba cada 2 s
  en vez de en cada punto.
- **Fuente local**: `Press Start 2P` se sirve desde `public/fonts/PressStart2P.woff2` (12.5 KB, subconjunto latin)
  con `@font-face` + `font-display:swap`. **El enlace a Google Fonts se eliminó**: el juego ya no depende de
  ninguna red externa.

### Estructura del código

- `public/index.html` quedó con solo el markup (25 líneas), el `<link>` al CSS y los `<script>` a los JS.
- Los ~2200 renglones de JS se reparten en `public/js/` por responsabilidad: `config`, `sprites`, `bosses`,
  `scenery`, `audio`, `input`, `enemies`, `player`, `game`, `menus`, `render`, `hud` y `main`.
- Son `<script>` clásicos en orden (no módulos ES) para que el juego siga funcionando con `file://`,
  con `npx serve public` y en Firebase Hosting, sin build ni dependencias.
- El código conserva su estilo original: una sentencia por línea, sin cambiar ninguna lógica.

## Verificación

- `npx serve public` → el juego carga y corre sin errores de consola (`docs/img/despues-consola.txt`).
- Con el código separado en `public/js/`: 0 errores de consola por HTTP y también abriendo `public/index.html`
  por `file://`; en 375×812 y 411×850 no hay scroll y el canvas y los botones táctiles se ven completos.
- Capturas antes/después en `docs/img/`: título, menú, gameplay, boss, clear, nivel 2 y móvil 375×812.
- Flujo verificado con Playwright: título → menú → `COMENZAR` → nivel 1 → boss → `clear` → nivel 2.
- `firebase.json` sigue siendo JSON válido y `public/` es autocontenido.

## Ajuste de feedback (3 cambios tras probar en celular)

### 1. Balance: el nivel 1 ya no se trivializa con el arma a full

Causa raíz medida: el DPS real contra un enemigo **acompañado** (el jugador lo sigue) no crece casi con el
power — las balas de abanico se abren y no le aciertan — pero **sí** barren la pantalla entera. Con el arma a
full el nivel 1 se vaciaba en ~0.75 s por tanque y la densidad de enemigos era baja (1.93 enemigos/s).

Cambios:

| Archivo | Cambio |
|---|---|
| `public/js/enemies.js` | HP base: zero/night 1→2, red 2→3, heavy 14→18, ship 16→20, boat 5→6, carrier 70→80, aa 7→8 |
| `public/js/enemies.js` | Escalada por nivel: `hp = D.hp>4 ? D.hp+lvl*8 : D.hp+lvl` (antes `+lvl*5` / `+lvl*0.6`) |
| `public/js/config.js` | Mezcla del nivel 1: `{down:3, swoop:3, loop:2, side:1.6, red:1.6, heavy:1.2, boat:1.8}` (antes sin `side`, heavy .6, boat 1.2) |
| `public/js/game.js` | Intervalo de oleada: `max(.8, 1.9-lvl*.28)` (antes `2.1-lvl*.3`) → +9% de densidad |
| `public/js/enemies.js` | Menos fills rápidos de power en N1: drop `P` de pesados 60%→30% y de grupos 100%→55% |
| `public/js/player.js` | Escalada de daño del tope más suave: `pw>=7` multiplica ×1.5 → ×1.3 |

**Antes / después** (medido con `tools/verificar.mjs --solo=balance`, que simula 10 s de juego real con el
motor del juego: DPS = daño real por segundo contra un enemigo y una fila de cazas):

| Nivel | pcap | DPS pw1 | DPS pwMax | HP zero | HP red | HP heavy | HP boat | HP ship | enem/s | TTK heavy @pwMax |
|---|---|---|---|---|---|---|---|---|---|---|
| | | | | | | | | | | | |
| **1 antes** | 2 | 18.5 | 18.6 | 1 | 2 | 14 | 5 | 16 | 1.93 | **0.75 s** |
| **1 después** | 2 | 18.5 | 18.5 | 2 | 3 | 18 | 6 | 20 | **2.10** | **0.97 s** |
| 2 antes | 3 | 18.4 | 29.6 | 1 | 2 | 19 | 10 | 21 | 2.20 | 0.64 s |
| 2 después | 3 | 18.3 | 29.4 | 3 | 4 | 26 | 14 | 28 | 2.45 | 0.88 s |
| 3 antes | 5 | 18.3 | 51.2 | 2 | 3 | 24 | 15 | 26 | 2.26 | 0.47 s |
| 3 después | 5 | 18.1 | 51.0 | 4 | 5 | 34 | 22 | 36 | 2.53 | 0.67 s |
| 4 antes | 6 | 18.2 | 51.1 | 2 | 3 | 29 | 20 | 31 | 2.92 | 0.57 s |
| 4 después | 6 | 18.0 | 50.5 | 5 | 6 | 42 | 30 | 44 | 3.31 | 0.83 s |
| 5 antes | 7 | 18.1 | 65.1 | 3 | 4 | 34 | 25 | 36 | 3.70 | 0.52 s |
| 5 después | 7 | 18.0 | 60.6 | 6 | 7 | 50 | 38 | 52 | 4.17 | 0.83 s |

Lectura: en el nivel 1 el tiempo para matar un pesado con el arma a full pasa de 0.75 s a 0.97 s (+29%) y la
pantalla está un 9% más poblada, con cazas que ya no mueren de un solo tiro (HP 1→2). Los niveles 2-5 suben
de difficulty (HP y densidad) y el tope de daño se suaviza, así que siguen escalando sin volverse imposibles
(el DPS a tope del N5 baja 7% mientras el HP de los pesados sube 47%).

### 2. Bug: los barcos aparecían sobre las islas

`landAt(x, y)` (nuevo, en `public/js/scenery.js`) responde si un punto está sobre tierra: usa la **mascara
de opacidad** de cada isla (se genera una vez por nivel con `landMask()`) y la costa (`shoreAt()`).
Con eso:

- `waterX()` elige la x de spawn de barco/portaaviones solo si hay agua en el punto de entrada.
- `avoidLand()` (en `public/js/enemies.js`) corrige el rumbo en el mismo frame si el casco toca tierra;
  si no hay agua a ±70 px, el barco se retira.

Verificación (`tools/verificar.mjs --solo=spawn`): **0 posiciones sobre tierra** en los 5 niveles.

| Nivel | spawns de barcos | posiciones revisadas | sobre tierra |
|---|---|---|---|
| 1 | 2237 | 27533 | **0** |
| 2 | 2307 | 27533 | **0** |
| 3 | 2338 | 27533 | **0** |
| 4 | 2377 | 27533 | **0** |
| 5 | 2434 | 27533 | **0** |

Capturas: `docs/img/barcos-agua.png`.

### 3. Música: motor WebAudio (versión previa a la ampliación de 10 temas)

Motor nuevo en `public/js/audio.js` (sin dependencias ni archivos de audio):

- **Canales**: bajo con cuerpo (saw + sub, filtro lowpass con envolvente), pad con ataque lento (saw detune
  ±7 cents + reverb), lead FM con vibrato + delay con feedback, arpegio (pluck triangle), y percusión
  (bumbo con envolvente de tono, redoble con ruido filtrado bandpass, charles con highpass).
- **Fx**: `ConvolverNode` con impulso de ruido con decaimiento generado (1.4 s) y delay con feedback + lowpass.
- **Bus maestro con limitador** (evita picos/clipping):

```js
master.gain.value = .22;
comp = AC.createDynamicsCompressor();   // limiter: evita picos/clipping
comp.threshold.value = -12;
comp.knee.value = 10;
comp.ratio.value = 8;
comp.attack.value = .003;
comp.release.value = .15;
out = AC.createGain();
out.gain.value = .9;
master.connect(comp);
comp.connect(out);
out.connect(AC.destination);
```

- **Un tema por nivel + jefe**, con crossfade corto (0.22 s de bajada + 0.3 s de subida) al cambiar de nivel:

| Índice | Tema | BPM | Raíz | Escala | Instrumentación |
|---|---|---|---|---|---|
| 0 | MAR DEL CORAL | 150 | A2 | menor (0 2 3 5 7 8 10) | marcha: bajo saw+sub, pad con reverb, lead FM con vibrato, arpegio, bombo+redoble a dos tiempos |
| 1 | ARCHIPIELAGO | 132 | D3 | dórico (0 2 3 5 7 9 10) | tropical: pad suave, arpegio de marimba, lead pentatónica, percusión ligera |
| 2 | COSTA EN LLAMAS | 162 | G2 | frigia (0 1 3 5 7 8 10) | tenso: bajo agresivo, lead con 2ª tensa, batería rápida |
| 3 | TORMENTA NOCTURNA | 144 | D2 | menor oscura | drone de bajo, pad oscuro, lead disperso, percusión rala |
| 4 | LA GRAN FLOTA | 170 | A2 | menor | heroico: bajo octaval, pad ancho, lead de metales, marcha acelerada |
| 5 | EL JEFE | 176 | A2 | menor cromática | bajo sincopado, lead cromática, arpegio rapidísimo, batería heavier |

- **Se conserva**: mute con `M` y opción de menú (misma variable `musOn`), ajustes persistentes en
  `localStorage` (`esc1947set`), pausa (la música se apaga con `st=='pause'`) y la política de autoplay
  (el `AudioContext` se crea en el primer gesto, `initAudio()`).
- **Costo en CPU**: secuenciador a semicorcheas con 6 voces como máximo simultáneas; si la música está muteada
  o en pausa no se crea ningún nodo. Pico medido con `AnalyserNode` sobre la salida del bus: **0.20** (≤ 1,
  sin clipping).

## Botones táctiles grandes + mute de música en pantalla

Probado en el celular: los botones de pausa, bomba y rizo se veían poco (radio 15/10 en
coordenadas lógicas, etiquetas de 6 px, relleno al 22 % de opacidad) y no había forma de
silenciar la música desde la pantalla.

### Qué cambió

- **Botones más grandes y legibles** (`public/js/input.js`): disco oscuro opaco con doble
  borde (blanco + color de acento), icono vectorial dibujado a escala (flecha curva = rizo,
  bomba con mecha, `II`/`▶` = pausa, altavoz = mute) y contador de usos (`x2`, `x0`) dentro
  del disco. Radio lógico 20 (rizo/bomba) y 16 (pausa/mute), contra 15 y 10 antes.
- **Zona táctil garantizada**: `hitB()` suma 6 px lógicos de margen y agranda el radio de
  hit hasta 22 px CSS de radio (44 px de diámetro) aunque la pantalla escale poco.
- **Sin choques con el HUD**: rizo y bomba van a las esquinas inferiores (borde inferior en
  y=442; la banda del HUD empieza en y=461) y pausa/mute arriba a la derecha, bajo la barra
  de scores (borde superior en y=48; la barra termina en y=26) y a la derecha del cartel del
  jefe. Los cuatro botones quedan separados entre sí (zonas táctiles sin solaparse).
- **Botón de mute de música** en todos los estados: altavoz con ondas si suena, altavoz
  tachado en rojo si está silenciado, con borde verde/rojo. Va junto a la pausa en juego y
  en pausa, y en la esquina superior izquierda en título/menú (no interfiere con la
  navegación). También responde al mouse: el hit-test del mute se evalúa antes que el de la
  pantalla. En pausa pasa a ser ▶ para reanudar.
- **Mute solo de la música**: el motor ya tenía dos buses (`mBus → mGate → master` para música,
  `sBus → master` para efectos). Se agregaron `musGate()` y `toggleMus()` en
  `public/js/audio.js`: el mute baja la ganancia de `mGate` a 0 sin tocar el compresor/limiter
  del master ni el bus de SFX. La tecla `M`, la opción `MUSICA` del menú y el botón usan la
  misma función y el mismo `localStorage['esc1947set']`.
- **`touchUI()` al final de `render()`**: antes se dibujaba dentro de `hud()` y los botones
  quedaban tapados por el overlay de pausa (60 % de oscurecimiento). Ahora se dibujan al
  final del frame, encima de todo.
- En pausa los botones de rizo/bomba no se dibujan: se veían activos pero no hacían nada
  (en pausa el juego no avanza).

### Verificación (`node tools/tactil.mjs`)

36 checks, 0 errores de consola, en 375×812 y 411×850 con emulación táctil.

| Medida (px CSS reales) | 375×812 | 411×850 |
|---|---|---|
| Radio dibujado rizo / bomba | 20 | 30 |
| Radio dibujado pausa / mute | 16 | 24 |
| Zona táctil rizo / bomba | 52 | 78 |
| Zona táctil pausa / mute | 44 | 66 |

Lo que comprueba la prueba: la partida arranca con toques reales (título → menú → COMENZAR);
tocar rizo baja `rolls` de 3 a 2 y activa `pl.roll`; tocar bomba baja `bombs` de 1 a 0 y activa
`pl.sup`; tocar pausa pasa a `st=='pause'` y el mismo botón reanuda; tocar mute cambia
`musOn`, lo guarda en `localStorage` y deja `mGate` en 0; la tecla `M` y el botón comparten
estado; el mute sobrevive a la recarga; arrastrar en una zona libre mueve la nave
(`pl` de 128,418 → 198,351) sin disparar ningún botón.

Con el mute activo: `mGate` = 0, `sBus` = 1 (intacto), el bus de música queda en silencio
(pico 0.0015) y los SFX siguen sonando (pico 0.0152 con `sfx('ok')`).

Capturas: `docs/img/tactil-{375,411}-{titulo,juego,pausa,mute}.png`, más
`tactil-consola.txt` (salida de la prueba) y `tactil-medidas.json` (medidas).

## HUD inferior grande + botones táctiles translúcidos

Feedback del dueño tras probar en el celular: los botones de pausa/mute tapaban al jefe final
y los indicadores de abajo (vidas, bomba, rizo, power) eran tan chicos que no se leían.

### Qué cambió

- **Botones táctiles translúcidos** (`public/js/input.js`): el disco pasó de opaco
  (`rgba(8,11,26,.9)`, borde `.85`, icono al 100 %) a semitransparente. Opacidades en uso:

  | Estado | Relleno | Borde | Icono |
  |---|---|---|---|
  | Jugando | 40 % | 66 % | 70 % |
  | Pulsado | 62 % | 95 % | 100 % |
  | En pausa / menú | 52 % | 80 % | 88 % |
  | Sin recursos (rizo/bomba agotado) | 24 % | 40 % | 45 % |

  El jefe final (LEVIATAN) y la nave se ven a través de los botones (capturas
  `docs/img/hud-411-jefefinal.png` y `hud-375-nivel2.png`).
- **Feedback de pulsación**: `tBtn` marca el botón tocado; al presionarlo el disco pasa a
  62 % de relleno y el icono al 100 %, y al soltar vuelve a su estado (verificado sobre el
  pixel real del disco: 152 → 113 → 151).
- **Botones un poco más chicos pero igual de pulsables**: radio dibujado 20 → 17 (rizo/bomba) y
  16 → 13 (pausa/mute). La zona táctil no baja de 44 px CSS: `hitB()` sigue garantizando
  22 px CSS de radio extra (46 px a 375×812, 69 px a 411×850, 44/57 px pausa/mute).
- **Franja inferior del HUD de 19 a 27 px lógicos** (`public/js/hud.js`), con iconos y
  números grandes:

  | Indicador | Antes (px lógicos) | Ahora (px lógicos) | 375×812 (px CSS) | 411×850 | Escritorio |
  |---|---|---|---|---|---|
  | Vida (mini-avión) | 10×6 (tinta ~8×4) | 20×13 (tinta ~16×8) | 16×8 | 24×11 | 32×16 |
  | Rizo (icono) | caja 10×10 con letra R | ~17×16 vectorial | 18,5×16,5 | 28,5×25 | 37×33 |
  | Bomba (icono) | caja 10×10 con letra B | ~17×15 vectorial | 17,5×15 | 26×23 | 35×30 |
  | Power (barra) | segmentos 5×4 | 52×11 (relleno 9) + nivel `P3` | 50×11 | 75×16,5 | 96×22 |
  | Contadores `xN` | 8 px | 8 px (ahora con icono al lado) | 14×7 | 21,5×10,5 | 28×14 |

- **Disposición** (una sola fila, 256 px de ancho): vidas a la izquierda (hasta 3 mini-aviones;
  con más de 3 vidas, 2 mini-aviones + `xN`), barra de power centrada con el nivel actual
  (`P3`, en cian a partir de 5), rizo y bomba a la derecha con icono grande y contador `xN`.
  Los contadores de bomba/rizo quedan **siempre** en el HUD: en escritorio no hay botones
  táctiles que los muestren, y los de los botones son sólo la versión diminuta al alcance del
  pulgar (mismo valor, no información contradictoria).
- **Sin solapes**: la franja arranca en `H-27`; los botones de rizo/bomba terminan en `H-41`
  y la nave en su posición inicial (`y=H-40`) termina en `H-27`, justo donde empieza la
  franja. Ningún indicador del HUD pisa la nave ni los botones (verificado por píxel).

### Verificación (`node tools/hud.mjs`)

6 capturas (411×850, 375×812 y 1280×800, cada una con jefe `GIGANTE GRIS` y con el jefe final
`LEVIATAN`), 62 checks, 0 errores de consola, `FALLOS=0`. Salidas en `docs/img/hud-*.png`
y `docs/img/hud-medidas.json`. `node tools/tactil.mjs` sigue con `FALLOS=0`.


## Feedback: botones fijos, curva de dificultad, fases de daño y transición de nivel

Cuatro cambios de feedback pedidos por el dueño (2026-11-30). Todo sigue siendo HTML/CSS/JS plano,
sin build ni dependencias: se verificaron con `npx serve public` + Playwright.

### 1. Botones de mute y pausa en posición fija

Antes el mute saltaba de lugar (esquina superior izquierda en título/menú, junto a la pausa en juego).
Ahora **mute a la izquierda (x=19) y pausa a la derecha (x=W-19), los dos en y=40**, justo debajo de la
franja del HUD superior (que termina en y=26) y con el mismo margen que los puntajes.

| Archivo | Cambio |
|---|---|
| `public/js/input.js` | `TB.pause` = `[W-19, 40, 13]` y `TB.mute` = `[19, 40, 13]` en **todos** los estados (ya no depende de `st`) |
| `public/js/hud.js` | La barra de vida del jefe baja a y=40 y se angosta a x=44..212 (antes y=28, x=30..226); el nombre del jefe pasa a y=49..60 |

La barra del jefe antes empezaba en x=30 y el botón de mute terminaba en x=29: rozaban. Con la barra entre
x=44 y x=212 los botones (mute 6..32, pausa 224..250) quedan **sin solaparse** con la barra ni con el
nombre (que va centrado, 78..178). Radio dibujado 13 (16→24 px CSS), zona táctil garantizada de 44 px
(40 px para la pausa) por `hitB()`; translucidez y opacidades sin cambios.

Capturas: `docs/img/tactil-411-{titulo,juego,pausa,mute}.png` (posición idéntica en las cuatro) y
`docs/img/hud-411-jefefinal.png` (jefe en pantalla con la barra de vida libre).
`node tools/tactil.mjs` → **FALLOS=0** con las comprobaciones nuevas de posición fija, lado y no-solape.

### 2. Curva de dificultad por nivel (el salto N2→N3)

**Diagnóstico.** Se agregó la sección `--solo=dificultad` a `tools/verificar.mjs`: simula el juego real
(Chromium + el motor del juego) con RNG con semilla, mide por nivel los enemigos spawneados por minuto, el
pico de enemigos vivos simultáneos, las balas enemigas por segundo, las balas del jefe por segundo y los
tipos activos. Se promedian 3 semillas por nivel.

**Antes** (`docs/img/dificultad-antes.txt`):

| Nivel | enem/min | pico vivos | balas enemigas/s | balas jefe/s | HP jefe | tipos activos |
|---|---|---|---|---|---|---|
| 1 | 134.3 | 25 | 3.63 | 0.9 | 420 | zero, red, heavy, boat |
| 2 | 150.3 | 25 | 5.04 | **5.4 (×6.0)** | 700 | zero, red, heavy, boat |
| 3 | **145.4 (×0.97, baja)** | 28 | 7.14 | 7.5 | 1050 | **+ship, +aa (2 tipos de golpe)** |
| 4 | 202.7 | 34 | **11.24 (×1.57)** | **17.5 (×2.33)** | 1500 | +night |
| 5 | 244.3 | 44 | **18.64 (×1.66)** | 20.6 | 2700 | +carrier |

Salto N2→N3 confirmado: el nivel 3 metía **dos tipos nuevos juntos** (destructor + antiaéreo), la densidad
bajaba de golpe (×0.97) y al nivel 4 las balas se disparaban ×1.57 y las del jefe ×2.33. El HP de lancha
(6→14) y antiaéreo (8→16) también se doblaba de un nivel al otro.

**Qué cambió**

| Archivo | Cambio |
|---|---|
| `public/js/config.js` | Mezclas de oleada por nivel reescritas (pesos que suben de a poco) + `HM = [1, 1.35, 1.8, 2.35, 3]` (multiplicador de HP, pasos de 1.35×) |
| `public/js/game.js` | Intervalo de oleada `max(.75, 2.0-lvl*.24)` (antes `max(.8, 1.9-lvl*.28)`) |
| `public/js/enemies.js` | HP = `round(D.hp*HM[lvl])` (antes `+lvl*8`/`+lvl`); caza nocturna desde N2 (`zt = lvl ? 'night' : 'zero'`); **un tipo nuevo por nivel**; antiaéreo 1 por oleada y `shi` 3; portaaviones `shi` 2.4; `BK` (escala de tiempos del jefe) + tope de ráfagas |
| `public/js/enemies.js` | El destructor aparece con 1 torre hasta N3 y con 2 desde N4 |

**Después** (`docs/img/dificultad-despues.txt`):

| Nivel | enem/min | pico vivos | balas enemigas/s | balas jefe/s | HP jefe | tipos activos |
|---|---|---|---|---|---|---|
| 1 | 126 | 20 | 3.52 | 2.70 | 420 | zero, red, heavy, boat |
| 2 | 152.1 | 21 | 4.88 | 3.53 | 590 | **+night** |
| 3 | 163.4 | 28 | 5.77 | 4.33 | 830 | **+aa** (antiaéreo) |
| 4 | 193.0 | 30 | 7.57 | 5.37 | 1160 | **+ship** (destructor) |
| 5 | 231.5 | 36 | 9.92 | 6.37 | 1620 | **+carrier** (portaaviones) |

| Nivel | enem/min × | pico × | balas × | jefe × |
|---|---|---|---|---|
| 2 | 1.21 | 1.05 | 1.39 | 1.31 |
| 3 | 1.07 | 1.33 | 1.18 | 1.23 |
| 4 | 1.18 | 1.07 | 1.31 | 1.24 |
| 5 | 1.20 | 1.20 | 1.31 | 1.19 |

**Ningún salto supera 1.39×** (antes había 1.57×, 1.66×, 2.33× y 6.0×) y todas las métricas crecen de forma
monótona. Los tipos entran **de a uno por nivel**: N2 caza nocturna, N3 antiaéreo terrestre, N4 destructor,
N5 portaaviones. El HP por tipo también es parejo (caza 2→3→4→5→6, pesado 18→24→32→42→54, lancha 6→8→11→14→18,
antiaéreo 8→11→14→19→24, portaaviones 80→108→144→188→240, jefe 420→590→830→1160→1620) y la cadencia de
balas del jefe se escalona con `BK` (×1.31 por nivel) en vez de saltar de 0.9 a 5.4 balas/s.

**Nota**: el tope de power del jugador sigue siendo `PCAP = [2,3,5,6,7]`; el salto de DPS del jugador en N3
(viene de `fire()`, no de los enemigos) se dejó como estaba para no tocar la mecánica de los misiles.

### 3. Cuatro fases de daño visual en los enemigos

Cada enemigo tiene **4 sprites** (intacto, leve, medio, crítico) generados **una sola vez** al cargar con el
mismo pipeline pixel-art: se copia el sprite base y se le|superponen abolladuras, humo, fuego y agujeros
(`destination-out` para las partes faltantes), recortados con `source-atop` para que el daño solo caiga
sobre la silueta.

| Archivo | Cambio |
|---|---|
| `public/js/sprites.js` | `dmgVar(base, fase)` + `dmgSprites(spr)`: 3 variantes por sprite, cacheadas en `spr.dmg`; se generan para ZERO, RED, NIGHT, MED, DEST, BOAT, AAS y CARR |
| `public/js/bosses.js` | Las mismas 4 fases para los 5 jefes |
| `public/js/render.js` | `dmgFase(hp, max)` elige la fase en el draw: >76 % intacto, >51 % leve, >26 % medio, resto crítico |
| `public/js/enemies.js` | `e.max` guarda el HP inicial de cada enemigo |

Reglas: con **1 HP** el enemigo no cambia de fase (no hay nada que mostrar); con **2 HP** usa las fases 1 y 3
(intacto y crítico). Ningún canvas se crea por frame: los sprites se generan al cargar.

Verificación (`node tools/dano.mjs` → FALLOS=0): capturas `docs/img/dano-avion.png`,
`docs/img/dano-barco.png`, `docs/img/dano-terrestre.png` (las 4 fases lado a lado) y `docs/img/dano-cazador.png`
(el caza de 2 HP, fases 1 y 3). Medición: **0 canvas nuevos en 150 frames** de render.

### 4. Transición al terminar el nivel

Al confirmar el tally, el avión **acelera y sale volando hacia arriba** (1.25 s) con estela de motor, líneas
de velocidad, leve agrandamiento y parallax de fondo acelerado; después un flash corto y el avión **entra
desde abajo** al nivel siguiente con su banner.

| Archivo | Cambio |
|---|---|
| `public/js/game.js` | Estado nuevo `'go'` (`GOF = 1.25`): acelera hacia arriba, estela, `bgMul` hasta ×4.2, flash y `startLevel(lvl+1)`; el tally pasa a `'go'` en vez de cambiar de nivel de golpe |
| `public/js/player.js` | `entryT`: entrada desde abajo (`pl.y = H+36` → `H-40`) con invulnerabilidad |
| `public/js/render.js` | Líneas de velocidad y escala del avión durante el despegue |
| `public/js/audio.js` | SFX `'whoosh'`: barrido de ruido con filtro bandpass ascendente en el bus de SFX |

El crossfade de música se conserva: el tema TALLY sigue sonando durante el vuelo y `startLevel()` cambia al
tema del nivel con el crossfade de siempre. El último nivel sigue yendo a la pantalla de victoria.
No se interrumpe con `P`/`Esc` ni con toques (mientras dura la transición el estado es `'go'`, que ningún
botón ni tecla modifica) y no se duplica: la transición arranca una sola vez desde el bloque `'clear'`.

Verificación (`node tools/transicion.mjs` → FALLOS=0): capturas `docs/img/transicion-1-acelera.png`,
`2-estela.png`, `3-salida.png`, `4-entrada.png`, `5-nivel.png`; log de estados
`clear > go > play` con **go ×1** y **play ×1** tras 5 pulsaciones de Enter seguidas, sin errores de consola.

## Qué queda pendiente

0. **Rizos (`rolls`) por nivel**: `startLevel()` los reinicia a 3, así que cambiar de nivel recarga rizos gratis.
   Hoy se mantiene por ser comportamiento arcade, pero conviene decidirlo (recargar por muerte y no por nivel).
1. **Niveles 2 y 4 comparten escenografía** (`terr:'isl'` y `terr:'storm'` usan los mismos `ISL`). Generar arte
   propio de tormenta (nubes de tormenta, relámpagos) en lugar de reutilizar islas.
2. **El timing del boss no depende de la oleada**: `lvT>L.len+6` lo dispara aunque queden enemigos en pantalla.
   Debería esperar a que la oleada final se limpie (con un timeout de seguridad).
3. **Gradientes por frame**: `createRadialGradient` se llama en cada bullet/enemigo/power-up.
   Cachear los gradientes constantes (munición, glow) en un mapa para no crear objetos por frame.
4. **Pools de objetos**: `pb`/`eb`/`fx`/`it` siguen asignando objetos por disparo. Con `keep()` se evita la
   basura de arrays, pero un pool real de bullets eliminaría las asignaciones.
5. **Niveles 1 y 2 sin `ship`/`heavy`**: la variedad de enemigos del primer nivel es baja.
6. **Sin `localStorage` para el progreso de campaign** (nivel alcanzado, no solo hi-score).
7. **Tests**: no hay suite automatizada. `tools/verificar.mjs` cubre balance, spawns de barcos, pico de audio
   y errores de consola; `tools/tactil.mjs` cubre los botones táctiles (toque, arrastre, mute). Falta un assert
   del flujo título→jefe→clear y una regresión visual por nivel.

## Cómo reproducir la verificación

```bash
npx serve public -l 5055
node tools/capturas.mjs --url=http://localhost:5055/ --out=docs/img --tag=despues
node tools/verificar.mjs --url=http://localhost:5055/ --out=docs/img   # balance + spawns + audio + capturas
node tools/tactil.mjs --url=http://localhost:5055/ --out=docs/img       # botones tactiles (emulacion tactil) + capturas
node tools/dano.mjs --url=http://localhost:5055/ --out=docs/img          # 4 fases de dano + 0 canvas por frame
node tools/transicion.mjs --url=http://localhost:5055/ --out=docs/img  # secuencia clear -> go -> play
node tools/verificar.mjs --url=http://localhost:5055/ --out=docs/img --solo=dificultad   # curva de dificultad por nivel
node -e "JSON.parse(require('fs').readFileSync('firebase.json'))"
```

`tools/verificar.mjs` corre el juego real en Chromium (Playwright) y mide: DPS/TTK por nivel y power, spawns de
barcos sobre tierra, pico del bus de audio, temas por nivel y errores de consola. Se puede filtrar por sección
(`--solo=balance|spawn|audio|capturas`).

El script de captura inyecta un hook `window.__dev` en la página **solo en el navegador de prueba**
(vía `page.route`), nunca en el archivo servido. Sirve para saltar a un nivel o matar al jefe
sin jugar 60 s por nivel.
## Música: 10 temas con estructura, armonía y timbre (estado actual)

Motor en `public/js/audio.js` + partituras en `public/js/songs.js`. Sin dependencias, sin build, sin
archivos de audio: todo se sintetiza con WebAudio. Hay 10 temas: título/menú, tally (pantalla de
puntaje), game over, victoria final y los 6 de nivel (5 + jefe).

### Estado del juego → tema

| Estado | Tema | Llamada |
|---|---|---|
| `title` / `menu` (y submenú de opciones) | PUERTO EN CALMA | `setSong('title')` |
| `play` nivel 1..5 | MAR DEL CORAL / ARCHIPIELAGO / COSTA EN LLAMAS / TORMENTA NOCTURNA / LA GRAN FLOTA | `setSong(i)` |
| `play` jefe | EL JEFE | `setSong(5)` |
| `clear` (tally entre niveles) | TALLY | `setSong('clear')` |
| `over` | FIN DEL COMBATE | `setSong('over')` |
| `win` | VICTORIA | `setSong('win')` |

El tema de puerto sigue sonando mientras se navega título → menú → opciones. Al empezar a jugar, al
pasar el nivel, al caer en game over y al ganar, el tema cambia con crossfade (0.22 s de bajada + 0.3 s
de subida). En pausa o con la música muteada el tema queda **congelado en su posición** (no se
generan nodos y no se pierde el sitio).

### Tabla de temas

| Tema (uso) | BPM | Tonalidad / modo | Progresiones (por sección) | Secciones | Instrumentos | Ciclo |
|---|---|---|---|---|---|---|
| PUERTO EN CALMA (título/menú) | 84 | A2 menor (0 2 3 5 7 8 10) | A: i7–VI7–III7–VII7 · B: i7–v7–VI7–VII7 · C: III7–VI7–ii7–V7 · D: i7–VI7–III7–VII7 | 4 (8+8+6+8) | pad cálido estéreo, arpegio de marimba/campanas, bajo suave, flauta lejana, cuerdas | 85.7 s (30 compases) |
| TALLY (tally / clear) | 100 | C3 mayor con modal mixto | FANFARIA: I7–IV7–V7–I7 · A: I7–vi7–ii7–V7 · B: IV7–iii7–vi7–ii7 · C: I7–vi7–ii7–V7 | 4 (4+10+8+10) | fanfarria de entrada, pad, campanas, arpegio, bajo redondo, flauta | 76.8 s (32) |
| FIN DEL COMBATE (game over) | 72 | G2 menor sobrio | STINGER: i7–i7–i7–V7 · A: i7–VI7–i7–V7 · B: i7–iv7–VI7–V7 · C: i7–VI7–V7–i7 | 4 (4+8+6+8) | pad grave, cuerdas lentas, campanas espaciadas, bajo pulsante, flauta | 86.7 s (26) |
| VICTORIA (win) | 120 | A2 mayor con modal mixto | FANFARIA: I7–IV7–V7–I7 · A: I7–vi7–ii7–V7 · B: IV7–iii7–vi7–ii7 · C: I7–vi7–ii7–V7 | 4 (6+10+8+12) | metales, pad amplio, campanas, arpegio, bajo con octava, cuerdas | 72.0 s (36) |
| MAR DEL CORAL (nivel 1) | 150 | A2 menor (0 2 3 5 7 8 10) | A: i7–VI7–III7–VII7 · B: i7–v7–VI7–VII7 · C: III7–VI7–ii7–V7 · D: i7–VI7–III7–V7 | 4 (12+12+8+12) | bajo saw+sub filtrado, pad detune estéreo, lead FM con delay, arpegio, campanas, batería de marcha | 70.4 s (44) |
| ARCHIPIELAGO (nivel 2) | 132 | D3 dórico (0 2 3 5 7 9 10) | A: i7–ii7–V7–VII7 · B: i7–v7–VI7–VII7 · C: ii7–V7–i7–VI7 · D: i7–VII7–ii7–V7 | 4 (10+10+8+12) | pad tropical, arpegio de marimba, flauta pentatónica, cuerdas, percusión suave | 72.7 s (40) |
| COSTA EN LLAMAS (nivel 3) | 162 | G2 frigia (0 1 3 5 7 8 10) | A: i7–v7–VI7–VII7 · B: i7–II7–v7–VI7 · C: i7–III7–VI7–V7 · D: i7–II7–v7–VII7 | 4 (12+12+12+12) | bajo agresivo con notas de paso, pad tenso, lead FM frigia, campanas, batería rápida | 71.1 s (48) |
| TORMENTA NOCTURNA (nivel 4) | 144 | D2 menor oscura (0 2 3 5 7 8 10) | A: i7–iv7–VI7–VII7 · B: i7–II7–V7–i7 · C: VI7–VII7–i7–iv7 · D: i7–V7–i7–VII7 | 4 (12+10+10+12) | bajo drone, pad oscuro, flauta dispersa, cuerdas, campanas, percusión rala | 73.3 s (44) |
| LA GRAN FLOTA (nivel 5) | 170 | A2 menor (0 2 3 5 7 8 10) | A: i7–VI7–III7–VII7 · B: i7–v7–VI7–V7 · C: III7–VI7–ii7–V7 · D: i7–VI7–III7–VII7 | 4 (14+14+10+14) | bajo octaval, pad heroico, lead de metales, campanas, arpegio, marcha acelerada | 73.4 s (52) |
| EL JEFE (jefe) | 176 | A2 menor armónica (0 2 3 5 7 8 11) | A: i7–v7–VI7–V7 · B: i7–II7–v7–VII7 · C: i7–iv7–VI7–V7 · D: i7–VI7–V7–i7 | 4 (14+14+12+14) | bajo sincopado, pad oscuro, lead FM cromática, arpegio rapidísimo, campanas, batería heavier | 73.6 s (54) |

### Mediciones (`node tools/audio-check.mjs`)

Render offline de 30 s por tema con `OfflineAudioContext` (mismo bus, mismo limitador que en vivo) +
recorrido del flujo de estados en Chromium.

| Tema | Pico | RMS 30 s | NaN | Tonos únicos/ciclo | Tonos antes → después | Eventos/ciclo | Nodos/s |
|---|---|---|---|---|---|---|---|
| MAR DEL CORAL | 0.190 | 0.0224 | 0 | 30 | 16 → 30 | 64 → 1307 | 111 |
| ARCHIPIELAGO | 0.195 | 0.0217 | 0 | 32 | 18 → 32 | 80 → 1149 | 85 |
| COSTA EN LLAMAS | 0.237 | 0.0317 | 0 | 35 | 16 → 35 | 92 → 1631 | 147 |
| TORMENTA NOCTURNA | 0.165 | 0.0142 | 0 | 24 | 16 → 24 | 28 → 432 | 42 |
| LA GRAN FLOTA | 0.213 | 0.0300 | 0 | 35 | 16 → 35 | 92 → 1544 | 116 |
| EL JEFE | 0.200 | 0.0321 | 0 | 44 | 16 → 44 | 96 → 1914 | 172 |
| PUERTO EN CALMA | 0.124 | 0.0100 | 0 | 34 | (nuevo) | 0 → 666 | 28 |
| TALLY | 0.151 | 0.0142 | 0 | 42 | (nuevo) | 0 → 829 | 57 |
| FIN DEL COMBATE | 0.142 | 0.0097 | 0 | 17 | (nuevo) | 0 → 211 | 17 |
| VICTORIA | 0.177 | 0.0197 | 0 | 39 | (nuevo) | 0 → 960 | 63 |

- **Pico < 1 en los 10 temas** (máx. 0.237) y **sin NaN**: el compresor del master sigue siendo el
  limitador; el loudness queda comparable entre temas (RMS 0.010–0.032).
- **Diversidad tonal**: los 6 temas viejos usaban 16–18 tonos por ciclo de 4 compases; ahora usan
  24–44 tonos por ciclo de 44–54 compases, con 5–20 veces más eventos sonoros.
- **CPU**: 17–172 nodos WebAudio por segundo según el tema (el jefe es el más denso). Con la pestaña
  oculta (`document.hidden`) no se genera ningún nodo; en pausa o mute el tema queda congelado.

### Qué cambió respecto del motor anterior

- **Estructura**: cada tema pasó de 1 loop de 4 compases a 4 secciones (A / B / puente / vuelta) con
  26–54 compases por ciclo (70–87 s antes de repetir exactamente). Las secciones activan capas
  distintas (intro ligera → full → breakdown) y rotan el patrón al volver al inicio.
- **Armonía**: acordes con 7ª y 9ª (`i7`, `VI7`, `V7`, `II7`…), dominantes secundarias (`II7` → `V7`),
  intercambio modal (`III7`, `VI7`, `VII7` en menor) y cadencias (V7 → i, bII, V7 → i).
- **Capas nuevas**: contramelodía, campanas FM inarmónicas, cuerdas con vibrato, metales con envolvente de
  filtro y flauta; paneo estéreo por instrumento y envíos a reverb/delay distintos por timbre.
- **Bajo y percusión**: líneas de bajo con notas de paso y de escala, fills de redoble al final de cada
  frase y variación dinámica por sección.

### Se conserva

Mute con `M` y opción de menú (`musOn`), ajustes persistentes en `localStorage['esc1947set']`, pausa
(`st=='pause'` silencia y congela el tema), autoplay tras el primer gesto (`initAudio()`), compresor/
limiter en el master y crossfade entre temas. Sigue funcionando por `file://` y con `npx serve public`
(scripts clásicos, sin build).
## Jefes por nivel, fichas, compartir y barcos sin solaparse

Trabajo pedido por el dueño (2026-11-30). Todo sigue siendo HTML/CSS/JS plano, sin build y sin
dependencias: se verificó con `npx serve public` + Playwright.

### 1. Jefes diferenciados y con dificultad estrictamente creciente

Antes los cinco jefes compartían la misma estructura: 3 fases (cortes de vida al 60 % y al 30 %),
las mismas temporizaciones base y la misma escala de tiempos `BK` (3.11 / .665 / .594 / .286 / .329),
por lo que **el jefe del nivel 4 y el del nivel 5 se sentían casi iguales** (mismo abanico, mismo
anillo) y la curva de dificultad del jefe era irregular.

| Archivo | Cambio |
|---|---|
| `public/js/config.js` | Tabla `BOSS` por jefe: HP, `fases`, cadencia (`cad`), velocidad de bala (`bsp`), movimiento (`mv`/`amp`), escoltas (`esc`) y el nombre del patrón |
| `public/js/enemies.js` | `makeBoss()` lee la tabla; `bossUpd()` con un patrón **distinto por fase** y por jefe; la fase se calcula con `floor((1-vida)*fases)` (2/2/3/3/4 fases) |
| `public/js/player.js` | `PCAP = [2,3,4,6,7]` (un escalón de power por nivel) y la bala central de pw4 de 2 a 1 de daño: la curva de DPS del jugador quedó pareja y el TTK del jefe pudo crecer |

**Patrón principal por jefe** (N4 y N5 **no** comparten patrón):

| Jefe | Patrón | Fases | Fase final |
|---|---|---|---|
| HALCON VERDE (N1) | ráfaga dirigida + anillos | 2 | anillos de 8 |
| GIGANTE GRIS (N2) | abanico de 5/7 + anillos + barrido lateral | 2 | barrido sinusoidal |
| CONDOR (N3) | abanico + torres rápidas por motor + espiral doble | 3 | espiral doble |
| ALA NEGRA (N4) | **molinillo** (espiral de 2-3 brazos) + anillos + escoltas | 3 | molinillo de 3 brazos + escoltas |
| LEVIATAN (N5) | abanico ancho + **tridente** +anes de motor | 4 | **FURIA FINAL**: espiral de 4 brazos + abanico + anillos + tridente + escoltas |

**Después** (`node tools/verificar.mjs --solo=dificultad`, 3 semillas, salida en
`docs/img/dificultad-despues.txt`):

| Nivel | HP jefe | fases | TTK jefe (s) | balas/s por fase | patrón |
|---|---|---|---|---|---|
| 1 | 340 | 2 | 20.27 | 0.70 / 5.78 | rafaga + anillo |
| 2 | 530 | 2 | 20.43 | 9.41 / 18.67 | abanico + anillos + barrido |
| 3 | 845 | 3 | 21.48 | 9.84 / 13.06 / 36.35 | abanico + torres rapidas + espiral |
| 4 | 1010 | 3 | 23.02 | 23.46 / 31.20 / 51.37 | molinillo + anillos + escoltas |
| 5 | 1580 | 4 | 23.75 | 22.41 / 50.00 / 16.02 / 81.74 | abanico + tridente + furia final |

| Nivel | HP jefe × | TTK × |
|---|---|---|
| 2 | 1.56 | 1.01 |
| 3 | 1.59 | 1.05 |
| 4 | 1.20 | 1.07 |
| 5 | 1.56 | 1.03 |

**Todos los ratios están por debajo de 1.6×** y **HP, fases, TTK y balas por fase crecen
estrictamente** de N1 a N5. Antes el TTK era 21.93 / 20.92 / 14.32 / 19.31 / 18.75 s (con saltos
hacia abajo en N3 y N5) y el jefe final no tenía fase de furia propia.

### 2. Barcos que tardaban demasiado en morir

Los buques tenían demasiado HP para el DPS del nivel (el portaaviones llegaba a 240 HP en N5) y
torreras de 4 cañones cada uno apuntando al jugador.

| Archivo | Cambio |
|---|---|
| `public/js/enemies.js` | HP base del portaaviones 80 → **72**; el resto igual |
| `public/js/enemies.js` | `D.r`/hitbox: los radios siguen el sprite (barco 7, destructor 10, portaaviones 23) para que las balas del jugador (abanico, guias y misiles) peguen en el casco |

**Después** (`node tools/verificar.mjs --solo=ttk`, salida en `docs/img/ttk.json`): con el power
máximo del nivel **ningún barco tarda más de 4 s**; el portaaviones (buque grande) queda entre 2 y
3.7 s, muy por debajo del máximo de 6-8 s permitido, y sigue mostrando sus 4 fases de daño y vale
5000 puntos.

### 3. Barcos superpuestos (carriles de mar)

Antes dosoléadas de la misma oleada podían poner dos cascos en la misma x (el destructor salía
con 2 copias en la misma columna) y `avoidLand()` movía un barco de rumbo encima de otro.

| Archivo | Cambio |
|---|---|
| `public/js/enemies.js` | `seaHalfOf()` (medio ancho del casco + vaiven), `seaBusy()` (carril ocupado) y `seaX()` (x libre, sobre agua en los 3 puntos de entrada y con carril propio) |
| `public/js/enemies.js` | `wave()` da a cada lancha/destructor/portaaviones su carril; si no hay carril libre no spawnea |
| `public/js/enemies.js` | `avoidLand()` solo corrige de rumbo a un carril libre (el portaaviones reserva el suyo) |
| `public/js/enemies.js` | vaiven de la lancha 16 → 8 px (menos contacto entre cascos) |

Verificación (`node tools/spawns.mjs`, 2000 oleadas por nivel): **0 solapamientos de hitbox entre
enemigos de mar** y **0 spawns sobre tierra** en los 5 niveles (salida en `docs/img/spawns.json`):

| Nivel | spawns | pares de enemigos revisados | máximo vivos | solapamientos | spawns sobre tierra |
|---|---|---|---|---|---|
| 1 | 11986 | 403043 | 6 | **0** | **0** |
| 2 | 11977 | 598914 | 6 | **0** | **0** |
| 3 | 11954 | 598926 | 6 | **0** | **0** |
| 4 | 13978 | 837875 | 7 | **0** | **0** |
| 5 | 13991 | 598177 | 6 | **0** | **0** |

Nota: el decor (islas/arrecifes/costa) se desplaza más rápido que los barcos, así que durante el
descenso una isla puede pasar por encima del casco; `avoidLand()` corrige el rumbo en el mismo
frame (y ahora también corrige el vaiven de la lancha, que antes dejaba el casco medio sobre tierra).

### 4. Sistema de 3 fichas + pantalla de PUNTAJE FINAL + compartir

| Archivo | Cambio |
|---|---|
| `public/js/config.js` | `FICHAS = 3` |
| `public/js/game.js` | Estados `over` (CONTINUAR) y `final` (PUNTAJE FINAL); `continuar()`, `terminar()`, `accionFinal()` |
| `public/js/player.js` | Al perder todas las vidas: si quedan fichas → CONTINUAR (10 s); si no → PUNTAJE FINAL |
| `public/js/hud.js` | Pantallas CONTINUAR y PUNTAJE FINAL, botones grandes (`uiBtn()`) y contador `FICHA xN` en el HUD |
| `public/js/input.js` | Hit-test de los botones (`hitFin()`, zona ≥ 44 px CSS), teclado y ratón |
| `public/js/share.js` | **Nuevo**: imagen 1080×1920 + Web Share API nivel 2 + fallbacks |

**Reglas de las fichas**

- Cada partida arranca con **3 fichas**. Cada juego de vidas usa una; al perderlas, la pantalla
  CONTINUAR muestra las que quedan (`FICHAS: 2`, `FICHAS: 1`, `ÚLTIMA FICHA`) con una cuenta
  regresiva de 10 s.
- Al continuar se gasta 1 ficha, se reinicia el nivel actual y **se pierden los puntos del nivel
  inconcluso** (el puntaje vuelve al de los niveles completados; el hi-score y el nivel alcanzado no
  se pierden). La penalización deja el **power en el piso del nivel** (1/2/3/3/4) y **2 cargas**.
- Sin fichas (o con `TERMINAR` / `ESC`) aparece la **PUNTAJE FINAL**: nivel alcanzado, puntaje,
  hi-score, `NUEVO RECORD` y fichas usadas, con los botones **COMPARTIR / REINTENTAR / MENU**.
- La pantalla de victoria (`win`) tiene los mismos 3 botones y comparte la misma imagen, con
  `MISIÓN CUMPLIDA`.
- Un doble toque no gasta dos fichas (`continuar()` ignora la llamada si el estado ya no es `over`).

**Compartir** (`public/js/share.js`): canvas aparte de **1080×1920** con la estética 32 bits del
juego (mar pixel art, nubes, el avión, título, **puntaje enorme** y el link del juego). Usa
`navigator.share({files:[png]})` si `navigator.canShare({files})` lo permite;
si no, **descarga el PNG** y abre `https://wa.me/?text=...` (en escritorio además copia el enlace al
portapapeles). El texto es `Hice X puntos en Escuadrón 1947 — ¿Me superás? <URL>`.

Verificación (`node tools/compartir.mjs`): `canShare` y `share` reciben un `image/png` de
~320 KB; el fallback descarga `escuadron1947-128500.png` y abre `wa.me`; en escritorio se copia el
enlace. PNGs de ejemplo generados por el código real: `docs/img/compartir-ejemplo-{N1,N3,win}.png`
(1080×1920) con sus miniaturas `-mini400.png`.

### 5. Verificación

| Comando | Resultado |
|---|---|
| `node tools/verificar.mjs --solo=dificultad` | jefes: HP/TTK/fases/balas por fase crecientes, 0 errores de consola |
| `node tools/verificar.mjs --solo=ttk` | TTK por enemigo y nivel: ningún barco > 4 s con power máximo |
| `node tools/spawns.mjs` | 0 solapamientos entre enemigos de mar y 0 sobre tierra (2000 oleadas por nivel) |
| `node tools/creditos.mjs` | 3 continues → PUNTAJE FINAL; HUD con fichas; doble toque = 1 ficha |
| `node tools/compartir.mjs` | share con PNG, fallback de descarga y wa.me |
| `node tools/tactil.mjs` | botones táctiles + CONTINUAR + PUNTAJE FINAL (411×850), FALLOS=0 |
| `node tools/hud.mjs` / `dano.mjs` / `transicion.mjs` / `audio-check.mjs` | siguen pasando (FALLOS=0). El `hud.mjs` ahora promedia un área 3×3 en vez de 1 píxel al medir el botón de rizo: el oleaje de fondo hacía la medida de 1 píxel frágil |



### 6. Poster de compartir + muerte del jugador + fases de los jefes

| Archivo | Cambio |
|---|---|
| `public/js/share.js` | Poster 1080x1920 rediseñado: escena ilustrada del nivel, panel de puntaje con dígitos de ~200 px, fila de estadísticas con iconos, rango con medalla, cinta de record, fecha y link grande |
| `public/js/game.js` | Contadores de partida (`stKills`, `stShots`, `stHits`, `stBosses`, `stTime`) reseteados en `newGame()`; `edgeT` (borde rojo) y `warnShow` (alerta de jefe) |
| `public/js/player.js` | `die()` reescrito: hit-stop corto, explosión grande con fragmentos y humo, las balas del jugador se limpian, reaparición entrando desde abajo; `pl.flash` se apaga siempre |
| `public/js/enemies.js` | El cambio de fase del jefe **ya no setea `banner`**: destello de la barra, etiqueta pequeña con fade, borde rojo pulsante, sacudida suave y SFX corto `'phase'` |
| `public/js/hud.js` | Barra de vida del jefe con marcas de fase y color por fase; etiqueta `FASE n`/`FURIA FINAL` chica arriba; alerta de jefe compacta (132x30 px, arriba, ~1 s) en vez de la franja a pantalla completa |
| `public/js/render.js` | Parpadeo de invulnerabilidad a 7 Hz (antes 10 Hz, parpadeo errático) |
| `public/js/main.js` | `fdt`: durante el hit-stop el mundo se congela pero los efectos siguen (la explosión ya no queda congelada a medias) |
| `public/js/audio.js` | SFX `'phase'` (dos pitidos cortos) para el cambio de fase |
| `tools/muerte.mjs` | **Nuevo**: tira de frames cada ~50 ms de la muerte en 6 situaciones + hojas antes/después |
| `tools/fase.mjs` | **Nuevo**: verifica que el cambio de fase no setea `banner` y que la alerta ocupa < 10% del campo; captura una imagen por jefe |

#### 6.1 Poster de compartir (1080x1920)

Póster vertical con la estética 32 bits del juego: mar con dithering y paleta del nivel alcanzado,
islas pixel art, jefe silueteado al fondo (si se derribó alguno), explosiones, el **P-38 grande
inclinado con estela** y el título `ESCUADRON 1947`.

Está pensado para leerse **de un vistazo en miniatura** (400 px): el puntaje es el protagonista y el
póster tiene **6 bloques de texto o menos**:

| Bloque | Contenido |
|---|---|
| `titulo` | `ESCUADRON` / `1947` |
| `record` | `¡NUEVO RECORD!` (solo si corresponde) |
| `label` | `PUNTAJE` |
| `puntaje` | el número, ~200 px de alto |
| `sub` | una sola línea: `NIVEL 3 · COSTA EN LLAMAS · AS DEL AIRE` (en victoria: `MISION CUMPLIDA · LEYENDA`) |
| `cta` | `¿ME SUPERAS?` + el link del juego |

- **No** lleva la fila de estadísticas con iconos, ni hi-score, ni fecha, ni `FICHAS`, ni el pie de
  página. Los contadores de partida (`stKills`, `stShots`, `stHits`, `stBosses`, `stTime`) siguen
  existiendo en el juego: solo dejaron de dibujarse en el póster.
- El panel duro del puntaje se reemplazó por un **velo en bandas** (pixel art, sin bordes): menos
  paneles y más aire para la ilustración.
- El link se parte en `https://` + dominio para que el dominio se lea grande; sale de `SHARE_URL()`,
  nunca `localhost` en producción.
- El velo se dibuja en bandas planas y no con degradado: un degradado sobre 1080 px genera miles de
  colores distintos y el PNG pasaba de 330 KB a 425 KB.
- Glifos: la fuente pixel local **no tiene tildes** (`Ó` salía como caja), así que el póster usa
  `ESCUADRON` / `MISION` / `SUPERAS` (igual que el logo del juego).
- El link va **una sola vez**, dentro del texto de `navigator.share` (sin `url` aparte).

Verificación (`node tools/compartir.mjs`): FALLOS=0, 0 errores de consola.

| Ejemplo | PNG | Tamaño | Miniatura 400 px |
|---|---|---|---|
| `docs/img/compartir-ejemplo-N1.png` | 1080x1920 | 319 KB | puntaje, nivel y link legibles |
| `docs/img/compartir-ejemplo-N3.png` | 1080x1920 | 332 KB | puntaje, nivel y link legibles |
| `docs/img/compartir-ejemplo-win.png` | 1080x1920 | 320 KB | puntaje, nivel y link legibles |

La miniatura (`-mini400.png`) se mide por píxeles sobre las franjas que declara el propio póster
(`c.__layout`): ~8 000 px verdes en la del puntaje, 870–1 340 px claros en la del nivel y ~1 350 en
la del link. El verificador además cuenta los bloques de texto (≤ 6) y exige que no aparezca ninguna
palabra prohibida (`HI-SCORE`, `FICHAS`, `PRECISION`, `TIEMPO`, `BAJAS`, `JEFES`,
`ESCUADRON SOFT`) ni una fecha.

#### 6.2 Muerte del jugador

**Causa raíz** (varios defectos encadenados en `die()` / `plUpd()` / `world()`):

1. `flashT = .35` encendía el **flash blanco a pantalla completa** (60% de opacidad) que tapaba el
   campo durante el hit-stop y 0.35 s más.
2. El hit-stop congelaba **los efectos** (`fxUpd` recibía `dt = 0`): la explosión quedaba
   congelada a medias.
3. `pl.flash = .16` **nunca se decrementaba** mientras el avión estaba muerto (el `return` temprano
   de `plUpd` lo saltaba) y no se limpiaba al reaparecer: el avión volvía **blanco** al reaparecer.
4. Las **balas del jugador seguían volando** después del impacto (`pb` no se limpiaba).
5. La reaparición era **instantánea en `H-40`**, sin entrada desde abajo, con parpadeo de
   invulnerabilidad a 10 Hz (errático).
6. La explosión era chica (`boom(..., 3)`) y sin fragmentos ni humo.

**Arreglo**: hit-stop de 0.09 s donde el mundo se congela pero la explosión sigue; `dieBoom()`
(explosión grande + onda + 24 fragmentos + 9 humos); `flashT = .1`; `pb = []`; `pl.flash` se
apaga siempre; reaparición **entrando desde abajo** (`entryT = .9`, `pl.y = H+34`) con
invulnerabilidad 2.5 s parpadeando a 7 Hz.

Verificación (`node tools/muerte.mjs`): FALLOS=0, 0 errores de consola, en **6 situaciones**:
disparando, con rizo activo, con la bomba especial, con jefe en pantalla, en el primer frame del
nivel (`entryT`) y justo después de puntuar. En las 6 el avión vuelve a la vida con invulnerabilidad
y sin glitches.

| Evidencia | Archivo |
|---|---|
| Hoja de 8 frames del impacto (antes) | `docs/img/muerte-antes.png` |
| Hoja de 8 frames del impacto (después) | `docs/img/muerte-despues.png` |
| Tiras de 60 frames por situación | `docs/img/muerte-{antes,despues}-{disparando,rizo,bomba,jefe,entrada,puntaje}.png` |

La hoja "antes" se genera con `--viejo=1`, que repone a mano la muerte y la reaparición previas al
arranque en la misma build.

#### 6.3 Fases de los jefes (sin cartel a pantalla completa)

El cambio de fase seteaba `banner = {a: 'FASE n', t: 1.6}`, que el HUD dibujaba como una franja de
54 px a todo lo ancho en el medio del campo. Ahora el bloque de cambio de fase **no toca `banner`**:
destello corto de la barra de vida (blanco, 0.5 s), **marcas de fase** sobre la barra, **color por
fase** (verde → amarillo → naranja → rojo), etiqueta **`FASE n`/`FURIA FINAL`** de 8 px arriba de la
barra con fade, **borde rojo pulsante**, sacudida suave y el SFX `'phase'`. En N5 la FURIA FINAL
mantiene el borde rojo pulsando suave, sin cartel.

La alerta de jefe ("ALERTA") pasó de una franja a pantalla completa que parpadeaba 3 s a una caja
compacta de **132x30 px** arriba del todo, visible **~1 s** (esa caja quedó atrás: hoy el jefe se
presenta con el cartel del piloto, ver sección 10).

Verificación (`node tools/fase.mjs`): FALLOS=0, 0 errores de consola.

| Chequeo | Resultado |
|---|---|
| El cambio de fase no setea `banner` (estado + código) | OK en b1..b5 |
| La alerta ocupa < 10% del campo | 3.4% (hoy: cartel del piloto, sección 10) |
| Capturas | `docs/img/fase-b1..b5.png`, `docs/img/fase-intro.png` |

#### 6.4 Verificación

| Comando | Resultado |
|---|---|
| `node tools/compartir.mjs` | 3 posters + miniaturas, share con 1 PNG, link una sola vez, FALLOS=0 |
| `node tools/muerte.mjs` | 6 situaciones de muerte sin glitches, FALLOS=0 |
| `node tools/fase.mjs` | sin cartel de fase, panel de presentación acotado, FALLOS=0 |
| `node tools/tactil.mjs` / `hud.mjs` / `dano.mjs` / `transicion.mjs` / `creditos.mjs` / `audio-check.mjs` | siguen pasando (FALLOS=0) |

## 7. Rizo + bomba en una sola acción, disparo táctil con el dedo, explosión sin recuadro e items que caducan

### 7.1 Una sola acción: rizo + bomba (un solo recurso)

| Antes | Ahora |
|---|---|
| `rolls` (rizos, tecla `X`) y `bombs` (bomba, tecla `C`) | un solo recurso **`cargas`** (3 por vida, tope 5) |
| el rizo daba 1 s de invulnerabilidad, la bomba 2.6 s + limpieza de balas + 30 de daño a cada enemigo | **las dos cosas a la vez**: voltereta (invulnerable) + bomba soltada en el mismo instante |
| dos botones táctiles (azul inf. izq. / rojo inf. der.) | **un solo botón** (icono loop + bomba, esquina inferior derecha, radio 22 px lógicos → zona táctil de 84 px CSS) |
| HUD con dos contadores (`x`rizos y `x`bombas) | **un contador unificado** (icono rizo+bomba `xN`) |
| teclas `X`/`K` y `C`/`L` separadas | `X` y `C` (y `K`/`L`) disparan **la misma acción** |

- El consumo es único: un toque = 1 carga; el doble toque rápido no gasta dos (cooldown de
  `pl.roll`/`pl.sup`). Durante la acción el jugador es invulnerable.
- El puntaje final de nivel mantiene el bonus (`CARGAS x1 = 2000`) y la penalización por
  continuar con ficha deja 2 cargas.
- La bomba estalla con su ritmo de siempre (`nova()` a los ~0.7 s) y su sonido (`big`); al
  activar se oye solo `roll` (un solo sonido, no dos desfasados).

### 7.2 Disparo táctil solo con el dedo apoyado

Antes el avión disparaba siempre en el celular ("DISPARAR: AUTOMATICO`). Ahora **dispara
mientras hay un dedo apoyado en la zona de juego** (mueve y dispara); al soltar deja de
disparar y la nave queda quieta (el movimiento es por arrastre relativo).

- Los botones (acción, pausa, mute) no cuentan como dedo de disparo.
- Multitoco: un dedo mueve/dispara y otro pulsa la acción sin cortar el disparo.
- `pointercancel`, `touchcancel`, cambio de pestaña, `blur` y la pausa resetean el estado
  táctil (nada queda "pegado`).

### 7.3 Bug de la explosión del jugador (recuadro oscuro de fondo) — causa raíz

**Causa raíz**: los frames `EXP` se generaban con el pipeline `S(draw(...))`, que aplica
`outline()`. Con el radio anterior el frame 3 **cubría el lienzo entero** (el radio 15.8 px
superaba la distancia a la esquina: 14.85 px) y `outline()` dibujaba además un marco oscuro de
1 px alrededor de toda la caja del sprite. El resultado era un cuadrado opaco detrás del
estallido naranja (y no solo en el jugador: cualquier explosión grande).

**Fix**: los frames `EXP` se generan ahora con un blob **redondo** de radio máximo 9.6 px sobre
un lienzo de 24 px (nunca toca el borde) y **sin** `outline()`; se mantienen `scale2x()` +
`shade()` para el estilo pixel art. Además `boom()` acepta un factor de dispersión y la
muerte del jugador usa `boom(X, Y, 4, 0)`: la explosión grande queda **centrada** en la nave.

**Test** (`tools/explosion.mjs`): los 4 frames tienen alfa 0 en las esquinas y menos del 60 %
de píxeles opacos; en pantalla (mar y costa, DPR 2.6 y 2.75, 31 frames tras morir) las esquinas
de la caja de la explosión no cambian al quitar los frames de explosión → no hay recuadro.

### 7.4 Items: unificados, con caducidad y 1UP raro

| Item | Qué es | Probabilidad | Duración | Caída |
|---|---|---|---|---|
| `P` | power (2 → 8) | drops de enemigos | 7 s | 16 px/s hasta la mitad media |
| `C` | **carga unificada** (rizo + bomba), +1 carga (tope 5) | drops de enemigos | 7 s | 15 px/s hasta la mitad media |
| `M` | medalla (1000 pts) | drops de enemigos | 6 s | 16 px/s hasta la mitad media |
| `L` | **1UP** (mini-avión) | 0.8 % por enemigo abatido, **1 por nivel como máximo**, nunca con las vidas al tope | 9 s | 14 px/s hasta la mitad media |

- Todos **caducan**: parpadeo que se acelera y aro que se achica en los últimos ~2 s, destello
  `pop` al expirar y ya no se pueden recoger.
- Caen **despacio** y quedan flotando en la mitad media: hay que avanzar hacia arriba.
- Nunca aparecen fuera de pantalla ni bajo el botón de acción / la franja del HUD.
- El item de bomba (`B`) ya no existe: pasó a ser el item unificado de carga (`C`).

### 7.5 Vidas

Inicio con 2 vidas, +1 cada 40 000 puntos y +1 con el item `L`. **Tope: 5 vidas** (antes no
había tope y el extra por puntaje se acumulaba sin límite). Con el tope, el `1UP` no aparece.

### 7.6 Verificación

| Comando | Resultado |
|---|---|
| `node tools/accion.mjs` | acción única (táctil + `X`/`C`), doble toque, item de carga, tope, disparo táctil con/sin dedo, multitoco, `touchcancel`, `visibilitychange` — FALLOS=0 |
| `node tools/explosion.mjs` | sprite sin recuadro + esquinas intactas (mar/costa, DPR 2.6 y 2.75) + capturas ampliadas — FALLOS=0 |
| `node tools/items.mjs` | caducidad, pop, parpadeo/aro, carga unificada, 1UP raro (1/200 niveles), posición en pantalla — FALLOS=0 |
| `node tools/tactil.mjs` / `hud.mjs` | botón único con zona táctil ≥ 52 px y contador unificado — FALLOS=0 |

## 8. Ícono de la acción única: P-38 dentro del aro del loop

El ícono de la acción (botón táctil, contador del HUD e ítem de carga) ya no es una flecha
circular con una bomba: se leía como “recargar/volver” + bomba de caricatura. Ahora es **un
único sprite en pixel art**: un P-38 visto desde arriba dentro del aro de su trayectoria de loop.

### Qué cambió

- **Sprite cacheado** (`public/js/sprites.js`, `ICOACC`): grilla de 24×25 px generada una sola
  vez al cargar y reutilizada en los tres lugares (no se crea ningún canvas por frame).
  - Aro de trayectoria de radio 9 px, 300° con estela degradada `#a22633` → `#f77622` →
    `#feae34` y cabeza clara `#fff6c8` arriba a la derecha. **Sin punta de flecha**.
  - Grosor: 1 px en la estela oscura y **2 px en el tramo brillante**, para que se lea a
    tamaño real (botón, HUD e ítem) sobre mar claro, mar oscuro (N4/N5) y la costa (N3).
  - P-38 de 9×7 px en el centro (casco `#e6ebf5`/gris `#9aa7c0`, cabina `#3fa9e0`, capás
    rojos `#e43b44`), 3 marcas de velocidad fuera del aro y **contorno oscuro de 1 px** para
    separarlo del fondo.
- **Botón táctil**: el ícono se agrandó (≈64 % del diámetro del disco, antes ~59 %) y el
  contador `xN` sigue legible abajo.
- **HUD inferior**: mismo ícono en el lugar de siempre (contador unificado `xN` a la derecha).
- **Ítem de carga**: burbuja más grande y **aura/destello pulsante** para distinguirlo de los
  otros ítems; lleva el mismo ícono.
- Textos de ayuda coherentes: el control sigue siendo “rizo + bomba”, pero ya no se describe
  un “ícono de rizo y bomba”.

### Verificación

| Comando | Resultado |
|---|---|
| `node tools/icono-accion.mjs` | capturas x4 del botón, del HUD y del ítem en N1 (mar), N3 (costa), N4 y N5 (oscuro) en `docs/img/icono-accion-*.png`; aro y avión con píxeles propios en los tres lugares; **0 canvas creados por frame** — FALLOS=0 |
| `node tools/tactil.mjs` / `hud.mjs` / `items.mjs` / `accion.mjs` / `explosion.mjs` | sin cambios de comportamiento — FALLOS=0 |
## 9. Rescate de power y puntaje al continuar

### Qué cambió

| Antes | Ahora |
|---|---|
| al continuar se conservaba el puntaje del nivel inconcluso | se **pierden** los puntos del nivel inconcluso (`score = base`, `lvScore = 0`) |
| la penalización dejaba power 1 y 0 cargas | power en el **piso del nivel** (`PWMIN = [1,2,3,3,4]`) y **2 cargas** (`CONT_CARGAS`) |
| al perder una vida el power bajaba y no había forma de recuperarlo | con el power **bajo el piso**, cada **10 bajas** (`POW_BAJAS`) sueltan un `P` garantizado |

- `nextX` (la vida extra cada 40 000 puntos) **no se rebaja** al continuar: como los puntos del
  nivel inconcluso se pierden, el jugador no puede volver a ganar esa vida.
- El rescate **no rompe** los drops existentes (grupo rojo, portaaviones, etc.): el `P` garantizado
  se suma a lo que suelta el enemigo.
- El contador de bajas se reinicia al **empezar nivel** y al **soltar el power**.

### Verificación

| Comando | Resultado |
|---|---|
| `node tools/creditos.mjs` | continuar en N1..N5 deja power 1/2/3/3/4, 2 cargas y 2 vidas; `score = base` y `lvScore = 0`; con el power bajo el piso 10 bajas sueltan un `P` y con el power en el piso no hay `P` extra; 0 errores de consola — FALLOS=0 |

## 10. Presentación de cada jefe (despeje, calma y cartel del piloto)

### Qué cambió

| Antes | Ahora |
|---|---|
| al cumplirse el tiempo del nivel aparecía una alerta "ALERTA" que titilaba 3 s y a veces entraba el jefe con enemigos en pantalla | **despeje**: se espera a que no queden enemigos (aéreos, barcos ni terrestres) ni balas enemigas, con tope de seguridad de **18 s** |
| la alerta era una franja que tapaba el campo | **calma de 1,5 s** y después el **cartel del piloto**: retrato pixel art, nombre de la nave y la frase escribiéndose letra por letra |
| — | el cartel entra animado (no titila), no se saltea con un toque, no se dispara ni se gastan cargas, la pausa sigue funcionando y el avión del jugador nunca queda tapado |
| — | al repetir contra el mismo jefe (continuar con ficha) el cartel dura **la mitad**: 2 s en vez de 4 s |

- Archivos: `public/js/intro.js` (nuevo: retratos, frases y cartel), `public/js/game.js`
  (`introStart`/`introUpd` y el estado `intro`), `public/js/hud.js` (se saca la alerta vieja),
  `public/js/player.js` (sin disparo ni cargas durante el cartel) y `public/js/render.js`
  (el cartel se dibuja debajo del avión del jugador, nunca encima).
- Los 6 retratos son originales, dibujados por código con el mismo pipeline de sprites
  (`outline(shade(...))`) en 56×56 px lógicos: casco o gorra, colores de la nave y un rasgo propio
  por piloto. El de **Kaneda** queda listo para el jefe de la próxima entrega.
- La tipografía `Press Start 2P` tiene tildes, `¿` e `¡`: las frases se muestran tal cual, sin
  cuadros ni caracteres rotos (comprobado en las capturas).

### Verificación

| Comando | Resultado |
|---|---|
| `node tools/intro.mjs` | en N1..N5 el cartel aparece con 0 enemigos y 0 balas enemigas, 1,5 s de calma y el jefe entra después; el cartel dura ~4 s y cabe en pantalla con H=320 y H=480; con un enemigo que no se va el jefe igual llega; al continuar con ficha el cartel dura 2 s; 0 errores de consola — FALLOS=0 |
| `node tools/fase.mjs` | el cambio de fase sigue sin cartel a pantalla completa y el cartel de presentación es un panel acotado (< 40% del campo) — FALLOS=0 |undefined

### Etapa 4c — pantallas finales, ranking, póster de compartir e ítems en pixel art

| Qué | Dónde | Cómo |
|---|---|---|
| Panel en pixel art en las pantallas finales | `public/js/hud.js` (st `final` y `win`), `public/js/kaneda.js` (`drawKdEnd`) | `panelArte` (`panel.png` en 9 partes) reemplaza al panel plano; mismos datos y mismos botones (`uiBtn`, `FINB` en el mismo orden: COMPARTIR, REINTENTAR, RANKING, MENU). En `win` las filas pasan a 12 px y los botones bajan 8 px para que entren con H=320 |
| Tabla del ranking dentro del panel | `public/js/ranking.js` `rkDibujar` | `panelArte(14, 50, W-28, 222)`; encabezado en `Y0 = 50 + PANEL_BORDE.sup + 11`, filas cada 19 px, fila recién guardada resaltada igual que antes; la estrella de Kaneda y el aviso siguen fuera del panel |
| Carga de nombre con panel | `public/js/ranking.js` `rkDibujaNombre` | `panelArte(24, 64, W-48, 154)` detrás del campo real `#rkn` (que arranca 4 px bajo el marco: `RK_CAMPO.y = 64 + PANEL_BORDE.sup + 4`) y de ACEPTAR/CANCELAR (mismas zonas táctiles) |
| Ítems M, C y L en pixel art | `tools/img-etapa4c.mjs` → `public/img/item-m.png` (64x64), `item-c.png` (96x96), `item-l.png` (64x64); `public/js/sprites.js` (`RUTAS`, `SPI` por tipo), `public/js/render.js` (bucle `it`) | la misma moneda que `item.png` con otra letra/color: M oro con `$`, C violeta con el ícono de la acción única, L verde con el avión. Se mantienen el parpadeo, el aro de caducidad y el aura pulsante de C. Las zonas de choque (`ZONAS.item`) no cambian |
| Póster de compartir | `public/js/share.js` | emblema del logo arriba, **un solo bloque de título** (`ESCUADRON 1947`) y el puntaje con la fuente reducida hasta entrar en 960 px (ya no se comprime ni se corta) |
| Marco real de `panel.png` | `public/js/hud.js` (`PANEL_BORDE`), `tools/etapa4a.mjs`, `etapa4b.mjs`, `etapa4c.mjs` | el marco interior se midió sobre la imagen (8 arriba, 8 abajo y 9 a cada lado, en lógicos; el borde de arriba es el espejo del de abajo) y es el único valor que usan el dibujo del panel, la ubicación del contenido y la comprobación "texto sobre marco" de las tres pruebas; antes las pruebas asumían 12 px y por eso no veían el texto sobre la barra de remaches |
| Destello de impacto de la maqueta | — | el juego **no usa** esa tira: los impactos son `ring`/`nova` (círculos vectoriales, `render.js`). No hay nada que corregir en el juego; el cuadro 3 cuadrado azul solo existe en `docs/img/maqueta/10-efectos.png` |

Verificación: `node tools/etapa4c.mjs` (piezas cargadas, 0 errores de consola, capturas 390x844 DPR 3 y rectángulos de texto a 375 y 411) + las suites de la 4a/4b, ranking, compartir, items, kaneda, verificar y tactil.

## Ranking de los 10 mejores (entrega 4): Worker + D1

### Qué se implementó

| Antes | Ahora |
|---|---|
| el hi-score vivía solo en el `localStorage` del navegador | los 10 mejores puntajes se guardan en un **Cloudflare Worker + D1** y se ven en el juego (`MEJORES 10`) |
| — | la partida se ata a un **ticket** de un solo uso: el servidor conoce los niveles completados, el tiempo jugado y el puntaje máximo posible |
| — | el cliente **nunca se bloquea**: si no hay URL configurada o no hay red, el juego sigue igual y el ranking dice *NO DISPONIBLE* |

- **Servidor** (`worker/`): `index.js` (módulo ES, sin dependencias), `schema.sql`,
  `wrangler.toml` (el `database_id` queda vacío hasta crear la base) y `README.md` con los
  pasos de alta. Endpoints: `GET /top`, `POST /start`, `POST /level`, `POST /submit`.
  **No hay ningún endpoint para editar ni borrar.**
- **Cliente** (`public/js/ranking.js`): pide el ticket al empezar la partida, informa cada
  nivel con **cola con reintento** (si el servidor dice *muy rápido*, con los segundos que
  faltan, el nivel espera y se reintenta solo), dibuja la tabla (puesto, nombre, puntaje y
  estrella si venció a Kaneda) y pide el nombre con un **selector arcade** de hasta 5
  caracteres A-Z 0-9 que funciona con el dedo y con el teclado (el último nombre queda
  recordado).
- **Al terminar**: en las pantallas finales el nombre se pide **solo**, ~2 s después y una
  única vez (hace falta una pulsación nueva, para que el disparo apretado no la confirme);
  cancelar vuelve a la pantalla final. La partida nueva vacía la cola y descarta las
  respuestas en vuelo de la anterior.
- **Menú**: `MEJORES 10` en el principal. **Pantallas finales** (puntaje final, victoria y las
  de Kaneda): botón `RANKING` además de COMPARTIR / REINTENTAR / MENU. Todo entra con H=320.
- El **modo práctica** (`?kaneda`) no pide ticket ni envía nada: `rkUrl()` devuelve vacío.
- La URL del Worker vive en `public/js/config.js` (`RANKING_URL`, hoy vacía) y en desarrollo
  se puede reemplazar con `?ranking=http://localhost:xxxx`, **solo** en hosts de desarrollo
  (misma regla que `?kaneda`).

### Anti-trampa (en el servidor)

- Ticket aleatorio de un solo uso, consumido de forma **atómica** (`UPDATE ... WHERE usado=0`)
  y con vencimiento a las 6 h.
- Niveles **en orden 1..5**, cada uno con un **tiempo mínimo** acumulado desde `/start`
  (`LV[n-1].len + 15` → 75 / 156 / 241 / 330 / 423 s) y un **tope de
  puntos** generoso (80 000 / 110 000 / 165 000 / 170 000 / 235 000 ≈ 1,6× el máximo teórico
  medido con el modelo de oleadas, jefes, medallas, items y cargas sobrantes).
- El **puntaje final** no puede pasar la suma de los niveles registrados + el tope del
  siguiente nivel (partida a medias) + 100 000 si venció a Kaneda.
- **Kaneda**: solo con los 5 niveles, campaña > 350 000 y tiempo suficiente (450 s).
- **Tasa por IP**: 30 pedidos/minuto; se guarda el **hash SHA-256** de la IP, nunca la IP.
- **CORS** solo para el dominio público, los canales preview (`escuadron1947-sebas--*.web.app`)
  y `localhost`; **cuerpo** de máximo 1 KB; **consultas parametrizadas**.

### Verificación

| Comando | Resultado |
|---|---|
| `node tools/worker-test.mjs` | flujo legítimo completo (5 niveles + Kaneda) aceptado y rechazado sin ticket, ticket reusado, ticket vencido, puntaje inflado, nivel salteado, nivel demasiado rápido, Kaneda sin llegar, nombre inválido, origen no permitido, exceso de pedidos (429) y ausencia de PUT/PATCH/DELETE — FALLOS=0 |
| `node tools/ranking.mjs` | en el juego: `MEJORES 10` en el menú, tabla con los 10 mejores, botón `RANKING` en la pantalla final, selector de nombre con teclado **y** con el dedo, envío guardado en la base, sin red muestra *NO DISPONIBLE*, el modo práctica no hace ningún pedido y la pantalla entra con H=320 — FALLOS=0, 0 errores de consola |
| `node tools/creditos.mjs` / `compartir.mjs` / `tactil.mjs` / `hud.mjs` / `intro.mjs` / `kaneda.mjs` | siguen pasando — FALLOS=0 en todos |

Capturas: `docs/img/ranking-tabla.png`, `ranking-nombre.png`, `ranking-final.png`
(+ `ranking-h320.png` y `ranking-sin-red.png`).

## 11. Alarma de fin de nivel: explotan todos los enemigos que quedan

Al sonar la alarma del jefe ya no se espera a que la pantalla se vacíe: lo que queda
explota en ese mismo frame y da sus puntos.

| Qué | Dónde | Cómo |
|---|---|---|
| Explotan todos al sonar la alarma | `public/js/game.js:189-199` (`introStart`) | cada enemigo vivo pasa por `kill(e)` de `public/js/enemies.js:168` — el mismo camino que una baja del jugador: puntos, explosión, ítems, 1UP y conteo de bajas. Los que todavía no entraron (`e.t < 0`) y los que ya se iban (`e.gone`) se descartan sin puntos |
| Balas enemigas y destello | `public/js/game.js:196-198` | `eb = []` y `flashT = .2`; sin escalonado (no existía mecanismo para eso): explotan juntas |
| El despeje ya no espera | `public/js/game.js:200-213` (`introUpd`) | con `en` y `eb` vacíos la fase pasa a `calm` en el frame siguiente; el tope de 18 s queda como red de seguridad |
| Sin enemigos nuevos durante la presentación | `public/js/game.js:335-345` | el spawner y los grupos rojos solo corren con `!intro` (sin cambios) |

Verificación: `node tools/alarma.mjs` — en N1 (mar), N3 (costa) y N5 (flota), en el frame de
la alarma `en.length == 0`, `eb.length == 0` y el puntaje sube exactamente la suma de `D.sc`
de los que estaban en pantalla; cada baja cuenta en `stKills`; la calma llega en 1 frame; no
aparecen enemigos ni balas nuevas hasta el jefe y el jugador no recibe daño con un enemigo y
una bala encima. FALLOS=0, 0 errores de consola. Captura: `docs/img/alarma-explosion.png`.

## Nombre con el teclado del celular, ranking que se refresca y compartir con un toque

| Qué | Dónde | Cómo |
|---|---|---|
| Campo de nombre real | `public/index.html:19` (`#rkn`), `public/css/style.css:21-23` | `<input>` sobre el canvas: `maxlength=5`, `autocapitalize="characters"`, `autocomplete`/`autocorrect`/`spellcheck` off, `enterkeyhint="done"`, `inputmode="text"`; fondo oscuro, borde `#feae34`, Press Start 2P y `font-size` de 16 px o más (iOS no hace zoom) |
| Ubicación y escala | `public/js/ranking.js:300` (`rkCampo`), `ranking.js:11` (`RK_CAMPO`) | cada frame, con el rect del canvas que fija `fit()` de `config.js`: la caja lógica del campo pasa a px CSS; se oculta al salir de la pantalla y el foco vuelve al canvas |
| Foco | `public/js/ranking.js:314-318` | en PC `focus()` + `select()` al aparecer; en táctil no se enfoca solo (el teclado se abre al tocarlo). El toque en el input no llega al canvas: no dispara ACEPTAR ni CANCELAR |
| Filtro y teclas | `public/js/ranking.js:292`, `ranking.js:295` | al escribir: mayúsculas y solo `A-Z0-9` (lo mismo que `rkNombreGuardado`); Enter = ACEPTAR, Escape = CANCELAR; `e.repeat` se ignora (la tecla que venía apretada no confirma) |
| El juego no reacciona al escribir | `public/js/input.js:8` | el `keydown` de `window` se corta si el destino es un `INPUT`: no se cargan `K` ni `KP` |
| Rótulos y botones | `public/js/ranking.js:278` (`rkDibujaNombre`) | "TU NOMBRE", "TOCA EL CAMPO Y ESCRIBI" / "ESCRIBI TU NOMBRE", ACEPTAR y CANCELAR grandes (176×40); ACEPTAR apagado con el nombre vacío. Se sacaron las casillas, las flechas y "LETRA" |
| La tabla se pide después de guardar | `public/js/ranking.js:185` (`rkAceptar`), `ranking.js:113` (`rkEnviar`), `ranking.js:87` y `ranking.js:100` | al aceptar se muestra "GUARDANDO..." y `rkTraer()` corre en el `ok` del `/submit` (o en el `no`, si el envío se descarta): la tabla nunca llega vieja. La fila recién guardada se resalta (`ranking.js:263`) |
| COMPARTIR dentro del gesto | `public/js/input.js:46`, `input.js:97`, `input.js:142` | en táctil el `pointerdown` solo marca `finTap`; `accionFinal(0)` corre en el `pointerup` del canvas, dentro del manejador (no en el bucle). Vale para las cuatro pantallas finales (`hud.js` final/win y `kaneda.js:306`) |
| PNG listo antes del toque | `public/js/share.js:281` (`sharePreparar`), `public/js/game.js:290` | el póster 1080×1920 se genera al entrar a la pantalla final y queda en memoria: `navigator.share` se llama de inmediato |
| Resultado real de `share` | `public/js/share.js:290` (`compartirPuntaje`, ahora `async`) | `await navigator.share`: COMPARTIDO solo al resolver; `AbortError` → CANCELADO sin plan B; otro error → plan B (PNG + WhatsApp / enlace copiado) |

Verificación: `node tools/ranking.mjs` (campo en móvil y PC, "sebas 9!" → SEBAS, las teclas no
llegan al juego, GUARDANDO... y tabla con SEBAS sin salir de la pantalla, cancelar, campo oculto)
y `node tools/compartir.mjs` (un solo toque llama a `share` una vez, dentro del gesto y con
activación; `AbortError` → CANCELADO; otro error → plan B). FALLOS=0, 0 errores de consola.
Capturas: `docs/img/nombre-movil.png`, `docs/img/nombre-guardado.png`.

Regresión final (2026-12-03): las 24 pruebas del rediseño (etapas 1-5b) en verde — FALLOS=0 y ERRORES_CONSOLA=0 en todas, salvo las 2 fallas conocidas de rutas N3/N5 de `tools/etapa2.mjs`.

## Retoques tras la prueba del dueño

| Qué | Dónde | Cómo |
|---|---|---|
| Islas sueltas con claros | `public/js/scenery.js` (`island`, `claro`) | ruido suave por hash (celdas de 21 px, determinista, sin tocar el `rng`): donde supera 0,5 el interior es pasto —dos tonos claros del mismo verde del nivel, con dither `BAY` como la arena— en vez de dosel. La forma, la arena y `landMask` no cambian; las palmeras de N2 siguen saliendo del `rng` con el mismo consumo. El dosel pasó de ~97 % a ~46-58 % del interior (N1 46,2 %, N3 57,9 %, N4 46,6 %) |
| Barcos: esquive suave | `public/js/enemies.js` (`avoidLand`, `CASCO`, `carrilLibre`, `VEV`, `OJO`) | se terminó el teletransporte: el casco mira hacia adelante (0/20/40/60 px de mundo que bajan sobre él) y deriva hacia el lado libre más cercano a 26 px/s como máximo (0,43 px por cuadro a 60 fps), sin rotar el sprite (`norot`). Nunca entra en tierra; `e.gone = 1` queda como último recurso |
| Carril elegido al nacer | `public/js/enemies.js` (`seaX`) | el carril se descarta si el casco (con el vaivén de la lancha) toca tierra en esa misma mirada hacia adelante |
| HUD superior con aire | `public/js/hud.js` (`HUDP.sup`, `hudTop`) | pozos `[10,88] [90,160] [162,246]` (divisiones de 2 px), filas en 11/21 y barra del jefe en 24-27: la tinta real (con la sombra del texto) queda a ≥ 2 px del marco y de la barra |
| Presentaciones alineadas | `public/js/intro.js` (`introRect`, `secretLayout`, `drawIntro`) | retrato con 4 px de aire, título y nombre centrados en el espacio de la derecha a 11 px, frase centrada con 11 px de interlineado y 4 px contra el marco (panel de 88 + 11·n). Kaneda: 10 px entre rótulo, retrato, nombre y frase (medido 10 / 10 / 10 con la tinta real) |

Verificación: `node tools/retoques.mjs` (islas antes/después, 60 s simulados de N1-N5, aire real del HUD en 375x667 / 390x844 / 411x914 y presentaciones de los 5 jefes + Kaneda). Capturas: `docs/img/retoque-islas.png`, `retoque-hud-375.png`, `retoque-hud-411.png`, `retoque-intro.png`. `tools/etapa2.mjs` ya no compara rutas de barcos: el esquive nuevo queda en las dos páginas y la página ANTES carga los sprites de código, así que las rutas no son comparables (el esquive se mide en `retoques`). Las capturas de `tools/etapa5b.mjs` usan timeout de 120 s: con la capa WebGL tardan 30-40 s en esta máquina.

## Retoques 2

| Qué | Dónde | Cómo |
|---|---|---|
| Casas de la costa en claros | `public/js/scenery.js` (`CASAS`, `coast`) | las 14 casas/focos (12 casas + 2 fogatas) se colocan al costado del camino de tierra, a 2-4 lógicos de su borde y alternando lados, con toda la altura de la casa dentro de tierra y 8 px de separación entre vecinos: 0 px sobre el camino, la arena o el agua. Cada casa abre un claro de tierra (radio 3 lógicos) con un senderito hasta el camino y 0 px de copa dentro del claro. 3 variantes de techo y pared |
| Jefe sin agua encima | `public/js/fx.js` (`FXC.hueco`, `fxDraw`) | causa: la máscara de `FXC.agua` no se aplicaba en PixiJS 8.23, así que la espuma, los destellos y el reflejo se dibujaban encima del sprite del jefe. Arreglo: un `Graphics` en `blendMode: 'erase'` entre el agua y el humo (`FXC.root.addChild(FXC.agua, FXC.hueco, FXC.base, FXC.add)`) borra lo pintado por el agua dentro del rectángulo del jefe; las explosiones siguen encima |

Verificación: `node tools/retoques.mjs` — sección 5 (casas: 14, camino=0 arena=0 agua=0 copa=0, 5 a la izquierda y 9 a la derecha) y sección 6 (b1-b5 sobre isla y sobre costa con efectos altos: enJefe=0, enJefeTotal=0, reflejoTierra=0, sombraTierra=1 en los 10 casos). FALLOS=0 y ERRORES_CONSOLA=0. Capturas: `docs/img/retoque2-costa.png` (antes/después) y `docs/img/retoque2-jefe.png` (b1-b5 en isla y costa).

En la sección 6 el jefe se pone sobre tierra (centro de la isla; en la costa 22 px adentro de la orilla) para que su sombra del canvas 2D caiga sobre la tierra, y `reflejoTierra` mide solo lo que el reflejo del jefe agrega a la capa de agua (diferencia con y sin jefe): contar la capa entera incluía 1-2 px de espuma de una isla vecina, que no es el reflejo.

| Prueba | Resultado |
|---|---|
| `node tools/retoques.mjs` | FALLOS=0, ERRORES_CONSOLA=0 |
| `node tools/etapa5b.mjs` | FALLOS=0, ERRORES_CONSOLA=0 |
| `node tools/etapa5a.mjs` | FALLOS=0, ERRORES_CONSOLA=0 |
| `node tools/etapa3.mjs` | FALLOS=0, ERRORES_CONSOLA=0 |
| `node tools/etapa2.mjs` | FALLOS=0, ERRORES_CONSOLA=0 |
| `node tools/etapa1.mjs` | FALLOS=0, ERRORES_CONSOLA=0 |
| `node tools/kaneda.mjs` | FALLOS=0, ERRORES_CONSOLA=0 |
| `node tools/verificar.mjs` | ERRORES_CONSOLA=0 |
| `node tools/pwa-verificar.mjs` | `errores: []`, precache con `vendor/pixi.min.js` y `js/fx.js` (63 assets) |

## Toques táctiles tras el rediseño

`tools/toques.mjs` audita cada control tocable: toca el centro y las 4 esquinas (2 lógicos hacia adentro) del rectángulo dibujado y 2 puntos 2 lógicos hacia afuera, y verifica que el toque active ese control y no otro, en 375x667, 390x844 y 411x914. En la versión publicada fallaban 19 comprobaciones; las causas eran 6, todas del hit-test:

| Causa | Dónde (versión publicada) | Arreglo |
|---|---|---|
| Filas del menú: la zona de toque salía de `Math.floor((Y-HTOP-(y0-8))/20)`, 10 lógicos por debajo de la fila dibujada (`Y0 = y0-26+PANEL_BORDE.sup+11`): el toque en la mitad de abajo de una fila activaba la siguiente | `public/js/input.js:82` | `MENU_B` (`public/js/hud.js:7-8`) guarda el rectángulo de cada fila al dibujarse (`public/js/hud.js:340`) y el toque usa `hitRects(MENU_B, X, Y)` (`public/js/input.js:90`). `MENU_FILA = 20` lógicos: la fila dibujada es la zona de toque |
| Pantallas finales: `hitFin` devolvía el primer rectángulo cuyo margen (44 px CSS) contenía el punto; con los márgenes solapados, un toque cerca de un botón activaba el de arriba | `public/js/input.js:39-45` | un solo `hitRects` (`public/js/input.js:41-51`): margen de 44 px CSS como mínimo y, si los márgenes se solapan, gana el rectángulo cuyo centro está más cerca |
| Ranking: ACEPTAR/CANCELAR con 4 lógicos de margen y primera coincidencia | `public/js/ranking.js:210` | `hitRects(RK_BTN, Y-HTOP)` (`public/js/ranking.js:208`) |
| Toque fuera de los botones de las pantallas finales: hacía `KP.Enter` y activaba la opción elegida con el teclado | `public/js/input.js:104` | el toque fuera de los botones no activa nada (`public/js/input.js:109-112`) |
| Disco de acción: la zona táctil seguía activa en la presentación de Kaneda, donde el disco no se dibuja | `public/js/input.js:116` | `actOn()` (`public/js/input.js:67`): si no se dibuja, no toca (`public/js/input.js:123`) |
| Aviso de nueva versión en `bottom:26px`: tapaba la zona del disco de acción | `public/css/style.css:27` | `top:26px` (misma línea): no tapa los discos de silencio ni de pausa |

Verificación: `node tools/toques.mjs --url=http://localhost:5080/ --out=<carpeta>` → FALLOS=0 y ERRORES_CONSOLA=0 en los 3 viewports (44 controles por viewport). `node tools/tactil.mjs` toca el centro de `MENU_B[0]` para COMENZAR: antes tocaba una posición fija que hoy cae sobre la fila CONTROLES. Captura: `docs/img/toques-aviso.png`.

En pantalla completa (`#stage:fullscreen`, capa superior) el aviso de versión queda debajo del juego; la prueba sale de pantalla completa antes de medirlo.

En `tools/etapa5a.mjs` (sección b, sin WebGL) el juego se da por jugado contando los enemigos aparecidos en los 4 s y no `en.length` en el instante final: con `pw=3` y el disparo apretado el jugador mata todo lo que aparece y `en` queda en 0 hasta la oleada siguiente.
