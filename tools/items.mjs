/* tools/items.mjs
   Items que caen: caducidad, indicador visual, item unificado de cargas,
   1UP raro y que nunca aparezcan fuera de pantalla ni bajo los botones.

   Uso:
     npx serve public -l 5055
     node tools/items.mjs --url=http://localhost:5055/ --out=docs/img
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

const logs = [];
const fallos = [];
const ok = (cond, txt, extra) => {
  const l = (cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : '');
  console.log(l);
  logs.push(l);
  if(!cond)fallos.push(txt);
  return cond};

const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(900);

const prep = () => page.evaluate(() => {
  st = 'play';
  banner = null;
  en = []; eb = []; pb = []; it = []; boss = null; fx = [];
  pl = {x: W/2, y: H-200, inv: 99, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
  cargas = 3;
  lives = 2;
  pw = 1});
await prep();

/* ---------- a) caducidad: el item desaparece y ya no se puede recoger ---------- */
console.log('===== (a) CADUCIDAD =====');
await page.evaluate(() => { it = []; drop(W/2, 120, 'M'); it[0].t = it[0].ttl - .05; });
await page.waitForTimeout(120);
const exp = await page.evaluate(() => ({n: it.length, fx: fx.filter(f => f.k == 'ring').length}));
ok(exp.n === 0, 'el item desaparece al cumplirse su duracion', 'items=' + exp.n);
ok(exp.fx > 0, 'al caducar deja un destello pop');
const noRec = await page.evaluate(() => {
  it = [];
  drop(W/2, 120, 'M');
  it[0].t = it[0].ttl + 1;          // ya caduco
  const antes = lvScore;
  pl.x = W/2;
  pl.y = 120;
  return {antes, t: it[0].t}});
await page.waitForTimeout(400);
const noRec2 = await page.evaluate(() => ({n: it.length, score: lvScore}));
ok(noRec2.n === 0 && noRec2.score === noRec.antes, 'un item caducado no se puede recoger', 'lvScore=' + noRec2.score);

/* ---------- b) indicador de caducidad: parpadeo + aro en los ultimos 2 s ---------- */
console.log('===== (b) INDICADOR DE CADUCIDAD =====');
const blink = await page.evaluate(async () => {
  it = [];
  drop(W/2, 120, 'P');
  it[0].t = it[0].ttl - 1.6;       // dentro de los ultimos 2 s
  const Q = cv.width/W;
  const cx = Math.round(it[0].x*Q), cy = Math.round((HTOP+it[0].y)*Q);   // el item se dibuja dentro del area de juego
  const muestras = [];
  for(let i = 0; i < 14; i++) {
    await new Promise(r => requestAnimationFrame(r));
    const d = x.getImageData(cx-11*Q, cy-11*Q, 22*Q, 22*Q).data;
    let lum = 0, n = 0, anillo = 0, nucleo = 0;
    for(let j = 0; j < 22*Q; j++)for(let k = 0; k < 22*Q; k++) {
      const o = (j*22*Q+k)*4;
      lum += d[o]+d[o+1]+d[o+2];
      n++;
      const rr = Math.hypot(k+0.5-11*Q, j+0.5-11*Q);
      if(rr > 9*Q && rr < 12*Q && d[o] > 200 && d[o+1] > 200 && d[o+2] > 200)anillo++;
      if(rr < 6*Q && d[o] > 200 && d[o+1] > 200 && d[o+2] > 200)nucleo++}
    muestras.push({lum: Math.round(lum/n), anillo, nucleo})}
  return muestras});
const lums = blink.map(m => m.lum);
const nucleos = blink.map(m => m.nucleo);
console.log('   luminancia por frame: ' + lums.join(',') + ' | nucleo: ' + nucleos.join(','));
ok(Math.max(...nucleos) - Math.min(...nucleos) > 15, 'el item parpadea en los ultimos 2 s',
  'nucleo max=' + Math.max(...nucleos) + ' min=' + Math.min(...nucleos));
ok(blink.some(m => m.anillo > 0), 'el aro de caducidad aparece alrededor del item',
  'pixeles de aro por frame: ' + blink.map(m => m.anillo).join(','));
