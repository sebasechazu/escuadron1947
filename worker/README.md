# Worker del ranking — Escuadrón 1947

API mínima para la tabla de los 10 mejores puntajes. **Cloudflare Worker + D1** (SQLite),
un solo archivo `index.js` sin dependencias (módulo ES).

## Endpoints

| Método | Ruta | Cuerpo | Respuesta |
|---|---|---|---|
| GET | `/top` | — | `{ok:true, top:[{puesto, nombre, puntos, kaneda, fecha}]}` (10 filas) |
| POST | `/start` | `{}` | `{ok:true, ticket, expira}` — ticket aleatorio de un solo uso |
| POST | `/level` | `{ticket, level, points}` | `{ok:true, nivel, puntos}` |
| POST | `/submit` | `{ticket, name, score, kaneda}` | `{ok:true, puesto, puntos, kaneda}` |

**No existe ningún endpoint para editar ni borrar** (`PUT`/`PATCH`/`DELETE` devuelven 405).
Todos los errores devuelven `{ok:false, error:"..."}` con un código HTTP acorde
(400 validación, 403 origen, 404 ticket/ruta, 409 ticket usado o nivel repetido,
410 ticket vencido, 413 cuerpo demasiado grande, 429 exceso de pedidos, 405 método).

## Alta en Cloudflare

```bash
npm i -g wrangler            # una sola vez
wrangler login

# 1. crear la base D1 (copiá el database_id que imprime)
wrangler d1 create escuadron1947-ranking

# 2. pegarlo en worker/wrangler.toml (database_id = "...")

# 3. crear las tablas
wrangler d1 execute escuadron1947-ranking --file=worker/schema.sql --remote

# 4. publicar el worker
wrangler deploy
# -> https://escuadron1947-ranking.<tu-sucuenta>.workers.dev

# 5. apuntar el juego a esa URL (public/js/config.js)
const RANKING_URL = 'https://escuadron1947-ranking.<tu-sucuenta>.workers.dev';
```

Después: `npm run version` (reescribe el `VERSION` del service worker) y el deploy del
hosting con `npm run deploy`.

En desarrollo se puede probar sin publicar nada:
```bash
node tools/worker-test.mjs          # pruebas del worker (D1 imitado con node:sqlite)
node tools/ranking.mjs              # ranking dentro del juego (levanta el worker local)
```
Y en el navegador: `http://localhost:5055/?ranking=http://localhost:5082` (solo en hosts de
desarrollo; `kHost()` lo bloquea en el sitio público).

## Reglas de la API

- **CORS**: solo `escuadron1947-sebas.web.app`, los canales preview
  (`escuadron1947-sebas--*.web.app`) y `localhost`. Un `Origin` desconocido devuelve 403.
- **Tasa por IP**: 30 pedidos por minuto y IP. Se guarda el **hash SHA-256** de la IP (con sal),
  nunca la IP.
- **Cuerpo**: máximo 1 KB y JSON.
- **Consultas parametrizadas** en todo momento (valores con `?`).
- **Nombre**: `^[A-Z0-9]{1,5}$`. **Puntaje**: entero no negativo.

### Anti-trampa

- El ticket se consume de forma **atómica** al enviar el resultado (`UPDATE ... WHERE usado=0`)
  y **vence a las 6 h**.
- Los niveles se registran **en orden 1..5** y cada uno necesita un **tiempo mínimo**
  acumulado desde `/start`: `LV[n-1].len + 15` → 75 / 156 / 241 / 330 / 423 s.
- Cada nivel tiene un **tope de puntos** (generoso: ~1,6× el máximo teórico medido):
  80 000 / 110 000 / 165 000 / 170 000 / 235 000.
- El **puntaje final** no puede pasar la suma de los niveles registrados + el tope del nivel
  siguiente (partida terminada a medias) + 100 000 si venció a Kaneda.
- **Kaneda** solo con los 5 niveles registrados, puntaje de campaña > 350 000 y tiempo suficiente
  (450 s: campaña + duelo).

## Pruebas

```bash
node tools/worker-test.mjs
```

Corrige el mismo `worker/index.js` que se despliega, con D1 imitado por `node:sqlite`
(`tools/d1-mock.mjs`). Cubre: flujo legítimo completo (con y sin Kaneda) y los rechazos:
sin ticket, ticket reusado, ticket vencido, puntaje inflado, niveles salteados, niveles
demasiado rápidos, Kaneda sin haber llegado, nombre inválido, origen no permitido, exceso de
pedidos y ausencia de endpoints para editar/borrar.
