/* worker/index.js - API del ranking de Escuadron 1947
   Cloudflare Worker + D1 (SQLite). Modulo ES, sin dependencias.
   Exporta `fetch` (default de Cloudflare) y `handle(req, env)` para correrlo
   en Node (tools/worker-test.mjs y tools/ranking.mjs usan el MISMO codigo).

   Endpoints (no hay ninguno para editar ni borrar):
     GET  /top      -> los 10 mejores
     POST /start    -> ticket de partida (un solo uso, con vencimiento)
     POST /level    -> registra un nivel completado
     POST /submit   -> guarda el puntaje con nombre

   Anti-trampa: el ticket ata la partida, los niveles se registran en orden 1..5
   con un tiempo minimo por nivel y un tope de puntos por nivel, y el ticket se
   consume de forma atomica al enviar el resultado. */

const MAX_BODY = 1024;              // bytes: el cuerpo es minusculo (ticket, nombre, puntos)
const TTL_MS = 6*3600*1000;         // vida del ticket (6 h)
const RATE_VENTANA = 60;            // s de la ventana de tasa
const RATE_MAX = 30;                // pedidos por IP y ventana
const NIVELES = 5;
const SAL = 'esc1947-ranking-v1';   // sal del hash de IP (no se guarda la IP, solo el hash)

/* ---------- topes por nivel (generosos: 1,6x del maximo teorico medido) ----------
   Maximo teorico por nivel = puntos de enemigos (oleadas) + 3 grupos especiales
   + jefe (10000*(n)) + items (medalla 1000 / item al tope 2000) + cargas sobrantes
   (5*2000). Medido con el modelo de oleadas del juego:
     N1 20345+3000+10000+ 7250+10000 =  50595  -> tope  80000
     N2 30388+3000+20000+ 6710+10000 =  70098  -> tope 110000
     N3 35414+3000+30000+10000+10000 = 108414  -> tope 165000
     N4 47525+3000+40000+11000+10000 = 111525  -> tope 170000
     N5 68031+3000+50000+19000+10000 = 150031  -> tope 235000
   Un jugador legitimo no llega ni al 60 % del tope. */
const TOPES = [80000, 110000, 165000, 170000, 235000];

/* ---------- tiempo minimo por nivel (segundos desde /start) ----------
   min(n) = LV[n-1].len + 15 (despeje + calma + cartel del piloto + jefe + tally).
   El cartel dura la mitad si ese jefe ya se presento antes, asi que 15 s alcanza
   siempre. El nivel se informa al terminar el tally, no al empezar.
   acumulado: 75 / 156 / 241 / 330 / 423 s */
const MIN_NIVEL = [75, 156, 241, 330, 423];
const MIN_KANEDA = 450;             // campana completa + duelo contra Kaneda (presentacion + pelea + margen)
const KANEDA_BASE = 350000;         // puntaje de campana minimo para habilitar el duelo (KANEDA_BASE del juego)
const KANEDA_BONO = 100000;         // bono por vencer a Kaneda

const NOMBRE_RE = /^[A-Z0-9]{1,5}$/;
const TICKET_RE = /^[0-9a-f]{32}$/;

/* ---------- origenes permitidos (CORS) ---------- */
const ORIGENES_OK = o => {
  if(!o)return false;
  let h = String(o).toLowerCase();
  const m = /^(?:https?:\/\/)?([^/:]+)/.exec(h);     // el Origin trae el esquema y el puerto
  if(m)h = m[1];
  if(h == 'escuadron1947-sebas.web.app')return true;
  if(/^escuadron1947-sebas--[a-z0-9-]+\.web\.app$/.test(h))return true;   // canales preview
  if(h == 'localhost' || h == '127.0.0.1' || h == '[::1]' || h == '::1')return true;
  return false};

/* ---------- helpers ---------- */
const ahora = env => (env && typeof env.now == 'function' ? env.now(): Date.now());
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers}});
const cors = origin => ORIGENES_OK(origin) ? {
  'access-control-allow-origin': origin,
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
  'access-control-max-age': '600',
  'vary': 'Origin'}: {};
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const iso = ms => new Date(ms).toISOString().slice(0, 10);

async function hashIp(ip, sal) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sal + '|' + ip));
  return hex(b).slice(0, 32)}                       // solo el hash: la IP no se guarda nunca

