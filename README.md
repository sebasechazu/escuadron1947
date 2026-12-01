# Escuadrón 1947

Shoot'em up vertical (shmup) estilo *1942*: un avión de la RAF contra cinco oleadas de cazas, con
jefes por nivel. Pixel art de 32 bits (SNES / Neo Geo / PS1 temprana), renderizado en canvas 2D.

Juego en HTML + CSS + JS plano, sin build y sin dependencias de runtime. `public/index.html`
solo trae el markup y carga `public/css/style.css` más los scripts clásicos de `public/js/`.
Se publica como estático en Firebase Hosting.

Es una **PWA instalable**: `public/manifest.webmanifest` + `public/sw.js` la hacen instalable en el
celular, jugable sin red y auto-actualizable al publicar una versión nueva.

## Correr

```bash
npx serve public          # http://localhost:3000
```

Cualquier servidor estático de la carpeta `public/` sirve. También funciona abriendo
`public/index.html` por `file://` (el service worker solo se registra en http/https).

## Desplegar

```bash
npm run deploy     # node tools/version.mjs && firebase deploy --only hosting
```

`tools/version.mjs` hashea todo `public/` y escribe el `VERSION` y la lista de assets en
`public/sw.js`: ese `VERSION` identifica la versión del service worker. Como `sw.js` se sirve
con `Cache-Control: no-cache`, el navegador siempre lo revalida: al publicar un `sw.js` nuevo lo
detecta, lo activa al instante (`skipWaiting` + `clients.claim`), borra la caché vieja y **recarga
la página solo**. Si hay una partida en curso no la corta: avisa `NUEVA VERSION — TOCA PARA
ACTUALIZAR` y recarga al pausar o al terminar.

- **Siempre** versionar antes de publicar: `npm run version` (o `npm run deploy`, que ya lo hace).
  Si editás `public/` a mano, volvé a correrlo.
- `npm run iconos` regenera `public/icons/` a partir del sprite del avión del juego.
- `npm run pwa` verifica la PWA de punta a punta (registro, instalabilidad, offline y
  auto-actualización) con Playwright.
- `firebase deploy` necesita `firebase login` una vez.

## Instalar en el celular

1. Abrí la URL del juego en el navegador del celular.
2. Android/Chrome: menú ⋮ → **Instalar app** (o *Añadir a pantalla de inicio*).
   iOS/Safari: botón **Compartir** → **Añadir a pantalla de inicio**.
3. Queda como app: se abre a pantalla completa, en vertical, y arranca aunque no haya red.

No hay que reinstalarla ni hacer hard refresh: cada versión publicada se toma sola.

## Controles

| Acción | Teclado | Táctil |
|---|---|---|
| Mover | Flechas / WASD | Arrastrar en pantalla |
| Disparar | `Z` / `Espacio` / `J` | Mientras haya un dedo apoyado en la zona de juego (mover + disparar) |
| Rizo + bomba (una sola acción) | `X` o `C` (también `K` / `L`) | Un solo botón (icono P-38 en aro de loop, inf. der.) |
| Pausa | `P` / `Esc` | Botón **II** (arriba der., fijo) / **▶** para reanudar |
| Silenciar música | `M` | Botón altavoz (arriba der. junto a la pausa) o `OPCIONES` |
| Pantalla completa | `F` | — |

El menu principal se recorre con `Enter` / `Espacio` / `Z` y las flechas.

### Cargas, items y vidas

- **Rizo + bomba = una sola acción** (como en 1942): el avión da la voltereta hacia adelante
  (invulnerable mientras dura) y suelta la bomba en el mismo instante. Un solo recurso:
  **cargas** (3 por vida, tope 5 con items). Las teclas `X` y `C` hacen lo mismo y en el
  celular hay un solo botón.
- Las **cargas que quedan** se pagan al final del nivel (`CARGAS x1 = 2000`). Al continuar con
  una ficha se pierden.
- **Items que caducan**: Power `P`, **carga unificada** `C` (rizo + bomba, +1 carga),
  **1UP** `L` (mini-avión, muy raro) y medalla `M`. Cada item tiene duración limitada
  (6–9 s), parpadea y se le encoge un aro en los últimos 2 s, y al expirar hace un destello
  `pop` y ya no se puede recoger. Caen despacio y quedan flotando en la mitad media de la
  pantalla: hay que avanzar hacia arriba para recogerlos.

| Item | Probabilidad | Duración | Caída |
|---|---|---|---|
| `P` power | por drops de enemigos | 7 s | 16 px/s (flota en la mitad media) |
| `C` carga (rizo+bomba) | por drops de enemigos | 7 s | 15 px/s (flota en la mitad media) |
| `M` medalla | por drops de enemigos | 6 s | 16 px/s (flota en la mitad media) |
| `L` 1UP | 0.8 % por enemigo abatido, **1 por nivel como máximo** | 9 s | 14 px/s (flota en la mitad media) |

