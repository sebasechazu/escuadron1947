/* tools/worker-test.mjs
   Pruebas del Worker del ranking: se ejecuta el MISMO worker/index.js que
   va a Cloudflare, con D1 imitado por node:sqlite (sin dependencias).

   Casos: flujo legitimo completo; rechazados sin ticket, ticket reusado,
   puntaje inflado, niveles salteados, niveles demasiado rapidos, kaneda sin
   haber llegado, nombre invalido, origen no permitido, exceso de pedidos.

   Uso:  node tools/worker-test.mjs
*/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { d1, dbNueva } from './d1-mock.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { handle } = await import(pathToFileURL(path.join(ROOT, 'worker/index.js')).href);

const db = dbNueva(fs.readFileSync(path.join(ROOT, 'worker/schema.sql'), 'utf8'));

/* ---------- reloj falso ---------- */
let reloj = 1750000000000;                 // ms epoch
const env = {DB: d1(db), now: () => reloj};
const avanzar = s => { reloj += s*1000};

const fallos = [];
const ok = (cond, txt, extra) => {
  console.log((cond ? 'OK   ': 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra: ''));
  if(!cond)fallos.push(txt);
  return cond};

async function call(metodo, ruta, cuerpo, o = {}) {
  const ip = o.ip === undefined ? '1.2.3.4': o.ip;
  const origin = o.origin === undefined ? 'https://escuadron1947-sebas.web.app': o.origin;
  const h = new Headers();
  if(origin)h.set('Origin', origin);
  if(ip)h.set('CF-Connecting-IP', ip);
  if(cuerpo !== undefined)h.set('content-type', 'application/json');
  const req = new Request('https://rank.example' + ruta, {
    method: metodo, headers: h,
    body: cuerpo === undefined ? undefined: JSON.stringify(cuerpo)});
  const res = await handle(req, env);
  let data = null;
  try { data = await res.json()} catch(e) {}
  return {status: res.status, data, headers: res.headers}}

/* ---------- helpers de flujo ---------- */
/* minimos acumulados del worker: len + 15 s por nivel (60/66/70/74/78 + 15) */
const MIN = [75, 156, 241, 330, 423];
const T0 = 100, T1 = 106, T2 = 110, T3 = 114, T4 = 118;   // segundos por nivel (con margen sobre el minimo)
async function jugar(niveles, ip) {
  const s = await call('POST', '/start', {}, {ip});
  const tk = s.data.ticket;
  let suma = 0;
  for(const [n, pts] of niveles) {
    avanzar([T0, T1, T2, T3, T4][n-1]);
    await call('POST', '/level', {ticket: tk, level: n, points: pts}, {ip});
    suma += pts}
  return {tk, suma}}

/* ============================================================
   1. flujo legitimo completo (5 niveles + Kaneda)
   ============================================================ */
{
  const ip = '10.0.0.1';
  const s = await call('POST', '/start', {}, {ip});
  ok(s.status == 200 && typeof s.data.ticket == 'string' && /^[0-9a-f]{32}$/.test(s.data.ticket),
    '/start devuelve un ticket aleatorio', s.data.ticket);
  ok(s.headers.get('cache-control') == 'no-store', '/start no se cachea');
  const tk = s.data.ticket;
  const PUNTOS = [50000, 70000, 90000, 100000, 120000];
  for(let i = 0; i < 5; i++) {
    avanzar([T0, T1, T2, T3, T4][i]);
    const r = await call('POST', '/level', {ticket: tk, level: i+1, points: PUNTOS[i]}, {ip});
    ok(r.status == 200 && r.data.ok, 'nivel ' + (i+1) + ' registrado', JSON.stringify(r.data));}
  const suma = PUNTOS.reduce((a, b) => a + b, 0);
  avanzar(42);                                        // duelo contra Kaneda
  const sub = await call('POST', '/submit', {ticket: tk, name: 'SEBAS', score: suma + 100000, kaneda: 1}, {ip});
  ok(sub.status == 200 && sub.data.ok, 'envio legitimo (con Kaneda) aceptado', JSON.stringify(sub.data));
  const top = await call('GET', '/top', undefined, {ip});
  ok(top.status == 200 && top.data.top.length == 1 && top.data.top[0].nombre == 'SEBAS'
     && top.data.top[0].puntos == suma + 100000 && top.data.top[0].kaneda == 1,
    'el puntaje aparece en /top con la estrella de Kaneda', JSON.stringify(top.data.top[0]));
  ok(typeof top.data.top[0].fecha == 'string' && /^\d{4}-\d{2}-\d{2}$/.test(top.data.top[0].fecha),
    '/top trae la fecha', top.data.top[0].fecha);
  ok(top.data.top[0].puesto == 1, '/top trae el puesto');

  /* --- ticket reusado --- */
  const re = await call('POST', '/submit', {ticket: tk, name: 'OTRO', score: 1000, kaneda: 0}, {ip});
  ok(re.status == 409 && re.data.error == 'usado', 'un ticket no se puede reusar', JSON.stringify(re.data));

  /* --- sin ticket --- */
  const st1 = await call('POST', '/submit', {ticket: 'f'.repeat(32), name: 'X', score: 10, kaneda: 0}, {ip});
  ok(st1.status == 404, 'submit sin ticket valido: rechazado', st1.status + ' ' + JSON.stringify(st1.data));
  const st2 = await call('POST', '/level', {level: 1, points: 100}, {ip});
  ok(st2.status == 400, 'level sin ticket: rechazado', st2.status + ' ' + JSON.stringify(st2.data));
  const st3 = await call('POST', '/submit', {ticket: tk, name: 'X', score: 10, kaneda: 0}, {ip: '10.0.0.2'});
  ok(st3.status == 409, 'submit con ticket ya usado (otra IP): rechazado', st3.status);
}

