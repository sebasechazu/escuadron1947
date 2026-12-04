# Estilo gráfico — Escuadrón 1947

**Propósito.** Una sola frase: *todo* el juego se ve como el avión del jugador.
Hoy conviven dos estilos: el avión (32 bits: curvas, degradados, luz pintada) y todo
lo demás (8 bits: rectángulos, colores planos, contorno de 1 px, Press Start 2P).
Este documento fija el estilo de destino, el inventario completo de lo que hay
**hoy** con su veredicto, y el plan por etapas para rehacerlo.

**Cómo se lee este documento.** Cada regla tiene un *modo de comprobación*
objetivo: alguien (Claude o Mavis) tiene que poder decir "esto es viejo y no
cumple" mirando el archivo y la línea, sin opinar. La columna *Hoy* dice si el
elemento **ya cumple** la regla o **no**.

- Hoja visual: docs/img/estilo-inventario.png (generada por tools/inventario.mjs).
- Regenerarla: npx serve public -l 5055 + node tools/inventario.mjs.
- Muestra 32 bits (antes/después de las 5 piezas, sin tocar el juego):
  docs/img/muestra-32bits.png (generada por tools/muestra32.mjs).

---

## 0. La referencia: el avión del jugador

public/js/sprites.js:95 — playerFrame(bk). Es el único sprite del juego que
no es pixel-art:

| Rasgo | Dónde | Cómo se ve |
|---|---|---|
| Se dibuja a 4x y se reduce con suavizado | sprites.js:97 (g.scale(K,K), K=4), sprites.js:250 (o.sc=4), render.js:120 (imageSmoothingEnabled = true) | Bordes limpios, no bloques |
| Silueta con curvas | sprites.js:129-133 (ala, quadraticCurveTo), sprites.js:145 (estabilizador, roundRect), sprites.js:157 y 207-209 (fuselaje), sprites.js:163-231 (ellipse en cabinas y toberas) |Ala con curvas, no escalera de píxeles |
| Volumen con degradados | sprites.js:103 met() (metal horizontal, 3 paradas), sprites.js:110 vg() (vertical, 3 paradas), sprites.js:217 (cabina) | Superficies con luz |
| Luz en una sola dirección | sprites.js:117-126 (line() en rgba(30,38,56,.55)), sprites.js:238-246 (sombreado por inclinación con source-atop) | Claro arriba-izquierda, oscuro abajo-derecha |
| Sin contorno de 1 px | sprites.js:247-252 (8 direcciones de sombra desplazada, 1.6 px) | Separación por sombra proyectada |
| Paleta metálica fría + acentos | #f4f8fe #c6cfdc #6e7a90 (metal), #78d6f4 #1a4c7c (cabina), #e43b44 (acento), #2b4c9a #ffe478 (insignia) | Mismo criterio que el resto del juego |
| Animación por deformación | sprites.js:252 (7 sprites por inclinación), sprites.js:101 (encogimiento por giro), render.js:117-120 (pc = cos(u*PI*2) en el roll) | Movimiento continuo, sin tween de frames |

**Regla de oro:** si un elemento no se parece al avión, está viejo. No vale
"es arcade": vale *el mismo*.

---

## 1. Reglas de estilo verificables

Criterio de estados: **CUMPLE** (ya lo cumple) · **MIXTO** (parte sí, parte no) ·
**VIEJO** (no lo cumple).

### R1 — Resolución de trabajo y escala
Cada sprite se genera a **Nx su tamaño lógico** y se reduce a pantalla con
suavizado. Hoy: el jugador usa 4x (sprites.js:97, sprites.js:250). El resto del
juego usa imageSmoothingEnabled = false global (config.js:11, config.js:19) y
sprites ya pixelados.
**Comprobación:** grep -n "imageSmoothingEnabled" public/js/ → solo render.js:120
(jugador) lo activa.
**Hoy: MIXTO** — el jugador y las 20 piezas de las etapas 1 y 2 (`public/img/`, PNG a 4x) cumplen la resolución; se dibujan sin suavizado por ser pixel art (salvo el jugador, render.js:120). El escenario ya está (etapa 3) y el HUD, el título y los menús usan las piezas de la etapa 4a. Las presentaciones de jefes y la de Kaneda ya usan los retratos de la maqueta (etapa 4b). La pantalla final, la de victoria, la de fin de duelo, la tabla del ranking, la carga de nombre y el póster ya usan las piezas de la maqueta (etapa 4c).

### R2 — Silueta con curvas, nunca rectángulos
La silueta externa de una pieza se construye con quadraticCurveTo, bezierCurveTo
o ellipse. Los fillRect solo para detalles internos.
**Comprobación:** en la función que dibuja el sprite, si el contorno exterior son
fillRect, está VIEJO.
**Hoy: VIEJO** — sprites.js:34 (draw()) construye todos los enemigos, barcos,
torretas y jefes con fillRect; sprites.js:25 (spr()) con filas de caracteres.
Solo el jugador y el retrato secreto usan volumen real.

