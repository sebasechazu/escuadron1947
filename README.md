# Escuadrón 1947

Shoot'em up vertical (shmup) estilo *1942*: un avión de la RAF contra cinco oleadas de cazas, con
jefes por nivel. Pixel art de 32 bits (SNES / Neo Geo / PS1 temprana), renderizado en canvas 2D.

Todo el juego vive en `public/index.html`: HTML + CSS + JS inline, sin build, sin dependencias
de runtime. Se publica como estático en Firebase Hosting.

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
  index.html          # juego completo: markup + estilos + lógica (un solo archivo)
  fonts/
    PressStart2P.woff2  # tipografía pixelada local (sin dependencia de Google Fonts)
docs/
  ANALISIS.md         # hallazgos priorizados del código original, con línea y fix
  MEJORAS.md          # qué se implementó y qué queda pendiente
  img/                # capturas antes/después + log de consola
tools/
  capturas.mjs        # smoke test visual con Playwright (no lo usa el juego)
firebase.json         # hosting estático → public/
```

## Compuestos

- `docs/ANALISIS.md` — 20 hallazgos priorizados (P0 bugs / P1 game-feel / P2 rendimiento) con la línea y el fix.
- `docs/MEJORAS.md` — detalle de lo implementado + backlog.
- `docs/img/` — capturas `antes-*` (versión original) y `despues-*` (actual), más `*-consola.txt`.

## Notas

- El hi-score y los ajustes de audio (música/efectos) se guardan en `localStorage`.
- El canvas se escala a píxeles enteros usando `devicePixelRatio`, así que se ve nítido en HiDPI.
- La tipografía se sirve localmente: si no hay red, el juego se ve igual.