/* ============================================================
   2. puntaje inflado
   ============================================================ */
{
  const ip = '10.0.0.3';
  const {tk, suma} = await jugar([[1, 50000]], ip);
  const r = await call('POST', '/submit', {ticket: tk, name: 'CHEAT', score: 500000, kaneda: 0}, {ip});
  ok(r.status == 400 && r.data.error == 'puntaje', 'puntaje inflado: rechazado', JSON.stringify(r.data));
  ok(r.data.tope === suma + 110000, 'el tope enviado es suma + tope del siguiente nivel', r.data.tope);
  const r2 = await call('POST', '/submit', {ticket: tk, name: 'CHEAT', score: suma + 100000, kaneda: 0}, {ip});
  ok(r2.status == 200, 'el puntaje dentro del tope se acepta', JSON.stringify(r2.data));
}

/* ============================================================
   3. niveles salteados / demasiado rapidos
   ============================================================ */
{
  const ip = '10.0.0.4';
  const s = await call('POST', '/start', {}, {ip});
  const tk = s.data.ticket;
  const r = await call('POST', '/level', {ticket: tk, level: 2, points: 10000}, {ip});
  ok(r.status == 400 && r.data.error == 'orden', 'nivel salteado (2 sin el 1): rechazado', JSON.stringify(r.data));
  const r2 = await call('POST', '/level', {ticket: tk, level: 1, points: 10000}, {ip});
  ok(r2.status == 400 && r2.data.error == 'muy rapido', 'nivel demasiado rapido: rechazado', JSON.stringify(r2.data));
  ok(r2.data.faltan == MIN[0], 'el servidor dice cuantos segundos faltan', JSON.stringify(r2.data));
  avanzar(MIN[0] - 1);
  const r2b = await call('POST', '/level', {ticket: tk, level: 1, points: 10000}, {ip});
  ok(r2b.status == 400 && r2b.data.error == 'muy rapido' && r2b.data.faltan == 1,
    'un segundo antes del minimo real todavia se rechaza', JSON.stringify(r2b.data));
  avanzar(1);
  const r3 = await call('POST', '/level', {ticket: tk, level: 1, points: 10000}, {ip});
  ok(r3.status == 200, 'nivel 1 en el minimo real (' + MIN[0] + ' s): aceptado', JSON.stringify(r3.data));
  const r4 = await call('POST', '/level', {ticket: tk, level: 1, points: 10000}, {ip});
  ok(r4.status == 200, 'reenvio idempotente del mismo nivel: aceptado', JSON.stringify(r4.data));
  const r5 = await call('POST', '/level', {ticket: tk, level: 3, points: 10000}, {ip});
  ok(r5.status == 400 && r5.data.error == 'orden', 'nivel 3 con el 2 faltante: rechazado', JSON.stringify(r5.data));
  const r6 = await call('POST', '/level', {ticket: tk, level: 1, points: 99999}, {ip});
  ok(r6.status == 409, 'reenvio con otros puntos: rechazado', JSON.stringify(r6.data));
}

