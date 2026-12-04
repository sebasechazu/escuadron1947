/* tools/ranking.mjs
   Prueba del ranking dentro del juego: menu MEJORES 10, tabla de los 10
   mejores, selector de nombre (tactil y teclado), boton RANKING en las
   pantallas finales, sin red y modo practica (que no pide ni envia nada).
   Tambien: reintento cuando el servidor pide esperar, partida nueva (cola
   limpia y respuestas en vuelo) y carga automatica del nombre al terminar.

   Levanta dos servers locales: el juego (public/) y el Worker (worker/index.js
   con D1 imitado por node:sqlite). Usa Playwright (el juego no lo usa).

   Uso:  node tools/ranking.mjs [--fx=altos|bajos]   (fuerza la capa de efectos)
*/
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath, pathToFileURL } from 'node:url';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }
import { d1, dbNueva } from './d1-mock.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { handle } = await import(pathToFileURL(path.join(ROOT, 'worker/index.js')).href);

const P_JUEGO = 5081, P_RANK = 5082;      // 5070 esta ocupado: no se toca
const JUEGO = 'http://localhost:' + P_JUEGO + '/';
const RANK = 'http://localhost:' + P_RANK;
const FX_ARG = (process.argv.find(a => /^--fx=(altos|bajos)$/.test(a)) || '').slice(5);   // --fx=altos|bajos: fuerza la capa de efectos en todas las paginas
const FXQ = FX_ARG ? '&fx=' + FX_ARG: '';
const OUT = path.join(ROOT, 'docs/img');
fs.mkdirSync(OUT, {recursive: true});

/* ---------- servidor estatico del juego ---------- */
const MIME = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json'};
const juego = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  let f = path.join(ROOT, 'public', decodeURIComponent(u.pathname));
  if(u.pathname == '/' || u.pathname == '')f = path.join(ROOT, 'public/index.html');
  if(!f.startsWith(path.join(ROOT, 'public'))){ res.writeHead(403); res.end(); return}
  fs.readFile(f, (e, b) => {
    if(e) { res.writeHead(404); res.end('no'); return}
    res.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store'});
    res.end(b)});
});
await new Promise(r => juego.listen(P_JUEGO, r));

/* ---------- server del Worker (mismo codigo que Cloudflare) ---------- */
const db = dbNueva(fs.readFileSync(path.join(ROOT, 'worker/schema.sql'), 'utf8'));
let reloj = Date.now();
const env = {DB: d1(db), now: () => reloj};
const pedidos = [];
const rank = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const trozos = [];
  for await (const c of req)trozos.push(c);
  const cuerpo = trozos.length ? Buffer.concat(trozos): undefined;
  const headers = new Headers();
  for(const [k, v] of Object.entries(req.headers))if(typeof v == 'string')headers.set(k, v);
  pedidos.push({ruta: u.pathname, metodo: req.method, origen: req.headers.origin || ''});
  const r = new Request(RANK + u.pathname + u.search, {
    method: req.method, headers,
    body: (req.method == 'GET' || req.method == 'HEAD') ? undefined: cuerpo});
  const out = await handle(r, env);
  const buf = Buffer.from(await out.arrayBuffer());
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(buf);
});
await new Promise(r => rank.listen(P_RANK, r));

/* ---------- tabla sembrada ---------- */
const NOMBRES = ['HALCON', 'CORSARIO', 'NIEBLA', 'MARTILLO', 'ALMIRANTE', 'PABLO', 'RANA', 'TITAN', 'VICENTE', 'ZEUS'];
const PTS = [390000, 352000, 300000, 250000, 210000, 180000, 150000, 120000, 90000, 60000];
for(let i = 0; i < NOMBRES.length; i++)
  db.prepare('INSERT INTO scores(nombre, puntos, kaneda, fecha) VALUES(?,?,?,?)')
    .run(NOMBRES[i], PTS[i], i == 0 ? 1: 0, reloj - (10-i)*86400000);

/* ---------- pruebas ---------- */
const fallos = [];
const ok = (cond, txt, extra) => {
  console.log((cond ? 'OK   ': 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra: ''));
  if(!cond)fallos.push(txt);
  return cond};

