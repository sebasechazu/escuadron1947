/* tools/creditos.mjs
   Prueba automatizada del sistema de 3 fichas:
     perder 3 veces -> 3 continuaciones -> al cuarto game over aparece PUNTAJE FINAL.
   Verifica el log de estados, el HUD con las fichas y que un doble toque no gaste 2 fichas.
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/creditos.mjs --url=http://localhost:5055/ --out=docs/img
*/
import fs from 'node:fs';
import path from 'node:path';
let chromium;
try { ({ chromium } = await import('playwright')); }
catch { ({ chromium } = await import('file:///C:/Users/sebas/AppData/Roaming/npm/node_modules/playwright/index.mjs')); }

const args = Object.fromEntries(process.argv.slice(2).map(a => { const i = a.indexOf('='); return i < 0 ? [a.replace(/^--/, ''), '1'] : [a.slice(2, i), a.slice(i + 1)]; }));
const URL_ = args.url || 'http://localhost:5055/';
const OUT = args.out || 'docs/img';
fs.mkdirSync(OUT, { recursive: true });

const fallos = [];
const ok = (cond, txt, extra) => {
  console.log((cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : ''));
  if (!cond)fallos.push(txt);
  return cond};

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 411, height: 850 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const logs = [];
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, { waitUntil: 'load' });
await page.waitForTimeout(1000);

const log = [];
const flow = [];
const st = () => page.evaluate(() => ({st, fichas, contUsed, lives, pw, cargas, contT: +contT.toFixed(1)}));
const gameOver = async () => {
  await page.evaluate(() => { lives = -1; pl.dead = .001; });
  await page.waitForTimeout(600);
  const s = await st();
  log.push(s.st);
  return s};

await page.evaluate(() => { newGame(); });
await page.waitForTimeout(400);
ok((await st()).st == 'play', 'la partida arranca');
ok((await st()).fichas == 3, 'la partida arranca con 3 fichas', 'fichas=' + (await st()).fichas);

/* --- HUD: el contador de fichas se ve en juego --- */
const hudPix = await page.evaluate(() => {
  const q = cv.width / W, d = cv.getContext('2d').getImageData(Math.round((W - 84) * q), Math.round(3 * q), Math.round(58 * q), Math.round(13 * q)).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 120 && d[i+1] > 90 && d[i] - d[i+2] > 40) n++;
  return n});
ok(hudPix > 10, 'el HUD muestra el contador de fichas (pixeles dorados)', 'pixeles=' + hudPix);

/* --- 3 game over con continuacion en el medio --- */
const g1 = await gameOver();
ok(g1.st == 'over', 'primer game over abre la pantalla CONTINUAR', 'st=' + g1.st);
ok(g1.contT > 0 && g1.contT <= 10, 'la pantalla CONTINUAR tiene cuenta regresiva', 'contT=' + g1.contT);
await page.screenshot({path: path.join(OUT, 'creditos-continuar-411.png')});
await page.evaluate(() => { KP.Enter = 1; });
await page.waitForTimeout(400);
const c1 = await st();
log.push(c1.st);
ok(c1.st == 'play' && c1.fichas == 2, 'continuar reinicia el nivel y gasta 1 ficha', 'st=' + c1.st + ' fichas=' + c1.fichas);
ok(c1.pw == 1 && c1.cargas == 2, 'la penalizacion deja power 1 (piso del nivel 1) y 2 cargas', 'pw=' + c1.pw + ' cargas=' + c1.cargas);
ok(c1.lives == 2, 'la continuacion repone las vidas', 'lives=' + c1.lives);