- **Vidas**: se empieza con 2, hay una vida extra cada 40 000 puntos y el item `L` da otra.
  El tope es **5 vidas** (con el tope no se acumulan más vidas).

### Fichas y pantalla de puntaje final

Cada partida tiene **3 fichas**. Cada ficha da un juego de vidas; al perderlas aparece la pantalla
**CONTINUAR** con las fichas que quedan (`FICHAS: 2`) y una cuenta regresiva de 10 s:

- `Enter` / `Espacio` / `Z` o el botón **CONTINUAR**: gasta 1 ficha, reinicia el nivel actual y
  **conserva el puntaje** (penalización: el power vuelve a 1 y se pierden las cargas).
- **TERMINAR** / `Esc`: se termina la partida.

Sin fichas aparece la **PUNTAJE FINAL** (nivel alcanzado, puntaje, hi-score, `NUEVO RECORD` y
fichas usadas) con tres botones: **COMPARTIR**, **REINTENTAR** y **MENU** (también con flechas +
`Enter`). La pantalla de victoria tiene los mismos botones.

**COMPARTIR** genera un **póster vertical de 1080×1920** (formato estado de WhatsApp) pensado para
leerse de un vistazo en miniatura: título, mar pixel art con la paleta del nivel alcanzado, islas,
jefe silueteado y el P-38 con estela; el **puntaje en números enormes** (~200 px de alto) como
protagonista; **una sola línea** con el nivel alcanzado y el rango
(`NIVEL 3 · COSTA EN LLAMAS · AS DEL AIRE`, o `MISION CUMPLIDA` en victoria); la cinta de
"¡NUEVO RECORD!" cuando corresponde; y el link del juego con "¿ME SUPERAS?". Sin tabla de
estadísticas, sin hi-score ni fecha en la imagen. La imagen se comparte con la Web Share API
(WhatsApp, Estado, etc.) y el link va **una sola vez**, dentro del texto. Si el navegador no puede
compartir archivos, se **descarga el PNG** y se abre `wa.me` con el texto; en escritorio además se
copia el enlace al portapapeles. El hi-score sigue guardándose en `localStorage`.

### Botones en pantalla

Los botones táctiles se dibujan sobre el canvas, con el tamaño en px CSS medido en el
dispositivo (`q / devicePixelRatio` px por unidad lógica):

| Botón | Radio dibujado | Zona táctil | Posición |
|---|---|---|---|
| Acción rizo + bomba (azul) | 33 → 51 px | 84 → 126 px | esquina inferior derecha (x=232, y=H-58) |
| Pausa (ámbar) | 16 → 24 px | 44 → 66 px | arriba a la derecha (x=237, y=40), fijo |
| Mute (altavoz) | 16 → 24 px | 44 → 66 px | arriba a la izquierda (x=19, y=40), fijo en todas las pantallas |

El botón de acción es **uno solo** (rizo + bomba): 22 px lógicos de radio, con un único
ícono en pixel art (P-38 visto desde arriba dentro del aro del loop, con la estela degradada
rojo → naranja → amarillo y la cabeza clara arriba a la derecha). El mismo ícono cacheado se
reutiliza en el contador del HUD y en el ítem de carga (que además lleva un aura pulsante).
La zona táctil nunca baja de 44 px de diámetro (40 px para
la pausa, 52 px para la acción): el hit-test suma
6 px lógicos de margen y, si la pantalla escala poco, agranda el radio hasta llegar al
mínimo. Mute y pausa están en **posición fija** en todas las pantallas (mute a la izquierda,
pausa a la derecha, los dos justo debajo de la franja del HUD superior), sin tapar la
barra de vida del jefe. El botón de mute está disponible en todos los estados (juego,
pausa, título y menú), funciona con el dedo y con el mouse, y comparte estado con la
tecla `M` y con la opción `MUSICA`: silencia **solo la música**,
los efectos suenan igual.

## Estructura