const browser = await chromium.launch();
const logs = [];
const enganchar = p => {
  p.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
  p.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
  p.on('requestfailed', r => logs.push('[reqfail] ' + r.url() + ' ' + ((r.failure() || {}).errorText || '')));};

/* ================= 1. menu + tabla ================= */
const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, deviceScaleFactor: 1});
const page = await ctx.newPage();
enganchar(page);
await page.goto(JUEGO + '?ranking=' + RANK + FXQ, {waitUntil: 'load'});
await page.waitForTimeout(1200);

const items = await page.evaluate(() => items());
ok(items.includes('MEJORES 10'), 'el menu principal tiene MEJORES 10', JSON.stringify(items));
await page.keyboard.press('Enter');                 // titulo -> menu
await page.waitForTimeout(400);
for(let i = 0; i < 3; i++) {await page.keyboard.press('ArrowDown'); await page.waitForTimeout(140)}
await page.keyboard.press('Enter');                 // MEJORES 10
await page.waitForTimeout(900);
const st1 = await page.evaluate(() => ({st, sub: rkSub, top: rkTop, H}));
ok(st1.st == 'rank' && st1.sub == 'top', 'la pantalla del ranking abre desde el menu', JSON.stringify({st: st1.st, sub: st1.sub}));
ok(Array.isArray(st1.top) && st1.top.length == 10, 'la tabla trae los 10 mejores', st1.top && st1.top.length);
ok(st1.top && st1.top[0].nombre == 'HALCON' && st1.top[0].puntos == 390000 && st1.top[0].kaneda == 1,
  'la tabla trae puesto, nombre, puntaje y la estrella de Kaneda', JSON.stringify(st1.top && st1.top[0]));
await page.locator('#g').screenshot({path: path.join(OUT, 'ranking-tabla.png')});

/* con menos de 10 puntajes, desde el menu se mira la tabla; solo al terminar se pide nombre */
const subs = await page.evaluate(() => {
  const antes = {rkVolver, rkTop, rkSub, score, rkEnviado};
  const probar = (desde, pts) => {rkTop = []; rkEnviado = 0; rkVolver = desde; score = pts; rkDecidir(); return rkSub};
  const r = [probar('menu', 0), probar('menu', 5000), probar('final', 0), probar('final', 5000)];
  ({rkVolver, rkTop, rkSub, score, rkEnviado} = antes);
  return r});
ok(subs.join() == 'top,top,top,nombre', 'tabla vacia: el nombre se pide solo en pantallas finales con puntaje', subs.join());

/* ================= 2. pantalla final con RANKING ================= */
await page.evaluate(() => { rkSalir(); score = 400000; st = 'final'; finSel = 2; lvScores = [1,2,3,4,5];});
await page.waitForTimeout(400);
const botones = await page.evaluate(() => FINB.map(b => b.label));
ok(botones.includes('RANKING'), 'la pantalla final tiene boton RANKING', JSON.stringify(botones));
ok(botones.includes('COMPARTIR') && botones.includes('REINTENTAR') && botones.includes('MENU'),
  'la pantalla final conserva COMPARTIR / REINTENTAR / MENU', JSON.stringify(botones));
await page.locator('#g').screenshot({path: path.join(OUT, 'ranking-final.png')});

/* ================= 3. partida + niveles + selector de nombre ================= */
await page.evaluate(() => { newGame(); });           // pide ticket
await page.waitForTimeout(700);
const tk = await page.evaluate(() => rkTicket);
ok(!!tk, 'al empezar la partida se pide ticket', tk);
const PUNTOS = [60000, 70000, 80000, 90000, 100000];
for(let i = 0; i < 5; i++) {
  reloj += [100, 106, 110, 114, 118][i]*1000;
  await page.evaluate(([n, p]) => rkNivel(n, p), [i+1, PUNTOS[i]]);
  await page.waitForTimeout(350);}
