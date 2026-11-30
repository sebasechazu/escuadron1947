# Escuadrón 1947

Shoot'em up vertical (shmup) estilo *1942*: un avión de la RAF contra cinco oleadas de cazas, con
jefes por nivel. Pixel art de 32 bits (SNES / Neo Geo / PS1 temprana), renderizado en canvas 2D.

Juego en HTML + CSS + JS plano, sin build y sin dependencias de runtime. `public/index.html`
solo trae el markup y carga `public/css/style.css` más los scripts clásicos de `public/js/`.
Se publica como estático en Firebase Hosting.

## Correr

```bash
npx serve public          # http://localhost:3000
```

Cualquier servidor estático de la carpeta `public/` sirve. También:

```bash
firebase deploy --only hosting
```

## Controles

| Acción | Teclado | Táctil |
|---|---|---|
| Mover | Flechas / WASD | Arrastrar en pantalla |
| Disparar | `Z` / `Espacio` / `J` | Automático |
| Rizo (roll) | `X` / `K` | Botón **RIZO** (izq.) |
| Bomba especial | `C` / `L` | Botón **BOMBA** (der.) |
| Pausa | `P` / `Esc` | Botón **II** (arriba der.) |
| Pantalla completa | `F` | — |
| Silenciar música | `M` | Menú `OPCIONES` |

El menu principal se recorre con `Enter` / `Espacio` / `Z` y las flechas.

## Estructura

```
public/
  index.html          # markup + <link> al CSS + <script> a los JS (25 líneas)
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
    render.js         # dibujo del mundo
    hud.js            # marcador y pantallas de menú
    main.js           # bucle principal y arranque
  fonts/
    PressStart2P.woff2  # tipografía pixelada local (sin dependencia de Google Fonts)
docs/
  ANALISIS.md         # hallazgos priorizados del código original, con línea y fix
  MEJORAS.md          # qué se implementó y qué queda pendiente
  img/                # capturas antes/después + log de consola
tools/
  capturas.mjs        # smoke test visual con Playwright (no lo usa el juego)
  verificar.mjs       # simulacion de balance, assert de spawns, pico de audio y capturas
firebase.json         # hosting estático → public/
```

## Compuestos

- `docs/ANALISIS.md` — 20 hallazgos priorizados (P0 bugs / P1 game-feel / P2 rendimiento) con la línea y el fix.
- `docs/MEJORAS.md` — detalle de lo implementado + backlog.
- `docs/img/` — capturas `antes-*` (versión original) y `despues-*` (actual), más `*-consola.txt`.

## Notas

- Los scripts son clásicos (no módulos ES) y comparten el ámbito global del documento, así que el juego
  funciona igual abriendo `public/index.html` por `file://` que servido por HTTP.
- El hi-score y los ajustes de audio (música/efectos) se guardan en `localStorage`.
- El canvas se escala a píxeles enteros usando `devicePixelRatio`, así que se ve nítido en HiDPI.
- La tipografía se sirve localmente: si no hay red, el juego se ve igual.