### R3 — Volumen con degradados (mínimo 2 por pieza, 3 paradas)
Ninguna superficie grande queda en color plano. El jugador: met() metal
(sprites.js:103), vg() vertical (sprites.js:110), cabina (sprites.js:217).
**Comprobación:** contar createLinearGradient / createRadialGradient en la
función del sprite; 0 ⇒ VIEJO.
**Hoy: VIEJO** — enemigos/jefes usan la paleta plana P (config.js:34).

### R4 — Luz y sombra con dirección única (arriba-izquierda)
En cada pieza, el lado superior/izquierdo es el más claro y el inferior/derecho
el más oscuro, con el mismo criterio en todo el juego.
**Comprobación:** shade() (sprites.js:65) es un relieve por distancia, no volumen
pintado, y no sigue una dirección.
**Hoy: VIEJO** — nada más que el avión tiene luz pintada.

### R5 — Sin contorno de 1 px: sombra proyectada
La separación del fondo se hace con sombra proyectada (como sprites.js:247-252,
8 direcciones, 1.6 px), no con un píxel oscuro perimetral.
**Comprobación:** grep -n "outline(" public/js/ → sprites.js:13 lo usa en todos
los sprites viejos.
**Hoy: VIEJO** — outline() (sprites.js:13) marca el 100% de enemigos, jefes,
retratos, explosiones e iconos.