function ipDe(req) {
  return req.headers.get('CF-Connecting-IP')
      || (req.headers.get('X-Forwarded-For') || '').split(',')[0].trim()
      || 'local'}

/* ---------- tabla de tasa (hash de IP) ---------- */
async function tasaOK(env, ip) {
  const sal = (env && env.SALT) || SAL;
  const h = await hashIp(ip, sal);
  const vent = Math.floor(ahora(env)/1000/RATE_VENTANA);
  await env.DB.prepare(
    'INSERT INTO tasa(hash, vent, n) VALUES(?,?,1) ' +
    'ON CONFLICT(hash) DO UPDATE SET n = CASE WHEN vent = ? THEN n+1 ELSE 1 END, vent = ?'
  ).bind(h, vent, vent, vent).run();
  const row = await env.DB.prepare('SELECT n FROM tasa WHERE hash = ?').bind(h).first();
  return !row || row.n <= RATE_MAX}

/* ---------- validacion ---------- */
const entero = v => typeof v == 'number' && Number.isInteger(v) && v >= 0;
async function cuerpo(req) {
  const txt = await req.text();
  if(txt.length > MAX_BODY)return {error: 'cuerpo', status: 413};
  try {
    const o = JSON.parse(txt || '{}');
    if(!o || typeof o != 'object' || Array.isArray(o))return {error: 'cuerpo', status: 400};
    return {o}} catch(e) {
    return {error: 'cuerpo', status: 400}}}

/* ---------- ticket ---------- */
async function ticketDe(env, tk) {
  if(typeof tk != 'string' || !TICKET_RE.test(tk))return null;
  const row = await env.DB.prepare('SELECT inicio, usado FROM partidas WHERE ticket = ?').bind(tk).first();
  if(!row)return null;
  if(row.usado)return {usado: true};
  if(ahora(env) - row.inicio > TTL_MS)return {vencido: true};
  return {inicio: row.inicio}}

/* ---------- endpoints ---------- */
async function top(env) {
  const res = await env.DB.prepare(
    'SELECT nombre, puntos, kaneda, fecha FROM scores ORDER BY puntos DESC, fecha ASC, id ASC LIMIT 10').all();
  const lista = (res.results || []).map((r, i) => ({
    puesto: i+1, nombre: r.nombre, puntos: r.puntos, kaneda: r.kaneda ? 1: 0, fecha: iso(r.fecha)}));
  return {ok: true, top: lista}}

async function start(env) {
  const t = new Uint8Array(16);
  crypto.getRandomValues(t);
  const ticket = hex(t);
  const t0 = ahora(env);
  await env.DB.prepare('INSERT INTO partidas(ticket, inicio, creado, usado) VALUES(?,?,?,0)')
    .bind(ticket, t0, t0).run();
  return json({ok: true, ticket, expira: t0 + TTL_MS})}

async function nivel(env, o) {
  const {ticket, level, points} = o;
  if(typeof ticket != 'string' || !TICKET_RE.test(ticket))return json({ok: false, error: 'ticket'}, 400);
  if(!entero(level) || level < 1 || level > NIVELES)return json({ok: false, error: 'nivel'}, 400);
  if(!entero(points))return json({ok: false, error: 'puntos'}, 400);
  const tk = await ticketDe(env, ticket);
  if(!tk)return json({ok: false, error: 'ticket'}, 404);
  if(tk.usado)return json({ok: false, error: 'usado'}, 409);
  if(tk.vencido)return json({ok: false, error: 'vencido'}, 410);
  const prev = await env.DB.prepare('SELECT nivel, puntos FROM niveles WHERE ticket = ? ORDER BY nivel').bind(ticket).all();
  const rows = prev.results || [];
  const ya = rows.find(r => r.nivel == level);
  if(ya) {                                   // reenvio del mismo nivel: idempotente
    if(ya.puntos != points)return json({ok: false, error: 'nivel repetido'}, 409);
    return json({ok: true, nivel: level, puntos: points})}
  if(level != rows.length + 1)return json({ok: false, error: 'orden'}, 400);   // en orden 1..5
  if(points > TOPES[level-1])return json({ok: false, error: 'puntaje'}, 400);
  const elapsed = (ahora(env) - tk.inicio)/1000;
  if(elapsed < MIN_NIVEL[level-1])return json({ok: false, error: 'muy rapido', faltan: Math.ceil(MIN_NIVEL[level-1]-elapsed)}, 400);
  await env.DB.prepare('INSERT OR REPLACE INTO niveles(ticket, nivel, puntos, ts) VALUES(?,?,?,?)')
    .bind(ticket, level, points, ahora(env)).run();
  return json({ok: true, nivel: level, puntos: points})}

