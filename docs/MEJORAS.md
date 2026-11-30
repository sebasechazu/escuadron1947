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
7. **Audio**: la música se genera con WebAudio en vivo; un tema por nivel sería más rico, pero engorda el bundle.
8. **Tests**: no hay suite automatizada. Las capturas de Playwright (`tools/capturas.mjs`) sirven de smoke test
   visual; falta un assert de que el flujo título→nivel 2 no lanza excepciones.

## Cómo reproducir la verificación

```bash
npx serve public -l 5055
node tools/capturas.mjs --url=http://localhost:5055/ --out=docs/img --tag=despues
node -e "JSON.parse(require('fs').readFileSync('firebase.json'))"
```

El script de captura inyecta un hook `window.__dev` en la página **solo en el navegador de prueba**
(vía `page.route`), nunca en el archivo servido. Sirve para saltar a un nivel o matar al jefe
sin jugar 60 s por nivel.