await page.evaluate(() => { score = 400000; st = 'final'; finSel = 2;});
await page.keyboard.press('Enter');                 // RANKING
await page.waitForTimeout(900);
const st2 = await page.evaluate(() => ({sub: rkSub, campo: !rkInput.hidden, foco: document.activeElement == rkInput}));
ok(st2.sub == 'nombre' && st2.campo, 'con puntaje de top 10 se pide el nombre y aparece el campo', JSON.stringify(st2));
ok(st2.foco, 'en PC el campo toma el foco al aparecer', JSON.stringify(st2));

/* teclado: se escribe directo en el campo */
await page.keyboard.type('sebas 9!');
const v2 = await page.evaluate(() => rkInput.value);
ok(v2 == 'SEBAS', 'escribir "sebas 9!" deja SEBAS (mayusculas, sin simbolos, hasta 5)', v2);

/* con el foco en el campo el juego no reacciona a las teclas */
const estadoJuego = () => page.evaluate(() => ({st, sub: rkSub, valor: rkInput.value, K: Object.keys(K).filter(k => K[k]).join()}));
const teclas = [];
for(const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyP']) {
  await page.keyboard.down(k);
  await page.waitForTimeout(70);
  teclas.push(k + '=' + JSON.stringify(await estadoJuego()));
  await page.keyboard.up(k)}
ok(teclas.every(t => /"K":""/.test(t) && t.includes('"sub":"nombre"') && t.includes('"valor":"SEBAS"')),
  'con el foco en el campo, W/A/S/D/Espacio/P no llegan al juego', teclas.join(' '));

/* Escape cancela: vuelve a la pantalla final, el campo se oculta y el foco vuelve al canvas */
await page.keyboard.press('Escape');
await page.waitForTimeout(300);
const esc = await page.evaluate(() => ({st, campo: rkInput.hidden, foco: document.activeElement == cv}));
ok(esc.st == 'final' && esc.campo && esc.foco, 'Escape cancela: vuelve a la pantalla final y el campo queda oculto', JSON.stringify(esc));

/* se vuelve a abrir y se acepta con Enter (el /submit se demora para ver el GUARDANDO...) */
await page.evaluate(() => {
  const real = rkFetch;
  rkFetch = async (ruta, cuerpo) => {
    if(ruta == '/submit')await new Promise(r => setTimeout(r, 700));
    return real(ruta, cuerpo)};
  rkAbrir()});
await page.waitForTimeout(900);
await page.keyboard.type('sebas 9!');
await page.keyboard.press('Enter');                 // ACEPTAR
await page.waitForTimeout(120);
const guard = await page.evaluate(() => ({sub: rkSub, aviso: rkAviso, cargando: rkCargando}));
ok(guard.sub == 'top' && guard.aviso == 'GUARDANDO...' && guard.cargando == 1,
  'al aceptar se muestra GUARDANDO... y la tabla todavia no se pide', JSON.stringify(guard));

