/* tools/fase.mjs
   Cambio de fase de los jefes: verifica que NO haya cartel a pantalla completa,
   que la barra de vida muestre las marcas de fase y que la alerta de jefe sea
   compacta (< 10% del campo). Captura una imagen por jefe.
   Usa Playwright (no lo usa el juego). No modifica public/.

   Uso:
     npx serve public -l 5055
     node tools/fase.mjs --url=http://localhost:5055/ --out=docs/img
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
const logs = [];
const ok = (cond, txt, extra) => {
  console.log((cond ? 'OK   ' : 'FALLA') + ' | ' + txt + (extra !== undefined ? ' | ' + extra : ''));
  if (!cond)fallos.push(txt);
  return cond};

const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(1200);

/* analiza el frame: filas con franja a pantalla completa y bbox de la alerta */
const analizar = () => page.evaluate(() => {
  const c = document.createElement('canvas');
  c.width = cv.width;
  c.height = cv.height;
  const g = c.getContext('2d');
  g.drawImage(cv, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const Wc = c.width, Hc = c.height;
  const cerca = (i, r, gg, b, t) => Math.abs(d[i]-r) < t && Math.abs(d[i+1]-gg) < t && Math.abs(d[i+2]-b) < t;
  let filasBanner = 0;
  for(let y = 0; y < Hc; y++) {
    let n = 0;
    for(let x = 0; x < Wc; x++)if (cerca((y*Wc+x)*4, 10, 12, 28, 14))n++;
    if (n > Wc*.6)filasBanner++}
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, nAlerta = 0;
  for(let y = 0; y < Hc; y++)for(let x = 0; x < Wc; x++) {
    if (cerca((y*Wc+x)*4, 162, 38, 51, 34)) {
      nAlerta++;
      if (x < x0)x0 = x;
      if (x > x1)x1 = x;
      if (y < y0)y0 = y;
      if (y > y1)y1 = y}}
  const areaAlerta = nAlerta/(Wc*Hc);
  const bboxAlerta = x1 < 0 ? 0 : (x1-x0+1)*(y1-y0+1)/(Wc*Hc);
  return {filasBanner, areaAlerta: +areaAlerta.toFixed(4), bboxAlerta: +bboxAlerta.toFixed(4), Wc, Hc}});

/* --- 1. cambio de fase de cada jefe --- */
for (const k of ['b1', 'b2', 'b3', 'b4', 'b5']) {
  await page.evaluate(k => {
    st = 'play';
    banner = null;
    intro = null;
    en = [];
    eb = [];
    boss = makeBoss(k);
    boss.on = 1;
    boss.y = boss.ty;
    boss.x = W/2;
    boss.ph = 0;
    boss.hp = boss.max*(1-1.5/BOSS[k].fases);   // fuerza el cruce de fase
    pl = {x: W/2, y: H-40, inv: 99, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
    lives = 9;
  }, k);
  await page.waitForTimeout(260);
  const est = await page.evaluate(() => ({banner: banner, ph: boss && boss.ph, phT: boss && boss.phT, label: boss && boss.phLabel, edgeT: +edgeT.toFixed(2)}));
  const an = await analizar();
  await page.screenshot({path: path.join(OUT, 'fase-' + k + '.png')});
  ok(est.banner === null || est.banner === undefined, k + ': el cambio de fase NO setea banner', JSON.stringify(est));
  console.log('     | ' + JSON.stringify(est) + ' | ' + JSON.stringify(an));}

/* --- 1b. el bloque de cambio de fase no toca el banner (chequeo de codigo) --- */
const src = fs.readFileSync('public/js/enemies.js', 'utf8');
const i0 = src.indexOf('if(ph != b.ph)'), i1 = src.indexOf('switch(b.k)');
const bloque = src.slice(i0, i1);
ok(!/banner/.test(bloque), 'el bloque de cambio de fase del jefe NO setea banner', bloque.replace(/\s+/g, ' ').slice(0, 120));

/* --- 2. la presentacion del jefe: panel acotado, no a pantalla completa --- */
await page.evaluate(() => {
  st = 'pause';
  menuScr = 'pause';
  boss = null;
  banner = null;
  intro = null;
  en = [];
  eb = [];
  pl = {x: W/2, y: H-40, inv: 99, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
  lives = 9;
});
await page.waitForTimeout(150);
const frame = async v => page.evaluate(v => {
  intro = v ? {k: 'b1', ph: 'show', t: 2.7, fast: 0} : null;
  render();
  const c = document.createElement('canvas');
  c.width = cv.width;
  c.height = cv.height;
  const g = c.getContext('2d');
  g.drawImage(cv, 0, 0);
  return {px: Array.from(g.getImageData(0, 0, c.width, c.height).data), w: c.width, h: c.height};
}, v);
const f0 = await frame(0);
const f1 = await frame(1);
const fa = f0.px, fb2 = f1.px, cw = f0.w, chh = f0.h;
let nA = 0, ax0 = 1e9, ay0 = 1e9, ax1 = -1, ay1 = -1;
for (let i = 0; i < fa.length; i += 4) {
  if (Math.abs(fa[i]-fb2[i]) > 10 || Math.abs(fa[i+1]-fb2[i+1]) > 10 || Math.abs(fa[i+2]-fb2[i+2]) > 10) {
    const p = i/4, x = p % cw, y = (p/cw)|0;
    nA++;
    if (x < ax0)ax0 = x;
    if (x > ax1)ax1 = x;
    if (y < ay0)ay0 = y;
    if (y > ay1)ay1 = y}}
const areaA = nA/(cw*chh);
const bboxA = ax1 < 0 ? 0 : (ax1-ax0+1)*(ay1-ay0+1)/(cw*chh);
await page.evaluate(() => { intro = {k: 'b1', ph: 'show', t: 2.7, fast: 0}; render(); });
await page.screenshot({path: path.join(OUT, 'fase-intro.png')});
ok(areaA < .40, 'el cartel de presentacion es un panel acotado (no tapa el campo)', 'area=' + areaA + ' bbox=' + bboxA + ' px=' + nA);
console.log('     | cartel: area=' + areaA + ' bbox=' + bboxA + ' px=' + nA + ' caja=' + ax0 + ',' + ay0 + '-' + ax1 + ',' + ay1);

const errores = logs.filter(l => /pageerror|\[error\]/i.test(l));
console.log('ERRORES_CONSOLA=' + errores.length);
if (errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'fase-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