/* ============================================================
   3b. minimos acumulados por nivel
   ============================================================ */
{
  const ip = '10.0.0.13';
  const s = await call('POST', '/start', {}, {ip});
  const tk = s.data.ticket;
  const r = await call('POST', '/level', {ticket: tk, level: 1, points: 10000}, {ip});
  ok(r.data.faltan == MIN[0], 'el minimo del nivel 1 son ' + MIN[0] + ' s', r.data.faltan);
  avanzar(MIN[0]);
  const r1 = await call('POST', '/level', {ticket: tk, level: 1, points: 10000}, {ip});
  ok(r1.status == 200, 'nivel 1 en el minimo: aceptado', JSON.stringify(r1.data));
  const r2 = await call('POST', '/level', {ticket: tk, level: 2, points: 10000}, {ip});
  ok(r2.status == 400 && r2.data.error == 'muy rapido' && r2.data.faltan == MIN[1] - MIN[0],
    'el nivel 2 espera la parte que falta del acumulado', JSON.stringify(r2.data));
  avanzar(MIN[1] - MIN[0]);
  const r3 = await call('POST', '/level', {ticket: tk, level: 2, points: 10000}, {ip});
  ok(r3.status == 200, 'nivel 2 en su minimo acumulado: aceptado', JSON.stringify(r3.data));
}

/* ============================================================
   4. kaneda sin haber llegado
   ============================================================ */
{
  const ip = '10.0.0.5';
  const {tk, suma} = await jugar([[1, 50000], [2, 60000]], ip);
  const r = await call('POST', '/submit', {ticket: tk, name: 'TRUCO', score: suma + 100000, kaneda: 1}, {ip});
  ok(r.status == 400 && r.data.error == 'kaneda', 'kaneda sin los 5 niveles: rechazado', JSON.stringify(r.data));

  const ip2 = '10.0.0.6';
  const b = await jugar([[1, 50000], [2, 60000], [3, 60000], [4, 60000], [5, 60000]], ip2);
  const r2 = await call('POST', '/submit', {ticket: b.tk, name: 'TRUCO', score: b.suma + 100000, kaneda: 1}, {ip2});
  ok(r2.status == 400 && r2.data.error == 'kaneda', 'kaneda con campana < 350000: rechazado', JSON.stringify(r2.data));
  const r3 = await call('POST', '/submit', {ticket: b.tk, name: 'TRUCO', score: b.suma, kaneda: 0}, {ip2});
  ok(r3.status == 200, 'sin kaneda y con los 5 niveles: aceptado', JSON.stringify(r3.data));
}

/* ============================================================
   4b. el duelo de Kaneda tambien tiene minimo de tiempo
   ============================================================ */
{
  const ip = '10.0.0.14';
  const s = await call('POST', '/start', {}, {ip});
  const tk = s.data.ticket;
  let suma = 0;
  for(let n = 1; n <= 5; n++) {                 // lo mas rapido posible: los minimos exactos
    avanzar(MIN[n-1] - (n == 1 ? 0: MIN[n-2]));
    const r = await call('POST', '/level', {ticket: tk, level: n, points: 80000}, {ip});
    ok(r.status == 200, 'nivel ' + n + ' en el minimo exacto: aceptado', JSON.stringify(r.data));
    suma += 80000}
  const r = await call('POST', '/submit', {ticket: tk, name: 'PRON', score: suma + 100000, kaneda: 1}, {ip});
  ok(r.status == 400 && r.data.error == 'muy rapido' && r.data.faltan > 0,
    'duelo de Kaneda antes de tiempo: rechazado con faltan', JSON.stringify(r.data));
  avanzar(r.data.faltan || 1);
  const r2 = await call('POST', '/submit', {ticket: tk, name: 'PRON', score: suma + 100000, kaneda: 1}, {ip});
  ok(r2.status == 200 && r2.data.ok, 'duelo de Kaneda esperando lo que falta: aceptado', JSON.stringify(r2.data));
}

/* ============================================================
   5. nombre invalido
   ============================================================ */
{
  const ip = '10.0.0.7';
  const {tk} = await jugar([[1, 10000]], ip);
  for(const nm of ['', 'sebas', 'SEBASX', 'SEB AS', 'SEBAS!', 'ÁÉÍÓÚ']) {
    const r = await call('POST', '/submit', {ticket: tk, name: nm, score: 10000, kaneda: 0}, {ip});
    ok(r.status == 400 && r.data.error == 'nombre', 'nombre invalido rechazado: ' + JSON.stringify(nm), JSON.stringify(r.data));}
  const r = await call('POST', '/submit', {ticket: tk, name: 'A1B2C', score: 10000, kaneda: 0}, {ip});
  ok(r.status == 200, 'nombre valido de 5 caracteres: aceptado', JSON.stringify(r.data));
}