```
public/
  index.html          # markup + links (manifest, iconos, CSS) + scripts clásicos
  css/
    style.css         # estilos
  js/
    config.js         # constantes, niveles, utilidades y ajuste del canvas (fit/fullscreen)
    sprites.js        # pixel-art: paleta, helpers de dibujo y sprites de jugador/enemigos
    bosses.js         # sprites de los jefes
    scenery.js        # fondos procedurales: mar, nubes, islas, arrecifes, costa
    audio.js          # música y efectos (WebAudio)
    input.js          # teclado y táctil
    enemies.js        # enemigos, oleadas, trayectorias y jefes
    player.js         # disparo, rizo, bomba especial y daño
    game.js           # estado, arranque de nivel y bucle de actualización
    menus.js          # navegación de menús y opciones
    share.js          # imagen 1080x1920 del puntaje + Web Share API (compartir)
    render.js         # dibujo del mundo
    hud.js            # marcador y pantallas de menú
    main.js           # bucle principal y arranque
    pwa.js            # registro del service worker y recarga automática al actualizarse
  fonts/
    PressStart2P.woff2  # tipografía pixelada local (sin dependencia de Google Fonts)
  icons/              # iconos PWA (192, 512, maskable 512, apple-touch 180) generados por tools/iconos.mjs
  manifest.webmanifest # manifest PWA (instalable, portrait, fullscreen)
  sw.js               # service worker: precache, network-first js/css/html, cache-first fuentes/iconos
docs/
  ANALISIS.md         # hallazgos priorizados del código original, con línea y fix
  MEJORAS.md          # qué se implementó y qué queda pendiente
  img/                # capturas antes/después + log de consola
tools/
  capturas.mjs        # smoke test visual con Playwright (no lo usa el juego)
  tactil.mjs          # prueba de los botones tactiles con Playwright (emulacion tactil)
  dano.mjs            # capturas de las 4 fases de dano + 0 canvas nuevos por frame
  transicion.mjs      # secuencia de la transicion entre niveles + log de estados
  verificar.mjs       # simulacion de balance, curva de dificultad (jefes), TTK por enemigo, spawns de barcos, pico de audio y capturas
  spawns.mjs          # 2000 spawns de barcos por nivel: 0 solapamientos y 0 sobre tierra
  creditos.mjs        # sistema de 3 fichas: 3 continues -> PUNTAJE FINAL, sin doble gasto
  compartir.mjs       # poster 1080x1920 + miniaturas + Web Share API + fallbacks (descarga y wa.me)
  muerte.mjs          # tira de frames de la muerte del jugador en 6 situaciones (+ antes/después)
  accion.mjs          # acción única (rizo+bomba) con teclado y táctil + disparo solo con el dedo apoyado
  explosion.mjs       # explosión del jugador sin recuadro: test de sprite + esquinas + capturas DPR 2.6/2.75
  items.mjs           # items: caducidad, parpadeo/aro, carga unificada, 1UP raro y posición en pantalla
  icono-accion.mjs    # ícono de la acción única (P-38 en aro de loop): capturas x4 y control de canvas por frame
  fase.mjs            # cambio de fase de los jefes: sin cartel a pantalla completa + señales discretas
  version.mjs         # hashea public/ y escribe VERSION + assets en public/sw.js (antes de cada deploy)
  iconos.mjs          # genera public/icons/ con el sprite del avión del juego
  pwa-verificar.mjs   # verifica la PWA: registro, instalabilidad, offline y auto-actualización
firebase.json         # hosting estático → public/ (headers: no-cache para sw/manifest/js/css, cache largo para icons/fonts)
package.json          # scripts npm (serve, version, iconos, pwa, deploy) — sin dependencias
```

## Compuestos

- `docs/ANALISIS.md` — 20 hallazgos priorizados (P0 bugs / P1 game-feel / P2 rendimiento) con la línea y el fix.
- `docs/MEJORAS.md` — detalle de lo implementado + backlog.
- `docs/img/` — capturas `antes-*` (versión original) y `despues-*` (actual), más `*-consola.txt`.
- `docs/img/compartir-ejemplo-{N1,N3,win}.png` (+ `-mini400.png`) — los tres posters de compartir y
  cómo se ven en miniatura de 400 px.
- `docs/img/muerte-antes.png` / `muerte-despues.png` — hojas de frames de la muerte del jugador
  antes y después del arreglo (y `muerte-*-<situación>.png` con la tira completa de cada una).
- `docs/img/fase-b1..b5.png` / `fase-alerta.png` — las señales discretas del cambio de fase de cada
  jefe y la alerta compacta.
- `docs/img/pwa-*.png` + `pwa-verificacion.txt` — evidencia de la PWA: arranque offline, aviso de versión
  nueva y salida completa de `npm run pwa`.
- `docs/img/tactil-*.png` + `tactil-consola.txt` + `tactil-medidas.json` — evidencia de los botones táctiles:
  título, juego, pausa y estado silenciado en 375×812 y 411×850, con las medidas en px CSS.

## Notas

- Los scripts son clásicos (no módulos ES) y comparten el ámbito global del documento, así que el juego
  funciona igual abriendo `public/index.html` por `file://` que servido por HTTP.
- El hi-score y los ajustes de audio (música/efectos) se guardan en `localStorage`.
- El canvas se escala a píxeles enteros usando `devicePixelRatio`, así que se ve nítido en HiDPI.
- La tipografía se sirve localmente: si no hay red, el juego se ve igual.
- El service worker sirve html/js/css con *network-first* (siempre la versión más nueva que se pueda)
  y fuentes/iconos con *cache-first*. El `VERSION` de `public/sw.js` lo genera `tools/version.mjs`.
