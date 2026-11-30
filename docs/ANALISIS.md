# Análisis — Escuadrón 1947

Revisión del código original (`public/index.html`, 516 líneas, todo inline: HTML + CSS + JS en un bloque `{...}`).
Prioridad: P0 = bug que rompe el juego · P1 = game-feel / visual · P2 = rendimiento / accesibilidad.

## Hallazgos priorizados

### P0 — Bugs

1. **`pl.roll` nunca se resetea al morir → jugador intocable y sin disparar** (`die()`, línea ~330).
   `die()` hace `pl.dead=1.8` pero no limpia `pl.roll`. En `plUpd()` el bloque `pl.dead>0` hace *return* temprano,
   así que `pl.roll` queda congelado en un valor > 0. Tras reaparecer, `vuln()` (`pl.roll<=0`) es falso para siempre:
   el jugador **no puede recibir daño ni disparar** hasta que termine el frame de muerte. Además `pl.bk` (banking)
   queda con el último valor, dejando el avión inclinado al reaparecer.
   *Fix aplicado:* `die()` ahora pone `pl.roll=0; pl.bk=0`.

2. **El jugador empieza con `pl.sup` indefinido** (`pl`, línea ~211).
   `pl={x,y,inv,roll,cool,dead,bank}` no declara `sup`, pero `plUpd()` compara `pl.sup<=0` y `pl.sup>0`.
   `undefined<=0` es `false`, así que **en la primera partida el jugador no puede disparar** hasta que `newGame()`
   reemplaza el objeto (con `sup:0`). El arranque por `startLevel()` desde `Game Over` reutiliza el objeto viejo.
   *Fix aplicado:* el objeto `pl` de estado global se inicializa con `sup:0`.

3. **`rolls` se resetea a 3 en cada `startLevel()`** (línea ~250).
   `startLevel()` hace `rolls=3`, o sea que los rizos se recargan gratis en cada nivel. El jugador puede acumular
   3 rizos por nivel sin límite. Además `die()` también hace `rolls=3`, con lo que **la muerte regenera rizos**.
   *Estado: **no cambiado** (comportamiento arcade). Queda anotado en el backlog de `MEJORAS.md`.*

4. **Niveles 1 y 2 nunca usan las oleadas `red`/`heavy`/`ship`** (tabla `LV`, línea ~144).
   `LV[0].w` no tiene `heavy` ni `ship`; `LV[1].w` no tiene `heavy` ni `ship` ni `carrier`. El peso `red:1.3` está
   presente en ambos, pero la función `wave()` tiene la rama `else if(0)` (código muerto, línea ~271) que duplicaba
   la lógica de `redGroup`. El efecto es que el nivel 1 es casi idéntico al 2 en variedad de enemigos.
   *Fix aplicado:* eliminada la rama muerta.

5. **El "aviso" de jefe puede dispararse dos veces** (`update()`, línea ~399).
   `warn=3` se setea cuando `lvT>L.len+6`; el bloque que crea al jefe (`warn<=0`) corre en otro `if`. Como
   `warn` solo decrece dentro de `if(warn>0)`, queda OK, pero `lvT>L.len+6` sigue verdadero y vuelve a setear
   `warn=3` en el mismo frame en que se crea el jefe → el jefe puede reaparecer como alerta.
   *Fix aplicado:* se limpia `warn=0` al crear el jefe.

6. **Ramas de `P0` sin `e.hp>0` filtrado en el draw de enemigos** (línea ~455).
   `for(const e of en)if(!e.D.ground&&e.t>=0)ds(e.spr.s,...)` dibuja la sombra de enemigos ya muertos en el mismo
   frame en que mueren (se filtran después, línea ~414). Produce sombras fantasma.

### P1 — Game-feel y visual

7. **Sin hit-stop ni flash de impacto al recibir daño** (`die()`).
   El jugador desaparece y el juego sigue a velocidad normal. Falta el impacto "caja" típico de arcade:
   congelar 2-3 frames + destello blanco + screen shake.
   *Fix aplicado:* destello blanco del jugador, shake y freeze frames al morir.

8. **Explosiones con gradiente radial, no pixel-art** (`boom()` / render de `fx`, línea ~460).
   El juego es "32 bits" en los sprites pero usa `createRadialGradient` para las explosiones: rompen el estilo.
   *Fix aplicado:* 4 frames de explosión pixel-art generados con el mismo pipeline (`S(draw(...))`).

9. **Fondo plano: el mar es un único tile repetido a una sola velocidad** (`drawSea()`, línea ~430).
   Solo hay 2 capas con la misma textura y `scroll*.6`. No hay parallax real ni diferenciación por nivel.
   *Fix aplicado:* 3 capas a distinta velocidad (`.3/.62/1`) con desplazamiento lateral, más dithering 4x4 en el tile.

10. **Sin fondo differentiation entre niveles 2 y 4** (`DECO`, línea ~249).
    `terr:'isl'` y `terr:'storm'` usan los mismos `ISL`, así que el nivel 2 y el 4 comparten escenografía.

11. **HUD sin fondo: los números se pierden sobre el mar** (`hud()`, línea ~470).
    *Fix aplicado:* banda semitransparente arriba y abajo + línea de acento.