/* ============================================================
   6. origen no permitido
   ============================================================ */
{
  const ip = '10.0.0.8';
  const r = await call('POST', '/start', {}, {ip, origin: 'https://evil.example'});
  ok(r.status == 403, 'origen no permitido: rechazado', r.status + ' ' + JSON.stringify(r.data));
  const r2 = await call('GET', '/top', undefined, {ip, origin: 'https://evil.example'});
  ok(r2.status == 403, 'GET /top con origen no permitido: rechazado', r2.status);
  const r3 = await call('GET', '/top', undefined, {ip, origin: 'https://escuadron1947-sebas--prueba-123.web.app'});
  ok(r3.status == 200 && r3.headers.get('access-control-allow-origin') == 'https://escuadron1947-sebas--prueba-123.web.app',
    'canal preview permitido con CORS', r3.headers.get('access-control-allow-origin'));
  const r4 = await call('GET', '/top', undefined, {ip, origin: 'http://localhost:5055'});
  ok(r4.status == 200 && r4.headers.get('access-control-allow-origin') == 'http://localhost:5055',
    'localhost permitido con CORS', r4.headers.get('access-control-allow-origin'));
}

/* ============================================================
   7. no hay endpoints para editar ni borrar
   ============================================================ */
{
  const ip = '10.0.0.9';
  for(const m of ['PUT', 'PATCH', 'DELETE']) {
    const r = await call(m, '/submit', {ticket: 'a'.repeat(32), name: 'X', score: 1, kaneda: 0}, {ip});
    ok(r.status == 405, m + ' no existe', r.status);}
  const r = await call('POST', '/top', {}, {ip});
  ok(r.status == 405, 'POST /top no existe', r.status);
  const r2 = await call('GET', '/admin', undefined, {ip});
  ok(r2.status == 404, 'ruta desconocida: 404', r2.status);
}

/* ============================================================
   8. ticket vencido
   ============================================================ */
{
  const ip = '10.0.0.10';
  const s = await call('POST', '/start', {}, {ip});
  avanzar(6*3600 + 60);                      // pasa la vida del ticket (6 h)
  const r = await call('POST', '/level', {ticket: s.data.ticket, level: 1, points: 10000}, {ip});
  ok(r.status == 410 && r.data.error == 'vencido', 'ticket vencido: rechazado', JSON.stringify(r.data));
}

/* ============================================================
   9. exceso de pedidos por IP
   ============================================================ */
{
  const ip = '10.0.0.11';
  let n429 = 0, n200 = 0, codigos = [];
  for(let i = 0; i < 40; i++) {
    const r = await call('GET', '/top', undefined, {ip});
    codigos.push(r.status);
    if(r.status == 429)n429++;
    else if(r.status == 200)n200++;}
  ok(n429 > 0, 'exceso de pedidos: la IP recibe 429', '200=' + n200 + ' 429=' + n429);
  ok(n200 <= 31, 'la ventana de tasa corta en 30 pedidos', '200=' + n200);
  const fila = db.prepare('SELECT hash, n FROM tasa WHERE hash != ?').all('x');
  ok(fila.every(f => !/^\d+\.\d+\.\d+\.\d+$/.test(f.hash)), 'se guarda el hash, no la IP',
    JSON.stringify(fila.map(f => f.hash).slice(0, 2)));
}

/* ============================================================
   10. /top ordena y recorta a 10
   ============================================================ */
{
  const ip = '10.0.0.12';
  for(let i = 0; i < 12; i++) {
    const s = await call('POST', '/start', {}, {ip});
    await call('POST', '/level', {ticket: s.data.ticket, level: 1, points: 10000 + i}, {ip});
    avanzar(T0 + 1);
    await call('POST', '/level', {ticket: s.data.ticket, level: 1, points: 10000 + i}, {ip});
    const r = await call('POST', '/submit', {ticket: s.data.ticket, name: 'J' + i, score: 10000 + i, kaneda: 0}, {ip});
    if(!r.data.ok)console.log('   (alta #' + i + ' -> ' + JSON.stringify(r.data) + ')');}
  const t = await call('GET', '/top', undefined, {ip});
  ok(t.data.top.length == 10, '/top devuelve 10 filas', t.data.top.length);
  ok(t.data.top[0].puntos >= t.data.top[9].puntos, '/top viene ordenado de mayor a menor',
    t.data.top.map(r => r.puntos).join(','));
}

console.log('');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n'): ''));
process.exit(fallos.length ? 1: 0);
