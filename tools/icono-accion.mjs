/* tools/icono-accion.mjs
   Icono de la accion unica (P-38 dentro del aro de loop): capturas ampliadas
   del boton tactil, del contador del HUD y del item de carga en N1 (mar),
   N3 (costa) y N4/N5 (oscuro), mas el control de que no se cree ningun canvas
   por frame al dibujar el icono. Usa Playwright (no lo usa el juego).

   Uso:
     npx serve public -l 5055
     node tools/icono-accion.mjs --url=http://localhost:5055/ --out=docs/img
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
const ctx = await browser.newContext({viewport: {width: 411, height: 850}, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true});
const page = await ctx.newPage();
page.on('console', m => logs.push('[' + m.type() + '] ' + m.text()));
page.on('pageerror', e => logs.push('[pageerror] ' + (e && e.message)));
await page.goto(URL_, {waitUntil: 'load'});
await page.waitForTimeout(900);

/* recorte del lienzo (px de dispositivo = 4 x la grilla logica) ampliado x2 */
const ZOOM = 2;
const CAP = async (cx, cy, r) => page.evaluate(([cx, cy, r, z]) => {
  const Q = cv.width/W, w = Math.round(2*r*Q);
  const x0 = Math.max(0, Math.min(cv.width-w, Math.round(cx*Q-w/2)));
  const y0 = Math.max(0, Math.min(cv.height-w, Math.round(cy*Q-w/2)));
  const d = cv.getContext('2d').getImageData(x0, y0, w, w).data;
  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = w;
  tmp.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d), w, w), 0, 0);
  const c = document.createElement('canvas');
  c.width = w*z;
  c.height = w*z;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.drawImage(tmp, 0, 0, w, w, 0, 0, w*z, w*z);
  return c.toDataURL('image/png');
}, [cx, cy, r, ZOOM]);

const ESCENAS = [
  {n: 'N1', lvl: 0, txt: 'mar claro'},
  {n: 'N3', lvl: 2, txt: 'costa'},
  {n: 'N4', lvl: 3, txt: 'mar oscuro (tormenta)'},
  {n: 'N5', lvl: 4, txt: 'mar oscuro (flota)'}];
const ITEM_Y = 200;

for(const E of ESCENAS) {
  console.log('\n===== ' + E.n + ' (' + E.txt + ') =====');
  await page.evaluate(([L, iy]) => {
    touchMode = true;
    lvl = L;
    base = 0;
    lvScores = [];
    lives = 3;
    pw = 1;
    cargas = 3;
    nextX = 30000;
    pl = {x: W/2, y: H-40, inv: 99, roll: 0, cool: 0, dead: 0, bank: 0, sup: 0, flash: 0};
    startLevel(L);
    st = 'play';
    banner = null;
    en = [];
    eb = [];
    pb = [];
    boss = null;
    fx = [];
    it = [];
    drop(W/2, iy, 'C');
    it[0].vy = 0;
    it[0].y = iy;
    render();
  }, [E.lvl, ITEM_Y]);
  await page.waitForTimeout(120);
  const pos = await page.evaluate(() => ({btn: TB.act.slice(), hud: [170, H-14], item: [it[0] ? it[0].x: W/2, it[0] ? it[0].y: 200], H}));
  const capB = await CAP(pos.btn[0], pos.btn[1], 30);
  const capH = await CAP(pos.hud[0], pos.hud[1], 22);
  const capI = await CAP(pos.item[0], pos.item[1], 24);
  fs.writeFileSync(path.join(OUT, 'icono-accion-' + E.n + '-boton.png'), Buffer.from(capB.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(OUT, 'icono-accion-' + E.n + '-hud.png'), Buffer.from(capH.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(OUT, 'icono-accion-' + E.n + '-item.png'), Buffer.from(capI.split(',')[1], 'base64'));
  console.log('   capturas: boton / hud / item (' + E.n + ')');
}

/* el icono tiene que leerse en cada lugar: aro y avion con pixeles propios */
const pix = await page.evaluate(() => {
  const Q = cv.width/W;
  const leer = (cx, cy, r) => {
    const w = Math.round(2*r*Q), x0 = Math.round(cx*Q-w/2), y0 = Math.round(cy*Q-w/2);
    const d = cv.getContext('2d').getImageData(x0, y0, w, w).data;
    let aro = 0, avion = 0;
    for(let j = 0; j < w; j++)for(let i = 0; i < w; i++) {
      const o = (j*w+i)*4, r0 = d[o], g0 = d[o+1], b0 = d[o+2];
      if(r0 > 200 && g0 > 90 && g0 < 200 && b0 < 90)aro++;                  // naranja/amarillo del aro
      if(r0 > 200 && g0 > 215 && b0 > 220)avion++}                        // blanco del avion
    return {aro, avion}};
  return {boton: leer(TB.act[0], TB.act[1]-3, 26), hud: leer(170, H-14, 20), item: leer(W/2, 200, 22)};
});
console.log('   pixeles: ' + JSON.stringify(pix));
ok(pix.boton.aro > 60, 'el aro del boton se ve (pixeles naranja/amarillo)', 'aro=' + pix.boton.aro);
ok(pix.boton.avion > 20, 'el avion del boton se ve (pixeles claros)', 'avion=' + pix.boton.avion);
ok(pix.hud.aro > 30, 'el aro del HUD se ve', 'aro=' + pix.hud.aro);
ok(pix.hud.avion > 10, 'el avion del HUD se ve', 'avion=' + pix.hud.avion);
ok(pix.item.aro > 20, 'el aro del item se ve', 'aro=' + pix.item.aro);
ok(pix.item.avion > 8, 'el avion del item se ve', 'avion=' + pix.item.avion);

/* ningun canvas nuevo por frame al dibujar el icono (el sprite esta cacheado) */
const canvases = await page.evaluate(async () => {
  const orig = document.createElement.bind(document);
  let n = 0;
  document.createElement = t => {
    if(String(t).toLowerCase() == 'canvas')n++;
    return orig(t)};
  for(let i = 0; i < 90; i++)await new Promise(r => requestAnimationFrame(r));
  document.createElement = orig;
  return n});
ok(canvases === 0, 'no se crea ningun canvas por frame al dibujar el icono', 'creados=' + canvases);

const errores = logs.filter(l => /pageerror|\[error\]|reqfail/i.test(l));
console.log('\nERRORES_CONSOLA=' + errores.length);
if(errores.length)console.log(errores.join('\n'));
fs.writeFileSync(path.join(OUT, 'icono-accion-consola.txt'), logs.join('\n'), 'utf8');
console.log('FALLOS=' + fallos.length + (fallos.length ? '\n' + fallos.join('\n') : ''));
await browser.close();
process.exit(fallos.length || errores.length ? 1 : 0);