await page.screenshot({path: path.join(OUT, 'items-caducidad.png')});

/* ---------- c) el item unificado suma +1 carga ---------- */
console.log('===== (c) ITEM UNIFICADO =====');
await prep();
await page.evaluate(() => { it = []; cargas = 2; drop(W/2, 120, 'C'); pl.x = W/2; pl.y = 120; });
await page.waitForTimeout(500);
const cc = await page.evaluate(() => ({cargas, n: it.length}));
ok(cc.cargas === 3 && cc.n === 0, 'el item unificado suma +1 carga', 'cargas=' + cc.cargas);
await page.evaluate(() => { it = []; drop(W/2, 120, 'C'); });
await page.waitForTimeout(200);
await page.screenshot({path: path.join(OUT, 'items-carga.png')});

/* ---------- d) el 1UP es raro y solo suma vida si hay lugar ---------- */
console.log('===== (d) 1UP RARO =====');
const up = await page.evaluate(() => {
  it = [];
  lives = 1;
  let n = 0;
  for(let nivel = 0; nivel < 200; nivel++) {      // 200 niveles simulados
    upUsed = 0;
    if(drop1UP(60, 60))n++}
  const conTope = (() => {
    let m = 0;
    for(let i = 0; i < 500; i++) {
      upUsed = 0;
      lives = MAXLIVES;
      if(drop1UP(60, 60))m++}
    return m})();
  it = [];
  lives = 1;
  upUsed = 0;
  drop(W/2, 120, 'L');
  pl.x = W/2;
  pl.y = 120;
  return {n, conTope, niveles: 200}});
console.log('   1UP en 200 niveles: ' + up.n + ' (' + (up.n/up.niveles*100).toFixed(1) + ' % de los niveles) | con vidas al tope: ' + up.conTope);
ok(up.n <= 200 && up.n/up.niveles < .5, 'el 1UP aparece raramente (< 50 % de los niveles)', 'n=' + up.n + '/200');
ok(up.conTope === 0, 'el 1UP no aparece con las vidas al tope', 'n=' + up.conTope);
await page.waitForTimeout(500);
const up2 = await page.evaluate(() => ({lives, n: it.length}));
ok(up2.lives === 2, 'el 1UP suma una vida', 'lives=' + up2.lives);
await page.evaluate(() => { it = []; drop(W/2, 120, 'L'); });
await page.waitForTimeout(200);
await page.screenshot({path: path.join(OUT, 'items-1up.png')});

/* ---------- e) nunca fuera de pantalla ni bajo los botones ---------- */
console.log('===== (e) POSICION DE LOS ITEMS =====');
const pos = await page.evaluate(() => {
  it = [];
  drop(-50, -50, 'P');
  drop(W+50, H+50, 'M');
  drop(W/2, H-20, 'C');
  drop(W/2, 400, 'L');
  const b = TB.act, by = b[1]-HTOP;      // el boton de accion en coords del area de juego
  return it.map(o => ({k: o.k, x: +o.x.toFixed(1), y: +o.y.toFixed(1),
    enPantalla: o.x >= 0 && o.x <= W && o.y >= 0 && o.y <= H,
    yBoton: H-90, yHud: H,                // el HUD esta fuera del area: el limite es el area de juego
    bajoBoton: o.y + 8 > by-b[2] && o.x + 8 > b[0]-b[2] && o.x - 8 < b[0]+b[2]}))});
console.log('   ' + JSON.stringify(pos));
ok(pos.every(o => o.enPantalla), 'ningun item queda fuera de pantalla');
ok(pos.every(o => !o.bajoBoton), 'ningun item queda bajo el boton de accion');
ok(pos.every(o => o.y <= o.yHud), 'ningun item sale del area de juego (el HUD esta fuera)');
ok(pos.every(o => o.y <= o.yBoton), 'ningun item queda bajo el boton de accion (margen de 10 px)', 'maxY=' + Math.max(...pos.map(o => o.y)));

const tabla = await page.evaluate(() => ITEMS);
console.log('   tabla de items: ' + JSON.stringify(tabla));
ok(Object.keys(tabla).length == 4, 'la tabla de items tiene los 4 tipos', JSON.stringify(tabla));

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'items-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