/* toque: el mismo selector en movil */
const mctx = await browser.newContext({viewport: {width: 375, height: 812}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
const mp = await mctx.newPage();
enganchar(mp);
await mp.goto(JUEGO + '?ranking=' + RANK + FXQ, {waitUntil: 'load'});
await mp.waitForTimeout(1000);
await mp.evaluate(() => { score = 400000; st = 'final'; finSel = 2;});
await mp.waitForTimeout(300);
await mp.evaluate(() => { rkAbrir();});
await mp.waitForTimeout(1000);
const msub = await mp.evaluate(() => ({sub: rkSub, campo: !rkInput.hidden, foco: document.activeElement == rkInput}));
ok(msub.sub == 'nombre' && msub.campo, 'en movil tambien se pide el nombre y aparece el campo', JSON.stringify(msub));
ok(!msub.foco, 'en tactil el campo no toma el foco solo: el teclado se abre al tocarlo', JSON.stringify(msub));
await mp.screenshot({path: path.join(OUT, 'nombre-movil.png')});
const punto = async (lx, ly) => await mp.evaluate(([lx, ly]) => {   // ly dentro del area de juego
  const r = cv.getBoundingClientRect();
  return {x: r.left + lx/W*r.width, y: r.top + (ly+HTOP)/CT()*r.height};}, [lx, ly]);
const campo = await mp.evaluate(() => {             // el input real, en px CSS
  const r = rkInput.getBoundingClientRect();
  return {w: +r.width.toFixed(1), h: +r.height.toFixed(1), fs: parseFloat(getComputedStyle(rkInput).fontSize), max: rkInput.maxLength}});
ok(campo.max == 5 && campo.fs >= 16, 'el campo tiene maxlength 5 y fuente de 16 px o mas', JSON.stringify(campo));
const campoLog = await mp.evaluate(() => ({x: RK_CAMPO.x + RK_CAMPO.w/2, y: RK_CAMPO.y + RK_CAMPO.h/2}));   // centro del campo, en logicos
let p = await punto(campoLog.x, campoLog.y);
await mp.touchscreen.tap(p.x, p.y);
await mp.waitForTimeout(300);
const mtap = await mp.evaluate(() => ({st, sub: rkSub, enviado: rkEnviado, foco: document.activeElement == rkInput}));
ok(mtap.st == 'rank' && mtap.sub == 'nombre' && mtap.enviado == 0, 'tocar el campo no dispara ACEPTAR ni CANCELAR', JSON.stringify(mtap));
ok(mtap.foco, 'al tocar el campo toma el foco (se abre el teclado)', JSON.stringify(mtap));
await mp.keyboard.type('sebas 9!');
const mv = await mp.evaluate(() => rkInput.value);
ok(mv == 'SEBAS', 'en movil escribir "sebas 9!" deja SEBAS', mv);
const canLog = await mp.evaluate(() => { const b = RK_BTN.find(b => b.a == 'no'); return {x: b.x + b.w/2, y: b.y + b.h/2}; });   // boton CANCELAR
p = await punto(canLog.x, canLog.y);
await mp.touchscreen.tap(p.x, p.y);
await mp.waitForTimeout(300);
const mcan = await mp.evaluate(() => ({st, campo: rkInput.hidden}));
ok(mcan.st == 'final' && mcan.campo, 'CANCELAR vuelve a la pantalla final y oculta el campo', JSON.stringify(mcan));

/* ================= 4. enviar y ver la tabla ================= */
await page.waitForTimeout(1500);
const st3b = await page.evaluate(() => ({st, sub: rkSub, aviso: rkAviso, top: rkTop, campo: rkInput.hidden, nuevo: rkNuevo}));
ok(st3b.aviso == 'GUARDADO', 'el nombre se guarda en el servidor', JSON.stringify({aviso: st3b.aviso}));
ok(st3b.st == 'rank' && st3b.sub == 'top' && st3b.campo,
  'la tabla se refresca sin salir de la pantalla y el campo queda oculto', JSON.stringify({st: st3b.st, sub: st3b.sub, campo: st3b.campo}));
ok(st3b.top && st3b.top[0].nombre == 'SEBAS' && st3b.top[0].puntos == 400000,
  'la tabla ya trae el nombre nuevo (SEBAS primero)', JSON.stringify(st3b.top && st3b.top[0]));
ok(st3b.nuevo == 'SEBAS|400000', 'la fila recien guardada queda marcada para resaltarse', st3b.nuevo);
await page.locator('#g').screenshot({path: path.join(OUT, 'nombre-guardado.png')});
const filas = db.prepare('SELECT nombre, puntos FROM scores WHERE nombre = ?').all('SEBAS');
ok(filas.length == 1 && filas[0].puntos == 400000, 'en la base hay una sola fila con ese nombre', JSON.stringify(filas));

/* ================= 5. sin red ================= */
const nctx = await browser.newContext({viewport: {width: 1280, height: 800}});
const np = await nctx.newPage();
const logsSinRed = [];
np.on('console', m => logsSinRed.push('[' + m.type() + '] ' + m.text()));
np.on('pageerror', e => logsSinRed.push('[pageerror] ' + (e && e.message)));
await np.goto(JUEGO + '?ranking=http://localhost:5099' + FXQ, {waitUntil: 'load'});
await np.waitForTimeout(900);
await np.evaluate(() => rkAbrir());
await np.waitForTimeout(2500);
const sinRed = await np.evaluate(() => ({sub: rkSub, top: rkTop}));
ok(sinRed.top === null, 'sin red la tabla no se carga', JSON.stringify(sinRed));
await np.locator('#g').screenshot({path: path.join(OUT, 'ranking-sin-red.png')});

/* ================= 6. modo practica: no pide ni envia nada ================= */
const pctx = await browser.newContext({viewport: {width: 1280, height: 800}});
const pp = await pctx.newPage();
enganchar(pp);
const antesP = pedidos.length;
await pp.goto(JUEGO + '?kaneda&ranking=' + RANK + FXQ, {waitUntil: 'load'});
await pp.waitForTimeout(1000);
await pp.keyboard.press('Enter');                   // arranca el duelo de practica
await pp.waitForTimeout(2500);
await pp.evaluate(() => { score = 500000; st = 'final'; finSel = 2;});
await pp.waitForTimeout(300);
await pp.evaluate(() => rkAbrir());
await pp.waitForTimeout(1500);
const pedidosP = pedidos.slice(antesP);
ok(pedidosP.length == 0, 'el modo practica no hace ningun pedido al ranking', JSON.stringify(pedidosP));
const prac = await pp.evaluate(() => ({hay: rkHay(), sub: rkSub}));
ok(prac.hay === false, 'en practica el ranking no esta disponible', JSON.stringify(prac));

/* ================= 7. H=320 (pantalla minima) ================= */
const sctx = await browser.newContext({viewport: {width: 400, height: 336}, deviceScaleFactor: 1});
const sp = await sctx.newPage();
enganchar(sp);
await sp.goto(JUEGO + '?ranking=' + RANK + FXQ, {waitUntil: 'load'});
await sp.waitForTimeout(900);
await sp.evaluate(() => rkAbrir());
await sp.waitForTimeout(900);
const h320 = await sp.evaluate(() => ({H, sub: rkSub, filas: rkTop ? rkTop.length: 0}));
ok(h320.H == 320, 'la pantalla del ranking entra con H=320', h320.H);
ok(h320.filas == 10, 'con H=320 se ven las 10 filas', JSON.stringify(h320));
await sp.locator('#g').screenshot({path: path.join(OUT, 'ranking-h320.png')});

/* ================= 8. el servidor pide esperar: el cliente reintenta ================= */
{
  const c8 = await browser.newContext({viewport: {width: 1280, height: 800}});
  const p8 = await c8.newPage();
  enganchar(p8);
  await p8.goto(JUEGO + '?ranking=' + RANK + FXQ, {waitUntil: 'load'});
  await p8.waitForTimeout(1000);
  await p8.evaluate(() => newGame());
  await p8.waitForTimeout(700);
  const tk8 = await p8.evaluate(() => rkTicket);
  ok(!!tk8, 'partida nueva: se pide ticket', tk8);
  reloj += 74000;                       // casi el minimo real del nivel 1 (75 s)
  await p8.evaluate(() => rkNivel(1, 50000));
  await p8.waitForTimeout(800);
  const q1 = await p8.evaluate(() => ({cola: rkCola.length, aviso: rkAviso}));
  ok(q1.cola == 1 && !q1.aviso, 'un nivel demasiado rapido espera en la cola (no se descarta)', JSON.stringify(q1));
  reloj += 2000;                        // ya paso el minimo
  await p8.waitForTimeout(2800);
  const q2 = await p8.evaluate(() => ({cola: rkCola.length, aviso: rkAviso}));
  ok(q2.cola == 0 && !q2.aviso, 'el cliente reintenta solo cuando pasa el tiempo que falta', JSON.stringify(q2));
  const filas8 = db.prepare('SELECT nivel, puntos FROM niveles WHERE ticket = ?').all(tk8);
  ok(filas8.length == 1 && filas8[0].nivel == 1 && filas8[0].puntos == 50000,
    'el nivel 1 quedo registrado tras el reintento', JSON.stringify(filas8));
  reloj += 81000;                       // el nivel 2 pide su parte del acumulado
  await p8.evaluate(() => rkNivel(2, 60000));
  await p8.waitForTimeout(900);
  const filas8b = db.prepare('SELECT nivel FROM niveles WHERE ticket = ? ORDER BY nivel').all(tk8);
  ok(filas8b.length == 2 && filas8b[1].nivel == 2, 'la cadena de niveles sigue viva', JSON.stringify(filas8b));
}

/* ================= 9. partida nueva: cola limpia y respuestas en vuelo ================= */
{
  const c9 = await browser.newContext({viewport: {width: 1280, height: 800}});
  const p9 = await c9.newPage();
  enganchar(p9);
  await p9.goto(JUEGO + '?ranking=' + RANK + FXQ, {waitUntil: 'load'});
  await p9.waitForTimeout(1000);
  await p9.evaluate(() => {              // el /start queda en vuelo (respuesta lenta)
    window.rkReal = rkFetch;
    window.__lento = 1;
    rkFetch = async (ruta, cuerpo) => {
      if(window.__lento) {
        window.__lento = 0;
        await new Promise(r => setTimeout(r, 900));
        return {ok: true, data: {ticket: 'TICKET_VIEJO'}}}
      return window.rkReal(ruta, cuerpo)}});
  await p9.evaluate(() => rkStart());
  await p9.waitForTimeout(150);
  const v1 = await p9.evaluate(() => rkOcupado);
  ok(v1 == 1, 'hay una respuesta en vuelo', v1);
  await p9.evaluate(() => { kanedaWin = 1; rkCola.push({ruta: '/level', cuerpo: {}}); newGame(); });
  const v2 = await p9.evaluate(() => ({cola: rkCola.map(o => o.ruta), kanedaWin, gen: rkGen, ticket: rkTicket}));
  ok(v2.kanedaWin == 0, 'newGame resetea kanedaWin', v2.kanedaWin);
  ok(v2.cola.length == 1 && v2.cola[0] == '/start',
    'newGame vacia la cola: queda solo el /start de la partida nueva', JSON.stringify(v2.cola));
  await p9.waitForTimeout(2000);
  const v3 = await p9.evaluate(() => ({ticket: rkTicket, cola: rkCola.length}));
  ok(v3.ticket != 'TICKET_VIEJO' && /^[0-9a-f]{32}$/.test(v3.ticket || ''),
    'la respuesta en vuelo de la partida anterior no pisa el estado nuevo', v3.ticket);
}

/* ================= 10. carga automatica del nombre al terminar ================= */
{
  const c10 = await browser.newContext({viewport: {width: 1280, height: 800}});
  const p10 = await c10.newPage();
  enganchar(p10);
  await p10.goto(JUEGO + '?ranking=' + RANK + FXQ, {waitUntil: 'load'});
  await p10.waitForTimeout(1000);
  await p10.evaluate(() => newGame());
  await p10.waitForTimeout(700);
  const PUNTOS10 = [60000, 70000, 80000, 90000, 100000];
  for(let i = 0; i < 5; i++) {
    reloj += [100, 106, 110, 114, 118][i]*1000;
    await p10.evaluate(([n, p]) => rkNivel(n, p), [i+1, PUNTOS10[i]]);
    await p10.waitForTimeout(300);}
  await p10.keyboard.down('Space');      // el jugador sigue apretando el disparo
  await p10.evaluate(() => { score = 400000; st = 'final'; finSel = 0; lvScores = [1,2,3,4,5];});
  await p10.waitForTimeout(3000);
  const a1 = await p10.evaluate(() => ({st, sub: rkSub, enviado: rkEnviado}));
  ok(a1.st == 'rank' && a1.sub == 'nombre', 'en la pantalla final se abre sola la carga del nombre', JSON.stringify(a1));
  ok(a1.enviado == 0, 'el disparo apretado no confirma el nombre', a1.enviado);
  const a1b = await p10.evaluate(() => ({valor: rkInput.value, foco: document.activeElement == rkInput}));
  ok(a1b.valor == '' && a1b.foco, 'el disparo apretado no escribe en el campo (y el campo tiene el foco)', JSON.stringify(a1b));
  await p10.keyboard.up('Space');
  await p10.waitForTimeout(200);
  await p10.keyboard.type('sebas');       // el nombre se escribe en el campo
  await p10.keyboard.press('Enter');     // pulsacion nueva
  await p10.waitForTimeout(1500);
  const a2 = await p10.evaluate(() => ({sub: rkSub, enviado: rkEnviado, aviso: rkAviso}));
  ok(a2.enviado == 1 && a2.aviso == 'GUARDADO', 'una pulsacion nueva si confirma y guarda el nombre', JSON.stringify(a2));
  await p10.evaluate(() => { rkSalir(); });
  await p10.waitForTimeout(200);
  const a3 = await p10.evaluate(() => ({st, sub: rkSub}));
  ok(a3.st == 'final', 'cancelar vuelve a la pantalla final', a3.st);
  await p10.waitForTimeout(2600);
  const a4 = await p10.evaluate(() => ({st, sub: rkSub}));
  ok(a4.st == 'final' && a4.sub != 'nombre', 'la carga del nombre no se abre dos veces', JSON.stringify(a4));
}

/* ================= 11. la tabla: encabezado y boton de sonido ================= */
{
  const c11 = await browser.newContext({viewport: {width: 1280, height: 800}});
  const p11 = await c11.newPage();
  enganchar(p11);
  await p11.goto(JUEGO + '?ranking=' + RANK + FXQ, {waitUntil: 'load'});
  await p11.waitForTimeout(1000);
  await p11.evaluate(() => rkAbrir());
  await p11.waitForTimeout(900);
  const med = await p11.evaluate(() => {
    const c = document.getElementById('g').getContext('2d');
    c.font = '16px "Press Start 2P",monospace';
    const w = c.measureText('MEJORES 10').width;
    const m = TB.mute;
    return {titulo: {izq: W/2 - w/2, der: W/2 + w/2}, boton: {izq: m[0]-m[2], der: m[0]+m[2]},
      zona: RK_ZONA, w: W}});
  ok(med.titulo.izq >= med.boton.der,
    'el titulo de la tabla no queda bajo el boton de sonido', JSON.stringify(med));
  const line = await p11.evaluate(() => RK_ZONA);
  ok(line >= med.boton.der, 'la linea del titulo arranca despues del boton de sonido', line);
  await p11.locator('#g').screenshot({path: path.join(OUT, 'ranking-tabla.png')});
}

/* ================= 12. el envio falla: se muestra el error y la tabla igual ================= */
{
  const c12 = await browser.newContext({viewport: {width: 1280, height: 800}});
  const p12 = await c12.newPage();
  enganchar(p12);
  await p12.goto(JUEGO + '?ranking=' + RANK + FXQ, {waitUntil: 'load'});
  await p12.waitForTimeout(1000);
  await p12.evaluate(() => newGame());
  await p12.waitForTimeout(700);
  await p12.evaluate(() => {
    const real = rkFetch;
    rkFetch = async (ruta, cuerpo) => ruta == '/submit' ? {ok: false, status: 400, data: {error: 'no'}}: real(ruta, cuerpo);
    score = 400000; st = 'final'; finSel = 2;
  });
  await p12.keyboard.press('Enter');                 // RANKING
  await p12.waitForTimeout(900);
  await p12.keyboard.type('sebas');
  await p12.keyboard.press('Enter');                 // ACEPTAR
  await p12.waitForTimeout(1200);
  const e12 = await p12.evaluate(() => ({st, sub: rkSub, aviso: rkAviso, filas: rkTop ? rkTop.length: 0}));
  ok(e12.st == 'rank' && e12.sub == 'top' && e12.aviso == 'NO SE PUDO GUARDAR' && e12.filas == 10,
    'si el envio falla se muestra el error y la tabla igual', JSON.stringify(e12));
  await c12.close();
}

/* ---------- cierre ---------- */
// los rechazos del servidor (400 'muy rapido') se anotan en la consola del
// navegador: no son errores de la pagina
const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l) && !/Failed to load resource/.test(l));
console.log('PEDIDOS=' + JSON.stringify(pedidos.map(p => p.metodo + ' ' + p.ruta)));
console.log('ERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'ranking-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n'): ''));
await browser.close();
await new Promise(r => juego.close(r));
await new Promise(r => rank.close(r));
process.exit(fallos.length || errores.length ? 1: 0);
