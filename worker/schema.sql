-- worker/schema.sql - esquema del ranking (D1 / SQLite)
-- Se aplica con:  npx wrangler d1 execute escuadron1947-ranking --file=worker/schema.sql --remote

CREATE TABLE IF NOT EXISTS partidas (
  ticket  TEXT PRIMARY KEY,   -- ticket aleatorio de un solo uso
  inicio  INTEGER NOT NULL,   -- ms epoch: momento de /start
  creado  INTEGER NOT NULL,
  usado   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS niveles (
  ticket TEXT NOT NULL,       -- partida
  nivel  INTEGER NOT NULL,    -- 1..5, en orden
  puntos INTEGER NOT NULL,    -- puntos del nivel
  ts     INTEGER NOT NULL,
  PRIMARY KEY (ticket, nivel)
);

CREATE TABLE IF NOT EXISTS scores (
  id     INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,       -- ^[A-Z0-9]{1,5}$
  puntos INTEGER NOT NULL,
  kaneda INTEGER NOT NULL DEFAULT 0,   -- 1 si vencio a Kaneda
  fecha  INTEGER NOT NULL     -- ms epoch
);

CREATE INDEX IF NOT EXISTS idx_scores_puntos ON scores(puntos DESC, fecha ASC);

CREATE TABLE IF NOT EXISTS tasa (
  hash TEXT PRIMARY KEY,      -- hash de la IP (la IP nunca se guarda)
  vent INTEGER NOT NULL,      -- ventana de tasa (epoch / 60)
  n    INTEGER NOT NULL       -- pedidos en la ventana
);
