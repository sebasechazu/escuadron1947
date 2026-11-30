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
  verificar.mjs       # simulacion de balance, assert de spawns, pico de audio y capturas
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
- `docs/img/pwa-*.png` + `pwa-verificacion.txt` — evidencia de la PWA: arranque offline, aviso de versión
  nueva y salida completa de `npm run pwa`.

## Notas

- Los scripts son clásicos (no módulos ES) y comparten el ámbito global del documento, así que el juego
  funciona igual abriendo `public/index.html` por `file://` que servido por HTTP.
- El hi-score y los ajustes de audio (música/efectos) se guardan en `localStorage`.
- El canvas se escala a píxeles enteros usando `devicePixelRatio`, así que se ve nítido en HiDPI.
- La tipografía se sirve localmente: si no hay red, el juego se ve igual.
- El service worker sirve html/js/css con *network-first* (siempre la versión más nueva que se pueda)
  y fuentes/iconos con *cache-first*. El `VERSION` de `public/sw.js` lo genera `tools/version.mjs`.