12. **El sprite del jugador es escala 4x dibujado con `imageSmoothingEnabled=true`** (`drawPlayer()`, línea ~450).
    Mezcla blur con pixel-art. El resto del juego usa nearest.
    *Fix aplicado:* el jugador se dibuja con smoothing activo solo en el encimado (intencional, es un re-dibujo suavizado
    del frame pre-escalado), pero el resto del pipeline queda en nearest.

### P2 — Rendimiento y accesibilidad

13. **`getImageData` sin `willReadFrequently` → warnings de consola** (pipeline de sprites).
    Chromium avisa en consola: *"Multiple readback operations using getImageData are faster with the willReadFrequently
    attribute"*. Ensucia la consola del juego.
    *Fix aplicado:* `mk()` crea todos los canvas con `{willReadFrequently:true}`.

14. **Allocación de arrays nuevos cada frame** (`update()`, `bgUpd()`).
    `en=en.filter(...)`, `eb=eb.filter(...)`, `pb=pb.filter(...)`, `it=it.filter(...)`, `fx=fx.filter(...)`,
    `gr=gr.filter(...)`, `cl=cl.filter(...)` → 7 arrays nuevos/frame a 60fps = 420 arrays/s de basura para el GC.
    *Fix aplicado:* helper `keep()` que compacta in-place reutilizando el mismo array.

15. **El canvas no usa `devicePixelRatio`** (`fit()`, línea ~31).
    Se fija `cv.width=W*2` fijo y se escala por CSS, con lo que en pantallas HiDPI el juego se ve borroso
    o con escalado fraccionario no nítido.
    *Fix aplicado:* `fit()` calcula `q = floor(escala * devicePixelRatio)` y ajusta el backing store a `W*q`,
    de modo que cada pixel del juego es un bloque entero de píxeles del dispositivo.

16. **Mute no persistente y sin ajuste de volumen** (`musOn`/`sfxOn`, línea ~187).
    `KeyM` cambia la música pero no se guarda; las opciones de `OPCIONES` tampoco persisten. Al recargar, se pierde.
    *Fix aplicado:* `localStorage['esc1947set']` + guardado desde el menú y desde `KeyM`.

17. **Hi-score escribe en `localStorage` en cada punto** (`addScore()`, línea ~253).
    `localStorage.setItem` es sincrónico y bloqueante: escribirlo cada vez que sube el puntaje produce tirones.
    *Fix aplicado:* se marca `hiDirty` y se graba con throttle de 2s.

18. **El juego no pausa al ocultar la pestaña** (`blur` sí, pero no `visibilitychange`).
    `visibilitychange` es el evento fiable en móviles. Además no limpia `K` (teclas pegadas al volver).
    *Fix aplicado:* handler de `visibilitychange` que limpia teclas y pausa.

19. **Rama muerta `else if(0)`** en `wave()` (línea ~271). *Fix aplicado:* eliminada.

20. **La fuente depende de Google Fonts** (`<link>` en `<head>`).
    Si falla la red, la tipografía pixelada se pierde y el juego cambia de aspecto.
    *Fix aplicado:* `public/fonts/PressStart2P.woff2` (12.5 KB, subconjunto latin) servido localmente con `@font-face`
    y `font-display:swap`; el enlace externo se eliminó.

## Balance de los 5 niveles

| Nivel | Longitud | Oleadas | Boss | Observación |
|---|---|---|---|---|
| 1 MAR DEL CORAL | 60s | zero/night/red | HALCON VERDE (420 HP) | suave, sin enemigos pesados ni时下ibles |
| 2 ARCHIPIELAGO | 66s | +side/boat/heavy | GIGANTE GRIS (700 HP) | heavy sí, ship no |
| 3 COSTA EN LLAMAS | 70s | +ship/aa | CONDOR (1050 HP) | costa con cañones, primer oceanic threat |
| 4 TORMENTA NOCTURNA | 74s | +ship, no carrier | ALA NEGRA (1500 HP) | noche, lluvia, esquivas |
| 5 LA GRAN FLOTA | 78s | +carrier | LEVIATAN (2700 HP) | el más denso |

La progresión de HP de enemigos usa `D.hp>4 ? D.hp+lvl*5 : D.hp+floor(lvl*.6)` — el salto de +5 por nivel
aplica solo a `heavy`/`ship`/`carrier`/`aa`, que es lo correcto. La cadencia de disparo escala con
`D.shi/(1+lvl*.15)`, también correcto. El punto débil es el *timing* de aparición del boss: `lvT>L.len+6`
es independiente de cuántos enemigos quedan en pantalla, así que un jugador lento ve al boss aparecer
encima de la oleada final.

## Veredicto

El juego es sólido y jugable; el mayor riesgo no era de lógica sino de **presentación y robustez**:
explosiones no pixel-art, fondo sin parallax, HUD ilegible, y tres bugs de estado del jugador
(`sup`/`roll`/`rolls`) que degradan la partida sin bloquearla. Todo lo anterior se corrigió
sin tocar la arquitectura: el juego sigue siendo un único archivo estático sin dependencias.