const g2 = await gameOver();
ok(g2.st == 'over' && g2.fichas == 2, 'segundo game over vuelve a CONTINUAR', 'st=' + g2.st + ' fichas=' + g2.fichas);
await page.evaluate(() => { KP.Enter = 1; });
await page.waitForTimeout(400);
const g3 = await gameOver();
ok(g3.st == 'over' && g3.fichas == 1, 'tercer game over: queda la ultima ficha', 'st=' + g3.st + ' fichas=' + g3.fichas);
await page.evaluate(() => { KP.Enter = 1; });
await page.waitForTimeout(400);
const c3 = await st();
ok(c3.st == 'play' && c3.fichas == 0, 'tercera continuacion (ultima ficha)', 'fichas=' + c3.fichas);
const g4 = await gameOver();
ok(g4.st == 'final', 'sin fichas aparece la pantalla PUNTAJE FINAL', 'st=' + g4.st);
ok(g4.contUsed == 3, 'se gastaron 3 fichas (3 continuaciones)', 'contUsed=' + g4.contUsed);
await page.screenshot({path: path.join(OUT, 'creditos-final-411.png')});
flow.push(...log.slice(0, 5));

/* --- al continuar se pierden los puntos del nivel inconcluso --- */
await page.evaluate(() => { newGame(); addScore(12345); });
await page.waitForTimeout(300);
await gameOver();
await page.evaluate(() => { KP.Enter = 1; });
await page.waitForTimeout(400);
const sc = await page.evaluate(() => ({score, lvScore, base}));
ok(sc.score == sc.base && sc.lvScore == 0, 'al continuar se pierden los puntos del nivel inconcluso', JSON.stringify(sc));

/* --- continuar en cada nivel: power al piso, 2 cargas, vidas repuestas y puntaje limpio --- */
for(let L = 0; L < 5; L++) {
  const c = await page.evaluate((L) => {
    newGame();
    startLevel(L);
    addScore(5000);
    st = 'over';
    fichas = 3;
    continuar();
    return {pw, cargas, lives, score, lvScore, base}}, L);
  ok(c.pw == [1, 2, 3, 3, 4][L] && c.cargas == 2 && c.lives == 2,
    'continuar en el nivel ' + (L+1) + ' deja power ' + [1, 2, 3, 3, 4][L] + ', 2 cargas y 2 vidas', JSON.stringify(c));
  ok(c.score == c.base && c.lvScore == 0,
    'continuar en el nivel ' + (L+1) + ' deja score=base y lvScore=0', JSON.stringify(c))}

/* --- rescate de power: 10 bajas con el power bajo el piso sueltan un P garantizado --- */
const resc = await page.evaluate(() => {
  newGame();
  startLevel(1);
  pw = 1;                                   // bajo el piso del nivel 2 (2)
  it = [];
  for(let i = 0; i < 9; i++)kill(add('zero', 'down', {sx: 100, sp: 80}));
  const n9 = it.filter(o => o.k == 'P').length;
  kill(add('zero', 'down', {sx: 100, sp: 80}));
  return {n9, n10: it.filter(o => o.k == 'P').length}});
ok(resc.n9 == 0 && resc.n10 >= 1, 'con el power bajo el piso, 10 bajas sueltan un P garantizado', JSON.stringify(resc));
const sinResc = await page.evaluate(() => {
  newGame();
  startLevel(1);
  pw = 2;                                   // en el piso: no hay rescate
  it = [];
  for(let i = 0; i < 12; i++)kill(add('zero', 'down', {sx: 100, sp: 80}));
  return it.filter(o => o.k == 'P').length});
ok(sinResc == 0, 'con el power en el piso no se sueltan P extra', 'P=' + sinResc);

/* --- doble toque: no debe gastar 2 fichas --- */
await page.evaluate(() => { newGame(); });
await page.waitForTimeout(300);
await gameOver();
const antes = (await st()).fichas;
await page.evaluate(() => { continuar(); continuar(); });   // doble toque
await page.waitForTimeout(300);
const dbl = await st();
ok(dbl.fichas === antes - 1, 'un doble toque gasta 1 sola ficha', 'fichas ' + antes + ' -> ' + dbl.fichas);

/* --- log de estados --- */
console.log('LOG=' + flow.join(' > '));
ok(flow.filter(s => s == 'over').length === 3, 'hubo 3 pantallas CONTINUAR', 'log=' + flow.join('>'));
ok(flow[flow.length - 1] == 'final', 'el ultimo estado es PUNTAJE FINAL', flow[flow.length - 1]);

const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('ERRORES_CONSOLA=' + errores.length);
if (errores.length) console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'creditos-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