async function submit(env, o) {
  const {ticket, name, score, kaneda} = o;
  if(typeof ticket != 'string' || !TICKET_RE.test(ticket))return json({ok: false, error: 'ticket'}, 400);
  if(typeof name != 'string' || !NOMBRE_RE.test(name))return json({ok: false, error: 'nombre'}, 400);
  if(!entero(score))return json({ok: false, error: 'puntaje'}, 400);
  const k = kaneda == null ? 0: kaneda;
  if(k !== 0 && k !== 1)return json({ok: false, error: 'kaneda'}, 400);
  const tk = await ticketDe(env, ticket);
  if(!tk)return json({ok: false, error: 'ticket'}, 404);
  if(tk.usado)return json({ok: false, error: 'usado'}, 409);
  if(tk.vencido)return json({ok: false, error: 'vencido'}, 410);
  const res = await env.DB.prepare('SELECT nivel, puntos FROM niveles WHERE ticket = ? ORDER BY nivel').bind(ticket).all();
  const rows = res.results || [];
  const suma = rows.reduce((a, r) => a + r.puntos, 0);
  const prox = rows.length + 1;
  const tope = suma + (prox <= NIVELES ? TOPES[prox-1]: 0) + (k ? KANEDA_BONO: 0);
  if(score > tope)return json({ok: false, error: 'puntaje', tope}, 400);
  if(k) {
    const campana = score - KANEDA_BONO;
    if(rows.length != NIVELES)return json({ok: false, error: 'kaneda'}, 400);
    if(campana <= KANEDA_BASE)return json({ok: false, error: 'kaneda'}, 400);
    if(campana > suma)return json({ok: false, error: 'kaneda'}, 400);
    const el = (ahora(env) - tk.inicio)/1000;
    if(el < MIN_KANEDA)return json({ok: false, error: 'muy rapido', faltan: Math.ceil(MIN_KANEDA-el)}, 400)}
  // consumo atomico del ticket (un solo uso)
  const cons = await env.DB.prepare('UPDATE partidas SET usado = 1 WHERE ticket = ? AND usado = 0').bind(ticket).run();
  const cambios = (cons && cons.meta && cons.meta.changes != null) ? cons.meta.changes: 0;
  if(cambios !== 1)return json({ok: false, error: 'usado'}, 409);
  const t0 = ahora(env);
  await env.DB.prepare('INSERT INTO scores(nombre, puntos, kaneda, fecha) VALUES(?,?,?,?)')
    .bind(name, score, k, t0).run();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE puntos > ?').bind(score).first();
  return json({ok: true, puesto: (r ? r.n: 0) + 1, puntos: score, kaneda: k})}

/* ---------- ruteo ---------- */
export async function handle(req, env) {
  const origin = req.headers.get('Origin');
  if(origin && !ORIGENES_OK(origin))return json({ok: false, error: 'origen'}, 403);
  const h = cors(origin);
  if(req.method == 'OPTIONS')return new Response(null, {status: 204, headers: h});
  if(!env || !env.DB)return json({ok: false, error: 'db'}, 500);
  const url = new URL(req.url);
  const ruta = url.pathname.replace(/\/+$/, '') || '/';
  const ok = await tasaOK(env, ipDe(req));
  if(!ok)return json({ok: false, error: 'muchos'}, 429, h);
  if(ruta == '/top') {
    if(req.method != 'GET')return json({ok: false, error: 'metodo'}, 405, h);
    try {
      return json(await top(env), 200, h)} catch(err) {
      return json({ok: false, error: 'db'}, 500, h)}}
  if(ruta == '/start' || ruta == '/level' || ruta == '/submit') {
    if(req.method != 'POST')return json({ok: false, error: 'metodo'}, 405, h);
    const c = await cuerpo(req);
    if(c.error)return json({ok: false, error: c.error}, c.status, h);
    const r = ruta == '/start' ? await start(env): ruta == '/level' ? await nivel(env, c.o): await submit(env, c.o);
    return new Response(r.body, {status: r.status, headers: {...Object.fromEntries(r.headers), ...h}})}
  return json({ok: false, error: 'ruta'}, 404, h)}

export default {fetch: (req, env) => handle(req, env)};
