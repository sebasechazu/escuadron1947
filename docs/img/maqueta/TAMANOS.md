# Tamaños de la maqueta (pantalla = 256 lógicos de ancho)

Cada pieza se compone a **tamaño lógico propuesto x4** (1024 x 1820 px = 256 x 455 lógicos).
"Actual" es el tamaño con el que se dibuja hoy en el juego (el lienzo del sprite es el doble: `h2=1` en `sprites.js:85`).

| Pieza | Actual (lógicos) | Propuesto (lógicos) | Motivo |
|---|---|---|---|
| Jugador P-38 | 28x26 | **28x26** | sin cambio: es la referencia de tamaño |
| Caza Zero / rojo / nocturno | 14x12 (lienzo 28x24) | **21x18** | x1,5: hoy se ve diminuto al lado del P-38 |
| Caza pesado MED | 26x22 (lienzo 52x44) | **36x30** | bimotor, claramente mayor que el Zero |
| Destructor | 20x54 (lienzo 40x108) | **30x80** | barco largo y legible |
| Barco pesado | 14x32 (lienzo 28x64) | **24x54** | mayor que el destructor en manga |
| Portaaviones | 46x122 (lienzo 92x244) | **76x196** | el más grande del juego |
| Torreta antiaérea | 16x16 (lienzo 32x32) | **22x22** | se lee sobre la costa |
| Jefe 1 | 62x46 (lienzo 124x92) | **150x110** | imponente: 59 % del ancho de pantalla |
| Jefe 2 GIGANTE GRIS | 82x58 (lienzo 164x116) | **198x140** | x2,41: mantiene la proporción de hoy |
| Jefe 3 CONDOR | 106x70 (lienzo 212x140) | **216x143** | x2,04 |
| Jefe 4 ALA NEGRA | 126x64 (lienzo 252x128) | **232x118** | x1,84 |
| Jefe 5 LEVIATAN | 186x102 (lienzo 372x204) | **240x132** | x1,29 |
| Isla (3 variantes) | máscara vieja | **108x82** cada una |生成的: `docs/img/concepto/originales/m-islas-1.png` |
| Nube chica / media / grande | — | **44x26 / 72x44 / 112x60** | tamaños variedos, bordes semitransparentes |
| Bala del jugador | — | **3x9** | |
| Bala enemiga / bala de jefe | 8x8 (lienzo 16x16) | **6x6** cada una | |
| Explosión (6 cuadros) | — | **24x24** cada cuadro | |
| Ítem (power-up) | — | **16x16** | |
| Mar (baldosa) | 64x64 | **256x256** | textura grande y suave; la unión se oculta por código |
| Costa (2 tramos) | — | **120x220** cada uno | apilados = 120x440, con el borde derecho fundido sobre el mar |
| HUD superior / inferior | — | **256x16** cada franja | marco metálico + Press Start 2P encima |

## Jefes 2 a 5 (arte generado en estilo B)

Cada jefe escala su tamaño de hoy manteniendo su proporción, con un **tope de 240 lógicos de ancho**
(94 % de la pantalla): con el factor del jefe 1 (x2,4) el LEVIATAN daría 446 lógicos y se saldría de
los 256 de pantalla. Ninguno se sale: el ancho crece de forma monótona (198 → 216 → 232 → 240).
Consecuencia: el vaivén lateral de cada jefe baja (`amp = max(8, W/2-w/2-4)·C.amp` → 23 / 13,8 / 6,4 / 5,8 px
en vez de 25 / 22 / 31 / 22 px); es el precio de ocupar más pantalla.

## Medidas tomadas sobre las pantallas compuestas

- **Zero vs P-38 (pantalla 1):** ancho visible del Zero 21 lógicos / ancho visible del P-38 28 lógicos = **0,75** (rango pedido 0,7–0,8).
- **Contornos de choque (`1-mar-choques.png`):** el contorno es la banda de 1 lógico alrededor de la máscara alfa de cada pieza.
  Desvío máximo contorno↔borde visible: **1,0 lógico** (límite: 2). Cobertura del dibujo: **100 %** en todas las piezas.
  Medidas por pieza en `docs/img/maqueta/medidas.json`.