### R6 — Paleta
La paleta del juego es la del avión: metales fríos (#f4f8fe #c6cfdc #6e7a90),
cianes de cabina (#78d6f4 #1a4c7c), acentos saturados (#e43b44 #f77622 #ffe478).
La paleta vieja P (config.js:34, 20 colores: marrones, verdes oliva, grises)
solo sirve para transición.
**Hoy: MIXTO** — la UI y el HUD ya usan la paleta del avión (#b8c4e0, #feae34,
#9ccc65); los sprites viejos usan P.

### R7 — Sombras proyectadas de todo objeto sobre el mar
Cada cosa que flota (avión, enemigos, barcos, jefes, portanaves, ítems) lleva su
sombra en el agua, coherente con la luz y con su tamaño.
**Comprobación:** render.js:82 (drawEnemy) no dibuja sombra; render.js:146
(drawBoss) tampoco.
**Hoy: VIEJO** — solo el avión tiene sombra pre-calculada.

### R8 — Animación por deformación, no por rotación de bitmap
Los enemigos giran con ds(s, e.x, e.y, e.rot) (render.js:92): rota el bitmap
completo. El jugador se deforma (sprites.js:101, render.js:117-120).
**Hoy: MIXTO** — jugador cumple, enemigos no.

### R9 — Efectos y partículas vectoriales, no sprites pixel
Explosión, humo, chispas, nova y anillo se dibujan con vectores y alfa.
**Comprobación:** render.js:291-348 (bucle fx) dibuja humo, partículas, nova y
anillo con vectores; pero la explosión principal es el sprite EXP (sprites.js:410)
dibujado con drawImage.
**Hoy: MIXTO** — partículas cumplen, explosiones no.
**Etapa 5a:** la capa de efectos (public/js/fx.js, PixiJS v8 sobre un segundo
canvas) dibuja chispas y humo como **cuadrados de tamaño entero** en px lógicos,
con la paleta del juego, `antialias: false` y la textura de brillo con
`scaleMode 'nearest'`; el único efecto suave es el brillo aditivo
(`blendMode 'add'`) de balas, ítems y el destello de 2-3 cuadros de cada
explosión. Sin WebGL, sin PixiJS, con la capa en BAJOS o si el equipo va lento,
los efectos siguen siendo los del canvas 2D.
**Etapa 5b:** la misma capa suma el agua: destellos del sol y anillos de lluvia
como cuadrados de 1 px lógico, espuma de orilla que entra y sale 1-2 px siguiendo
la máscara de tierra, el reflejo ondulado del jefe (filas de 1 px con vaivén) y
las partículas de las estelas; todo anclado al scroll del mar y con la paleta
del nivel. Ver tools/etapa5b.mjs.

### R10 — Una sola familia tipográfica, con jerarquía
Todos los textos del juego usan la misma familia y una escala clara
(título / rótulo / dato). Nada de pixel-art en la tipografía.
**Comprobación:** grep -n "Press Start 2P" public/ → style.css:1, render.js:23,
hud.js:133-139, share.js:15 y :36, intro.js:191.
**Hoy: VIEJO** — Press Start 2P en todo; además el texto tiene sombra de 1 px
(render.js:22-27).

### R11 — Paneles y botones: superficie con degradado + borde fino + sombra
Un panel es una superficie (gradiente), borde de 1 px y sombra suave.
**Comprobación:** hud.js:15 (panel) y hud.js:7 (uiBtn) dibujan rectángulos
planos con **doble** borde #feae34 + #a22633, estilo 8 bits.
**Hoy: MIXTO** — menús, controles y pausa usan `panel.png` en 9 partes (hud.js `panelArte`), el título y el menú usan `emblema.png` con el logo de metal y las franjas del HUD los marcos de la maqueta. Las presentaciones de jefes usan `panel.png` en 9 partes y el HUD del duelo el marco por partes (etapa 4b). La pantalla final, la de victoria, la de fin de duelo, la tabla del ranking y la carga de nombre ya usan `panel.png` en 9 partes (etapa 4c); los botones de las pantallas finales siguen planos, como en la maqueta.

### R12 — Botones táctiles: disco translúcido + glifo vectorial
**Hoy: CUMPLE** — input.js:146 (btnDisc), input.js:164 (icoPause), input.js:175
(icoMute). No tocar salvo para alinear el color con la paleta nueva.

### R13 — Escenografía con volumen, no por mezcla de píxel
El mar, las islas, las nubes y la costa se generan con campo de distancia y
gradiente (scenery.js:5, scenery.js:42 field), no mezclando colores por píxel
(mixc en scenery.js:5).
**Hoy: MIXTO** — la silueta y el sombreado están bien (field, cl01, mixc); lo
que falta es la capa "pintada" (nubes planas, mar sin oleaje en 32 bits, casas
de la costa con rectángulos).

### R14 — Cero restos de pixel-art en la UI
Nada de image-rendering: pixelated sobre arte que ya no es pixel-art.
**Hoy: MIXTO** — style.css:12 fuerza pixelated en el canvas; con el nuevo
estilo hay que quitarlo (o dejarlo solo donde siga habiendo pixel-art).

---

## 2. Inventario completo

Tamaños: *lienzo* = px del canvas del sprite; *lógico* = px de pantalla
(W = 256 lógicos, config.js:5). Zona de choque: de dónde sale el radio/rectángulo.

### 2.1 Avión del jugador y sus derivados

| Elemento | Archivo:línea | Tamaño lógico | Zona de choque | Estado | Esf. | Dependencias |
|---|---|---|---|---|---|---|
| Avión del jugador | `public/img/jugador.png` → sprites.js setPNG, PF | 28x26 (lienzo 112x104, sc=4) | máscara de alfa: `ZONAS.cabina` (radio 4,5 lógicos) contra balas, enemigos y jefes; `ZONAS.jug` (dibujo completo) para ítems | **CUMPLE** (referencia) | — | — |
| Sombra del avión | sprites.js PFS (tint del PNG) | 28x26 | — | **CUMPLE** | — | — |
| Avión blanco (flash de impacto) | sprites.js PFW (tint del PNG) | 28x26 | — | **CUMPLE** | — | — |
| Inclinación (squash) | render.js:116 (bx = 1-|bk|/3·0,26; los 7 frames son la misma imagen) | — | — | **CUMPLE** | — | — |
| Fuego de toberas + balizas | render.js:126-142 (gradientes radiales) | 5x5 | — | **MIXTO** — gradientes sí, forma cuadrada no | S | — |
| Propulsores/estelas bajo el avión | render.js:94 prop | ~11x3 | — | **VIEJO** — elipse plana + rectángulos | S | — |
| Avión mini del HUD y del ítem 1UP | sprites.js:262 MINI | 20x12 | — | **VIEJO** — pixel-art | S | HUD, menú, ítems |
| Icono de la acción única (aro + P-38) | sprites.js:429 ICOACC | 26x27 | — | **MIXTO** — estela degradada sí, P-38 de 1 px no | M | botón táctil, HUD, ítem |

### 2.2 Enemigos

| Elemento | Archivo:línea | Tamaño lógico | Zona de choque | Estado | Esf. | Dependencias |
|---|---|---|---|---|---|---|
| ZERO (caza verde) | `public/img/zero.png` → sprites.js setPNG | 21x18 | máscara de alfa (sprites.js maskOf) | **CUMPLE** — arte de la maqueta | — | dmgVar sobre el PNG |
| RED (caza rojo) | `public/img/zero-rojo.png` → sprites.js setPNG | 21x18 | máscara de alfa (sprites.js maskOf) | **CUMPLE** — arte de la maqueta | — | dmgVar sobre el PNG |
| NIGHT (caza nocturno) | `public/img/zero-nocturno.png` → sprites.js setPNG | 21x18 | máscara de alfa (sprites.js maskOf) | **CUMPLE** — arte de la maqueta | — | dmgVar sobre el PNG |
| MED (caza pesado) | `public/img/med.png` → sprites.js setPNG | 36x30 | máscara de alfa (sprites.js maskOf) | **CUMPLE** — arte de la maqueta | — | dmgVar sobre el PNG |
| DEST (barco destructor) | `public/img/destructor.png` → sprites.js setPNG | 30x80 | máscara de alfa (sprites.js maskOf) | **CUMPLE** — arte de la maqueta | — | dmgVar sobre el PNG, wk (estela) |
| BOAT (barco pesado) | `public/img/barco.png` → sprites.js setPNG | 24x54 | máscara de alfa (sprites.js maskOf) | **CUMPLE** — arte de la maqueta | — | dmgVar sobre el PNG |
| AAS (torreta antiaérea) | `public/img/torreta.png` → sprites.js setPNG | 22x22 | máscara de alfa (sprites.js maskOf) | **CUMPLE** — arte de la maqueta | — | dmgVar sobre el PNG |
| CARR (portanaves) | `public/img/portaaviones.png` → sprites.js setPNG | 76x196 | máscara de alfa (sprites.js maskOf) | **CUMPLE** — el más grande y el más visible | — | dmgVar sobre el PNG |
| Torretas de los enemigos | render.js:29 turret | ~20x10 | enemies.js:7-10 tur:[] | **MIXTO** — siguen por código (círculos planos), pero ahora caen sobre la cubierta dibujada | S | posiciones de tur |
| Estela de barco | render.js:51 wake | ~40x30 | — | **MIXTO** — pixel art de 1 lógico con huecos que se mueven, sin volumen | S | — |
| 4 fases de daño por tipo | sprites.js dmgVar, dmgSprites | = sprite | — | **MIXTO** — nuevo generador en celdas de 1/2 lógico (quemaduras, agujeros, chapas, humo, fuego), sin volumen | M | se rehace con cada sprite |

### 2.3 Jefes (5) y sus partes

| Elemento | Archivo:línea | Tamaño lógico | Zona de choque | Estado | Esf. | Dependencias |
|---|---|---|---|---|---|---|
| BS1 HALCON VERDE | `public/img/jefe.png` → sprites.js setPNG | 150x110 | máscara de alfa (sprites.js maskOf); w/h lógicos (enemies.js makeBoss) | **CUMPLE** — arte de la maqueta | — | dmgVar sobre el PNG |
| BS2 GIGANTE GRIS | `public/img/jefe-b2.png` → sprites.js setPNG | 198x140 | máscara de alfa (sprites.js maskOf) | **CUMPLE** — arte generado, sin fondo | — | dmgVar sobre el PNG |
| BS3 CONDOR | `public/img/jefe-b3.png` → sprites.js setPNG | 216x143 | ídem | **CUMPLE** — arte generado, sin fondo | — | dmgVar sobre el PNG |
| BS4 ALA NEGRA | `public/img/jefe-b4.png` → sprites.js setPNG | 232x118 | ídem | **CUMPLE** — arte generado, sin fondo | — | dmgVar sobre el PNG |
| BS5 LEVIATAN | `public/img/jefe-b5.png` → sprites.js setPNG | 240x132 | ídem | **CUMPLE** — el más grande de la pantalla | — | dmgVar sobre el PNG |
| Partes de jefe (motores/enlaces) | sprites.js ENG (b2-b5), render.js:172 prop | ~11x3 | — | **MIXTO** — las hélices están en el arte y `eng` marca dónde sale el humo y de dónde salen los disparos; el propulsor de código ya no se dibuja encima | S | posición de los engines |

### 2.4 Presentaciones de jefe y retratos

| Elemento | Archivo:línea | Tamaño lógico | Estado | Esf. | Dependencias |
|---|---|---|---|---|---|
| Retrato de piloto (5 variantes) | `public/img/retrato-b1…b5.png` → intro.js drawIntro | 56x56 | **CUMPLE** — arte de la maqueta (etapa 4b); `pilotArt` queda de respaldo si el PNG no carga | — | PORT (intro.js) |
| Retrato secreto de Kaneda | `public/img/retrato-kaneda.png` → intro.js kanRetratos | 112x112 | **CUMPLE** — arte de la maqueta (etapa 4b); `kanedaArt` queda de respaldo | — | kanRetratos (intro.js) |
| Tarjeta de presentación | intro.js drawIntro | — | **CUMPLE** — panel `panel.png` en 9 partes + retrato PNG (etapa 4b) | — | introRect, panelArte |
| Presentación secreta | intro.js drawSecretIntro | — | **CUMPLE** — retrato PNG con silueta y luz roja, a pantalla completa (etapa 4b) | — | secretLayout, hud (franjas a oscuro) |
| Texto que se escribe letra a letra | intro.js:211 introTyped | — | **MIXTO** — la mecánica es buena; la tipografía es 8 bits | S | INTRO_CPL intro.js:191 |

### 2.5 Interfaz: pantallas, paneles, botones

| Elemento | Archivo:línea | Tamaño lógico | Estado | Esf. | Dependencias |
|---|---|---|---|---|---|
| Logo / título | hud.js:131 logo | — | **VIEJO** — Press Start 2P con triple sombra de color | M | CSS de la fuente |
| Franja superior (puntajes, barra de jefe) | hud.js:58 hudTop | 256x29 | **VIEJO** — fondo plano #0a0d1e, barras planas | M | — |
| Franja inferior (vidas, rizos, power) | hud.js:28 hudBottom | 256x27 | **VIEJO** | M | MINI |
| Menú principal y submenús | hud.js:258 drawMenu, menus.js:12 items | — | **VIEJO** | M | — |
| Pantalla de controles | hud.js:260 (panel + tx) | — | **VIEJO** | S | — |
| Pausa | hud.js:183 (st==pause) | — | **VIEJO** | S | — |
| CONTINUAR (game over) | hud.js:191 (st==over) | — | **VIEJO** | M | FIN_OPTS game.js:76 |
| PUNTAJE FINAL | hud.js:205 (st==final) | — | **VIEJO** | M | panel |
| VICTORIA (fin del juego) | hud.js:234 (st==win) | — | **VIEJO** | M | — |
| Botón rectangular de pantalla final | hud.js:7 uiBtn | 188x28-32 | **VIEJO** — rect plano + borde 1 px | M | FINB hud.js:6 |
| Panel con doble borde | hud.js:15 panel | — | **VIEJO** | S | — |
| Banner de nivel / cartel | hud.js:124 | 256x54 | **VIEJO** | S | — |
| Tally de nivel completado | hud.js:98 | — | **VIEJO** | S | — |
| HUD de duelo con Kaneda | kaneda.js hudDuel | — | **CUMPLE** — marco por partes del HUD, mismo que la franja superior (etapa 4b) | — | marcoHud (hud.js) |
| Pantalla de fin de duelo | kaneda.js:292 drawKdEnd | — | **VIEJO** | S | — |
| Tabla de ranking | ranking.js:251 rkDibujar | — | **VIEJO** | M | rkBoton ranking.js:245 |
| Carga de nombre | ranking.js:295 rkDibujaNombre | — | **VIEJO** | M | triangulo ranking.js:231, rkEstrella ranking.js:238 |
| Botón táctil (disco) | input.js:146 btnDisc | r=22/13 | **CUMPLE** | — | ICOACC |
| Glifos pausa / silencio | input.js:164, :175 | — | **CUMPLE** | — | — |

### 2.6 Escenografía

| Elemento | Archivo:línea | Tamaño lógico | Estado | Esf. | Dependencias |
|---|---|---|---|---|---|
| Mar (lienzo + oleaje) | scenery.js seaTile | 256x960 + capa de crestas | **NUEVO** — 6 tonos de la paleta del nivel con dither ordenado, sin grilla repetida; las crestas se mueven con otro ritmo | M | BAY config.js |
| Nubes | sprites.js setNube (`img/nube-1..3.png`) | 44x26 / 72x44 / 112x60 | **NUEVO** — las 3 de la maqueta, con su sombra al agua | S | — |
| Islas | scenery.js island | 60-130 x 44-94 | **NUEVO** — pixel art derivado de `field()`: espuma, arena, dosel, palmeras y sombra al agua; `landMask`/`landAt` sin cambios | M | landMask scenery.js → landAt |
| Arrecifes | scenery.js:111 reef | 40-100 x 30-70 | **VIEJO** | S | — |
| Manchas de aceite | scenery.js:119 oil | 50-100 x 30-60 | **VIEJO** | S | — |
| Costa (casas y fuego) | scenery.js coast | 256x640 | **NUEVO** — selva con copas, playa con espuma, agua baja turquesa, camino, casas y fuego; `COAST.sh`/`shoreAt` sin cambios | L | shoreAt enemies.js:12 → rutas de enemigos |
| Tinte de nivel / lluvia | render.js:214, :217 | — | **MIXTO** — el tinte va bien; la lluvia son barras | S | LV config.js:36 |

### 2.7 Objetos, balas y efectos

| Elemento | Archivo:línea | Tamaño lógico | Zona de choque | Estado | Esf. | Dependencias |
|---|---|---|---|---|---|---|
| Ítems (P, M, C, L) | render.js (bucle `it`); `public/img/item.png` para P | 16x16 (P) / r=7-11.5 | máscara de alfa por tipo (`ZONAS.item`) | **MIXTO** — P con el arte nuevo; M, C y L siguen por código | S | ITEMS config.js:51 |
| Bala del jugador | `public/img/bala-jugador.png` → render.js (bucle `pb`) | 3x9 | máscara de alfa (`ZONAS.balaJug`, girada según la dirección) | **CUMPLE** | — | player.js:7 fire |
| Misil | player.js:24, render.js:262 | 6x7 | — | **MIXTO** — degradado radial sí, cuerpo no | S | — |
| Bala enemiga / de jefe | `public/img/bala-enemiga.png`, `public/img/bala-jefe.png` → render.js (bucle `eb`) | 6x6 | máscara de alfa (`ZONAS.balaEne`) | **CUMPLE** | — | — |
| Explosión (6 cuadros) | `public/img/explosion-chica.png` (24x24) y `public/img/explosion-grande.png` (38x38) → render.js (fx `fb`) | 24x24 / 38x38 | — | **CUMPLE** | — | boom() marca `big` |
| Humo | render.js:309 (fx sm) | variable | — | **MIXTO** — círculo con alfa, sin textura | S | — |
| Chispas / fragmentos | render.js:300 (fx p) | 1-6 px | — | **VIEJO** — cuadrados | S | — |
| Nova / anillo | render.js:322, :340 | variable | — | **MIXTO** — vector, sin degradado | S | — |
| Popups de texto (1UP, puntaje) | game.js:157 popup → render.js:346 | — | — | **VIEJO** — hereda la tipografía vieja | S | — |

### 2.8 Web, PWA y compartir

| Elemento | Archivo:línea | Tamaño | Estado | Esf. | Dependencias |
|---|---|---|---|---|---|
| CSS de la página | style.css:9-19 | — | **MIXTO** — el fondo degradado del #stage sí, image-rendering: pixelated no, botones con border-bottom 8 bits no | S | — |
| Tipografía de la web | style.css:1 | — | **VIEJO** — Press Start 2P | M | ver R10 |
| Iconos PWA | public/icons/*.png (generados por tools/iconos.mjs desde PF[3]) | 192/512/180 | **CUMPLE** — heredan el estilo del avión | — | se regeneran con node tools/iconos.mjs |
| Aviso de nueva versión (PWA) | pwa.js:16 mostrarAviso + style.css:21 | — | **VIEJO** — borde 2 px + parpadeo steps(2,end) | S | — |
| Manifest | public/manifest.webmanifest | — | **MIXTO** | S | — |
| Póster para compartir | share.js:30 shareCanvas | 1080x1920 | **VIEJO** — todo con rect(), pixel-art dibujado a mano (islas, mar, nubes) y Press Start 2P | L | tools/compartir.mjs mide los bloques de texto |

---

## 3. Plan por etapas

Cada etapa se entrega por separado y se puede probar sola. **Estrategia vigente:**
imágenes PNG a 4x sobre la lógica actual (sin reescribir el juego); PixiJS queda
para una etapa posterior de efectos.

- **Etapa 1 hecha:** jugador, cazas (Zero, rojo, nocturno, MED), jefe 1, balas,
  explosiones e ítem P (`public/img/`, 12 piezas).
- **Etapa 2 hecha:** destructor, barco, portaaviones, torreta y jefes 2 a 5
  (`public/img/`, 8 piezas más), daño en pixel art y estela.
- **Lo que falta:** el motor de sprites de 32 bits (etapa 1 del plan de abajo), el
  HUD, los menús, el escenario y los efectos.
Regla transversal: **las colisiones salen de la máscara de alfa del sprite**
(sprites.js `maskOf` / `hitMask`), así que tamaño lógico y silueta pueden cambiar
con el arte; la zona del jugador contra balas, enemigos y jefes es la cabina
(`ZONA_JUGADOR`, sprites.js).

### Etapa 1 — Andamiaje de estilo (base de reglas)
- Motor de sprites 32 bits reutilizable: que reciba silueta + paleta y pinte
  volumen (degradados + luz arriba-izquierda + sombra proyectada de 8
  direcciones), al estilo de playerFrame.
- Paleta nueva documentada en config.js:34 (reemplazar P por los colores del
  avión; mantener los viejos durante la transición).
- **Criterio de aceptación:** el motor produce una pieza de prueba con el mismo
  aspecto que PF[3]; las reglas R1-R9 quedan marcadas CUMPLE para la pieza nueva.
- **Pruebas:** node tools/inventario.mjs (hoja) + node tools/dano.mjs (no rompe
  el ciclo de daño).

### Etapa 2 — Enemigos (ZERO, RED, NIGHT, MED)
- Redibujar los 4 cazas con el motor de la etapa 1, 28x24 y 52x44 lógicos.
- Mantener props (motores) y tur (torretas) en las mismas coordenadas.
- **Criterio:** silueta y caja idénticas a hoy; la caja de choque (r:6, r:11)
  sigue conteniendo la silueta visible.
- **Pruebas:** tools/dano.mjs, tools/spawns.mjs, tools/verificar.mjs, tools/fase.mjs.

### Etapa 3 — Barcos y portanaves (DEST, BOAT, AAS, CARR)
- Ídem con 40x108, 28x64, 32x32 y 92x244.
- Cuidado con wk (estela, render.js:51) y con las 4 torretas del portanaves
  (enemies.js:9 tur).
- **Criterio:** el portanaves sigue siendo reconocible a simple vista; la costa
  (scenery.js:132) no se solapa raro.
- **Pruebas:** tools/fase.mjs, tools/explosion.mjs, tools/muerte.mjs.

### Etapa 4 — Jefes (5) y sus partes
- Redibujar BS1..BS5 (124x92 … 372x204) y los eng (bosses.js:40-42).
- Ojo: boss.w / boss.h salen del tamaño del sprite (enemies.js:210-212) y la
  caja de choque usa *.35 / *.3 (game.js:464) → **el tamaño del lienzo no puede
  cambiar**, solo el dibujo.
- **Criterio:** las 4 fases de daño (dmgVar, sprites.js:345) se ven bien sobre el
  nuevo fondo; ningún jefe se sale de la pantalla.
- **Pruebas:** tools/fase.mjs, tools/intro.mjs, tools/hud.mjs, tools/explosion.mjs.

### Etapa 5 — Retratos y presentaciones
- pilotArt (5) y kanedaArt a 56x56 / 112x112, con volumen y luz.
- KAN_SIL / KAN_RED (intro.js:177-186) se recalculan solos: son tintes sobre el
  retrato, no hay que tocarlos.
- **Criterio:** la tarjeta de presentación (intro.js:265) y la secreta
  (intro.js:222) se leen igual que hoy; el texto no se solapa.
- **Pruebas:** tools/intro.mjs, tools/kaneda.mjs.

### Etapa 6 — Objetos, balas y efectos
- Ítems (render.js:223), balas (render.js:262), explosiones (sprites.js:410 →
  vector o sprite nuevo), humo y chispas.
- **Criterio:** los ítems siguen parpadeando al caducar (render.js:224-226) y el
  aro de caducidad no cambia de radio.
- **Pruebas:** tools/items.mjs, tools/explosion.mjs, tools/accion.mjs,
  tools/icono-accion.mjs.
- **Hecho en la 5a:** la capa de efectos con PixiJS (public/js/fx.js) y la
  opción `EFECTOS: ALTOS / BAJOS`. La explosión principal sigue siendo la tira
  PNG del canvas 2D; la capa suma chispas, humo, destello aditivo, brillo de
  balas e ítems y estelas de daño. Ver tools/etapa5a.mjs.
- **Hecho en la 5b:** el agua de la capa (destellos, anillos de lluvia, oleaje de
  orilla, reflejo del jefe y partículas de estela). Ver tools/etapa5b.mjs.

### Etapa 7 — Interfaz (tipografía, paneles, botones, HUD, menús)
- Nueva familia tipográfica (o la misma con reglas nuevas) y escala jerárquica.
- Paneles con degradado + borde fino + sombra (hud.js:15, hud.js:7).
- HUD superior e inferior (hud.js:58, hud.js:28) con volumen.
- **Criterio:** ningún texto se recorta ni se solapa a 375 px ni con 320 px de
  alto; las zonas táctiles siguen siendo ≥ 44 px CSS (input.js:36).
- **Pruebas:** tools/hud.mjs, tools/franjas.mjs, tools/tactil.mjs,
  tools/ranking.mjs, tools/creditos.mjs.
- **Hecho (etapa 4a, ver `docs/MEJORAS.md`)**: HUD, título, menús, pausa y game over con las piezas de la maqueta; los botones táctiles ya eran los de la maqueta y no se tocaron. Hecho también (etapa 4b): presentaciones de los 5 jefes, presentación de Kaneda y HUD del duelo. Falta la 4c (pantalla final, ranking, campo de nombre, ítems y póster).

### Etapa 8 — Escenografía (mar, islas, nubes, costa)
- Mar en 32 bits (oleaje, profundidad), nubes con volumen, costa con casas
  dibujadas (no rectángulos).
- **Cuidado:** landAt (scenery.js:31) usa la máscara landMask (scenery.js:24)
  para que los enemigos no entren en tierra; shoreAt (enemies.js:12) usa
  COAST.sh para las rutas → **la silueta de la costa no puede cambiar** o los
  enemigos se salen del mapa.
- **Criterio:** la máscara de tierra sigue funcionando (navegar a tierra sigue
  matando al enemigo / desviándolo); el nivel 3 sigue siendo jugable.
- **Pruebas:** tools/fase.mjs, tools/spawns.mjs, tools/verificar.mjs.
- **Hecho** (etapa 3 del arte, ver `docs/MEJORAS.md`): mar, islas, nubes y costa ya están en
  pixel art; `tools/etapa3.mjs` comprueba que `landAt`/`shoreAt` siguen idénticos.

### Etapa 9 — Póster de compartir, iconos PWA y CSS de la web
- share.js:30 con el mismo arte del juego (reutilizar los sprites, no redibujar
  a mano), tools/iconos.mjs sin cambios (ya usa PF[3]), style.css sin pixelated,
  aviso PWA acorde.
- **Criterio:** el póster se sigue midiendo bien (tools/compartir.mjs busca los
  bloques titulo, puntaje, sub, cta, link); los iconos PWA siguen siendo
  192/512/180.
- **Pruebas:** tools/compartir.mjs, tools/iconos.mjs, tools/pwa-verificar.mjs,
  tools/capturas.mjs.

### Etapa 10 — Barrido final
- node tools/inventario.mjs → la hoja no debe mostrar ningún VIEJO.
- node tools/verificar.mjs + tools/capturas.mjs.

---

## 4. Riesgos

1. **Sensación de colisión.** La zona de choque sale de la **máscara de alfa** del
   sprite (sprites.js `maskOf` + `hitMask`: descarte por círculo y confirmación
   celda a celda), así que sigue al dibujo: 1 lógico fuera no pega, 1 lógico
   dentro sí. Queda una decisión de diseño: la zona del jugador contra balas,
   enemigos y jefes es la cabina (`ZONA_JUGADOR = 4.5` lógicos, más chica que el
   dibujo, como antes); para recoger ítems cuenta el dibujo completo.
   → Regla: al cambiar un sprite, revisar el contorno con `?choques`.
2. **dmgVar y el daño.** sprites.js:345 mete parches de píxeles sobre el sprite y
   mide la opacidad con getImageData. Si el sprite nuevo es vectorial, hay que
   reescribir el generador de fases (no solo adaptarlo) y el daño crítico
   (fase 3) debe seguir *descomponiendo* la pieza.
3. **Rendimiento en celular.** El juego dibuja en un canvas de 256 px lógicos
   escalado a QS (config.js:12). Hoy casi todo es drawImage de sprites
   cacheados: barato. Si el nuevo estilo se dibuja con Paths cada frame
   (curvas, degradados), el costo sube. → Regla: **todo sprite se genera una
   sola vez y se cachea** (como dmgSprites, sprites.js:400); solo se dibuja por
   frame lo que es efecto (humo, chispas, llamas).
4. **Tipografía.** Press Start 2P es de la familia: una fuente nueva cambia el
   ancho de cada línea. intro.js:191 (INTRO_CPL = 26 caracteres por línea) está
   calculada para 8 px por carácter, y share.js mide con measureText. → Regla:
   si cambia la fuente, recalcular INTRO_CPL y revalidar con tools/intro.mjs y
   tools/compartir.mjs.
5. **Escala y suavizado.** config.js:11 deja imageSmoothingEnabled = false para
   todo el canvas; el jugador lo prende y lo apaga dentro de render.js:120-122.
   Al pasar todo a 32 bits hay que decidir si el canvas suaviza siempre (gasto)
   o se enciende solo al dibujar sprites vectoriales.
6. **Tiempo de arranque.** Las 12 piezas PNG (38 KB) se cargan con `new Image()` +
   `decode()` antes de empezar y la pantalla de título dice `CARGANDO...`
   (sprites.js `cargarPiezas`, `listo`); si una falla queda el sprite viejo de esa
   pieza. Medir con tools/capturas.mjs y tools/hud.mjs (tienen logs de consola).
7. **El póster de compartir** (share.js:30) es una copia *a mano* del arte del
   juego (islas, mar, nubes dibujados con rect()). Si se rehace el arte, el
   póster deja de coincidir. → Regla: rehacerlo **reutilizando los sprites** del
   juego, no redibujando.

---

## 5. Cómo se comprobó este inventario

1. grep de todas las primitivas de dibujo sobre public/js/ (fillRect, drawImage,
   fillText, strokeRect, arc, ellipse, createLinearGradient, createRadialGradient,
   quadraticCurveTo, beginPath, imageSmoothingEnabled) → todos los puntos de
   dibujo están en render.js (79), hud.js (52), input.js (16), intro.js (14),
   kaneda.js (13) y ranking.js (12); los sprites se generan en sprites.js,
   bosses.js y scenery.js (contexto g.).
2. Listado de las 78 funciones y constantes que dibujan (sprites.js:13,25,34,
   45,55,65,85,95,252,262,264,265,278,295,296,302,332,343,345,400,410,429;
   bosses.js:5,44,63,64; scenery.js:55,65,111,119,132,187; render.js:29,51,58,
   82,94,115,146,164,223,262,290,291; hud.js:7,15,28,58,90,131,143,258;
   intro.js:22,111,205,211,222,265; input.js:146,164,175,199; ranking.js:231,
   238,245,251,295; kaneda.js:40,240,265,292; share.js:30; game.js:146,155,
   157; player.js:7,24; pwa.js:16) — ninguna queda fuera de la tabla de arriba.
3. tools/inventario.mjs abre el juego con Playwright, captura 13 pantallas
   reales (título, menú, controles, juego, ítems, jefe, presentación, secreto,
   pausa, continuar, final, ranking, nombre) más el póster de compartir, y
   extrae 37 sprites con su tamaño real → docs/img/estilo-inventario.png. Los
   tamaños de la tabla salen de ahí (lienzo) y de sc / ET (lógico).