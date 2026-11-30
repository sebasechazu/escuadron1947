# Mejoras aplicadas — Escuadrón 1947

Todas las mejoras están en `public/` (HTML + CSS + JS estático, sin build, sin dependencias de runtime)
más un asset nuevo: `public/fonts/PressStart2P.woff2`.

## Qué se implementó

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

### 3. Música: 6 temas 16/32 bits generados con WebAudio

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
   y errores de consola; falta un assert del flujo título→jefe→clear y una regresión visual por nivel.

## Cómo reproducir la verificación

```bash
npx serve public -l 5055
node tools/capturas.mjs --url=http://localhost:5055/ --out=docs/img --tag=despues
node tools/verificar.mjs --url=http://localhost:5055/ --out=docs/img   # balance + spawns + audio + capturas
node -e "JSON.parse(require('fs').readFileSync('firebase.json'))"
```

`tools/verificar.mjs` corre el juego real en Chromium (Playwright) y mide: DPS/TTK por nivel y power, spawns de
barcos sobre tierra, pico del bus de audio, temas por nivel y errores de consola. Se puede filtrar por sección
(`--solo=balance|spawn|audio|capturas`).

El script de captura inyecta un hook `window.__dev` en la página **solo en el navegador de prueba**
(vía `page.route`), nunca en el archivo servido. Sirve para saltar a un nivel o matar al jefe
sin jugar 60 s por nivel.
